// Platform → tenant mapping: default status names, never-delete rule, tenant_map round trip, status-name helpers, routes.
import { test } from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { openDb } from "../server/db.js";
import { route, HttpError } from "../server/api.js";
import { DEFAULT_ENUMS } from "../server/migrateTenants.js";
import { SYNC_TABLES } from "../server/schema.js";
import { parseRoute, subTab } from "../public/js/core/route.js";
import { optionName, optionsOf, selectableOptions, stageName, tenantOption, baseOf } from "../public/js/core/enumOptions.js";

test("a new database gets the default status names once, for both sets", () => {
  const db = openDb(":memory:");
  const all = route(db, "GET", "/api/all");
  assert.deepEqual(all.enum_option.map((o) => o.id).sort(), DEFAULT_ENUMS.map((o) => o.id).sort());
  assert.equal(optionsOf(all.enum_option, "stage").length, 4);
  assert.equal(optionsOf(all.enum_option, "tenant_stage").length, 4);
  assert.ok(SYNC_TABLES.indexOf("enum_option") < SYNC_TABLES.indexOf("tenant_map"), "statuses sync before the mappings that point at them");
  db.close();
});

test("status names are renamed, never deleted; tenant statuses may share a name", () => {
  const db = openDb(":memory:");
  route(db, "PUT", "/api/enum_option/st-building", { domain: "stage", base: "building", name_en: "In development", name_zh: "研发中", enabled: 1, sort: 20 });
  route(db, "PUT", "/api/enum_option/ts-a", { domain: "tenant_stage", base: "building", name_zh: "谈判中", name_en: "Negotiating", enabled: 1, sort: 5 });
  route(db, "PUT", "/api/enum_option/ts-b", { domain: "tenant_stage", base: "building", name_zh: "谈判中", name_en: "Negotiating", enabled: 1, sort: 6 });
  assert.throws(() => route(db, "DELETE", "/api/enum_option/ts-a"), (e) => e instanceof HttpError && e.status === 405);
  assert.throws(() => route(db, "PUT", "/api/enum_option/bad", { domain: "nope", base: "live", name_zh: "x", name_en: "x" }), /Rejected by database/);
  const rows = route(db, "GET", "/api/all").enum_option;
  assert.equal(stageName(rows, "building", "en", "Building"), "In development");
  assert.equal(stageName(rows, "building", "zh", "开发中"), "研发中");
  assert.equal(rows.filter((o) => o.name_en === "Negotiating").length, 2);
  db.close();
});

test("tenant_map round trip; deleting the platform removes its mappings; deleting a status keeps the mapping", () => {
  const db = openDb(":memory:");
  route(db, "PUT", "/api/party/plat", { kind: "vendor", name: "ServiceChannel", platform_type: "multi", direct_map: 0 });
  route(db, "PUT", "/api/tenant_map/m1", { party_id: "plat", src_name: "Walgreens", src_id: "SC-1", contact_name: "Dana", contact_email: "dana@example.test", lessen_code: "WAG/1302", lessen_id: "42", stage_id: "ts-building" });
  const all = route(db, "GET", "/api/all");
  assert.equal(all.party[0].direct_map, 0);
  assert.equal(all.tenant_map[0].lessen_code, "WAG/1302");
  assert.equal(tenantOption(all.enum_option, all.tenant_map[0].stage_id).base, "building");
  db.exec("DELETE FROM enum_option WHERE id = 'ts-building'");   // never done by the app, but the mapping must survive it
  assert.equal(route(db, "GET", "/api/all").tenant_map[0].stage_id, null);
  route(db, "DELETE", "/api/party/plat");
  assert.equal(route(db, "GET", "/api/all").tenant_map.length, 0);
  db.close();
});

