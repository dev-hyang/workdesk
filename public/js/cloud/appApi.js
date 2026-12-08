// Backend used when the app runs from the web (GitHub Pages / phone): the same functions as core/api-local.js, but on Supabase.
// Personal accounts / DB connections do not exist here: they are local-only by design.
import { getCloud } from "./client.js";
import { SYNC_TABLES } from "./tables.js";
import { scopeSnapshot } from "../core/scope.js";
import { storedWorkspace } from "../core/workspace.js";

const db = async () => (await getCloud()).db;
const guard = (table) => { if (!SYNC_TABLES.includes(table)) throw new Error("Not available in the cloud (local-only data)"); };
const setUrlMeta = async (key, value) => { const d = await db(); return value ? d.putMeta(key, value) : d.deleteMeta(key); };

export const appApi = {
  async loadAll() {
    const d = await db();
    const all = { ...(await d.fetchSnapshot()), vault_item: [], usage: await d.loadUsage() };
    const current = (all.workspace.find((w) => w.id === storedWorkspace()) || all.workspace[0])?.id || "";
    return current ? { ...scopeSnapshot(all, current), current } : { ...all, current };
  },
  /** Lazy loading: only these tables (names from SYNC_TABLES, plus "usage" and "meta"), fetched in parallel. */
  async loadTables(names) { return (await db()).fetchTables(names, storedWorkspace()); },
  async saveRow(table, id, data) { guard(table); return (await db()).saveRow(table, { id, ...data }); },   // returns the stored row
  async deleteRow(table, id) { guard(table); await (await db()).deleteRows(table, [{ id, deleted_at: new Date().toISOString() }]); },
  savePlanUrl: (value) => setUrlMeta("plan_url", value),
  saveJiraBase: (value) => setUrlMeta("jira_base", value),
  async saveVaultMeta(value) { await (await db()).putMeta("vault", value); },
  recordUsage(type, id) { db().then((d) => d.bumpUsage(type, id)).catch(() => {}); },
};
