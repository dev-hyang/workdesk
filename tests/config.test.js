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

test("the committed config.js holds only the project URL and a public anon key", async () => {
  const { existsSync, readFileSync } = await import("node:fs");
  const file = new URL("../public/js/cloud/config.js", import.meta.url);
  if (!existsSync(file)) return;   // a clone may not have it yet
  const src = readFileSync(file, "utf8");
  assert.doesNotMatch(src, /service_role|sb_secret_|password|postgres(ql)?:\/\//i);
  const cfg = await import("../public/js/cloud/config.js");
  assert.match(cfg.SUPABASE_URL, /^https:\/\/[a-z0-9]+\.supabase\.co$/);
  const payload = JSON.parse(Buffer.from(cfg.SUPABASE_ANON_KEY.split(".")[1], "base64url").toString());
  assert.equal(payload.role, "anon");
  assert.ok(cfg.SUPABASE_URL.includes(payload.ref), "key and URL must belong to the same project");
});

test("the placeholder config keeps the cloud off", async () => {
  const cfg = await import("../public/js/cloud/config.example.js");
  assert.equal(cfg.CLOUD_CONFIGURED, false);
  assert.match(cfg.SUPABASE_URL, /YOUR-/);
});
