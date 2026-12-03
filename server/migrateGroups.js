// Quick-link groups: add quick_link.group_id to older databases, seed the default groups once, and turn the
// free-text group names of existing links into real groups. Safe to run on every start.
import { createHash } from "node:crypto";

/** Default groups. Ids are fixed so every device that seeds them ends up with the same rows (sync does not duplicate). */
export const DEFAULT_GROUPS = [
  { id: "grp-devops", name_zh: "运维", name_en: "DevOps" },
  { id: "grp-hr", name_zh: "人事", name_en: "HR" },
  { id: "grp-project", name_zh: "项目", name_en: "Project" },
  { id: "grp-wikis", name_zh: "知识库", name_en: "Wikis" },
  { id: "grp-ai", name_zh: "AI", name_en: "AI" },
];

/** Default sub-groups (one level) under the default groups above; seeded once, ids fixed like the groups. Wikis and AI stay flat: their entries are links. */
export const DEFAULT_SUBGROUPS = [
  { id: "grp-devops-logs", parent: "grp-devops", name_zh: "日志", name_en: "Logs" },
  { id: "grp-devops-cicd", parent: "grp-devops", name_zh: "CI/CD", name_en: "CI/CD" },
  { id: "grp-devops-monitoring", parent: "grp-devops", name_zh: "监控告警", name_en: "Monitoring" },
  { id: "grp-devops-cloud", parent: "grp-devops", name_zh: "云与集群", name_en: "Cloud & clusters" },
  { id: "grp-hr-systems", parent: "grp-hr", name_zh: "人事系统", name_en: "HR systems" },
  { id: "grp-hr-pay", parent: "grp-hr", name_zh: "薪酬与股权", name_en: "Pay & equity" },
  { id: "grp-hr-expenses", parent: "grp-hr", name_zh: "报销", name_en: "Expenses" },
  { id: "grp-hr-benefits", parent: "grp-hr", name_zh: "福利", name_en: "Benefits" },
  { id: "grp-project-repos", parent: "grp-project", name_zh: "代码仓库", name_en: "Repos" },
  { id: "grp-project-tasks", parent: "grp-project", name_zh: "任务", name_en: "Tasks" },
  { id: "grp-project-dashboards", parent: "grp-project", name_zh: "看板", name_en: "Dashboards" },
];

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
  const gcols = db.prepare("PRAGMA table_info(link_group)").all().map((c) => c.name);
  if (!gcols.includes("parent_id")) db.exec("ALTER TABLE link_group ADD COLUMN parent_id TEXT");   // sub-groups
  seedDefaults(db);
  seedSubgroups(db);
  convertLegacyNames(db);
}
