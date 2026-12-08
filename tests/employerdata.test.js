import { test } from "node:test";
import assert from "node:assert/strict";
import { eraseOrder, exportText } from "../public/js/core/employerData.js";
import { overlayMeta, currentOf } from "../public/js/core/workspace.js";

const slice = {
  party: [{ id: "p1" }], contact: [{ id: "c1" }], integration: [{ id: "i1" }], integration_step: [{ id: "s1" }],
  link_group: [{ id: "g", parent_id: null }, { id: "g2", parent_id: "g" }], quick_link: [{ id: "l1" }], vault_item: [{ id: "v1", secret_enc: "ciphertext" }],
};

test("erase order: children before their parents, sub-groups before their group, the employer row is never listed", () => {
  const order = eraseOrder(slice).map(([, id]) => id);
  const at = (id) => order.indexOf(id);
  assert.ok(at("s1") < at("i1") && at("i1") < at("p1") && at("c1") < at("p1"));
  assert.ok(at("l1") < at("g") && at("g2") < at("g"));
  assert.ok(at("v1") >= 0, "personal accounts are erased with the employer");
  assert.equal(eraseOrder({ workspace: [{ id: "w" }] }).length, 0);
});

test("export holds the employer's rows with secrets still as ciphertext", () => {
  const out = JSON.parse(exportText({ id: "w", name: "Acme" }, slice));
  assert.equal(out.employer.name, "Acme");
  assert.equal(out.tables.vault_item[0].secret_enc, "ciphertext");
  assert.deepEqual(out.tables.party, [{ id: "p1" }]);
  assert.equal("workspace" in out.tables, false);
});

test("the report link and Jira base come from the current employer", () => {
  const d = { current: "b", meta: { plan_url: "stale" }, workspace: [{ id: "a", plan_url: "https://a.example.test" }, { id: "b", jira_base: "https://j.example.test/" }] };
  overlayMeta(d);
  assert.deepEqual(d.meta, { jira_base: "https://j.example.test/" });
  d.current = "a"; overlayMeta(d);
  assert.deepEqual(d.meta, { plan_url: "https://a.example.test" });
  assert.equal(currentOf({ workspace: [], current: "" }), null);
});
