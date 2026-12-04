// Older databases: credential.map_id (null = the whole platform, set = one tenant mapping; removing the mapping removes its credentials).
// Safe on every start.
export function migrateCredentials(db) {
  const cols = db.prepare("PRAGMA table_info(credential)").all().map((c) => c.name);
  if (!cols.includes("map_id")) db.exec("ALTER TABLE credential ADD COLUMN map_id TEXT REFERENCES tenant_map(id) ON DELETE CASCADE");
}
