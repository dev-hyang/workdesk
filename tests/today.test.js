import { test } from "node:test";
import assert from "node:assert/strict";
import { frecency, topUsed, bumpLocal } from "../public/js/core/rank.js";
import { parseLinks } from "../public/js/core/linkImport.js";
import { searchParties } from "../public/js/core/search.js";

const NOW = Date.parse("2026-12-02T00:00:00Z");
const ago = (days) => new Date(NOW - days * 86_400_000).toISOString();

test("frecency halves every 30 days and ignores unused", () => {
  assert.equal(frecency(null, NOW), 0);
  assert.ok(Math.abs(frecency({ count: 8, last_at: ago(30) }, NOW) - 4) < 1e-9);
});

test("recent beats merely frequent; unused items are excluded", () => {
  const items = [{ id: "old" }, { id: "new" }, { id: "never" }];
  const usage = [
    { ref_type: "link", ref_id: "old", count: 20, last_at: ago(180) },
    { ref_type: "link", ref_id: "new", count: 4, last_at: ago(1) },
  ];
  assert.deepEqual(topUsed(items, "link", usage, 6, NOW).map((x) => x.id), ["new", "old"]);
});

test("bumpLocal increments or creates", () => {
  const rows = [];
  bumpLocal(rows, "link", "a"); bumpLocal(rows, "link", "a");
  assert.equal(rows[0].count, 2);
});

test("search ties are broken by usage", () => {
  const data = {
    party: [{ id: "1", kind: "client", name: "Acme East", status: "activated" }, { id: "2", kind: "client", name: "Acme West", status: "activated" }],
    contact: [], environment: [], credential: [],
    usage: [{ ref_type: "party", ref_id: "2", count: 5, last_at: new Date().toISOString() }],
  };
  assert.deepEqual(searchParties(data, { q: "acme" }).map((p) => p.id), ["2", "1"]);
});

test("parseLinks: fields, tags, comments, errors", () => {
  const { items, errors } = parseLinks("# my links\nGrafana | https://grafana.example.test | DevOps | vpn\nJira|https://jira.example.test\nbad line\nNoUrl | notaurl\n");
  assert.equal(items.length, 2);
  assert.deepEqual(items[0], { title: "Grafana", url: "https://grafana.example.test", group_name: "DevOps", tags: ["vpn"] });
  assert.deepEqual(items[1].tags, []);
  assert.deepEqual(errors, [4, 5]);
});
