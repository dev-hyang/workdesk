import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { startServer } from "../server/index.js";
import { openDb } from "../server/db.js";
import { ROOT_TABLES, DEFAULT_WORKSPACE_ID } from "../server/workspaces.js";
import { ROOT_TABLES as CLIENT_ROOTS } from "../public/js/core/workspace.js";
import { createCloudDb } from "../public/js/cloud/db.js";
import { runSync } from "../public/js/cloud/sync.js";
import { createFakeSupabase } from "./helpers/fakeSupabase.js";

const H = { "content-type": "application/json", "x-workdesk": "1" };
let srv, base;
before(async () => { srv = await startServer({ dbPath: ":memory:", port: 0 }); base = srv.url; });
after(() => srv.close());
const call = async (method, path, body) => (await fetch(base + path, { method, headers: H, body: body === undefined ? undefined : JSON.stringify(body) })).json();
const local = {
  loadAll: (ws) => call("GET", ws ? `/api/all?ws=${ws}` : "/api/all"),
  syncPutRow: (t, id, row) => call("PUT", `/api/sync/row/${t}/${id}`, row),
  syncDeleteRow: (t, id, at) => call("POST", `/api/sync/delete/${t}/${id}`, { deleted_at: at }),
  saveMeta: (k, v) => call("PUT", `/api/meta/${k}`, { value: v }),
};

test("client and server agree on which tables belong to an employer", () => assert.deepEqual(CLIENT_ROOTS, ROOT_TABLES));

test("older database: existing rows move into one default employer", () => {
  const dir = mkdtempSync(join(tmpdir(), "wd-ws-")), file = join(dir, "old.db");
  try {
    const old = new DatabaseSync(file);
    old.exec(`CREATE TABLE quick_link (id TEXT PRIMARY KEY, group_name TEXT, title TEXT NOT NULL, url TEXT NOT NULL, tags TEXT NOT NULL DEFAULT '[]', sort INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL DEFAULT (datetime('now')), updated_at TEXT NOT NULL DEFAULT (datetime('now')));
      INSERT INTO quick_link (id, title, url) VALUES ('l1', 'Grafana', 'https://g.example.test');`);
    old.close();
    const db = openDb(file);
    assert.equal(db.prepare("SELECT workspace_id FROM quick_link WHERE id = 'l1'").get().workspace_id, DEFAULT_WORKSPACE_ID);
    assert.equal(db.prepare("SELECT COUNT(*) AS n FROM link_group WHERE workspace_id IS NULL").get().n, 0, "seeded groups get the default employer too");
    assert.equal(db.prepare("SELECT COUNT(*) AS n FROM workspace").get().n, 1);
    db.close();
    const again = openDb(file);
    assert.equal(again.prepare("SELECT COUNT(*) AS n FROM workspace").get().n, 1, "running again adds nothing");
    again.close();
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test("a new row lands in the first employer unless it names one; a new employer starts with its own default groups and status names", async () => {
  await call("PUT", "/api/party/p1", { kind: "client", name: "Acme" });
  await call("PUT", "/api/contact/k1", { party_id: "p1", side: "party", full_name: "Dana" });
  await call("PUT", "/api/quick_link/l1", { title: "Grafana", url: "https://g.example.test" });
  assert.equal((await call("PUT", "/api/workspace/w2", { name: "Second Co" })).ok, true);
  await call("PUT", "/api/quick_link/l2", { title: "Jira", url: "https://j.example.test", workspace_id: "w2" });
  const all = await call("GET", "/api/all");
  assert.equal(all.party.find((p) => p.id === "p1").workspace_id, DEFAULT_WORKSPACE_ID);
  assert.deepEqual(all.workspace.map((w) => [w.id, w.status, w.features]), [[DEFAULT_WORKSPACE_ID, "active", ["links", "vault", "integrations"]], ["w2", "active", ["links", "vault", "integrations"]]]);
  const mine = all.link_group.filter((g) => g.workspace_id === "w2"), first = all.link_group.filter((g) => g.workspace_id === DEFAULT_WORKSPACE_ID);
  assert.equal(mine.length, first.length, "same default groups, separate rows");
  assert.equal(new Set([...mine, ...first].map((g) => g.id)).size, mine.length + first.length);
  assert.ok(all.enum_option.filter((o) => o.workspace_id === "w2").length >= 8);
});

test("loading for one employer returns only its rows and what hangs under its clients; unknown ids fall back to the first", async () => {
  await call("PUT", "/api/party/p2", { kind: "vendor", name: "VendorCo", workspace_id: "w2" });
  await call("PUT", "/api/credential/c2", { party_id: "p2", kind: "basic", label: "x" });
  const one = await call("GET", "/api/all?ws=" + DEFAULT_WORKSPACE_ID), two = await call("GET", "/api/all?ws=w2");
  assert.deepEqual(one.party.map((p) => p.id), ["p1"]); assert.deepEqual(one.contact.map((c) => c.id), ["k1"]); assert.deepEqual(one.credential, []);
  assert.deepEqual(two.party.map((p) => p.id), ["p2"]); assert.deepEqual(two.credential.map((c) => c.id), ["c2"]); assert.deepEqual(two.contact, []);
  assert.deepEqual(two.quick_link.map((l) => l.id), ["l2"]);
  assert.equal(one.current, DEFAULT_WORKSPACE_ID); assert.equal(two.current, "w2");
  assert.equal((await call("GET", "/api/all?ws=first")).current, DEFAULT_WORKSPACE_ID);
  assert.equal((await call("GET", "/api/all?ws=nope")).current, DEFAULT_WORKSPACE_ID);
  assert.equal(two.workspace.length, 2, "every employer stays listed");
});

test("an employer can be marked ended and renamed; its data stays", async () => {
  await call("PUT", "/api/workspace/w2", { name: "Second Co (old)", status: "ended" });
  const all = await call("GET", "/api/all?ws=w2");
  assert.equal(all.workspace.find((w) => w.id === "w2").status, "ended");
  assert.equal(all.party.length, 1);
  assert.equal((await fetch(base + "/api/workspace/w2", { method: "PUT", headers: H, body: JSON.stringify({ status: "bogus" }) })).status, 400);
});

test("cloud sync mirrors only the first employer, without the employer column", async () => {
  const sb = createFakeSupabase({ pk: { ws_usage: ["ref_type", "ref_id"], ws_tombstone: ["tbl", "id"], ws_meta: ["key"] } });
  await runSync({ local, cloudDb: createCloudDb(sb) });
  const parties = [...sb.tables.ws_party.values()];
  assert.deepEqual(parties.map((p) => p.id), ["p1"]);
  assert.equal("workspace_id" in parties[0], false);
  assert.equal([...(sb.tables.ws_quick_link?.values() ?? [])].some((l) => l.id === "l2"), false);
});

test("an employer's modules are stored as a list of known modules only", async () => {
  await call("PUT", "/api/workspace/w4", { name: "Light Co", features: ["links", "vault", "nonsense", 7] });
  const w = (await call("GET", "/api/all")).workspace.find((x) => x.id === "w4");
  assert.deepEqual(w.features, ["links", "vault"]);
  await call("PUT", "/api/workspace/w4", { name: "Light Co", features: [] });
  assert.deepEqual((await call("GET", "/api/all")).workspace.find((x) => x.id === "w4").features, []);
});
