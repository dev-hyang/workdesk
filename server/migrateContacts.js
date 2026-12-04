// Older databases: contacts gain an address, a note and a tenant-mapping link (map_id). The source-tenant contact that used to live
// in tenant_map.contact_* becomes a real contact row (once, with a stable id so two devices make the same one). Safe on every start.
const FLAG = "tenant_contacts_moved";

function addColumns(db) {
  const cols = db.prepare("PRAGMA table_info(contact)").all().map((c) => c.name);
  for (const c of ["address", "notes"]) if (!cols.includes(c)) db.exec(`ALTER TABLE contact ADD COLUMN ${c} TEXT`);
  if (!cols.includes("map_id")) db.exec("ALTER TABLE contact ADD COLUMN map_id TEXT REFERENCES tenant_map(id) ON DELETE CASCADE");
}

function moveLegacyContacts(db) {
  if (db.prepare("SELECT 1 FROM meta WHERE key = ?").get(FLAG)) return;
  const maps = db.prepare("SELECT id, party_id, contact_name, contact_email, contact_phone FROM tenant_map WHERE COALESCE(contact_name, contact_email, contact_phone, '') <> ''").all();
  const ins = db.prepare("INSERT OR IGNORE INTO contact (id, party_id, map_id, side, full_name, email, phone) VALUES (?, ?, ?, 'party', ?, ?, ?)");
  for (const m of maps) ins.run(`tc-${m.id}`, m.party_id, m.id, m.contact_name || m.contact_email || m.contact_phone, m.contact_email || null, m.contact_phone || null);
  db.prepare("INSERT INTO meta (key, value) VALUES (?, '1')").run(FLAG);
}

/** Older databases: tenant_map.tenant_type (residential / commercial, optional). */
function addTenantType(db) {
  const cols = db.prepare("PRAGMA table_info(tenant_map)").all().map((c) => c.name);
  if (!cols.includes("tenant_type")) db.exec("ALTER TABLE tenant_map ADD COLUMN tenant_type TEXT CHECK (tenant_type IS NULL OR tenant_type IN ('residential','commercial'))");
}

export function migrateContacts(db) {
  addColumns(db);
  addTenantType(db);
  moveLegacyContacts(db);
}
