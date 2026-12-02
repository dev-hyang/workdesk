import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { startServer } from "../server/index.js";
import { searchParties } from "../public/js/core/search.js";
import { jiraHref } from "../public/js/core/jira.js";

let srv;
before(async () => { srv = await startServer({ dbPath: ":memory:", port: 0 }); });
after(() => srv.close());

const H = { "content-type": "application/json", "x-workdesk": "1" };
const put = (path, body) => fetch(srv.url + path, { method: "PUT", headers: H, body: JSON.stringify(body) });
const all = async () => (await fetch(srv.url + "/api/all")).json();

test("trace: optional http(s) links, status enum, cascade with party, internal kind", async () => {
  assert.equal((await put("/api/party/int1", { kind: "internal", name: "Admin portal" })).status, 200);
  assert.equal((await put("/api/trace/t1", { party_id: "int1", title: "Add export", repo_url: "javascript:x" })).status, 400);
  assert.equal((await put("/api/trace/t1", { party_id: "int1", title: "Add export", jira_key: "ABC-1", service: "export-svc", repo_url: "https://git.example.test/export", doc_url: null, status: "in_progress" })).status, 200);
  assert.equal((await put("/api/trace/t2", { party_id: "int1", title: "x", status: "bogus" })).status, 400);
  assert.equal((await put("/api/meta/jira_base", { value: "https://jira.example.test/browse/" })).status, 200);
  let d = await all();
  assert.equal(d.trace.length, 1);
  assert.equal(d.meta.jira_base, "https://jira.example.test/browse/");
  await fetch(srv.url + "/api/party/int1", { method: "DELETE", headers: H });
  d = await all();
  assert.equal(d.trace.length, 0);
});

test("search finds a client by Jira key, service or developer", () => {
  const d = {
    party: [{ id: "1", kind: "client", name: "Acme", status: "activated" }, { id: "2", kind: "client", name: "Zed", status: "activated" }],
    contact: [], environment: [], credential: [],
    trace: [{ party_id: "1", jira_key: "NC-4821", title: "Webhook retries", service: "webhook-service", developer: "Priya" }],
  };
  for (const q of ["nc-4821", "webhook-service", "priya"]) assert.deepEqual(searchParties(d, { q }).map((p) => p.id), ["1"], q);
});

test("jiraHref: key + base, full url, unsafe, no base", () => {
  assert.equal(jiraHref("ABC-1", "https://j.example.test/browse"), "https://j.example.test/browse/ABC-1");
  assert.equal(jiraHref("https://j.example.test/browse/ABC-1"), "https://j.example.test/browse/ABC-1");
  assert.equal(jiraHref("javascript:alert(1)", "https://j.example.test/"), "");
  assert.equal(jiraHref("ABC-1", ""), "");
});
