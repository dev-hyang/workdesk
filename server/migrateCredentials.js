// Older databases: credential.map_id (null = the whole platform, set = one tenant mapping; removing the mapping removes its credentials),
// the sign-in columns (login_idp, mfa, mfa_note) and the wider list of credential kinds. SQLite cannot change a CHECK, so a table that still
// has the old four kinds is rebuilt once with its rows (foreign keys off meanwhile). Safe on every start.
import { credDdl } from "./schema.js";

const ADD = {
  map_id: "TEXT REFERENCES tenant_map(id) ON DELETE CASCADE",
  login_idp: "TEXT",
  mfa: "TEXT NOT NULL DEFAULT '[]'",
  mfa_note: "TEXT",
};

function rebuild(db) {
  const cols = db.prepare("PRAGMA table_info(credential)").all().map((c) => c.name).join(", ");
  db.exec("PRAGMA foreign_keys = OFF");
  try {
    db.exec("BEGIN");
    db.exec(credDdl("credential_new"));
    db.exec(`INSERT INTO credential_new (${cols}) SELECT ${cols} FROM credential`);
    db.exec("DROP TABLE credential");
    db.exec("ALTER TABLE credential_new RENAME TO credential");
    db.exec("CREATE INDEX IF NOT EXISTS idx_cred_party ON credential(party_id)");
    db.exec("COMMIT");
  } catch (e) { db.exec("ROLLBACK"); throw e; }
  finally { db.exec("PRAGMA foreign_keys = ON"); }
}

export function migrateCredentials(db) {
  const have = db.prepare("PRAGMA table_info(credential)").all().map((c) => c.name);
  for (const [col, ddl] of Object.entries(ADD)) if (!have.includes(col)) db.exec(`ALTER TABLE credential ADD COLUMN ${col} ${ddl}`);
  const { sql } = db.prepare("SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'credential'").get();
  if (!/'sso'/.test(sql)) rebuild(db);
}
