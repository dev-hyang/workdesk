// Platform → tenant mapping: default status names, never-delete rule, tenant_map round trip, status-name helpers, routes.
import { test } from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { openDb } from "../server/db.js";
import { route, HttpError } from "../server/api.js";
import { DEFAULT_ENUMS, EXTRA_TENANT_ENUMS } from "../server/migrateTenants.js";
import { SYNC_TABLES } from "../server/schema.js";
import { parseRoute, subTab } from "../public/js/core/route.js";
import { optionName, optionsOf, selectableOptions, stageName, tenantOption, baseOf, enumDeletable } from "../public/js/core/enumOptions.js";

test("a new database gets the default status names once, for both sets", () => {
  const db = openDb(":memory:");
  const all = route(db, "GET", "/api/all");
  assert.deepEqual(all.enum_option.map((o) => o.id).sort(), [...DEFAULT_ENUMS, ...EXTRA_TENANT_ENUMS].map((o) => o.id).sort());
  assert.equal(optionsOf(all.enum_option, "stage").length, 4);
  assert.equal(optionsOf(all.enum_option, "tenant_stage").length, 4 + EXTRA_TENANT_ENUMS.length);
  assert.deepEqual(optionsOf(all.enum_option, "tenant_stage").map((o) => o.id), ["ts-initiated", "ts-requirements", "ts-building", "ts-testing", "ts-released", "ts-live", "ts-hold", "ts-retired"], "in lifecycle order");
  assert.ok(SYNC_TABLES.indexOf("enum_option") < SYNC_TABLES.indexOf("tenant_map"), "statuses sync before the mappings that point at them");
  db.close();
});

