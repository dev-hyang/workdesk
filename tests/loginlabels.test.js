// Every label the sign-in form and views ask for exists in both languages.
import { test } from "node:test";
import assert from "node:assert/strict";
import { enLogin } from "../public/js/i18n/en.login.js";
import { zhLogin } from "../public/js/i18n/zh.login.js";
import { en } from "../public/js/i18n/en.js";
import { enInt } from "../public/js/i18n/en.int.js";
import { METHODS, MFA_KINDS, SOCIAL_IDPS, SSO_IDPS } from "../public/js/core/loginModel.js";
import { SECRET_FIELDS, CRED_KINDS } from "../public/js/ui/enums.js";

test("login labels: same keys in zh and en, and every method / provider / secret / kind has one", () => {
  assert.deepEqual(Object.keys(zhLogin).sort(), Object.keys(enLogin).sort());
  const have = new Set([...Object.keys(en), ...Object.keys(enInt), ...Object.keys(enLogin)]);
  const need = [...METHODS.map((m) => `lm.${m}`), ...MFA_KINDS.map((k) => `mfa.${k}`), ...[...SOCIAL_IDPS, ...SSO_IDPS].map((i) => `idp.${i}`),
    ...SECRET_FIELDS.map((k) => `s.${k}`), ...CRED_KINDS.map((k) => `ckind.${k}`), "idp.other", "f.account", "secret.group"];
  assert.deepEqual(need.filter((k) => !have.has(k)), []);
});
