// The passphrase hint: plain text the owner writes, never allowed to contain the passphrase, saved through the settings API.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { startServer } from "../server/index.js";
import { hintProblem, cleanHint, HINT_MAX } from "../public/js/core/vaultHint.js";

const H = { "content-type": "application/json", "x-workdesk": "1" };
let srv;
before(async () => { srv = await startServer({ dbPath: ":memory:", port: 0 }); });
after(() => srv.close());
const put = (value) => fetch(srv.url + "/api/meta/vault_hint", { method: "PUT", headers: H, body: JSON.stringify({ value }) });
const hintNow = async () => (await (await fetch(srv.url + "/api/all", { headers: H })).json()).meta.vault_hint;

test("hint check: empty is fine, too long and one that contains the passphrase are refused", () => {
  assert.equal(hintProblem("", "correct horse battery"), null);
  assert.equal(hintProblem("the pet we had in 2015", "correct horse battery"), null);
  assert.equal(hintProblem("x".repeat(HINT_MAX + 1), "pw"), "vault.hintLong");
  assert.equal(hintProblem("it is Correct Horse Battery!", "correct horse battery"), "vault.hintHasPass");
  assert.equal(hintProblem("correct  horse battery", "Correct Horse Battery"), "vault.hintHasPass", "spacing and case do not hide it");
  assert.equal(cleanHint("  my first dog  "), "my first dog");
});

test("hint API: saved as plain text, trimmed, cleared by an empty value, too long refused", async () => {
  assert.equal(await hintNow(), undefined);
  assert.equal((await put("  my first dog  ")).status, 200);
  assert.equal(await hintNow(), "my first dog");
  assert.equal((await put("x".repeat(121))).status, 400);
  assert.equal(await hintNow(), "my first dog");
  assert.equal((await put("")).status, 200);
  assert.equal(await hintNow(), undefined);
});
