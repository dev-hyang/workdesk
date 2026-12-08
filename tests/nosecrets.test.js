// This repository is public: nothing in it may be a key, a token, a passphrase or a connection string, and nothing may log one.
// Scans every tracked file (not the vendored bundle). The public anon key in cloud/config.js is allowed: it is public by design.
import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const ROOT = join(import.meta.dirname, "..");
let files = [];
try { files = execFileSync("git", ["ls-files"], { cwd: ROOT, encoding: "utf8" }).split("\n").filter(Boolean); } catch { /* not a git checkout */ }
const scanned = files.filter((f) => !f.startsWith("public/vendor/") && !/\.(png|jpe?g|gif|ico|woff2?)$/i.test(f));
const read = (f) => readFileSync(join(ROOT, f), "utf8");
const skip = !files.length && "not a git checkout";

const PATTERNS = [
  ["Supabase access token", /sbp_[0-9a-f]{20,}/],
  ["Supabase secret key", /sb_secret_[A-Za-z0-9_-]{10,}/],
  ["connection string with a password", /postgres(?:ql)?:\/\/[^\s"'@:/]+:[^\s"'@]+@/i],
  ["private key block", /-----BEGIN [A-Z ]*PRIVATE KEY-----/],
];

test("no key, token, password or connection string is tracked", { skip }, () => {
  for (const f of scanned) {
    const text = read(f);
    for (const [name, re] of PATTERNS) assert.ok(!re.test(text), `${name} found in ${f}`);
    for (const jwt of text.match(/eyJ[\w-]{10,}\.[\w-]{10,}\.[\w-]{10,}/g) || []) {
      const role = JSON.parse(Buffer.from(jwt.split(".")[1], "base64url").toString("utf8")).role;
      assert.equal(role, "anon", `a JWT with role "${role}" is in ${f}: only the public anon key may be committed`);
    }
  }
});

test("secret-bearing files are not tracked", { skip }, () => {
  const bad = files.filter((f) => /(^|\/)(\.env[^/]*|\.supabase-token[^/]*|[^/]*\.db(-wal|-shm)?|[^/]*\.sql)$/i.test(f) || f.startsWith("data/"));
  assert.deepEqual(bad, []);
});

test("nothing logs a passphrase, key, token or secret", { skip }, () => {
  const code = scanned.filter((f) => /^(public\/js|server)\/.*\.js$/.test(f));
  for (const f of code) {
    read(f).split("\n").forEach((line, i) => {
      if (!/console\.(log|info|debug|warn|error|trace)\(/.test(line)) return;
      assert.ok(!/pass(word|phrase)?\b|secret|token|api[_-]?key|\bkey\b|cipher/i.test(line), `${f}:${i + 1} logs something that may be a secret`);
    });
  }
});
