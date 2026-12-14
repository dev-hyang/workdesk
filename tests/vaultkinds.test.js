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

test("the form's vault kinds equal the database's list", async () => {
  const { VAULT_SECRETS } = await import("../public/js/core/vaultKinds.js");
  assert.deepEqual(Object.keys(VAULT_SECRETS), VAULT_KINDS);
});

test("#/hosts is a Vaults page on this computer and the web, gone when the vault module is off", async () => {
  const { parseRoute } = await import("../public/js/core/route.js");
  const { tablesFor } = await import("../public/js/core/pageTables.js");
  assert.deepEqual(parseRoute("#/hosts"), { name: "hosts", section: "vault" });
  assert.deepEqual(parseRoute("#/hosts", "web"), { name: "hosts", section: "vault" });
  assert.equal(parseRoute("#/hosts", "local", ["links", "integrations"]).name, "today");
  assert.deepEqual(tablesFor("hosts"), ["vault_item", "usage"]);
});

test("a machine's reminder is named and linked as a machine", async () => {
  const { remKey, dueItems } = await import("../public/js/core/reminders.js");
  assert.equal(remKey("vault_item", { kind: "host" }), "rem.host");
  assert.equal(remKey("vault_item", { kind: "db" }), "rem.vault_item");
  assert.equal(remKey("quick_link", {}), "rem.quick_link");
  const data = { vault_item: [{ id: "h1", kind: "host", label: "Laptop", expires_on: "2026-12-20" }, { id: "d1", kind: "db", label: "Orders", expires_on: "2026-12-20" }] };
  const hrefs = Object.fromEntries(dueItems(data, new Date("2026-12-14T12:00:00")).map((x) => [x.rec.id, x.href]));
  assert.deepEqual(hrefs, { h1: "#/hosts", d1: "#/accounts" });
});

test("portals, vault entries and credentials have remind_off (the ignored expiry date)", () => {
  const db = openDb(":memory:");
  for (const t of ["quick_link", "vault_item", "credential"]) assert.ok(db.prepare(`PRAGMA table_info(${t})`).all().some((c) => c.name === "remind_off"), t);
});
