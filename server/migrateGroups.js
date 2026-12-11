// Quick-link groups: add quick_link.group_id to older databases, seed the default groups once, and turn the
// free-text group names of existing links into real groups. Safe to run on every start.
import { createHash } from "node:crypto";
import { DEFAULT_GROUPS, DEFAULT_SUBGROUPS } from "../public/js/core/workspaceDefaults.js";
import { LOGIN_METHODS_SQL } from "./schema.js";
export { DEFAULT_GROUPS, DEFAULT_SUBGROUPS };

/** Stable id for a group made from a legacy free-text name, so two devices make the same one. */
export const customGroupId = (name) => `grp-c-${createHash("sha1").update(name.trim().toLowerCase()).digest("hex").slice(0, 10)}`;

function seedDefaults(db) {
  if (db.prepare("SELECT 1 FROM meta WHERE key = 'link_groups_seeded'").get()) return;
  const ins = db.prepare("INSERT OR IGNORE INTO link_group (id, name_zh, name_en, enabled, sort) VALUES (?, ?, ?, 1, ?)");
  DEFAULT_GROUPS.forEach((g, i) => ins.run(g.id, g.name_zh, g.name_en, (i + 1) * 10));
  db.prepare("INSERT INTO meta (key, value) VALUES ('link_groups_seeded', '1')").run();
}

/** Once per database: the default sub-groups, only under a default group that still exists (a deleted group stays deleted). */
function seedSubgroups(db) {
  if (db.prepare("SELECT 1 FROM meta WHERE key = 'link_subgroups_seeded'").get()) return;
  const has = db.prepare("SELECT 1 FROM link_group WHERE id = ?");
  const ins = db.prepare("INSERT OR IGNORE INTO link_group (id, name_zh, name_en, parent_id, enabled, sort) VALUES (?, ?, ?, ?, 1, ?)");
  DEFAULT_SUBGROUPS.forEach((g, i) => { if (has.get(g.parent)) ins.run(g.id, g.name_zh, g.name_en, g.parent, (i + 1) * 10); });
  db.prepare("INSERT INTO meta (key, value) VALUES ('link_subgroups_seeded', '1')").run();
}

function convertLegacyNames(db) {
  const groups = db.prepare("SELECT id, name_zh, name_en FROM link_group").all();
  const find = (n) => groups.find((g) => [g.name_zh, g.name_en].some((x) => x.trim().toLowerCase() === n.trim().toLowerCase()))?.id;
  const legacy = db.prepare("SELECT id, group_name FROM quick_link WHERE group_id IS NULL AND group_name IS NOT NULL AND TRIM(group_name) <> ''").all();
  const addGroup = db.prepare("INSERT OR IGNORE INTO link_group (id, name_zh, name_en, enabled, sort) VALUES (?, ?, ?, 1, 100)");
  const setGroup = db.prepare("UPDATE quick_link SET group_id = ?, group_name = NULL, updated_at = datetime('now') WHERE id = ?");
  for (const l of legacy) {
    let gid = find(l.group_name);
    if (!gid) { gid = customGroupId(l.group_name); addGroup.run(gid, l.group_name.trim(), l.group_name.trim()); }
    setGroup.run(gid, l.id);
  }
}

export function migrateLinkGroups(db) {
  const cols = db.prepare("PRAGMA table_info(quick_link)").all().map((c) => c.name);
  if (!cols.includes("group_id")) db.exec("ALTER TABLE quick_link ADD COLUMN group_id TEXT REFERENCES link_group(id) ON DELETE SET NULL");
  if (!cols.includes("note")) db.exec("ALTER TABLE quick_link ADD COLUMN note TEXT");   // what the portal is used for
  if (!cols.includes("username")) db.exec("ALTER TABLE quick_link ADD COLUMN username TEXT");   // optional saved login
  if (!cols.includes("secret_enc")) db.exec("ALTER TABLE quick_link ADD COLUMN secret_enc TEXT");   // password: browser-side ciphertext only
  if (!cols.includes("login_method")) db.exec(`ALTER TABLE quick_link ADD COLUMN login_method TEXT CHECK (login_method IS NULL OR login_method IN (${LOGIN_METHODS_SQL}))`);   // how you sign in
  if (!cols.includes("login_idp")) db.exec("ALTER TABLE quick_link ADD COLUMN login_idp TEXT");   // with which provider (google, okta, …)
  if (!cols.includes("mfa")) db.exec("ALTER TABLE quick_link ADD COLUMN mfa TEXT NOT NULL DEFAULT '[]'");   // extra verification kinds in use
  if (!cols.includes("mfa_note")) db.exec("ALTER TABLE quick_link ADD COLUMN mfa_note TEXT");   // which app / email / key (never a secret)
  if (!cols.includes("env")) db.exec("ALTER TABLE quick_link ADD COLUMN env TEXT CHECK (env IS NULL OR env IN ('dev','sandbox','live'))");   // Dev / Stage / Prod
  if (!cols.includes("family")) db.exec("ALTER TABLE quick_link ADD COLUMN family TEXT");   // the tool its environments share (one card)
  if (!cols.includes("archived_on")) db.exec("ALTER TABLE quick_link ADD COLUMN archived_on TEXT");   // retired portals: hidden, kept for reference
  const gcols = db.prepare("PRAGMA table_info(link_group)").all().map((c) => c.name);
  if (!gcols.includes("parent_id")) db.exec("ALTER TABLE link_group ADD COLUMN parent_id TEXT");   // sub-groups
  seedDefaults(db);
  seedSubgroups(db);
  convertLegacyNames(db);
}
