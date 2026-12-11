// Archived portals: out of the list, search hints, reminders and the calendar file; archive / restore bodies; strings in both languages.
import { test } from "node:test";
import assert from "node:assert/strict";
import { inUse, archivedOf, archiveBody, groupLinksInUse, isArchived } from "../public/js/core/linkArchive.js";
import { filterLinks, archivedMatches } from "../public/js/core/linkFilter.js";
import { dueItems } from "../public/js/core/reminders.js";
import { upcoming } from "../public/js/core/calendar.js";
import { enLinks } from "../public/js/i18n/en.links.js";
import { zhLinks } from "../public/js/i18n/zh.links.js";

const NOW = new Date(2026, 11, 11);
const links = [
  { id: "a", title: "Grafana", url: "https://g.example.test", group_id: "g1", created_at: "2026-01-01", expires_on: "2026-12-20" },
  { id: "b", title: "Old vendor portal", url: "https://old.example.test", group_id: "g1", created_at: "2026-01-02", archived_on: "2026-12-01", expires_on: "2026-12-20" },
  { id: "c", title: "Grafana legacy", url: "https://gl.example.test", group_id: "g2", created_at: "2026-01-03", archived_on: "2026-11-01" },
];

test("in use and archived split the list; an empty date counts as in use", () => {
  assert.deepEqual(inUse(links).map((l) => l.id), ["a"]);
  assert.deepEqual(archivedOf(links).map((l) => l.id), ["b", "c"]);
  assert.equal(isArchived({ archived_on: "" }), false);
  assert.deepEqual(inUse(undefined), []);
});

test("archive stamps today (local calendar), restore clears it, the rest of the row is kept", () => {
  assert.deepEqual(archiveBody(links[0], true, NOW), { ...links[0], archived_on: "2026-12-11" });
  assert.equal(archiveBody(links[1], false, NOW).archived_on, null);
  assert.equal(archiveBody(links[1], false, NOW).title, "Old vendor portal");
});

test("the list shows one side only; the search hint counts the archived matches", () => {
  assert.deepEqual(filterLinks(links, { q: "", group: "", sort: "old", arch: "" }).map((l) => l.id), ["a"]);
  assert.deepEqual(filterLinks(links, { q: "", group: "", sort: "old", arch: "archived" }).map((l) => l.id), ["b", "c"]);
  assert.equal(archivedMatches(links, { q: "grafana", group: "", arch: "" }), 1);
  assert.equal(archivedMatches(links, { q: "", group: "", arch: "" }), 0);   // no search: no hint
  assert.equal(archivedMatches(links, { q: "grafana", group: "", arch: "archived" }), 0);   // already looking at them
});

test("disabling a group archives only its portals in use, sub-groups included", () => {
  const more = [...links, { id: "d", title: "Sub", url: "https://s.example.test", group_id: "g1a" }];
  assert.deepEqual(groupLinksInUse(more, "g1", ["g1a"]).map((l) => l.id), ["a", "d"]);
  assert.deepEqual(groupLinksInUse(more, "g2"), []);
});

test("an archived portal never reminds: not on Today, not in the calendar file", () => {
  const data = { quick_link: links, credential: [], vault_item: [], party: [], workspace: [], current: "" };
  assert.deepEqual(dueItems(data, NOW).map((x) => x.rec.id), ["a"]);
  assert.deepEqual(upcoming(data, NOW).map((x) => x.rec.id), ["a"]);
});

test("every archive string exists in both languages", () => {
  const keys = Object.keys(enLinks).filter((k) => /archiv|restore|inUse|links\.show|backInUse/.test(k));
  assert.ok(keys.length >= 12);
  for (const k of keys) assert.ok(zhLinks[k], k);
  assert.deepEqual(Object.keys(zhLinks).sort(), Object.keys(enLinks).sort());
});
