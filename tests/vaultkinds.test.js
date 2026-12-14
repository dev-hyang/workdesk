// vault_item kinds: a new database accepts host; an older one (CHECK account / db only) is rebuilt once and keeps its rows.
import { test } from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { openDb } from "../server/db.js";
import { migrateVaultKinds } from "../server/migrateVault.js";
import { VAULT_KINDS } from "../server/schema.js";

const OLD = `CREATE TABLE vault_item (id TEXT PRIMARY KEY, workspace_id TEXT, kind TEXT NOT NULL CHECK (kind IN ('account','db')), label TEXT NOT NULL,
  env TEXT, tenant TEXT, url TEXT, username TEXT, engine TEXT, host TEXT, port TEXT, db_name TEXT, secret_enc TEXT, notes TEXT,
  expires_on TEXT, rotate_days INTEGER, remind_days INTEGER, family TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')), updated_at TEXT NOT NULL DEFAULT (datetime('now')))`;

test("a new database accepts every vault kind and refuses others", () => {
  const db = openDb(":memory:");
  for (const k of VAULT_KINDS) db.prepare("INSERT INTO vault_item (id, kind, label) VALUES (?, ?, 'x')").run(`v-${k}`, k);
  assert.throws(() => db.prepare("INSERT INTO vault_item (id, kind, label) VALUES ('bad', 'server', 'x')").run(), /CHECK/);
});

test("an older vault_item table is rebuilt with its rows; a second run changes nothing", () => {
  const db = new DatabaseSync(":memory:");
  db.exec("CREATE TABLE workspace (id TEXT PRIMARY KEY)"); db.exec(OLD);
  db.prepare("INSERT INTO vault_item (id, kind, label, host, family) VALUES ('v1', 'db', 'Orders', 'db.example.test', 'Orders')").run();
  migrateVaultKinds(db);
  migrateVaultKinds(db);
  assert.deepEqual({ ...db.prepare("SELECT kind, label, host, family FROM vault_item WHERE id = 'v1'").get() }, { kind: "db", label: "Orders", host: "db.example.test", family: "Orders" });
  db.prepare("INSERT INTO vault_item (id, kind, label) VALUES ('h1', 'host', 'My laptop')").run();
  assert.equal(db.prepare("SELECT COUNT(*) n FROM vault_item").get().n, 2);
});
