// Older databases: vault_item allowed only the kinds account / db. SQLite cannot change a CHECK, so a table without the newer
// kinds (host = a machine or system without a web address) is rebuilt once with all its rows. Nothing references vault_item. Safe on every start.
import { vaultDdl, VAULT_KINDS } from "./schema.js";

function rebuild(db) {
  const cols = db.prepare("PRAGMA table_info(vault_item)").all().map((c) => c.name).join(", ");
  db.exec("BEGIN");
  try {
    db.exec(vaultDdl("vault_item_new"));
    db.exec(`INSERT INTO vault_item_new (${cols}) SELECT ${cols} FROM vault_item`);
    db.exec("DROP TABLE vault_item");
    db.exec("ALTER TABLE vault_item_new RENAME TO vault_item");
    db.exec("COMMIT");
  } catch (e) { db.exec("ROLLBACK"); throw e; }
}

export function migrateVaultKinds(db) {
  const sql = db.prepare("SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'vault_item'").get()?.sql || "";
  if (sql && VAULT_KINDS.some((k) => !sql.includes(`'${k}'`))) rebuild(db);
}
