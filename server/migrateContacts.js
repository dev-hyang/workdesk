// Older databases: contacts gain an address and a note (the one contact form used by the wizard and the detail page). Safe on every start.
export function migrateContacts(db) {
  const cols = db.prepare("PRAGMA table_info(contact)").all().map((c) => c.name);
  for (const c of ["address", "notes"]) if (!cols.includes(c)) db.exec(`ALTER TABLE contact ADD COLUMN ${c} TEXT`);
}
