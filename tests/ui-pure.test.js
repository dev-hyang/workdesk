// Pure parts of the UI helpers (no DOM): filter bar markup + counting.
import { test } from "node:test";
import assert from "node:assert/strict";
import { activeCount, filterBarHtml } from "../public/js/ui/filterBar.js";
import { activeChips, chipsInnerHtml } from "../public/js/ui/filterChips.js";
import { titleIsLong, titleWidth } from "../public/js/core/titleLen.js";
import { statsHtml } from "../public/js/ui/partyStats.js";

const fields = [
  { name: "stage", label: "Stage", options: [{ v: "live", l: "Live" }, { v: "building", l: "Building" }] },
  { name: "env", label: "Env <b>", options: [{ v: "dev", l: "Dev" }] },
];

test("activeCount counts dropdowns that are not 'All'", () => {
  assert.equal(activeCount({ q: "x", stage: "", env: "" }, fields), 0);
  assert.equal(activeCount({ q: "", stage: "live", env: "dev" }, fields), 2);
});

test("filterBarHtml: search + button + panel; selected option, badge and escaping", () => {
  const html = filterBarHtml({ placeholder: 'Search "x"', values: { q: "a<b", stage: "live", env: "" }, fields, extra: "<i>extra</i>" });
  assert.match(html, /class="fbar"/);
  assert.match(html, /value="a&lt;b"/);                        // search text escaped
  assert.match(html, /placeholder="Search &quot;x&quot;"/);
  assert.match(html, /<option value="live" selected>/);
  assert.match(html, /fbar-count[^>]*>1</);                       // one active filter
  assert.match(html, /Env &lt;b&gt;: /);                          // label escaped in the "All" option
  assert.match(html, /<i>extra<\/i><div class="fpanel-foot">/);  // extra controls live inside the panel, before Done
  assert.match(filterBarHtml({ placeholder: "s", values: { q: "" }, fields }), /fbar-count[^>]*hidden>0</);   // badge hidden at 0
});

import { filterReleases, groupByDay, toLines } from "../public/js/ui/releasesLogic.js";

const rels = [
  { v: "2026-12-03.2", title: { en: "Me menu", zh: "我的" }, items: [{ k: "new", en: "Language switch", zh: "语言" }, { k: "fix", en: "Lock icon", zh: "锁" }] },
  { v: "2026-12-03.10", title: { en: "Lists", zh: "列表" }, items: [{ k: "better", en: "Filters", zh: "筛选" }] },
  { v: "2026-10-01.1", title: { en: "Old", zh: "旧" }, items: [{ k: "new", en: "First", zh: "第一" }] },
];
const today = new Date("2026-12-05T00:00:00Z");

test("filterReleases: type, search, range, ordering by number not text", () => {
  assert.deepEqual(filterReleases(rels, { k: "fix" }, "en", today).map((r) => r.v), ["2026-12-03.2"]);
  assert.equal(filterReleases(rels, { k: "fix" }, "en", today)[0].items.length, 1);
  assert.deepEqual(filterReleases(rels, { q: "lock" }, "en", today).map((r) => r.v), ["2026-12-03.2"]);
  assert.deepEqual(filterReleases(rels, { q: "我的" }, "zh", today)[0].items.length, 2);   // title hit keeps all bullets
  assert.deepEqual(filterReleases(rels, { range: "d7" }, "en", today).map((r) => r.v), ["2026-12-03.10", "2026-12-03.2"]);
});

test("groupByDay and toLines", () => {
  const list = filterReleases(rels, {}, "en", today);
  assert.deepEqual(groupByDay(list).map((g) => [g.day, g.releases.length]), [["2026-12-03", 2], ["2026-10-01", 1]]);
  assert.equal(toLines(list, "en").length, 4);
});

import { groupFields, isDirty } from "../public/js/core/formState.js";

test("groupFields splits on section markers; isDirty compares snapshots", () => {
  const g = groupFields([{ name: "a" }, { section: "S1" }, { name: "b" }, { name: "c" }, { section: "S2" }, { name: "d" }]);
  assert.deepEqual(g.map((x) => [x.title, x.fields.map((f) => f.name).join("")]), [["", "a"], ["S1", "bc"], ["S2", "d"]]);
  assert.equal(groupFields([{ section: "Only" }]).length, 1);
  assert.equal(isDirty({ a: "1", t: [] }, { a: "1", t: [] }), false);
  assert.equal(isDirty({ a: "1" }, { a: "2" }), true);
});

import { filterLinks, NO_GROUP, activeFilters } from "../public/js/core/linkFilter.js";