test("an old database gains party.direct_map and the default names, and a second start changes nothing", () => {
  const dir = mkdtempSync(join(tmpdir(), "wd-tenants-")), file = join(dir, "old.db");
  const old = new DatabaseSync(file);
  old.exec(`CREATE TABLE party (id TEXT PRIMARY KEY, kind TEXT NOT NULL, name TEXT NOT NULL, stage TEXT NOT NULL DEFAULT 'initiated', platform_type TEXT, status TEXT NOT NULL DEFAULT 'activated', integration_types TEXT NOT NULL DEFAULT '[]', created_at TEXT NOT NULL DEFAULT (datetime('now')), updated_at TEXT NOT NULL DEFAULT (datetime('now')));
    INSERT INTO party (id, kind, name) VALUES ('a','client','Acme');`);
  old.close();
  for (let run = 0; run < 2; run++) {
    const db = openDb(file), all = route(db, "GET", "/api/all");
    assert.equal(all.party[0].direct_map, null);
    assert.equal(all.enum_option.length, DEFAULT_ENUMS.length);
    db.close();
  }
  rmSync(dir, { recursive: true, force: true });
});

test("helpers: names per language, selectable options, base stage fallback; route for the names page", () => {
  const o = { id: "x", domain: "tenant_stage", base: "live", name_zh: "", name_en: "Done", enabled: 0 };
  assert.equal(optionName(o, "zh"), "Done");
  assert.equal(selectableOptions([o], "tenant_stage").length, 0);
  assert.equal(selectableOptions([o], "tenant_stage", "x").length, 1);
  assert.equal(baseOf(o), "live");
  assert.equal(baseOf(null), "initiated");
  assert.deepEqual(parseRoute("#/int/settings/names"), { name: "enum-names", section: "integrations" });
  assert.equal(subTab(parseRoute("#/int/settings/names")), "settings");
  assert.equal(parseRoute("#/int/settings").name, "settings");
});

import { stepProblems, partyRow, mapRow, mapChanges, showMapping, isDirect, blankMap, snapshot } from "../public/js/core/wizardLogic.js";

test("wizard rules: a directly mapped platform needs exactly one mapping with a source tenant ID", () => {
  const plat = { platform_type: "multi", direct_map: 1 };
  assert.deepEqual(stepProblems(plat, []).map((p) => p.key), ["wiz.errNeedMap"]);
  assert.deepEqual(stepProblems(plat, [{ id: "a", src_id: "X" }, { id: "b", src_id: "Y" }]).map((p) => p.key), ["wiz.errOneMap"]);
  assert.deepEqual(stepProblems(plat, [{ id: "a", src_id: "  " }]).map((p) => p.key), ["wiz.errSrcId"]);
  assert.deepEqual(stepProblems(plat, [{ id: "a", src_id: "X" }]), []);
  assert.deepEqual(stepProblems({ platform_type: "multi", direct_map: 0 }, [{ id: "a" }, { id: "b" }]), [], "not direct: any number, ID optional");
  assert.deepEqual(stepProblems({ platform_type: null, direct_map: 1 }, []), [], "no platform type: nothing to map");
});

test("wizard rows: checkbox becomes 1 / 0 / null, only known columns are sent, removed mappings are listed", () => {
  assert.equal(partyRow({ name: "A", platform_type: "multi", direct_map: 1, junk: 1 }).direct_map, 1);
  assert.equal(partyRow({ name: "A", platform_type: "multi", direct_map: 0 }).direct_map, 0);
  assert.equal(partyRow({ name: "A", platform_type: null, direct_map: 1 }).direct_map, null);
  assert.equal("junk" in partyRow({ name: "A", junk: 1 }), false);
  assert.deepEqual(mapRow({ id: "m", src_id: "", lessen_code: "W" }, "p"), { party_id: "p", src_name: null, src_id: null, contact_name: null, contact_email: null, contact_phone: null, lessen_name: null, lessen_code: "W", lessen_id: null, stage_id: null, notes: null });
  const a = blankMap("a"), b = blankMap("b");
  assert.deepEqual(mapChanges([a, b], [b]).remove, ["a"]);
  assert.equal(showMapping({ platform_type: null }, []), false);
  assert.equal(showMapping({ platform_type: null }, [a]), true);
  assert.equal(isDirect({ direct_map: "1" }), true);
  assert.notEqual(snapshot({ n: 1 }, [a]), snapshot({ n: 1 }, [{ ...a, src_id: "x" }]));
});
