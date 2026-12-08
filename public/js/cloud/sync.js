// Runs one two-way sync between this computer's SQLite (via the local API) and the cloud mirror.
// Nothing is applied unless the whole plan is valid (a vault mismatch aborts before any write).
import { SYNC_TABLES } from "./tables.js";
import { planAll, summarize, toIso, toLocalStamp } from "./plan.js";

export class SyncError extends Error {
  constructor(code, message) { super(message || code); this.code = code; }
}

const stamps = (row, fmt) => ({ ...row, created_at: fmt(row.created_at), updated_at: fmt(row.updated_at) });
const toCloudRow = (r) => stamps(r, toIso);
const toLocalRow = (r) => stamps(r, toLocalStamp);
const reversed = [...SYNC_TABLES].reverse();

/** The cloud tables have no employer column yet: mirror only the first employer's rows, without workspace_id. */
async function firstEmployerOnly(local) {
  const all = await local.loadAll();
  if (!all.workspace?.length) return all;
  const scoped = await local.loadAll(all.workspace[0].id);
  const out = { ...scoped };
  for (const t of SYNC_TABLES) out[t] = scoped[t].map(({ workspace_id, ...row }) => row);
  return out;
}

/** local: { loadAll, syncPutRow, syncDeleteRow, saveMeta }  ·  cloudDb: createCloudDb(...) */
export async function runSync({ local, cloudDb }) {
  const [L, C] = [await firstEmployerOnly(local), await cloudDb.fetchSnapshot()];
  const plan = planAll(L, C);
  if (plan.error === "vault-mismatch") throw new SyncError("vault-mismatch", "The cloud already has a different vault passphrase setup than this computer. Nothing was changed.");
  if (plan.error) throw new SyncError(plan.error);

  // 1) cloud: parents first for writes, children first for deletes
  for (const t of SYNC_TABLES) if (plan.tables[t].upCloud.length) await cloudDb.upsertRows(t, plan.tables[t].upCloud.map(toCloudRow));
  for (const t of reversed) if (plan.tables[t].delCloud.length) await cloudDb.deleteRows(t, plan.tables[t].delCloud.map((d) => ({ id: d.id, deleted_at: toIso(d.deleted_at) })));
  for (const m of plan.meta.toCloud) await cloudDb.putMeta(m.key, m.value);

  // 2) this computer
  for (const t of SYNC_TABLES) for (const r of plan.tables[t].upLocal) await local.syncPutRow(t, r.id, toLocalRow(r));
  for (const t of reversed) for (const d of plan.tables[t].delLocal) await local.syncDeleteRow(t, d.id, toLocalStamp(d.deleted_at));
  for (const m of plan.meta.toLocal) await local.saveMeta(m.key, m.value);

  return summarize(plan);
}
