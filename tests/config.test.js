import { test } from "node:test";
import assert from "node:assert/strict";
import { buildConfig } from "../scripts/write-cloud-config.mjs";

const jwt = (role) => `eyJhbGciOiJIUzI1NiJ9.${Buffer.from(JSON.stringify({ role })).toString("base64url")}.sig`;
const URL_OK = "https://abcdefgh.supabase.co";

test("accepts the public anon JWT and sb_publishable keys", () => {
  assert.match(buildConfig(URL_OK, jwt("anon")), /CLOUD_CONFIGURED = true/);
  assert.match(buildConfig(URL_OK, "sb_publishable_abc123_DEF"), /SUPABASE_URL = "https:\/\/abcdefgh\.supabase\.co"/);
});

test("refuses service_role and secret keys", () => {
  assert.throws(() => buildConfig(URL_OK, jwt("service_role")), /Refusing a key with role "service_role"/);
  assert.throws(() => buildConfig(URL_OK, "sb_secret_abc123"), /Refusing a secret key/);
});

test("refuses bad URLs and junk keys", () => {
  assert.throws(() => buildConfig("http://abcdefgh.supabase.co", jwt("anon")), /SUPABASE_URL/);
  assert.throws(() => buildConfig("https://evil.example.com", jwt("anon")), /SUPABASE_URL/);
  assert.throws(() => buildConfig(URL_OK, "not-a-key"), /must be the anon JWT/);
  assert.throws(() => buildConfig(URL_OK, undefined), /must be the anon JWT/);
});

test("the placeholder config keeps the cloud off", async () => {
  const cfg = await import("../public/js/cloud/config.example.js");
  assert.equal(cfg.CLOUD_CONFIGURED, false);
  assert.match(cfg.SUPABASE_URL, /YOUR-/);
});
