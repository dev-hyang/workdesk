import { test } from "node:test";
import assert from "node:assert/strict";
import { CRED_SHAPE, kindsShowing, mapLabel, credMap, NEW_ENV } from "../public/js/core/credModel.js";
import { whenAttrs } from "../public/js/ui/formWhen.js";
import { CRED_KINDS, SECRET_FIELDS } from "../public/js/ui/enums.js";
import { searchCreds } from "../public/js/core/credSearch.js";

test("every credential type is described, and every secret key is one the form knows", () => {
  assert.deepEqual(Object.keys(CRED_SHAPE).sort(), [...CRED_KINDS].sort());
  for (const s of Object.values(CRED_SHAPE).flatMap((x) => x.secret)) assert.ok(SECRET_FIELDS.includes(s), s);
});

test("each field is shown only for the types that need it; the 'other' secret is for all", () => {
  assert.deepEqual(kindsShowing("username"), ["basic", "sso", "sftp"]);
  assert.deepEqual(kindsShowing("client_id"), ["oauth"]);
  assert.deepEqual(kindsShowing("s_password"), ["basic", "sftp"]);
  assert.deepEqual(kindsShowing("s_client_secret"), ["oauth"]);
  assert.deepEqual(kindsShowing("s_api_key"), ["apikey"]);
  assert.deepEqual(kindsShowing("s_token"), ["token"]);
  assert.deepEqual(kindsShowing("s_private_key"), ["sftp", "cert"]);
  assert.deepEqual(kindsShowing("s_signing_secret"), ["webhook"]);
  assert.deepEqual(kindsShowing("s_other"), CRED_KINDS);
});

test("scope helpers: label, lookup, platform-wide = no mapping", () => {
  const data = { tenant_map: [{ id: "m1", src_name: "Walgreens", lessen_code: "WAG/1302" }, { id: "m2", src_name: "Solo" }] };
  assert.equal(mapLabel(data.tenant_map[0]), "Walgreens · WAG/1302");
  assert.equal(mapLabel(data.tenant_map[1]), "Solo");
  assert.equal(credMap(data, { map_id: "m1" }).id, "m1");
  assert.equal(credMap(data, { map_id: null }), null);
  assert.equal(credMap(data, { map_id: "gone" }), null);
});

test("showWhen becomes data attributes; no showWhen adds nothing", () => {
  assert.equal(whenAttrs({}), "");
  assert.equal(whenAttrs({ showWhen: { name: "kind", in: ["basic", "oauth"] } }), ' data-when="kind" data-in="basic,oauth"');
  assert.equal(whenAttrs({ showWhen: { name: "environment_id", in: [NEW_ENV] } }), ' data-when="environment_id" data-in="__new"');
});

test("vault search finds a credential by its tenant", () => {
  const data = { party: [{ id: "p", kind: "vendor", name: "ServiceChannel" }], environment: [],
    tenant_map: [{ id: "m1", party_id: "p", src_name: "Walgreens", lessen_code: "WAG/1302" }],
    credential: [{ id: "c1", party_id: "p", map_id: "m1", kind: "basic", label: "api user" }, { id: "c2", party_id: "p", map_id: null, kind: "basic", label: "shared" }] };
  assert.deepEqual(searchCreds(data, { q: "walgreens" }).map((x) => x.cred.id), ["c1"]);
  assert.equal(searchCreds(data, {}).length, 2);
});

test("a tenant without its own environment of a type uses the platform's; its own takes over once it exists", async () => {
  const { effectiveEnvs, resolveEnv, envsOfScope } = await import("../public/js/core/credModel.js");
  const ORDER = ["live", "sandbox", "dev"];
  const data = { environment: [
    { id: "pd", party_id: "p", map_id: null, env: "dev", login_url: "https://platform.dev" }, { id: "ps", party_id: "p", map_id: null, env: "sandbox" },
    { id: "m1d", party_id: "p", map_id: "m1", env: "dev", login_url: "https://tenant1.dev" }] };
  assert.deepEqual(envsOfScope(data, "p", null).map((e) => e.id), ["pd", "ps"]);
  assert.deepEqual(effectiveEnvs(data, "p", "m1", ORDER).map((x) => [x.env.id, x.fallback]), [["ps", true], ["m1d", false]]);
  assert.deepEqual(effectiveEnvs(data, "p", "m2", ORDER).map((x) => [x.env.id, x.fallback]), [["ps", true], ["pd", true]]);
  assert.deepEqual(effectiveEnvs(data, "p", null, ORDER).map((x) => [x.env.id, x.fallback]), [["ps", false], ["pd", false]]);   // the platform has only its own
  assert.equal(resolveEnv(data, { party_id: "p", map_id: "m1", environment_id: "pd" }).id, "m1d");   // saved against the platform dev, tenant has its own now
  assert.equal(resolveEnv(data, { party_id: "p", map_id: "m2", environment_id: "pd" }).id, "pd");
  assert.equal(resolveEnv(data, { party_id: "p", map_id: null, environment_id: "pd" }).id, "pd");
  assert.equal(resolveEnv(data, { party_id: "p", environment_id: null }), null);
});
