import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { openDb } from "../server/db.js";
import { LOCAL_ONLY_TABLES } from "../server/schema.js";

test("old usage table with CHECK is rebuilt and keeps its rows", () => {
  const dir = mkdtempSync(join(tmpdir(), "workdesk-"));
  const path = join(dir, "old.db");
  const old = new DatabaseSync(path);
  old.exec(`CREATE TABLE usage (ref_type TEXT NOT NULL CHECK (ref_type IN ('link','party')), ref_id TEXT NOT NULL, count INTEGER NOT NULL DEFAULT 0, last_at TEXT NOT NULL, PRIMARY KEY (ref_type, ref_id));
    INSERT INTO usage VALUES ('link','a',3,'2026-12-01T00:00:00Z');`);
  old.close();
  const db = openDb(path);
  db.prepare("INSERT INTO usage VALUES ('item','x',1,'2026-12-02T00:00:00Z')").run();
  assert.equal(db.prepare("SELECT count FROM usage WHERE ref_id='a'").get().count, 3);
  assert.equal(db.prepare("SELECT COUNT(*) n FROM usage").get().n, 2);
  db.close();
  rmSync(dir, { recursive: true, force: true });
});

test("personal accounts / DB connections are flagged local-only", () => assert.deepEqual(LOCAL_ONLY_TABLES, ["vault_item"]));
