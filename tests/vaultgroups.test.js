import { test } from "node:test";
import assert from "node:assert/strict";
import { groupByParty, isVaultFolded } from "../public/js/core/vaultGroups.js";

const acme = { id: "p1", name: "Acme" }, contoso = { id: "p3", name: "Contoso" };
const rows = [{ cred: { id: "c1" }, party: acme }, { cred: { id: "c2" }, party: contoso }, { cred: { id: "c3" }, party: acme }];

test("credentials group by party in first-seen order, keeping their order inside", () => {
  const g = groupByParty(rows);
  assert.deepEqual(g.map((x) => x.key), ["p1", "p3"]);
  assert.deepEqual(g[0].rows.map((r) => r.cred.id), ["c1", "c3"]);
});

test("a group is folded only when the user folded it and no search / filter is on", () => {
  assert.equal(isVaultFolded("p1", { p1: 1 }, false), true);
  assert.equal(isVaultFolded("p1", { p1: 1 }, true), false);
  assert.equal(isVaultFolded("p1", { p1: 0 }, false), false);
  assert.equal(isVaultFolded("p2", {}, false), false);
});
