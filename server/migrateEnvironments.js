// Older databases: an environment can belong to one tenant mapping (map_id; null = the platform's shared links), so the old
// UNIQUE (party_id, env) becomes "unique per scope + type". SQLite cannot drop a constraint, so the table is rebuilt once with its rows
// (foreign keys off meanwhile, otherwise credentials would lose their environment). Safe on every start.
import { envDdl } from "./schema.js";

function rebuild(db) {
  const cols = db.prepare("PRAGMA table_info(environment)").all().map((c) => c.name).filter((c) => c !== "map_id").join(", ");
  db.exec("PRAGMA foreign_keys = OFF");
  try {
    db.exec("BEGIN");
    db.exec(envDdl("environment_new"));
    db.exec(`INSERT INTO environment_new (${cols}) SELECT ${cols} FROM environment`);
    db.exec("DROP TABLE environment");
    db.exec("ALTER TABLE environment_new RENAME TO environment");
    db.exec("CREATE INDEX IF NOT EXISTS idx_env_party ON environment(party_id)");
    db.exec("COMMIT");
  } catch (e) { db.exec("ROLLBACK"); throw e; }
  finally { db.exec("PRAGMA foreign_keys = ON"); }
}

export function migrateEnvironments(db) {
  const { sql } = db.prepare("SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'environment'").get();
  if (/UNIQUE\s*\(\s*party_id\s*,\s*env\s*\)/i.test(sql)) rebuild(db);
  db.exec("CREATE UNIQUE INDEX IF NOT EXISTS uq_env_scope ON environment(party_id, COALESCE(map_id, ''), env)");
  db.exec("CREATE INDEX IF NOT EXISTS idx_env_map ON environment(map_id)");
}
