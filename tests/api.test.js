import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import { startServer } from "../server/index.js";

let srv;
before(async () => { srv = await startServer({ dbPath: ":memory:", port: 0 }); });
after(() => srv.close());

const H = { "content-type": "application/json", "x-workdesk": "1" };
const put = (path, body, headers = H) => fetch(srv.url + path, { method: "PUT", headers, body: JSON.stringify(body) });
const CIPHER = "v1.AAAAAAAAAAAAAAAA.AAAAAAAAAAAAAAAAAAAAAAAA";

test("party round trip with integration_types array", async () => {
  const r = await put("/api/party/p1", { kind: "client", name: "Acme", integration_types: ["api", "webhook"] });
  assert.equal(r.status, 200);
  const all = await (await fetch(srv.url + "/api/all")).json();
  assert.deepEqual(all.party[0].integration_types, ["api", "webhook"]);
  assert.equal(all.party[0].status, "activated");
});

test("secret_enc must be ciphertext", async () => {
  await put("/api/party/p2", { kind: "vendor", name: "Vend" });
  const bad = await put("/api/credential/c1", { party_id: "p2", kind: "basic", label: "x", secret_enc: "hunter2" });
  assert.equal(bad.status, 400);
  const good = await put("/api/credential/c1", { party_id: "p2", kind: "basic", label: "x", secret_enc: CIPHER });
  assert.equal(good.status, 200);
});

test("enum violations and unknown tables are rejected", async () => {
  assert.equal((await put("/api/party/p3", { kind: "alien", name: "x" })).status, 400);
  assert.equal((await put("/api/nope/x1", {})).status, 404);
});

test("deleting a party cascades to children", async () => {
  await put("/api/contact/k1", { party_id: "p2", side: "party", full_name: "Jo" });
  await fetch(srv.url + "/api/party/p2", { method: "DELETE", headers: H });
  const all = await (await fetch(srv.url + "/api/all")).json();
  assert.equal(all.contact.length, 0);
  assert.equal(all.credential.length, 0);
});

test("guard: missing header, foreign origin, bad host", async () => {
  assert.equal((await put("/api/party/p9", { kind: "client", name: "x" }, { "content-type": "application/json" })).status, 403);
  assert.equal((await put("/api/party/p9", { kind: "client", name: "x" }, { ...H, origin: "https://evil.example" })).status, 403);
  // fetch() cannot override Host, so use a raw request (DNS-rebinding simulation).
  const status = await new Promise((ok, fail) => {
    http.get({ host: "127.0.0.1", port: srv.port, path: "/api/all", headers: { host: "evil.example" } }, (res) => { res.resume(); ok(res.statusCode); }).on("error", fail);
  });
  assert.equal(status, 403);
});

test("static files served, traversal blocked", async () => {
  assert.equal((await fetch(srv.url + "/")).status, 200);
  assert.equal((await fetch(srv.url + "/..%2fserver%2fdb.js")).status, 404);
});

test("quick links: tags array, http(s) only, usage counter, cleanup on delete", async () => {
  assert.equal((await put("/api/quick_link/l1", { title: "x", url: "javascript:alert(1)" })).status, 400);
  assert.equal((await put("/api/quick_link/l1", { title: "Grafana", url: "https://grafana.example.test", group_name: "DevOps", note: "Logs and dashboards", tags: ["vpn"] })).status, 200);
  for (let i = 0; i < 2; i++) assert.equal((await fetch(srv.url + "/api/usage/link/l1", { method: "POST", headers: H })).status, 200);
  assert.equal((await fetch(srv.url + "/api/usage/bogus/l1", { method: "POST", headers: H })).status, 404);
  let all = await (await fetch(srv.url + "/api/all")).json();
  assert.deepEqual(all.quick_link[0].tags, ["vpn"]);
  assert.equal(all.quick_link[0].note, "Logs and dashboards");
  assert.equal(all.usage.find((u) => u.ref_id === "l1").count, 2);
  await fetch(srv.url + "/api/quick_link/l1", { method: "DELETE", headers: H });
  all = await (await fetch(srv.url + "/api/all")).json();
  assert.equal(all.usage.some((u) => u.ref_id === "l1"), false);
});

test("plan_url: http(s) only, saved in meta, empty clears", async () => {
  assert.equal((await put("/api/meta/plan_url", { value: "javascript:alert(1)" })).status, 400);
  assert.equal((await put("/api/meta/plan_url", { value: "https://www.notion.so/Report-abc123" })).status, 200);
  assert.equal((await (await fetch(srv.url + "/api/all")).json()).meta.plan_url, "https://www.notion.so/Report-abc123");
  assert.equal((await put("/api/meta/plan_url", { value: "" })).status, 200);
  assert.equal("plan_url" in (await (await fetch(srv.url + "/api/all")).json()).meta, false);
});

test("vault meta validated", async () => {
  assert.equal((await put("/api/meta/vault", { value: "junk" })).status, 400);
  const ok = JSON.stringify({ v: 1, iter: 1000, salt: "AAAA", check: CIPHER });
  assert.equal((await put("/api/meta/vault", { value: ok })).status, 200);
});

test("vault_item: account + db, ciphertext only, usage type 'item'", async () => {
  assert.equal((await put("/api/vault_item/v1", { kind: "db", label: "Dev DB", env: "dev", engine: "postgres", host: "db.example.test", port: "5432", secret_enc: "plain" })).status, 400);
  assert.equal((await put("/api/vault_item/v1", { kind: "db", label: "Dev DB", env: "dev", engine: "postgres", host: "db.example.test", port: "5432", secret_enc: CIPHER })).status, 200);
  assert.equal((await put("/api/vault_item/v2", { kind: "nope", label: "x" })).status, 400);
  assert.equal((await fetch(srv.url + "/api/usage/item/v1", { method: "POST", headers: H })).status, 200);
  const all = await (await fetch(srv.url + "/api/all")).json();
  assert.equal(all.vault_item[0].host, "db.example.test");
  await fetch(srv.url + "/api/vault_item/v1", { method: "DELETE", headers: H });
  assert.equal((await (await fetch(srv.url + "/api/all")).json()).usage.some((u) => u.ref_type === "item"), false);
});

test("a portal's saved login: the password must be ciphertext, a plain one is refused", async () => {
  const link = { title: "Jira", url: "https://jira.example.test", username: "me" };
  assert.equal((await put("/api/quick_link/q1", { ...link, secret_enc: "hunter2" })).status, 400);
  assert.equal((await put("/api/quick_link/q1", { ...link, secret_enc: CIPHER })).status, 200);
  const all = await (await fetch(srv.url + "/api/all")).json();
  assert.equal(all.quick_link.find((l) => l.id === "q1").username, "me");
});