test("status names: stages are renamed only; a tenant status is deleted when unused; tenant statuses may share a name", () => {
  const db = openDb(":memory:");
  route(db, "PUT", "/api/enum_option/st-building", { domain: "stage", base: "building", name_en: "In development", name_zh: "研发中", enabled: 1, sort: 20 });
  route(db, "PUT", "/api/enum_option/ts-a", { domain: "tenant_stage", base: "building", name_zh: "谈判中", name_en: "Negotiating", enabled: 1, sort: 5 });
  route(db, "PUT", "/api/enum_option/ts-b", { domain: "tenant_stage", base: "building", name_zh: "谈判中", name_en: "Negotiating", enabled: 1, sort: 6 });
  assert.throws(() => route(db, "DELETE", "/api/enum_option/st-building"), (e) => e instanceof HttpError && e.status === 405, "the four stages stay");
  route(db, "PUT", "/api/party/pp", { kind: "vendor", name: "P", platform_type: "multi" });
  route(db, "PUT", "/api/tenant_map/mm", { party_id: "pp", stage_id: "ts-b" });
  assert.throws(() => route(db, "DELETE", "/api/enum_option/ts-b"), (e) => e instanceof HttpError && e.status === 409, "a mapping uses it");
  route(db, "DELETE", "/api/enum_option/ts-a");   // nothing uses it
  assert.equal(route(db, "GET", "/api/all").enum_option.some((o) => o.id === "ts-a"), false);
  route(db, "PUT", "/api/enum_option/ts-a", { domain: "tenant_stage", base: "building", name_zh: "谈判中", name_en: "Negotiating", enabled: 1, sort: 5 });
  assert.throws(() => route(db, "PUT", "/api/enum_option/bad", { domain: "nope", base: "live", name_zh: "x", name_en: "x" }), /Rejected by database/);
  const rows = route(db, "GET", "/api/all").enum_option;
  assert.equal(stageName(rows, "building", "en", "Building"), "In development");
  assert.equal(stageName(rows, "building", "zh", "开发中"), "研发中");
  assert.equal(rows.filter((o) => o.name_en === "Negotiating").length, 2);
  assert.equal(enumDeletable(rows.find((o) => o.id === "ts-b"), [{ stage_id: "ts-b" }]), false);
  assert.equal(enumDeletable(rows.find((o) => o.id === "ts-a"), []), true);
  assert.equal(enumDeletable(rows.find((o) => o.id === "st-live"), []), false);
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
    assert.equal(all.enum_option.length, DEFAULT_ENUMS.length + EXTRA_TENANT_ENUMS.length);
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

import { partyRow, mapRow, mapChanges, showMapping, isDirect, blankMap, blankContact, contactsOf, tenantContactsOf, snapshot, STEP_KEYS } from "../public/js/core/wizardLogic.js";
import { toggleSection, finishSection, openAll, closeAll, allChecked } from "../public/js/core/reviewLogic.js";

test("wizard rows: the old box keeps its value, only known columns are sent, removed mappings are listed", () => {
  assert.equal(partyRow({ name: "A", platform_type: "multi", direct_map: 1, junk: 1 }).direct_map, 1);
  assert.equal(partyRow({ name: "A", platform_type: "multi", direct_map: 0 }).direct_map, 0);
  assert.equal(partyRow({ name: "A", platform_type: null, direct_map: 1 }).direct_map, null);
  assert.equal("junk" in partyRow({ name: "A", junk: 1 }), false);
  assert.deepEqual(mapRow({ id: "m", src_id: "", lessen_code: "W" }, "p"), { party_id: "p", src_name: null, src_id: null, lessen_name: null, lessen_code: "W", lessen_id: null, tenant_type: null, stage_id: null, notes: null });
  const a = blankMap("a"), b = blankMap("b");
  assert.deepEqual(mapChanges([a, b], [b]).remove, ["a"]);
  assert.equal(showMapping({ platform_type: null }, []), false);
  assert.equal(showMapping({ platform_type: null }, [a]), true);
  assert.equal(isDirect({ direct_map: "1" }), true);
  assert.notEqual(snapshot({ n: 1 }, [a]), snapshot({ n: 1 }, [{ ...a, src_id: "x" }]));
});

test("wizard has five steps; contacts are listed per side and count as a change", () => {
  assert.deepEqual(STEP_KEYS, ["basics", "details", "contacts", "mapping", "review"]);
  const p = blankContact("c1", "party"), l = blankContact("c2", "lessen");
  assert.deepEqual(contactsOf([p, l], "lessen").map((c) => c.id), ["c2"]);
  assert.notEqual(snapshot({ n: 1 }, [], [p]), snapshot({ n: 1 }, [], [{ ...p, address: "1 Main St" }]));
  assert.notEqual(snapshot({ n: 1 }, [], []), snapshot({ n: 1 }, [], [p]));
});

test("review sections: opening another folds the previous and marks it checked; open all / close all do not", () => {
  let r = { open: [0], checked: [] };
  r = toggleSection(r, 1);
  assert.deepEqual(r, { open: [1], checked: [0] });
  r = toggleSection(r, 1);                                   // closing by hand does not check
  assert.deepEqual(r, { open: [], checked: [0] });
  r = openAll(r, 4); assert.deepEqual(r.open, [0, 1, 2, 3]);
  r = toggleSection(r, 2); assert.deepEqual(r.checked, [0], "more than one was open: nothing is marked");
  r = finishSection({ open: [2], checked: [0] }, 2, 4); assert.deepEqual(r, { open: [3], checked: [0, 2] });
  r = finishSection(r, 3, 4); assert.deepEqual(r, { open: [], checked: [0, 2, 3] });
  assert.equal(allChecked({ checked: [0, 1, 2, 3] }, 4), true);
  assert.deepEqual(closeAll({ open: [1], checked: [1] }), { open: [], checked: [1] });
});

test("contacts keep an address and a note; an older database gains the columns", () => {
  const db = openDb(":memory:");
  route(db, "PUT", "/api/party/p1", { kind: "client", name: "Acme" });
  route(db, "PUT", "/api/contact/c1", { party_id: "p1", side: "party", full_name: "Dana", address: "1 Main St", notes: "prefers email" });
  const c = route(db, "GET", "/api/all").contact[0];
  assert.equal(c.address, "1 Main St"); assert.equal(c.notes, "prefers email");
  db.close();
  const dir = mkdtempSync(join(tmpdir(), "wd-contact-")), file = join(dir, "old.db");
  const old = new DatabaseSync(file);
  old.exec(`CREATE TABLE contact (id TEXT PRIMARY KEY, party_id TEXT NOT NULL, side TEXT NOT NULL, role TEXT, full_name TEXT NOT NULL, email TEXT, phone TEXT, created_at TEXT NOT NULL DEFAULT (datetime('now')), updated_at TEXT NOT NULL DEFAULT (datetime('now')));`);
  old.close();
  for (let run = 0; run < 2; run++) {
    const d = openDb(file);
    assert.ok(d.prepare("PRAGMA table_info(contact)").all().some((x) => x.name === "address"));
    d.close();
  }
  rmSync(dir, { recursive: true, force: true });
});
test("tenant contacts: kept apart from the party's own, source side first, and a change to them counts", () => {
  const a = blankContact("a", "lessen", "m1"), b = blankContact("b", "party", "m1"), c = blankContact("c", "party"), d = blankContact("d", "party", "m2");
  assert.deepEqual(tenantContactsOf([a, b, c, d], "m1").map((x) => x.id), ["b", "a"]);
  assert.deepEqual(contactsOf([a, b, c, d], "party").map((x) => x.id), ["c"], "tenant contacts are not party contacts");
  assert.notEqual(snapshot({}, [], [c]), snapshot({}, [], [{ ...c, map_id: "m1" }]));
});

test("database: a contact can belong to a mapping and goes with it; old source-tenant contacts become contact rows once", () => {
  const db = openDb(":memory:");
  route(db, "PUT", "/api/party/p1", { kind: "vendor", name: "Plat", platform_type: "multi" });
  route(db, "PUT", "/api/tenant_map/m1", { party_id: "p1", src_name: "Walgreens" });
  route(db, "PUT", "/api/contact/c1", { party_id: "p1", map_id: "m1", side: "lessen", full_name: "Sam" });
  route(db, "PUT", "/api/contact/c2", { party_id: "p1", side: "party", full_name: "Dana" });
  assert.equal(route(db, "GET", "/api/all").contact.find((c) => c.id === "c1").map_id, "m1");
  assert.ok(SYNC_TABLES.indexOf("tenant_map") < SYNC_TABLES.indexOf("contact"), "mappings sync before the contacts that point at them");
  route(db, "DELETE", "/api/tenant_map/m1");
  assert.deepEqual(route(db, "GET", "/api/all").contact.map((c) => c.id), ["c2"]);
  db.close();
  const dir = mkdtempSync(join(tmpdir(), "wd-tcontact-")), file = join(dir, "old.db");
  const old = openDb(file);
  old.exec(`INSERT INTO party (id, kind, name) VALUES ('p','vendor','Plat'); INSERT INTO tenant_map (id, party_id, src_name, contact_name, contact_email) VALUES ('m','p','W','Dana','d@example.test'), ('n','p','X',NULL,NULL);
    DELETE FROM meta WHERE key = 'tenant_contacts_moved';`);
  old.close();
  for (let run = 0; run < 2; run++) {
    const d = openDb(file), cs = route(d, "GET", "/api/all").contact;
    assert.equal(cs.length, 1); assert.deepEqual([cs[0].id, cs[0].map_id, cs[0].side, cs[0].full_name, cs[0].email], ["tc-m", "m", "party", "Dana", "d@example.test"]);
    d.close();
  }
  rmSync(dir, { recursive: true, force: true });
});
test("tenantOnboarding: the tenant's own Go live date, else the platform's live date, else nothing", async () => {
  const { tenantOnboarding } = await import("../public/js/core/tenantView.js");
  const data = { integration: [{ id: "i1", map_id: "m1" }], integration_step: [{ integration_id: "i1", step: "go_live", done_on: "2026-06-10", started_on: null }] };
  assert.deepEqual(tenantOnboarding(data, { id: "m1" }, { live_date: "2026-05-20" }), { date: "2026-06-10", fromPlatform: false });
  assert.deepEqual(tenantOnboarding(data, { id: "m2" }, { live_date: "2026-05-20" }), { date: "2026-05-20", fromPlatform: true });
  assert.equal(tenantOnboarding(data, { id: "m2" }, {}), null);
});

test("tenant_type: stored on a mapping, anything but residential / commercial is rejected", async () => {
  const { openDb } = await import("../server/db.js");
  const db = openDb(":memory:");
  route(db, "PUT", "/api/party/pt", { kind: "client", name: "P" });
  route(db, "PUT", "/api/tenant_map/tm", { party_id: "pt", tenant_type: "commercial" });
  assert.equal(db.prepare("SELECT tenant_type FROM tenant_map WHERE id = 'tm'").get().tenant_type, "commercial");
  assert.throws(() => route(db, "PUT", "/api/tenant_map/tm", { party_id: "pt", tenant_type: "industrial" }));
});
