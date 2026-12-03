// Quick-link groups: default seeding, conversion of old free-text group names, delete-only-when-unused rule, pure helpers.
import { test } from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { openDb } from "../server/db.js";
import { route } from "../server/api.js";
import { DEFAULT_GROUPS, DEFAULT_SUBGROUPS } from "../server/migrateGroups.js";
import { SYNC_TABLES } from "../server/schema.js";
import { parseRoute } from "../public/js/core/route.js";
import { groupName, selectableGroups, filterGroupOptions, groupLabelOf, groupKeyOf, countByGroup, groupLabel, orderedGroups, sectionsOf, groupParentIdOf, groupDeletable } from "../public/js/core/linkGroups.js";
import { filterLinks } from "../public/js/core/linkFilter.js";

test("a new database gets the default groups once", () => {
  const db = openDb(":memory:");
  assert.deepEqual(route(db, "GET", "/api/all").link_group.map((g) => g.id).sort(), [...DEFAULT_GROUPS, ...DEFAULT_SUBGROUPS].map((g) => g.id).sort());
  assert.ok(SYNC_TABLES.indexOf("link_group") < SYNC_TABLES.indexOf("quick_link"), "groups sync before the links that point at them");
  db.close();
});

test("an old database: group_id is added and legacy group names become groups", () => {
  const dir = mkdtempSync(join(tmpdir(), "wd-groups-")), file = join(dir, "old.db");
  const old = new DatabaseSync(file);
  old.exec(`CREATE TABLE quick_link (id TEXT PRIMARY KEY, group_name TEXT, title TEXT NOT NULL, url TEXT NOT NULL, tags TEXT NOT NULL DEFAULT '[]', sort INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL DEFAULT (datetime('now')), updated_at TEXT NOT NULL DEFAULT (datetime('now')));
    INSERT INTO quick_link (id, group_name, title, url) VALUES ('a','devops','Grafana','https://g.example'), ('b','Team Tools','Wiki','https://w.example'), ('c',NULL,'Misc','https://m.example'), ('d','team tools','Board','https://b.example');`);
  old.close();
  for (let run = 0; run < 2; run++) {   // second start must change nothing
    const db = openDb(file), all = route(db, "GET", "/api/all"), by = Object.fromEntries(all.quick_link.map((l) => [l.id, l]));
    assert.equal(by.a.group_id, "grp-devops");           // matched an English default, case-insensitively
    assert.ok(by.b.group_id.startsWith("grp-c-") && by.b.group_id === by.d.group_id);   // same custom group for both spellings
    assert.equal(by.c.group_id, null);
    assert.equal(all.link_group.length, DEFAULT_GROUPS.length + DEFAULT_SUBGROUPS.length + 1);
    assert.equal(by.a.group_name, null);
    db.close();
  }
  rmSync(dir, { recursive: true, force: true });
});

test("groups can be disabled; one is deleted only when nothing uses it", () => {
  const db = openDb(":memory:");
  route(db, "PUT", "/api/link_group/grp-hr", { name_zh: "人事", name_en: "HR", enabled: 0 });
  assert.equal(route(db, "GET", "/api/all").link_group.find((g) => g.id === "grp-hr").enabled, 0);
  assert.throws(() => route(db, "DELETE", "/api/link_group/grp-hr"), /in use/, "it has default sub-groups");
  route(db, "PUT", "/api/link_group/own", { name_zh: "自己的", name_en: "Mine", enabled: 1 });
  route(db, "PUT", "/api/quick_link/l1", { group_id: "own", title: "A", url: "https://a.example" });
  assert.throws(() => route(db, "DELETE", "/api/link_group/own"), /in use/, "a link is in it");
  route(db, "DELETE", "/api/quick_link/l1");
  route(db, "DELETE", "/api/link_group/own");
  assert.equal(route(db, "GET", "/api/all").link_group.some((g) => g.id === "own"), false);
  assert.ok(route(db, "GET", "/api/all").tombstone.some((x) => x.tbl === "link_group" && x.id === "own"), "the delete is recorded for sync");
  db.close();
});

test("default sub-groups: seeded once under the default groups, and a deleted default stays deleted", () => {
  const file = join(mkdtempSync(join(tmpdir(), "wd-sub-")), "s.db");
  const db = openDb(file), all = route(db, "GET", "/api/all").link_group;
  assert.equal(all.filter((g) => g.parent_id).length, DEFAULT_SUBGROUPS.length);
  assert.ok(all.some((g) => g.id === "grp-devops-logs" && g.parent_id === "grp-devops"));
  assert.equal(all.some((g) => ["grp-wikis", "grp-ai"].includes(g.parent_id)), false, "Wikis and AI stay flat");
  route(db, "DELETE", "/api/link_group/grp-hr-expenses");
  db.close();
  const again = openDb(file);
  assert.equal(route(again, "GET", "/api/all").link_group.some((g) => g.id === "grp-hr-expenses"), false);
  assert.equal(route(again, "GET", "/api/all").link_group.filter((g) => g.parent_id).length, DEFAULT_SUBGROUPS.length - 1);
  again.close();
  rmSync(dirname(file), { recursive: true, force: true });
});

