// Platform view / Client view: the same tenant mappings read two ways.
import { test } from "node:test";
import assert from "node:assert/strict";
import { clientEntries, mapsOf } from "../public/js/core/tenantView.js";

const parties = [{ id: "p1", name: "OfficeTrax", platform_type: "multi" }, { id: "p2", name: "Solo Co" }, { id: "p3", name: "Walgreens", platform_type: "single" }];
const data = { tenant_map: [
  { id: "m1", party_id: "p1", src_name: "Tenant A", lessen_name: "Acme Retail", lessen_code: "C-1" },
  { id: "m2", party_id: "p1", src_name: "Tenant B", lessen_name: "Beta Foods", src_id: "B-77" },
  { id: "m3", party_id: "p3", src_name: "WAG", lessen_name: "Walgreens US" },
] };

test("mapsOf returns the tenants of one party", () => {
  assert.deepEqual(mapsOf(data, "p1").map((m) => m.id), ["m1", "m2"]);
  assert.deepEqual(mapsOf({}, "p1"), []);
});

test("client view: one entry per tenant, parties without tenants stay as themselves", () => {
  const e = clientEntries(data, parties, null);
  assert.deepEqual(e.map((x) => x.map?.id ?? `party:${x.party.id}`), ["m1", "m2", "party:p2", "m3"]);
});

test("client view with a text query: tenant text matches, or the whole party matches", () => {
  assert.deepEqual(clientEntries(data, parties, new Set(), "b-77").map((x) => x.map.id), ["m2"]);       // only that tenant
  assert.deepEqual(clientEntries(data, parties, new Set(["p1"]), "officetrax").map((x) => x.map.id), ["m1", "m2"]);   // party matched: all its tenants
  assert.deepEqual(clientEntries(data, parties, new Set(), "nothing"), []);
  assert.deepEqual(clientEntries(data, parties, new Set(["p2"]), "solo").map((x) => x.party.id), ["p2"]);
});
