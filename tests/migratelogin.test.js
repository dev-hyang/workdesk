import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { openDb } from "../server/db.js";

const OLD_CRED = `DROP TABLE credential;
CREATE TABLE credential (id TEXT PRIMARY KEY, party_id TEXT NOT NULL REFERENCES party(id) ON DELETE CASCADE, environment_id TEXT, map_id TEXT,
  kind TEXT NOT NULL CHECK (kind IN ('basic','oauth','apikey','token')), label TEXT NOT NULL, username TEXT, client_id TEXT, secret_enc TEXT,
  expires_on TEXT, last_verified TEXT, notes TEXT, created_at TEXT NOT NULL DEFAULT (datetime('now')), updated_at TEXT NOT NULL DEFAULT (datetime('now')));
INSERT INTO party (id, kind, name) VALUES ('p1','client','Acme');
INSERT INTO credential (id, party_id, kind, label, username) VALUES ('c1','p1','basic','Portal login','me');`;

test("an old credential table is rebuilt: rows kept, new kinds and the sign-in columns available, old rows read as before", () => {
  const dir = mkdtempSync(join(tmpdir(), "workdesk-"));
  const path = join(dir, "old.db");
  openDb(path).close();   // today's schema first, then put the old credential table back
  const old = new DatabaseSync(path); old.exec(OLD_CRED); old.close();
  const db = openDb(path);
  const row = db.prepare("SELECT kind, label, username, mfa, login_idp FROM credential WHERE id = 'c1'").get();
  assert.deepEqual({ ...row }, { kind: "basic", label: "Portal login", username: "me", mfa: "[]", login_idp: null });
  db.prepare("INSERT INTO credential (id, party_id, kind, label, login_idp, mfa) VALUES ('c2','p1','sso','Client Okta','okta','[\"totp\"]')").run();
  assert.throws(() => db.prepare("INSERT INTO credential (id, party_id, kind, label) VALUES ('c3','p1','nope','x')").run(), /CHECK/);
  db.close();
  const again = openDb(path);   // a second start changes nothing
  assert.equal(again.prepare("SELECT COUNT(*) n FROM credential").get().n, 2);
  again.close();
  rmSync(dir, { recursive: true, force: true });
});

test("an old quick_link table gains the sign-in columns; a bad login method is refused", () => {
  const dir = mkdtempSync(join(tmpdir(), "workdesk-"));
  const path = join(dir, "old2.db");
  openDb(path).close();
  const old = new DatabaseSync(path);
  old.exec("DROP TABLE quick_link; CREATE TABLE quick_link (id TEXT PRIMARY KEY, group_id TEXT, group_name TEXT, title TEXT NOT NULL, url TEXT NOT NULL, note TEXT, tags TEXT NOT NULL DEFAULT '[]', sort INTEGER NOT NULL DEFAULT 0, workspace_id TEXT, created_at TEXT NOT NULL DEFAULT (datetime('now')), updated_at TEXT NOT NULL DEFAULT (datetime('now'))); INSERT INTO quick_link (id, title, url) VALUES ('l1','Jira','https://j.example.test');");
  old.close();
  const db = openDb(path);
  assert.deepEqual({ ...db.prepare("SELECT login_method, mfa FROM quick_link WHERE id = 'l1'").get() }, { login_method: null, mfa: "[]" });
  db.prepare("UPDATE quick_link SET login_method = 'sso', login_idp = 'okta' WHERE id = 'l1'").run();
  assert.throws(() => db.prepare("UPDATE quick_link SET login_method = 'magic' WHERE id = 'l1'").run(), /CHECK/);
  assert.deepEqual({ ...db.prepare("SELECT env, family FROM quick_link WHERE id = 'l1'").get() }, { env: null, family: null });   // environments: older rows untouched
  db.prepare("UPDATE quick_link SET env = 'live', family = 'Grafana' WHERE id = 'l1'").run();
  assert.throws(() => db.prepare("UPDATE quick_link SET env = 'qa' WHERE id = 'l1'").run(), /CHECK/);
  assert.equal(db.prepare("SELECT archived_on FROM quick_link WHERE id = 'l1'").get().archived_on, null);   // archive: older rows stay in use
  db.close();
  rmSync(dir, { recursive: true, force: true });
});
