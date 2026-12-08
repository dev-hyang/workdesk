import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { openDb } from "../server/db.js";
import { parseRoute, subTab } from "../public/js/core/route.js";
import { integrationStats, periodOptions, inPeriod } from "../public/js/core/stats.js";
import { searchParties } from "../public/js/core/search.js";
import { searchCreds } from "../public/js/core/credSearch.js";
import { expiringCreds } from "../public/js/core/reminders.js";

const party = (o) => ({ status: "activated", stage: "initiated", platform_type: null, ...o });
const data = {
  party: [
    party({ id: "a", kind: "client", name: "Acme", stage: "live", platform_type: "single", onboarding_date: "2026-02-10" }),
    party({ id: "b", kind: "client", name: "Beta", stage: "building", platform_type: "multi", onboarding_date: "2025-11-05" }),
    party({ id: "v", kind: "vendor", name: "ServiceChannel", stage: "live", platform_type: "multi", onboarding_date: "2026-05-01", status: "deactivated" }),
  ],
  contact: [], trace: [],
  environment: [{ id: "e1", party_id: "a", env: "live" }, { id: "e2", party_id: "b", env: "dev" }],
  credential: [{ id: "c1", party_id: "a", environment_id: "e1", label: "API key", username: "svc", expires_on: "2026-12-10" }, { id: "c2", party_id: "v", environment_id: null, label: "Portal", expires_on: "2026-12-01" }],
  usage: [],
};

test("routes: main menus, integrations tabs, old links, local-only pages", () => {
  assert.deepEqual(parseRoute("", "local"), { name: "today", section: "today" });
  assert.equal(parseRoute("#/links").section, "links");
  assert.deepEqual(parseRoute("#/links/a%20b"), { name: "link", id: "a b", section: "links" });
  assert.equal(parseRoute("#/links/groups").name, "link-groups");
  assert.deepEqual(parseRoute("#/int/vendors"), { name: "list", kind: "vendor", section: "integrations" });
  assert.equal(parseRoute("#/clients").kind, "client");
  assert.equal(parseRoute("#/int/vaults/abc%20d").partyId, "abc d");
  assert.equal(parseRoute("#/accounts", "local").name, "accounts");
  assert.equal(parseRoute("#/accounts", "cloud").name, "accounts", "my accounts exist on the web too");
  assert.equal(parseRoute("#/cloud", "cloud").name, "today", "sync is a local-only page");
  assert.equal(parseRoute("#/int/nope").name, "today");
  assert.deepEqual(parseRoute("#/me/profile", "cloud"), { name: "me-profile", section: "me" });
  assert.equal(parseRoute("#/me/releases", "local").name, "me-releases");
  assert.equal(parseRoute("#/me/nope").name, "today");
  assert.equal(subTab(parseRoute("#/p/v"), data.party[2]), "vendors");
  assert.deepEqual(parseRoute("#/p/a%20b/envs"), { name: "party", id: "a b", sub: "envs", section: "integrations" });
  assert.equal(parseRoute("#/p/a").sub, "");
  assert.equal(parseRoute("#/p/a/nope").name, "today");
  assert.equal(subTab(parseRoute("#/cloud", "local")), "settings");
  assert.equal(parseRoute("#/accounts", "local").section, "vault");   // my accounts are part of the Vaults menu
  assert.equal(parseRoute("#/int/vaults").section, "vault");
  assert.equal(subTab(parseRoute("#/accounts", "local")), "");
});

test("stats: counts by stage / platform, time periods", () => {
  const s = integrationStats(data.party);
  assert.deepEqual([s.total, s.active, s.byStage.live, s.byStage.building, s.byPlatform.multi, s.byPlatform.unset], [3, 2, 2, 1, 2, 0]);
  assert.deepEqual(periodOptions(data.party), ["all", "2026", "2026-Q2", "2026-Q1", "2025", "2025-Q4"]);
  assert.deepEqual(data.party.filter((p) => inPeriod(p, "2026")).map((p) => p.id), ["a", "v"]);
  assert.deepEqual(data.party.filter((p) => inPeriod(p, "2025-Q4")).map((p) => p.id), ["b"]);
});

test("search: kind list, stage, platform, environment, period filters", () => {
  const ids = (f) => searchParties(data, f).map((p) => p.id).sort();
  assert.deepEqual(ids({ kind: ["client", "internal"] }), ["a", "b"]);
  assert.deepEqual(ids({ stage: "live" }), ["a", "v"]);
  assert.deepEqual(ids({ platform: "multi", kind: "client" }), ["b"]);
  assert.deepEqual(ids({ env: "dev" }), ["b"]);
  assert.deepEqual(ids({ period: "2026-Q1" }), ["a"]);
  assert.deepEqual(ids({ q: "service" }), ["v"]);
});

test("vault search: by client/vendor type, environment, party, text", () => {
  const ids = (f) => searchCreds(data, f).map((x) => x.cred.id);
  assert.deepEqual(ids({ kind: "vendor" }), ["c2"]);
  assert.deepEqual(ids({ kind: "client" }), ["c1"]);
  assert.deepEqual(ids({ env: "live" }), ["c1"]);
  assert.deepEqual(ids({ partyId: "v" }), ["c2"]);
  assert.deepEqual(ids({ q: "api" }), ["c1"]);
});

test("reminders: expiring within 30 days, expired first, deactivated parties ignored", () => {
  const out = expiringCreds(data, new Date(2026, 11, 3));
  assert.deepEqual(out.map((x) => [x.cred.id, x.daysLeft]), [["c1", 7]]);
  assert.deepEqual(expiringCreds({ ...data, party: data.party.map((p) => ({ ...p, status: "activated" })) }, new Date(2026, 11, 3)).map((x) => x.daysLeft), [-2, 7]);
});

test("an old database gains stage / platform_type; clients with a live date become live", () => {
  const dir = mkdtempSync(join(tmpdir(), "workdesk-"));
  const path = join(dir, "old.db");
  const old = new DatabaseSync(path);
  old.exec(`CREATE TABLE party (id TEXT PRIMARY KEY, kind TEXT NOT NULL, name TEXT NOT NULL, short_name TEXT, code TEXT, external_id TEXT, onboarding_date TEXT, live_date TEXT,
    status TEXT NOT NULL DEFAULT 'activated', integration_types TEXT NOT NULL DEFAULT '[]', address TEXT, email TEXT, notes TEXT, created_at TEXT NOT NULL DEFAULT (datetime('now')), updated_at TEXT NOT NULL DEFAULT (datetime('now')));
    INSERT INTO party (id, kind, name, live_date) VALUES ('x','client','Old live','2025-01-01'), ('y','client','Old new',NULL);`);
  old.close();
  const db = openDb(path);
  const rows = Object.fromEntries(db.prepare("SELECT id, stage, platform_type FROM party").all().map((r) => [r.id, r]));
  assert.equal(rows.x.stage, "live");
  assert.equal(rows.y.stage, "initiated");
  assert.equal(rows.y.platform_type, null);
  assert.throws(() => db.prepare("UPDATE party SET stage = 'bogus' WHERE id = 'x'").run());
  db.close();
  rmSync(dir, { recursive: true, force: true });
});
