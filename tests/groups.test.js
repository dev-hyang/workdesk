// Quick-link groups: default seeding, conversion of old free-text group names, never-delete rule, pure helpers.
import { test } from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { openDb } from "../server/db.js";
import { route } from "../server/api.js";
import { DEFAULT_GROUPS } from "../server/migrateGroups.js";
import { SYNC_TABLES } from "../server/schema.js";
import { parseRoute } from "../public/js/core/route.js";
import { groupName, selectableGroups, filterGroupOptions, groupLabelOf, groupKeyOf, countByGroup } from "../public/js/core/linkGroups.js";
import { filterLinks } from "../public/js/core/linkFilter.js";

test("a new database gets the default groups once", () => {
  const db = openDb(":memory:");
  assert.deepEqual(route(db, "GET", "/api/all").link_group.map((g) => g.id).sort(), DEFAULT_GROUPS.map((g) => g.id).sort());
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
    assert.equal(all.link_group.length, DEFAULT_GROUPS.length + 1);
    assert.equal(by.a.group_name, null);
    db.close();
  }
  rmSync(dir, { recursive: true, force: true });
});

test("groups can be disabled but never deleted", () => {
  const db = openDb(":memory:");
  route(db, "PUT", "/api/link_group/grp-hr", { name_zh: "人事", name_en: "HR", enabled: 0 });
  assert.equal(route(db, "GET", "/api/all").link_group.find((g) => g.id === "grp-hr").enabled, 0);
  assert.throws(() => route(db, "DELETE", "/api/link_group/grp-hr"), /disabled, not deleted/);
  db.close();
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