test("filterLinks: search, group, 'no group', sort by created", () => {
  const ls = [
    { id: "1", title: "Grafana", url: "https://g.example", group_name: "Log", created_at: "2026-01-01 10:00:00", tags: [], note: "Dashboards for logs" },
    { id: "2", title: "Workday", url: "https://w.example", group_name: "HR", created_at: "2026-03-01 10:00:00", tags: ["vpn"] },
    { id: "3", title: "Misc", url: "https://m.example", group_name: null, created_at: "2026-02-01 10:00:00" },
  ];
  const ids = (v) => filterLinks(ls, v).map((l) => l.id).join("");
  assert.equal(ids({ sort: "new" }), "231");
  assert.equal(ids({ sort: "old" }), "132");
  assert.equal(ids({ sort: "name" }), "132");
  assert.equal(ids({ q: "VPN", sort: "new" }), "2");
  assert.equal(ids({ q: "dashboards", sort: "new" }), "1");   // the description is searched too
  assert.equal(ids({ group: "name:Log", sort: "new" }), "1");
  assert.equal(ids({ group: NO_GROUP, sort: "new" }), "3");
  assert.equal(activeFilters({ group: "Log" }), 1);
});

test("titleIsLong: CJK counts double; long names give way to the general title on a phone", () => {
  assert.equal(titleWidth("Acme"), 4);
  assert.equal(titleWidth("阿里巴巴"), 8);
  assert.equal(titleIsLong("Acme Property Group"), true);
  assert.equal(titleIsLong("Acme Group"), false);
  assert.equal(titleIsLong("一二三四五六七八九"), false);
  assert.equal(titleIsLong("一二三四五六七八九十"), true);
  assert.equal(titleIsLong(null), false);
});

test("stats card: every tile is a button that filters (Total, Active, stages, platforms)", () => {
  const parties = [{ id: "a", stage: "live", status: "activated", platform_type: "multi" }];
  const html = statsHtml(parties, parties, { period: "all", stage: "", status: "activated", platform: "" });
  assert.equal((html.match(/<button/g) || []).length, 8);
  assert.equal((html.match(/<div class="stat"/g) || []).length, 0);
  for (const act of ["stat-reset", "stat-status", "stat-stage", "stat-platform"]) assert.ok(html.includes(`data-act="${act}"`), act);
  assert.match(html, /data-act="stat-status"[^>]*aria-pressed="true"/);
  assert.match(html, /data-act="stat-reset"[^>]*aria-pressed="false"/);
});

test("filter chips: search word + each changed dropdown, labelled and escaped; sort fields and 'All' never show", () => {
  const sorted = [...fields, { name: "sort", label: "Sort", noAll: true, options: [{ v: "new", l: "Newest" }] }];
  const chips = activeChips({ q: " a<b ", stage: "live", env: "", sort: "new" }, sorted);
  assert.deepEqual(chips.map((c) => c.k), ["q", "stage"]);
  assert.equal(chips[1].label, "Stage: Live");
  assert.equal(activeChips({ q: "", stage: "", env: "" }, fields).length, 0);
  assert.equal(chipsInnerHtml({ q: "", stage: "" }, fields), "");
  assert.match(chipsInnerHtml({ q: "a<b", stage: "" }, fields), /a&lt;b[\s\S]*data-act="fclearall"/);
  assert.match(filterBarHtml({ placeholder: "s", values: { q: "" }, fields }), /class="fchips"[^>]* hidden><\/div>/);   // no chips: row hidden
});

import { hueMap, hueAttr, hueOfLink, HUES } from "../public/js/core/groupHue.js";
import { normCap, mostUsedCap, DEFAULT_CAP } from "../public/js/core/prefs.js";

test("group tints follow the group order, sub-groups use their parent's, unknown keys have none", () => {
  const groups = [{ id: "b", name_en: "B", sort: 2 }, { id: "a", name_en: "A", sort: 1 }, { id: "a1", name_en: "A1", parent_id: "a", sort: 1 }];
  const m = hueMap(groups);
  assert.equal(m.get("a"), 1); assert.equal(m.get("b"), 2); assert.equal(m.has("a1"), false);
  assert.equal(hueAttr(m, "name:Legacy"), "");
  assert.equal(hueOfLink(m, { group_id: "a1" }, groups), ' data-hue="1"');
  const many = Array.from({ length: HUES + 2 }, (_, i) => ({ id: `g${i}`, name_en: `G${i}`, sort: i }));
  assert.equal(hueMap(many).get(`g${HUES}`), 1);   // colours repeat only after all of them are used
});

test("most-used cap: only the offered numbers, otherwise the default (no browser storage here: the default)", () => {
  assert.equal(normCap("20"), 20); assert.equal(normCap(7), DEFAULT_CAP); assert.equal(normCap(null), DEFAULT_CAP);
  assert.equal(mostUsedCap(), DEFAULT_CAP);
});
