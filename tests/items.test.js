// Step items (stakeholders, docs, links …) and the Links tab filters.
import { test } from "node:test";
import assert from "node:assert/strict";
import { openDb } from "../server/db.js";
import { route } from "../server/api.js";
import { SYNC_TABLES } from "../server/schema.js";
import { KINDS, itemsOf, itemsOfStep, countKinds, filterLinkItems } from "../public/js/core/items.js";

const items = [
  { id: "1", integration_id: "i1", step: "design", kind: "doc", title: "Design doc", url: "https://c.example/d", link_type: "confluence", created_at: "2026-01-01 10:00:00" },
  { id: "2", integration_id: "i1", step: "build", kind: "link", title: "Repo", url: "https://g.example/r", link_type: "repo", created_at: "2026-03-01 10:00:00" },
  { id: "3", integration_id: "i1", step: null, kind: "link", title: "PROJ-12", url: "https://j.example/PROJ-12", link_type: "jira", created_at: "2026-02-01 10:00:00" },
  { id: "4", integration_id: "i1", step: "design", kind: "meeting", title: "Kickoff", body: "agreed on scope", created_at: "2026-02-01 10:00:00" },
  { id: "5", integration_id: "i2", step: "build", kind: "stakeholder", title: "Dana", created_at: "2026-02-01 10:00:00" },
];
const ids = (v) => filterLinkItems(items, v).map((i) => i.id).join("");

test("itemsOf / itemsOfStep / countKinds", () => {
  const data = { integration_item: items };
  assert.equal(itemsOf(data, "i1").length, 4);
  assert.deepEqual(itemsOfStep(itemsOf(data, "i1"), "design").map((i) => i.id), ["1", "4"]);
  assert.deepEqual(countKinds(itemsOf(data, "i1")), { doc: 1, link: 2, meeting: 1 });
  assert.equal(KINDS.length, 6);
});

test("Links tab: only docs and links; filter by step, type, search; sort", () => {
  assert.equal(ids({ sort: "new" }), "231");                      // meeting and stakeholder are not links
  assert.equal(ids({ sort: "old" }), "132");
  assert.equal(ids({ sort: "name" }), "132");                     // Design doc < PROJ-12 < Repo
  assert.equal(ids({ step: "design", sort: "new" }), "1");
  assert.equal(ids({ step: "none", sort: "new" }), "3");          // not tied to a step
  assert.equal(ids({ type: "repo", sort: "new" }), "2");
  assert.equal(ids({ q: "proj", sort: "new" }), "3");
  assert.equal(ids({ q: "c.example", sort: "new" }), "1");        // address is searched too
});

test("database: items belong to an integration, kinds and URLs are checked, cascade on delete", () => {
  const db = openDb(":memory:");
  route(db, "PUT", "/api/party/p1", { kind: "client", name: "Acme" });
  route(db, "PUT", "/api/integration/i1", { party_id: "p1", name: "Acme" });
  const put = (id, b) => route(db, "PUT", `/api/integration_item/${id}`, { integration_id: "i1", ...b });
  put("a", { kind: "doc", title: "Spec", url: "https://c.example/s", link_type: "confluence", step: "design" });
  put("b", { kind: "stakeholder", title: "Dana", role: "PM", email: "d@example.test" });
  assert.throws(() => put("c", { kind: "doc", title: "Bad", url: "javascript:alert(1)" }), /http/);
  assert.throws(() => put("d", { kind: "nope", title: "x" }), /Rejected/);
  assert.throws(() => put("e", { kind: "link", title: "x", link_type: "nope" }), /Rejected/);
  assert.throws(() => put("f", { kind: "link", title: "x", step: "nope" }), /Rejected/);
  assert.equal(route(db, "GET", "/api/all").integration_item.length, 2);
  assert.ok(SYNC_TABLES.indexOf("integration_step") < SYNC_TABLES.indexOf("integration_item") || SYNC_TABLES.indexOf("integration") < SYNC_TABLES.indexOf("integration_item"));
  route(db, "DELETE", "/api/integration/i1");
  assert.equal(route(db, "GET", "/api/all").integration_item.length, 0);
  db.close();
});
