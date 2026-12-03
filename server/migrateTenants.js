// Platform → tenant mapping: add party.direct_map to older databases and seed the editable status names once.
// Safe to run on every start.

/** Default names. Ids are fixed so every device that seeds them ends up with the same rows (sync does not duplicate). */
export const DEFAULT_ENUMS = [
  ["initiated", "启动中", "Initiated"], ["building", "开发中", "Building"], ["released", "已发布", "Released"], ["live", "已上线", "Live"],
].flatMap(([base, zh, en], i) => [
  { id: `st-${base}`, domain: "stage", base, name_zh: zh, name_en: en, sort: (i + 1) * 10 },
  { id: `ts-${base}`, domain: "tenant_stage", base, name_zh: zh, name_en: en, sort: (i + 1) * 10 },
]);

function seedEnums(db) {
  if (db.prepare("SELECT 1 FROM meta WHERE key = 'enums_seeded'").get()) return;
  const ins = db.prepare("INSERT OR IGNORE INTO enum_option (id, domain, base, name_zh, name_en, enabled, sort) VALUES (?, ?, ?, ?, ?, 1, ?)");
  for (const e of DEFAULT_ENUMS) ins.run(e.id, e.domain, e.base, e.name_zh, e.name_en, e.sort);
  db.prepare("INSERT INTO meta (key, value) VALUES ('enums_seeded', '1')").run();
}

/** Before SCHEMA: an existing party table must gain direct_map first. */
export function addDirectMap(db) {
  const cols = db.prepare("PRAGMA table_info(party)").all().map((c) => c.name);
  if (cols.length && !cols.includes("direct_map")) db.exec("ALTER TABLE party ADD COLUMN direct_map INTEGER CHECK (direct_map IS NULL OR direct_map IN (0,1))");
}

/** After SCHEMA: the enum_option table exists now. */
export const migrateTenants = seedEnums;
