// Employers ("workspaces"): every top-level table carries workspace_id; everything under a client / vendor follows its party.
// Older databases get the column, one default workspace, and all existing rows moved into it. Safe to run on every start.
import { DEFAULT_GROUPS, DEFAULT_SUBGROUPS } from "./migrateGroups.js";
import { DEFAULT_ENUMS, EXTRA_TENANT_ENUMS } from "./migrateTenants.js";

/** Tables that belong to one employer directly. Their children are found through party_id / integration_id. */
export const ROOT_TABLES = ["party", "link_group", "quick_link", "enum_option", "vault_item"];
export const DEFAULT_WORKSPACE_ID = "ws-default";
export const ALL_FEATURES = ["links", "vault", "integrations"];

const hasColumn = (db, table, col) => db.prepare(`PRAGMA table_info(${table})`).all().some((c) => c.name === col);

/** The first workspace ever made (the one existing data was moved into); also where rows without an employer land. */
export const defaultWorkspaceId = (db) => db.prepare("SELECT id FROM workspace ORDER BY sort, created_at, id LIMIT 1").get()?.id ?? null;
export const nextWorkspaceSort = (db) => (db.prepare("SELECT MAX(sort) AS m FROM workspace").get().m ?? 0) + 10;

export function migrateWorkspaces(db) {
  for (const t of ROOT_TABLES) if (!hasColumn(db, t, "workspace_id")) db.exec(`ALTER TABLE ${t} ADD COLUMN workspace_id TEXT REFERENCES workspace(id)`);
  if (!defaultWorkspaceId(db)) db.prepare("INSERT INTO workspace (id, name, features, sort) VALUES (?, 'My employer', ?, 10)").run(DEFAULT_WORKSPACE_ID, JSON.stringify(ALL_FEATURES));
  const ws = defaultWorkspaceId(db);
  for (const t of ROOT_TABLES) db.prepare(`UPDATE ${t} SET workspace_id = ? WHERE workspace_id IS NULL`).run(ws);
}

/** A new employer starts with the same default link groups and status names as the first one (ids made unique per employer). */
export function seedWorkspace(db, ws) {
  const gid = (id) => `${ws}-${id}`;
  const grp = db.prepare("INSERT OR IGNORE INTO link_group (id, name_zh, name_en, parent_id, enabled, sort, workspace_id) VALUES (?, ?, ?, ?, 1, ?, ?)");
  DEFAULT_GROUPS.forEach((g, i) => grp.run(gid(g.id), g.name_zh, g.name_en, null, (i + 1) * 10, ws));
  DEFAULT_SUBGROUPS.forEach((g, i) => grp.run(gid(g.id), g.name_zh, g.name_en, gid(g.parent), (i + 1) * 10, ws));
  const en = db.prepare("INSERT OR IGNORE INTO enum_option (id, domain, base, name_zh, name_en, enabled, sort, workspace_id) VALUES (?, ?, ?, ?, ?, 1, ?, ?)");
  for (const e of DEFAULT_ENUMS) en.run(gid(e.id), e.domain, e.base, e.name_zh, e.name_en, e.sort, ws);
  for (const e of EXTRA_TENANT_ENUMS) en.run(gid(e.id), "tenant_stage", e.base, e.name_zh, e.name_en, e.sort, ws);
}

/** The snapshot restricted to one employer: its top-level rows plus everything under its clients / vendors. Employers themselves stay listed. */
export function scopeSnapshot(all, ws) {
  const mine = (rows) => rows.filter((r) => r.workspace_id === ws);
  const party = mine(all.party), ids = new Set(party.map((p) => p.id));
  const ofParty = (rows) => rows.filter((r) => ids.has(r.party_id));
  const integration = ofParty(all.integration), iids = new Set(integration.map((i) => i.id));
  const ofIntegration = (rows) => rows.filter((r) => iids.has(r.integration_id));
  return {
    ...all, party, link_group: mine(all.link_group), quick_link: mine(all.quick_link), enum_option: mine(all.enum_option), vault_item: mine(all.vault_item),
    contact: ofParty(all.contact), environment: ofParty(all.environment), credential: ofParty(all.credential), trace: ofParty(all.trace), tenant_map: ofParty(all.tenant_map),
    integration, integration_step: ofIntegration(all.integration_step), integration_item: ofIntegration(all.integration_item),
  };
}
