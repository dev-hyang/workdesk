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

test("no table is local-only any more: personal accounts / DB connections sync as ciphertext", () => assert.deepEqual(LOCAL_ONLY_TABLES, []));

import { notesWithContact } from "../server/migratePartyContact.js";

test("notesWithContact appends only what is filled in", () => {
  assert.equal(notesWithContact(null, "a@x.test", "1 Main St"), "Email: a@x.test\nAddress: 1 Main St");
  assert.equal(notesWithContact("old note", "", "1 Main St"), "old note\n\nAddress: 1 Main St");
  assert.equal(notesWithContact("  ", "a@x.test", null), "Email: a@x.test");
  assert.equal(notesWithContact("keep", "", null), "keep");
});

test("old party.email / party.address move into notes, the columns are dropped, and a second start changes nothing", () => {
  const dir = mkdtempSync(join(tmpdir(), "workdesk-"));
  const path = join(dir, "old.db");
  const old = new DatabaseSync(path);
  old.exec(`CREATE TABLE party (id TEXT PRIMARY KEY, kind TEXT NOT NULL, name TEXT NOT NULL, short_name TEXT, code TEXT, external_id TEXT, onboarding_date TEXT, live_date TEXT,
    status TEXT NOT NULL DEFAULT 'activated', stage TEXT NOT NULL DEFAULT 'initiated', platform_type TEXT, direct_map INTEGER, integration_types TEXT NOT NULL DEFAULT '[]',
    address TEXT, email TEXT, notes TEXT, created_at TEXT NOT NULL DEFAULT (datetime('now')), updated_at TEXT NOT NULL DEFAULT '2020-01-01 00:00:00');
    INSERT INTO party (id, kind, name, email, address, notes) VALUES ('a','client','Both','a@x.test','1 Main St','hello'), ('b','vendor','Email only','b@x.test',NULL,NULL), ('c','client','Nothing',NULL,'','keep me');`);
  old.close();
  let db = openDb(path);
  const cols = db.prepare("PRAGMA table_info(party)").all().map((c) => c.name);
  assert.ok(!cols.includes("email") && !cols.includes("address"));
  const row = (id) => db.prepare("SELECT notes, updated_at FROM party WHERE id = ?").get(id);
  assert.equal(row("a").notes, "hello\n\nEmail: a@x.test\nAddress: 1 Main St");
  assert.equal(row("b").notes, "Email: b@x.test");
  assert.equal(row("c").notes, "keep me");
  assert.equal(row("c").updated_at, "2020-01-01 00:00:00", "a party with nothing to move is not touched");
  assert.notEqual(row("a").updated_at, "2020-01-01 00:00:00", "a changed party gets a new updated_at so sync sends it");
  db.close();
  db = openDb(path);   // second start: nothing to do
  assert.equal(db.prepare("SELECT notes FROM party WHERE id = 'a'").get().notes, "hello\n\nEmail: a@x.test\nAddress: 1 Main St");
  db.close();
  rmSync(dir, { recursive: true, force: true });
});

test("old credential table gains map_id, keeps its rows, and a mapping takes only its own credentials", () => {
  const dir = mkdtempSync(join(tmpdir(), "workdesk-"));
  const path = join(dir, "cred.db");
  const db0 = openDb(path);
  db0.exec("PRAGMA foreign_keys = OFF; ALTER TABLE credential DROP COLUMN map_id; PRAGMA foreign_keys = ON;");
  db0.exec("INSERT INTO party (id, kind, name) VALUES ('p','vendor','V'); INSERT INTO credential (id, party_id, kind, label) VALUES ('c0','p','basic','old')");
  db0.close();
  const db = openDb(path);   // second start adds the column back
  assert.equal(db.prepare("SELECT map_id FROM credential WHERE id='c0'").get().map_id, null);
  db.exec("INSERT INTO tenant_map (id, party_id, src_name) VALUES ('m','p','T'); INSERT INTO credential (id, party_id, map_id, kind, label) VALUES ('c1','p','m','basic','tenant')");
  db.exec("DELETE FROM tenant_map WHERE id='m'");
  assert.deepEqual(db.prepare("SELECT id FROM credential").all().map((r) => r.id), ["c0"]);
  db.close();
  openDb(path).close();   // and a third start changes nothing
  rmSync(dir, { recursive: true, force: true });
});

test("old environment table (one per party) is rebuilt: rows and credential links survive, tenants get their own, still one per scope and type", () => {
  const dir = mkdtempSync(join(tmpdir(), "workdesk-"));
  const path = join(dir, "env.db");
  const db0 = openDb(path);
  db0.exec(`PRAGMA foreign_keys = OFF; DROP INDEX IF EXISTS uq_env_scope; DROP TABLE environment;
    CREATE TABLE environment (id TEXT PRIMARY KEY, party_id TEXT NOT NULL REFERENCES party(id) ON DELETE CASCADE, env TEXT NOT NULL CHECK (env IN ('dev','sandbox','live')), login_url TEXT, api_url TEXT, notes TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')), updated_at TEXT NOT NULL DEFAULT (datetime('now')), UNIQUE (party_id, env));
    PRAGMA foreign_keys = ON;
    INSERT INTO party (id, kind, name) VALUES ('p','vendor','V');
    INSERT INTO environment (id, party_id, env, login_url) VALUES ('e1','p','dev','https://dev.example.test');
    INSERT INTO credential (id, party_id, environment_id, kind, label) VALUES ('c1','p','e1','basic','x')`);
  db0.close();
  const db = openDb(path);
  assert.equal(db.prepare("SELECT login_url, map_id FROM environment WHERE id='e1'").get().login_url, "https://dev.example.test");
  assert.equal(db.prepare("SELECT environment_id FROM credential WHERE id='c1'").get().environment_id, "e1");
  db.exec("INSERT INTO tenant_map (id, party_id, src_name) VALUES ('m','p','T'); INSERT INTO environment (id, party_id, map_id, env) VALUES ('e2','p','m','dev')");
  assert.throws(() => db.exec("INSERT INTO environment (id, party_id, map_id, env) VALUES ('e3','p','m','dev')"), /UNIQUE/);
  assert.throws(() => db.exec("INSERT INTO environment (id, party_id, env) VALUES ('e4','p','dev')"), /UNIQUE/);
  db.exec("DELETE FROM tenant_map WHERE id='m'");
  assert.deepEqual(db.prepare("SELECT id FROM environment").all().map((r) => r.id), ["e1"]);   // a mapping takes only its own environments
  db.close();
  openDb(path).close();   // a second start changes nothing
  rmSync(dir, { recursive: true, force: true });
});
