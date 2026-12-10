// Expiry columns in the local database: added to older databases, checked, accepted by the API whitelist.
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { openDb } from "../server/db.js";
import { TABLES } from "../server/schema.js";

const cols = (db, t) => db.prepare(`PRAGMA table_info(${t})`).all().map((c) => c.name);

test("an older database gains the expiry columns once; existing rows keep their values", () => {
  const dir = mkdtempSync(join(tmpdir(), "workdesk-"));
  const path = join(dir, "old.db");
  openDb(path).close();
  const old = new DatabaseSync(path);
  old.exec(`ALTER TABLE quick_link DROP COLUMN expires_on; ALTER TABLE quick_link DROP COLUMN rotate_days; ALTER TABLE quick_link DROP COLUMN remind_days;
    ALTER TABLE workspace DROP COLUMN remind_days;
    INSERT INTO quick_link (id, title, url) VALUES ('l1', 'Jenkins', 'https://j.example.test');`);
  old.close();
  const db = openDb(path);
  for (const t of ["quick_link", "vault_item", "credential"]) for (const c of ["expires_on", "rotate_days", "remind_days"]) assert.ok(cols(db, t).includes(c), `${t}.${c}`);
  assert.ok(cols(db, "workspace").includes("remind_days"));
  assert.equal(db.prepare("SELECT title FROM quick_link WHERE id = 'l1'").get().title, "Jenkins");
  db.close();
  openDb(path).close();   // a second start changes nothing
  rmSync(dir, { recursive: true, force: true });
});

test("renew-every and warn-ahead are range-checked", () => {
  const db = openDb(":memory:");
  const add = (id, extra) => db.prepare(`INSERT INTO vault_item (id, kind, label, ${Object.keys(extra)}) VALUES (?, 'db', 'x', ${Object.keys(extra).map(() => "?")})`).run(id, ...Object.values(extra));
  assert.throws(() => add("a", { rotate_days: 0 }), /CHECK/);
  assert.throws(() => add("b", { remind_days: 366 }), /CHECK/);
  add("c", { expires_on: "2027-01-31", rotate_days: 90, remind_days: 0 });
  assert.equal(db.prepare("SELECT rotate_days FROM vault_item WHERE id = 'c'").get().rotate_days, 90);
  db.close();
});

test("the API whitelist lets the expiry columns through", () => {
  for (const t of ["quick_link", "vault_item", "credential"]) for (const c of ["expires_on", "rotate_days", "remind_days"]) assert.ok(TABLES[t].includes(c), `${t}.${c}`);
  assert.ok(TABLES.workspace.includes("remind_days"));
});
