// Web mode: a save updates memory from the row the database returned (no re-read); only a cascading delete re-reads tables.
import { test, before } from "node:test";
import assert from "node:assert/strict";

let P;
before(async () => { globalThis.location = { hostname: "someone.github.io" }; P = await import("../public/js/core/pendingWrites.js?pending"); });

const mem = () => ({ quick_link: [{ id: "a", title: "old" }], party: [{ id: "p1" }], contact: [{ id: "c1", party_id: "p1" }], meta: { plan_url: "x" } });

test("save replaces or adds the row in memory, and only for tables that are loaded", () => {
  const data = mem(), loaded = new Set(["quick_link", "party"]);
  P.noteSave("quick_link", { id: "a", title: "new" });
  P.noteSave("quick_link", { id: "b", title: "added" });
  P.noteSave("contact", { id: "c2" });   // contact is not loaded: ignored, it will be read fresh when a page needs it
  assert.deepEqual(P.applyPending(data, loaded), []);
  assert.deepEqual(data.quick_link.map((r) => r.title), ["new", "added"]);
  assert.equal(data.contact.length, 1);
});

test("a delete removes the row; deleting a party asks to re-read the loaded child tables only", () => {
  const data = mem(), loaded = new Set(["party", "contact"]);
  P.noteDelete("party", "p1");
  assert.deepEqual(P.applyPending(data, loaded), ["contact"]);
  assert.equal(data.party.length, 0);
  assert.deepEqual(P.applyPending(data, loaded), [], "the queue is empty afterwards");
});

test("meta writes set or clear the key; a save with no returned row asks for a re-read of that table", () => {
  const data = mem(), loaded = new Set(["quick_link"]);
  P.noteMeta("plan_url", "");
  P.noteMeta("jira_base", "https://jira.example.test/");
  P.noteSave("quick_link", null);
  assert.deepEqual(P.applyPending(data, loaded), ["quick_link"]);
  assert.deepEqual(data.meta, { jira_base: "https://jira.example.test/" });
});
