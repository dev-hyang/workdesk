// Platform → tenant mapping: add party.direct_map to older databases and seed the editable status names once.
// Safe to run on every start.

/** Default names. Ids are fixed so every device that seeds them ends up with the same rows (sync does not duplicate). */
export const DEFAULT_ENUMS = [
  ["initiated", "启动中", "Initiated"], ["building", "开发中", "Building"], ["released", "已发布", "Released"], ["live", "已上线", "Live"],
].flatMap(([base, zh, en], i) => [
  { id: `st-${base}`, domain: "stage", base, name_zh: zh, name_en: en, sort: (i + 1) * 10 },
  { id: `ts-${base}`, domain: "tenant_stage", base, name_zh: base === "released" ? "待上线" : zh, name_en: base === "released" ? "Ready to go live" : en, sort: (i + 1) * 10 },
]);

function seedEnums(db) {
  if (db.prepare("SELECT 1 FROM meta WHERE key = 'enums_seeded'").get()) return;
  const ins = db.prepare("INSERT OR IGNORE INTO enum_option (id, domain, base, name_zh, name_en, enabled, sort) VALUES (?, ?, ?, ?, ?, 1, ?)");
  for (const e of DEFAULT_ENUMS) ins.run(e.id, e.domain, e.base, e.name_zh, e.name_en, e.sort);
  db.prepare("INSERT INTO meta (key, value) VALUES ('enums_seeded', '1')").run();
}

/** Extra default tenant statuses added later (once per database, fixed ids). The first four above stay as they were: they stand for Not started / In development / Ready to go live / Live. */
export const EXTRA_TENANT_ENUMS = [
  { id: "ts-requirements", base: "initiated", name_zh: "需求确认", name_en: "Requirements", sort: 15 },
  { id: "ts-testing", base: "building", name_zh: "测试中", name_en: "Testing", sort: 25 },
  { id: "ts-hold", base: "initiated", name_zh: "暂停", name_en: "On hold", sort: 50 },
  { id: "ts-retired", base: "live", name_zh: "已完成/下线", name_en: "Retired", sort: 60 },
];

/** Once per database: tenant status "已发布" becomes "待上线" (it means ready to go live), and "已完成/下线" is added for databases seeded before it existed. Renames only if the owner has not renamed it already. */
function seedTenantV3(db) {
  if (db.prepare("SELECT 1 FROM meta WHERE key = 'enums_tenant_v3'").get()) return;
  db.prepare("UPDATE enum_option SET name_zh = '待上线', name_en = 'Ready to go live' WHERE id = 'ts-released' AND name_zh = '已发布' AND name_en = 'Released'").run();
  const r = EXTRA_TENANT_ENUMS.find((e) => e.id === "ts-retired");
  db.prepare("INSERT OR IGNORE INTO enum_option (id, domain, base, name_zh, name_en, enabled, sort) VALUES (?, 'tenant_stage', ?, ?, ?, 1, ?)").run(r.id, r.base, r.name_zh, r.name_en, r.sort);
  db.prepare("INSERT INTO meta (key, value) VALUES ('enums_tenant_v3', '1')").run();
}

function seedExtraEnums(db) {
  if (db.prepare("SELECT 1 FROM meta WHERE key = 'enums_extra_seeded'").get()) return;
  const ins = db.prepare("INSERT OR IGNORE INTO enum_option (id, domain, base, name_zh, name_en, enabled, sort) VALUES (?, 'tenant_stage', ?, ?, ?, 1, ?)");
  for (const e of EXTRA_TENANT_ENUMS) ins.run(e.id, e.base, e.name_zh, e.name_en, e.sort);
  db.prepare("INSERT INTO meta (key, value) VALUES ('enums_extra_seeded', '1')").run();
}

/** Before SCHEMA: an existing party table must gain direct_map first. */
export function addDirectMap(db) {
  const cols = db.prepare("PRAGMA table_info(party)").all().map((c) => c.name);
  if (cols.length && !cols.includes("direct_map")) db.exec("ALTER TABLE party ADD COLUMN direct_map INTEGER CHECK (direct_map IS NULL OR direct_map IN (0,1))");
}

/** After SCHEMA: the enum_option table exists now. */
export function migrateTenants(db) {
  seedEnums(db);
  seedExtraEnums(db);
  seedTenantV3(db);
}
