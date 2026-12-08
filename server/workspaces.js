// Employers ("workspaces"): every top-level table carries workspace_id; everything under a client / vendor follows its party.
// Older databases get the column, one default workspace, and all existing rows moved into it. Safe to run on every start.
import { seedRows } from "../public/js/core/workspaceDefaults.js";
export { scopeSnapshot } from "../public/js/core/scope.js";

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
  for (const c of ["plan_url", "jira_base"]) if (!hasColumn(db, "workspace", c)) db.exec(`ALTER TABLE workspace ADD COLUMN ${c} TEXT`);
  if (!defaultWorkspaceId(db)) db.prepare("INSERT INTO workspace (id, name, features, sort) VALUES (?, 'My employer', ?, 10)").run(DEFAULT_WORKSPACE_ID, JSON.stringify(ALL_FEATURES));
  const ws = defaultWorkspaceId(db);
  for (const t of ROOT_TABLES) db.prepare(`UPDATE ${t} SET workspace_id = ? WHERE workspace_id IS NULL`).run(ws);
  for (const c of ["plan_url", "jira_base"]) {   // the report link and Jira prefix were global settings: they become the first employer's
    db.prepare(`UPDATE workspace SET ${c} = (SELECT value FROM meta WHERE key = ?) WHERE id = ? AND ${c} IS NULL`).run(c, ws);
  }
}

/** A new employer starts with the same default link groups and status names as the first one (ids made unique per employer). */
export function seedWorkspace(db, ws) {
  const rows = seedRows(ws);
  const grp = db.prepare("INSERT OR IGNORE INTO link_group (id, name_zh, name_en, parent_id, enabled, sort, workspace_id) VALUES (?, ?, ?, ?, 1, ?, ?)");
  for (const g of rows.link_group) grp.run(g.id, g.name_zh, g.name_en, g.parent_id, g.sort, ws);
  const en = db.prepare("INSERT OR IGNORE INTO enum_option (id, domain, base, name_zh, name_en, enabled, sort, workspace_id) VALUES (?, ?, ?, ?, ?, 1, ?, ?)");
  for (const e of rows.enum_option) en.run(e.id, e.domain, e.base, e.name_zh, e.name_en, e.sort, ws);
}
