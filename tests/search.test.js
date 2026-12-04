import { test } from "node:test";
import assert from "node:assert/strict";
import { searchParties } from "../public/js/core/search.js";

const data = {
  party: [
    { id: "1", kind: "client", name: "Acme Property Group", short_name: "ACME", code: "ACM01", external_id: "c-1001", email: "ops@acme.test", address: "12 Main St, Austin", status: "activated" },
    { id: "2", kind: "vendor", name: "Fixit Plumbing", short_name: "Fixit", code: "FXT", external_id: "v-2002", email: "hi@fixit.test", address: "9 Oak Ave", status: "suspended" },
    { id: "3", kind: "client", name: "上海物业", short_name: "沪物", code: "SH7", external_id: "c-3003", email: "", address: "", status: "activated" },
  ],
  contact: [{ party_id: "2", full_name: "Dana Lee", email: "dana@fixit.test" }],
  environment: [{ party_id: "1", env: "sandbox", login_url: "https://sandbox.acme.test/login" }],
  credential: [{ party_id: "1", label: "Portal admin", username: "admin_acme", client_id: "cid-777", secret_enc: "v1.x.y" }],
};
const ids = (f) => searchParties(data, f).map((p) => p.id);

test("empty query returns all, sorted by name", () => assert.deepEqual(ids({}), ["1", "2", "3"]));
test("matches name, short name, code, client id", () => {
  for (const q of ["acme", "ACM01", "c-1001"]) assert.deepEqual(ids({ q }), ["1"], q);
});
test("a party no longer has its own email / address: they are not searched (contacts' are)", () => {
  assert.deepEqual(ids({ q: "ops@acme" }), []);
  assert.deepEqual(ids({ q: "austin" }), []);
  assert.deepEqual(ids({ q: "dana@fixit" }), ["2"]);
});
test("matches contacts, URLs and credential metadata", () => {
  assert.deepEqual(ids({ q: "dana" }), ["2"]);
  assert.deepEqual(ids({ q: "sandbox.acme" }), ["1"]);
  assert.deepEqual(ids({ q: "cid-777" }), ["1"]);
});
test("multiple words must all match", () => {
  assert.deepEqual(ids({ q: "acme portal" }), ["1"]);
  assert.deepEqual(ids({ q: "acme plumbing" }), []);
});
test("tolerates a skipped letter on names (subsequence)", () => assert.deepEqual(ids({ q: "fxit" }), ["2"]));
test("works for Chinese", () => assert.deepEqual(ids({ q: "物业" }), ["3"]));
test("kind and status filters", () => {
  assert.deepEqual(ids({ kind: "vendor" }), ["2"]);
  assert.deepEqual(ids({ status: "activated" }), ["1", "3"]);
});
test("secret ciphertext is not searchable", () => assert.deepEqual(ids({ q: "v1.x.y" }), []));

import { searchItems } from "../public/js/core/search.js";
test("searchItems: kind filter, host/db/tenant match, usage tie-break", () => {
  const d = { usage: [{ ref_type: "item", ref_id: "2", count: 4, last_at: new Date().toISOString() }], vault_item: [
    { id: "1", kind: "account", label: "Acme admin", tenant: "Acme", username: "qa_admin", env: "sandbox" },
    { id: "2", kind: "account", label: "Acme viewer", tenant: "Acme", username: "qa_view", env: "sandbox" },
    { id: "3", kind: "db", label: "Orders DB", engine: "postgres", host: "orders.db.example.test", db_name: "orders", env: "dev" },
  ] };
  assert.deepEqual(searchItems(d, { kind: "db" }).map((x) => x.id), ["3"]);
  assert.deepEqual(searchItems(d, { q: "acme" }).map((x) => x.id), ["2", "1"]);
  assert.deepEqual(searchItems(d, { q: "orders.db" }).map((x) => x.id), ["3"]);
  assert.deepEqual(searchItems(d, { q: "postgres dev" }).map((x) => x.id), ["3"]);
});
