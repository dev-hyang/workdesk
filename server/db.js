import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { SCHEMA, USAGE_COLS } from "./schema.js";
import { migrateLinkGroups } from "./migrateGroups.js";
import { addDirectMap, migrateTenants } from "./migrateTenants.js";
import { migrateContacts } from "./migrateContacts.js";
import { migrateCredentials } from "./migrateCredentials.js";
import { migrateEnvironments } from "./migrateEnvironments.js";
import { dropPartyEmailAddress } from "./migratePartyContact.js";
import { migrateWorkspaces } from "./workspaces.js";
import { migrateExpiry } from "./migrateExpiry.js";
import { migrateVaultKinds } from "./migrateVault.js";

/** Databases created before 2026-12-02 had CHECK (ref_type IN ('link','party')) on usage: rebuild it without the CHECK. */
function migrateUsage(db) {
  const sql = db.prepare("SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'usage'").get()?.sql || "";
  if (!/CHECK/i.test(sql)) return;
  db.exec(`BEGIN; ALTER TABLE usage RENAME TO usage_old; CREATE TABLE usage (${USAGE_COLS});
    INSERT INTO usage SELECT ref_type, ref_id, count, last_at FROM usage_old; DROP TABLE usage_old; COMMIT;`);
}

/** Databases created before 2026-12-03 lack party.stage / party.platform_type: add them; clients with a live date start as "live". */
function migrateParty(db) {
  const cols = db.prepare("PRAGMA table_info(party)").all().map((c) => c.name);
  if (!cols.length || cols.includes("stage")) return;
  db.exec(`ALTER TABLE party ADD COLUMN stage TEXT NOT NULL DEFAULT 'initiated' CHECK (stage IN ('initiated','building','released','live'));
    ALTER TABLE party ADD COLUMN platform_type TEXT CHECK (platform_type IS NULL OR platform_type IN ('single','multi'));
    UPDATE party SET stage = 'live' WHERE live_date IS NOT NULL AND live_date <> '';`);
}

/** Open (and create if needed) the SQLite file. Pass ":memory:" in tests. */
export function openDb(path) {
  if (path !== ":memory:") mkdirSync(dirname(path), { recursive: true });
  const db = new DatabaseSync(path);
  db.exec("PRAGMA foreign_keys = ON; PRAGMA journal_mode = WAL;");
  migrateUsage(db);   // before SCHEMA so an old usage table is replaced, not skipped by IF NOT EXISTS
  migrateParty(db);   // before SCHEMA: an existing party table must gain the new columns first
  addDirectMap(db);   // before SCHEMA: an existing party table must gain direct_map first
  db.exec(SCHEMA);
  migrateContacts(db);   // after SCHEMA: contact.address / contact.notes on older databases
  migrateEnvironments(db);   // after SCHEMA: environment.map_id + one environment per scope and type
  migrateCredentials(db);   // after SCHEMA: credential.map_id on older databases
  migrateLinkGroups(db);   // after SCHEMA: quick_link.group_id + default groups + legacy group names
  migrateTenants(db);   // after SCHEMA: default names for the integration stages and tenant mapping statuses
  dropPartyEmailAddress(db);   // after SCHEMA: party.email / party.address moved into notes, then dropped
  migrateExpiry(db);   // after the credential rebuild: expiry columns on portals, DB connections, credentials, employers
  migrateVaultKinds(db);   // after migrateExpiry (all columns present): vault_item gains the host kind
  migrateWorkspaces(db);   // last: every seeded or older row gets an employer
  return db;
}
