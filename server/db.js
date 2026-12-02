import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { SCHEMA, USAGE_COLS } from "./schema.js";

/** Databases created before 2026-12-02 had CHECK (ref_type IN ('link','party')) on usage: rebuild it without the CHECK. */
function migrateUsage(db) {
  const sql = db.prepare("SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'usage'").get()?.sql || "";
  if (!/CHECK/i.test(sql)) return;
  db.exec(`BEGIN; ALTER TABLE usage RENAME TO usage_old; CREATE TABLE usage (${USAGE_COLS});
    INSERT INTO usage SELECT ref_type, ref_id, count, last_at FROM usage_old; DROP TABLE usage_old; COMMIT;`);
}

/** Open (and create if needed) the SQLite file. Pass ":memory:" in tests. */
export function openDb(path) {
  if (path !== ":memory:") mkdirSync(dirname(path), { recursive: true });
  const db = new DatabaseSync(path);
  db.exec("PRAGMA foreign_keys = ON; PRAGMA journal_mode = WAL;");
  migrateUsage(db);   // before SCHEMA so an old usage table is replaced, not skipped by IF NOT EXISTS
  db.exec(SCHEMA);
  return db;
}
