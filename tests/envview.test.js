import { test } from "node:test";
import assert from "node:assert/strict";
import { buildSections, expiryTone, accountOf } from "../public/js/core/envView.js";

const ctx = { order: ["live", "sandbox", "dev"], envName: (k) => ({ live: "Prod", sandbox: "Stage", dev: "Dev" })[k] };
const data = {
  tenant_map: [{ id: "m1", party_id: "p", src_name: "Tenant A" }, { id: "m2", party_id: "p", src_name: "Walgreens", lessen_code: "WAG/1302" }],
  environment: [
    { id: "pd", party_id: "p", map_id: null, env: "dev", login_url: "https://dev.platform.test" }, { id: "pl", party_id: "p", map_id: null, env: "live" },
    { id: "wd", party_id: "p", map_id: "m2", env: "dev", login_url: "https://walgreens.dev.test" }],
  credential: [
    { id: "c1", party_id: "p", environment_id: "pd", label: "Platform admin", username: "admin", kind: "basic", expires_on: "2026-12-20" },
    { id: "c2", party_id: "p", map_id: "m1", environment_id: "pd", label: "Tenant A user", username: "a@x.test", kind: "basic" },
    { id: "c3", party_id: "p", map_id: "m2", environment_id: "pd", label: "Walgreens OAuth", client_id: "wag-1", kind: "oauth", updated_at: "2026-12-03" },
    { id: "c4", party_id: "p", map_id: "m2", environment_id: null, label: "Loose key", kind: "apikey", updated_at: "2026-12-04" },
    { id: "x", party_id: "other", environment_id: null, label: "Not mine", kind: "basic" }],
};
const ids = (s) => s.sections.map((x) => [x.key, x.groups.map((g) => `${g.env.id}${g.fallback ? "*" : ""}:${g.creds.map((c) => c.id)}`), x.loose.map((c) => c.id)]);

test("no filter: platform, then every tenant; a tenant uses the platform links (*) until it has its own; empty things stay listed", () => {
  const s = buildSections(data, "p", {}, ctx);
  assert.deepEqual(ids(s), [
    ["platform", ["pl:", "pd:c1"], []],
    ["m1", ["pd*:c2"], []],
    ["m2", ["wd:c3"], ["c4"]],   // c3 pointed at the platform dev; Walgreens has its own dev, so it moves there
  ]);
  assert.deepEqual([s.total, s.shown, s.filtered], [4, 4, false]);
});

test("search matches accounts, tenant names and environment links; an empty result drops the section", () => {
  assert.deepEqual(ids(buildSections(data, "p", { q: "a@x" }, ctx)), [["m1", ["pd*:c2"], []]]);
  assert.deepEqual(ids(buildSections(data, "p", { q: "walgreens" }, ctx)), [["m2", ["wd:c3"], ["c4"]]]);   // the tenant name matches: all its accounts
  assert.deepEqual(ids(buildSections(data, "p", { q: "dev.platform" }, ctx)), [["platform", ["pd:c1"], []], ["m1", ["pd*:c2"], []]]);   // a link matches: the accounts using it
  assert.deepEqual(ids(buildSections(data, "p", { q: "nothing here" }, ctx)), []);
});

test("environment and type filters; a type filter or environment filter hides accounts without an environment as needed", () => {
  assert.deepEqual(ids(buildSections(data, "p", { env: "dev" }, ctx)), [["platform", ["pd:c1"], []], ["m1", ["pd*:c2"], []], ["m2", ["wd:c3"], []]]);
  assert.deepEqual(ids(buildSections(data, "p", { kind: "oauth" }, ctx)), [["m2", ["wd:c3"], []]]);
  assert.deepEqual(ids(buildSections(data, "p", { kind: "apikey" }, ctx)), [["m2", [], ["c4"]]]);
});

test("sorting inside a group: name, soonest expiry first, most recently changed first", () => {
  const d2 = { ...data, credential: [
    { id: "a", party_id: "p", environment_id: "pd", label: "B", expires_on: "2027-01-01", updated_at: "1" },
    { id: "b", party_id: "p", environment_id: "pd", label: "A", updated_at: "3" },
    { id: "c", party_id: "p", environment_id: "pd", label: "C", expires_on: "2026-12-10", updated_at: "2" }] };
  const order = (sort) => buildSections(d2, "p", { sort }, ctx).sections[0].groups.find((g) => g.env.id === "pd").creds.map((c) => c.id).join("");
  assert.equal(order("name"), "bac");
  assert.equal(order("expires"), "cab");
  assert.equal(order("updated"), "bca");
});

test("expiry tone and the account column", () => {
  assert.equal(expiryTone("2026-12-01", "2026-12-04"), "danger");
  assert.equal(expiryTone("2026-12-20", "2026-12-04"), "warn");
  assert.equal(expiryTone("2027-03-01", "2026-12-04"), "");
  assert.equal(expiryTone(null), "");
  assert.equal(accountOf({ username: "u", client_id: "c" }), "u");
  assert.equal(accountOf({ client_id: "c" }), "c");
  assert.equal(accountOf({}), "");
});
