// Web lazy loading: every route names the tables it needs, and the cloud db fetches only those (in parallel).
import { test } from "node:test";
import assert from "node:assert/strict";
import { PAGE_TABLES, tablesFor } from "../public/js/core/pageTables.js";
import { SYNC_TABLES } from "../public/js/cloud/tables.js";
import { createCloudDb } from "../public/js/cloud/db.js";

test("every page lists only real tables, and the link pages do not pull in party data", () => {
  for (const [page, tables] of Object.entries(PAGE_TABLES)) for (const t of tables) assert.ok([...SYNC_TABLES, "usage"].includes(t), `${page}: ${t}`);
  assert.deepEqual(tablesFor("links").sort(), ["link_group", "quick_link", "usage"]);
  assert.deepEqual(tablesFor("nope"), []);
});

test("fetchTables asks only for the named tables and shapes meta as a key/value object", async () => {
  const asked = [];
  const sb = { from: (name) => ({ select: async () => { asked.push(name); return { data: name === "ws_meta" ? [{ key: "plan_url", value: "x" }] : name === "ws_workspace" ? [] : [{ id: "1" }], error: null }; } }) };
  const out = await createCloudDb(sb).fetchTables(["meta", "quick_link", "vault_item"]);
  assert.deepEqual(asked.sort(), ["ws_meta", "ws_quick_link", "ws_vault_item", "ws_workspace"], "the employer list is always read, to know which employer to cut to");
  assert.deepEqual(out.meta, { plan_url: "x" });
  assert.deepEqual(out.quick_link, [{ id: "1" }], "with no employer in the cloud nothing is cut");
  assert.deepEqual(out.vault_item, [{ id: "1" }]);
  assert.equal(out.current, "");
});
