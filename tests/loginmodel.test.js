import { test } from "node:test";
import assert from "node:assert/strict";
import { SHAPE, METHODS, methodOf, mfaOf, methodsShowing, idpValues, idpToStore, idpChoices, mainSecret } from "../public/js/core/loginModel.js";
import { CRED_SHAPE } from "../public/js/core/credModel.js";
import { CRED_KINDS_SQL, LOGIN_METHODS_SQL } from "../server/schema.js";

test("methodOf: saved method wins; legacy rows read as password; an empty row as none", () => {
  assert.equal(methodOf({ login_method: "sso" }), "sso");
  assert.equal(methodOf({ username: "me" }), "password");
  assert.equal(methodOf({ secret_enc: "v1.x" }), "password");
  assert.equal(methodOf({}), "none");
  assert.deepEqual(mfaOf({ mfa: ["totp", "bogus", "sms"] }), ["totp", "sms"]);
  assert.deepEqual(mfaOf({}), []);
});

test("methodsShowing: which methods ask for a field", () => {
  assert.deepEqual(methodsShowing(SHAPE, "username").sort(), ["email", "passkey", "password", "social", "sso", "token"]);
  assert.deepEqual(methodsShowing(SHAPE, "s_password"), ["password"]);
  assert.deepEqual(methodsShowing(SHAPE, "idp").sort(), ["social", "sso"]);
  assert.deepEqual(Object.keys(idpChoices(SHAPE)).sort(), ["social", "sso"]);
});

test("provider round trip: a custom SSO name is shown as Other + the name and stored as the name; a social choice is stored as is", () => {
  assert.deepEqual(idpValues("sso", "okta"), { login_idp: "okta", idp_other: "" });
  assert.deepEqual(idpValues("sso", "Ping Identity"), { login_idp: "other", idp_other: "Ping Identity" });
  assert.equal(idpToStore("sso", { login_idp: "other", idp_other: " Ping Identity " }), "Ping Identity");
  assert.equal(idpToStore("sso", { login_idp: "other", idp_other: "" }), "other");
  assert.equal(idpToStore("social", { login_idp: "google" }), "google");
  assert.equal(idpToStore("password", { login_idp: "google" }), null);
});

test("the SQL check lists equal the JS lists (so the form can never offer what the database refuses)", () => {
  assert.equal(LOGIN_METHODS_SQL, METHODS.map((k) => `'${k}'`).join(","));
  assert.equal(CRED_KINDS_SQL, Object.keys(CRED_SHAPE).map((k) => `'${k}'`).join(","));
});

test("mainSecret names the first secret of a method or kind", () => {
  assert.equal(mainSecret(SHAPE, "token"), "token");
  assert.equal(mainSecret(SHAPE, "sso"), "secrets");
});

import { mergeSecrets, dropMode } from "../public/js/core/loginModel.js";

test("mergeSecrets: typed values win; a changed way drops its own secrets, or everything when it has no extras", () => {
  const base = { password: "p", recovery_codes: "r1", phone: "555" };
  assert.deepEqual(mergeSecrets(base, { token: "t" }), { ...base, token: "t" });
  assert.deepEqual(mergeSecrets(base, {}, "method"), { recovery_codes: "r1", phone: "555" });
  assert.deepEqual(mergeSecrets(base, { password: "n" }, "all"), { password: "n" });
  assert.equal(dropMode(false, true), "");
  assert.equal(dropMode(true, true), "method");
  assert.equal(dropMode(true, false), "all");
});
