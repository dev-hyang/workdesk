// Foldable portal groups: which start folded, what the user chose wins, and "Show N more" cutting.
import { test } from "node:test";
import assert from "node:assert/strict";
import { isFolded, cutCards, linksOfSection, BIG, LIMIT } from "../public/js/core/linkFold.js";

const sec = (key, ids, subIds = []) => ({ key, own: ids.map((id) => ({ id })), subs: subIds.length ? [{ key: `${key}-s`, label: "Sub", links: subIds.map((id) => ({ id })) }] : [] });
const ctx = (over) => ({ all: false, total: BIG + 1, used: new Set(["a1"]), ...over });

test("a long list folds the groups nobody opened; a used group, a short list or a fresh import stays open", () => {
  assert.equal(isFolded(sec("g2", ["b1", "b2"]), {}, ctx()), true);
  assert.equal(isFolded(sec("g1", ["a1", "a2"]), {}, ctx()), false);
  assert.equal(isFolded(sec("g3", ["c1"], ["a1"]), {}, ctx()), false);   // a sub-group's use counts
  assert.equal(isFolded(sec("g2", ["b1"]), {}, ctx({ total: BIG })), false);
  assert.equal(isFolded(sec("g2", ["b1"]), {}, ctx({ used: new Set() })), false);
});

test("the user's own fold / open wins; searching or filtering opens everything", () => {
  assert.equal(isFolded(sec("g2", ["b1"]), { g2: 0 }, ctx()), false);
  assert.equal(isFolded(sec("g1", ["a1"]), { g1: 1 }, ctx()), true);
  assert.equal(isFolded(sec("g1", ["a1"]), { g1: 1 }, ctx({ all: true })), false);
  assert.equal(isFolded(sec("", ["x"]), { "": 1 }, ctx()), true);   // the "Other" bucket can be folded too
});

test("show at most LIMIT cards, own first then sub-groups, and count the rest", () => {
  const parts = [{ cards: [1, 2, 3, 4, 5] }, { cards: [6, 7, 8, 9], label: "Sub" }, { cards: [10, 11, 12], label: "Sub 2" }];
  const cut = cutCards(parts, LIMIT);
  assert.deepEqual(cut.parts.map((p) => p.cards), [[1, 2, 3, 4, 5], [6, 7, 8], []]);
  assert.equal(cut.hidden, 4);
  assert.equal(cutCards([{ cards: [1, 2] }]).hidden, 0);
  assert.equal(cutCards([{ cards: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] }]).hidden, 0);   // 2 over: not worth a button
  assert.deepEqual(linksOfSection(sec("g", ["a"], ["b"])).map((l) => l.id), ["a", "b"]);
});
