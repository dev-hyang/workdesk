import { test } from "node:test";
import assert from "node:assert/strict";
import { linkTreeItems } from "../public/js/core/sideTree.js";

const g = (id, name, o = {}) => ({ id, name_en: name, name_zh: name, enabled: 1, sort: 0, ...o });
const groups = [g("a", "Dev"), g("b", "Env", { parent_id: "a" }), g("c", "Docs")];
const links = [{ group_id: "a" }, { group_id: "b" }, { group_id: "b" }, { group_id: "c" }, {}];

test("side tree: top-level counts include sub-groups, sub-groups are marked, ungrouped links go to Other", () => {
  const items = linkTreeItems(groups, links, "en", "Other");
  assert.deepEqual(items.map((i) => [i.v, i.count, i.sub]), [["a", 3, false], ["b", 2, true], ["c", 1, false], ["__none", 1, false]]);
  assert.equal(items.at(-1).label, "Other");
});

test("side tree: no ungrouped links means no Other entry", () => {
  assert.equal(linkTreeItems(groups, links.slice(0, 4), "en", "Other").some((i) => i.v === "__none"), false);
});