test("group helpers: names, selectable, filter options keep used disabled groups", () => {
  const groups = [{ id: "g1", name_zh: "运维", name_en: "DevOps", enabled: 1, sort: 10 }, { id: "g2", name_zh: "人事", name_en: "HR", enabled: 0, sort: 20 }, { id: "g3", name_zh: "", name_en: "AI", enabled: 0, sort: 30 }];
  assert.equal(groupName(groups[0], "zh"), "运维");
  assert.equal(groupName(groups[2], "zh"), "AI");   // falls back to the other language
  assert.deepEqual(selectableGroups(groups).map((g) => g.id), ["g1"]);
  assert.deepEqual(selectableGroups(groups, "g2").map((g) => g.id), ["g1", "g2"]);   // the link's current group stays pickable
  const links = [{ id: "1", group_id: "g2" }, { id: "2", group_name: "old text" }, { id: "3", group_id: "g1" }];
  assert.deepEqual(filterGroupOptions(groups, links, "en").map((o) => o.v), ["g1", "g2", "name:old text"]);   // g3 is disabled and unused: hidden
  assert.equal(groupLabelOf(links[0], groups, "en"), "HR");
  assert.equal(groupLabelOf(links[1], groups, "en"), "old text");
  assert.equal(groupKeyOf({}), "");
  assert.equal(countByGroup(links).get("g1"), 1);
  assert.deepEqual(filterLinks(links, { group: "name:old text", sort: "new" }).map((l) => l.id), ["2"]);
});

test("route: #/links/groups", () => {
  assert.deepEqual(parseRoute("#/links/groups"), { name: "link-groups", section: "links" });
});

test("sub-groups: one level, ordered under the parent, labelled with the path, filtered by the parent", () => {
  const g = [
    { id: "dev", name_zh: "开发", name_en: "Development", enabled: 1, sort: 10 },
    { id: "dev-d", name_zh: "Dev 环境", name_en: "Dev environment", parent_id: "dev", enabled: 1, sort: 20 },
    { id: "dev-s", name_zh: "Stage 环境", name_en: "Stage environment", parent_id: "dev", enabled: 1, sort: 30 },
    { id: "hr", name_zh: "人事", name_en: "HR", enabled: 1, sort: 15 },
    { id: "deep", name_zh: "x", name_en: "Too deep", parent_id: "dev-d", enabled: 1, sort: 40 },   // deeper than one level: shown as top-level
    { id: "orph", name_zh: "y", name_en: "Orphan", parent_id: "gone", enabled: 1, sort: 50 },
  ];
  assert.deepEqual(orderedGroups(g).map((x) => x.id), ["dev", "dev-d", "dev-s", "hr", "deep", "orph"]);
  assert.equal(groupLabel(g[1], g, "en"), "Development › Dev environment");
  assert.equal(groupLabel(g[4], g, "en"), "Too deep");
  const links = [{ id: "a", group_id: "dev-d" }, { id: "b", group_id: "dev" }, { id: "c", group_id: "hr" }, { id: "d", group_id: null }].map((l) => ({ ...l, title: l.id, url: "u", group_parent: groupParentIdOf(l, g) }));
  const secs = sectionsOf(links, g, "en");
  assert.deepEqual(secs.map((s) => [s.key, s.own.length, s.subs.map((x) => x.key)]), [["dev", 1, ["dev-d"]], ["hr", 1, []], ["", 1, []]]);
  assert.deepEqual(filterLinks(links, { group: "dev", sort: "name" }).map((l) => l.id), ["a", "b"]);   // the parent also shows its sub-groups' links
  assert.deepEqual(filterLinks(links, { group: "dev-d", sort: "name" }).map((l) => l.id), ["a"]);
  assert.deepEqual(filterGroupOptions(g, [], "en").map((o) => o.l).slice(0, 3), ["Development", "Development › Dev environment", "Development › Stage environment"]);
});

test("an old database gains link_group.parent_id; sub-groups save and come back", () => {
  const db = openDb(":memory:");
  route(db, "PUT", "/api/link_group/sub1", { name_zh: "Dev 环境", name_en: "Dev environment", parent_id: "grp-devops", enabled: 1, sort: 15 });
  assert.equal(route(db, "GET", "/api/all").link_group.find((x) => x.id === "sub1").parent_id, "grp-devops");
  db.close();
});

test("groupDeletable: no links and no sub-groups", () => {
  const groups = [{ id: "a" }, { id: "b", parent_id: "a" }, { id: "c" }];
  assert.equal(groupDeletable(groups[0], groups, []), false, "has a sub-group");
  assert.equal(groupDeletable(groups[1], groups, [{ group_id: "b" }]), false, "has a link");
  assert.equal(groupDeletable(groups[1], groups, [{ group_id: "c" }]), true);
  assert.equal(groupDeletable(groups[2], groups, []), true);
});