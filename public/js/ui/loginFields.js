// The "how do you sign in" part of a form, shared by the portal form and the integration credential form.
// You pick the way (a select); only the fields that way needs appear (formWhen's showWhen). Extra verification (authenticator, SMS…) is a row of
// tick-boxes; each ticked kind opens its own small block. Everything secret is saved in the encrypted blob (packSecrets), the rest are plain columns.
import { t } from "../core/i18n.js";
import { MFA_KINDS, RECOVERY, methodsShowing, idpChoices, idpValues, idpToStore, methodOf } from "../core/loginModel.js";
import { SECRET_FIELDS } from "./enums.js";

const KNOWN_IDPS = ["google", "apple", "microsoft", "facebook", "github", "linkedin", "okta", "entra", "onelogin", "other"];
const AREA_SECRETS = ["private_key", "recovery_codes"];   // several lines

/** "google" -> "Google"; a provider the user typed is shown as typed. */
export const idpLabel = (v) => (KNOWN_IDPS.includes(v) ? t(`idp.${v}`) : v);

const plainLabels = () => ({ username: t("f.account"), client_id: t("f.client_id") });

/** Provider select + "other" name, the plain columns and the secrets that the chosen method asks for. */
function methodFields({ shapes, methodName, other }) {
  const when = (key) => ({ name: methodName, in: methodsShowing(shapes, key) });
  const choices = Object.fromEntries(Object.entries(idpChoices(shapes)).map(([m, list]) => [m, list.map((v) => ({ v, l: idpLabel(v) }))]));
  const out = [];
  if (Object.keys(choices).length) {
    out.push({ name: "login_idp", label: t("login.idp"), type: "select", options: [], optionsBy: { name: methodName, map: choices }, showWhen: when("idp") },
      { name: "idp_other", label: t("login.idpOther"), showWhen: { name: "login_idp", in: ["other"] } });
  }
  const names = [...new Set(Object.values(shapes).flatMap((s) => s.plain))];
  for (const n of names) out.push({ name: n, label: plainLabels()[n], showWhen: when(n) });
  for (const k of SECRET_FIELDS) {
    const show = k === "other" ? (other ? { name: methodName, in: Object.keys(shapes) } : null) : methodsShowing(shapes, `s_${k}`).length ? when(`s_${k}`) : null;
    if (show) out.push({ name: `s_${k}`, label: t(`s.${k}`), type: AREA_SECRETS.includes(k) ? "textarea" : "secret", rows: 4, full: k === "other" || AREA_SECRETS.includes(k), showWhen: show, hint: k === "other" ? "" : "secret" });
  }
  return out;
}

/** Extra verification: tick-boxes, then a block for each ticked kind. `values` decides nothing here, the form's own state does. */
function mfaFields(inMethods, methodName) {
  const all = { name: "mfa", in: MFA_KINDS }, tick = { name: methodName, in: inMethods };
  return [
    { name: "mfa", label: t("mfa.title"), type: "checks", chips: true, full: true, hint: t("mfa.hint"), options: MFA_KINDS.map((v) => ({ v, l: t(`mfa.${v}`) })), showWhen: tick },
    { name: "mfa_note", label: t("mfa.note"), full: true, placeholder: t("mfa.notePh"), showWhen: all },
    { name: "s_phone", label: t("s.phone"), hint: "secret", showWhen: { name: "mfa", in: ["sms"] } },
    { name: `s_${RECOVERY}`, label: t(`s.${RECOVERY}`), type: "textarea", rows: 4, full: true, hint: "secret", showWhen: all },
    { name: "adv_totp", label: "", type: "checks", full: true, options: [{ v: "1", l: t("mfa.advTotp") }], hint: t("mfa.advTotpWarn"), showWhen: { name: "mfa", in: ["totp"] } },
    { name: "s_totp_secret", label: t("s.totp_secret"), type: "secret", full: true, hint: "secret", showWhen: { name: "adv_totp", in: ["1"] } },
  ];
}

/** Fields for one form. `shapes` = loginModel SHAPE (portal, methodName "login_method") or credModel CRED_SHAPE (credential, "kind").
 *  mfaIn = the methods / kinds that can have extra verification (none = no such block). editing = the record already has a saved secret. */
export function signInFields({ shapes, methodName, mfaIn = [], other = false, editing = false }) {
  const hint = t(editing ? "secret.hint" : "secret.hintNew");
  return [...methodFields({ shapes, methodName, other }), ...(mfaIn.length ? mfaFields(mfaIn, methodName) : [])].map((f) => (f.hint === "secret" ? { ...f, hint } : f));
}

/** Form values for the provider fields and the extra-verification ticks of an existing record (portal: method from methodOf). */
export function loginValues(rec, shapes, method) {
  return { ...idpValues(method, rec?.login_idp, shapes), mfa: Array.isArray(rec?.mfa) ? rec.mfa : [] };
}

/** The columns to save for the sign-in part of a form: provider, extra-verification kinds and their plain note (secrets go through packSecrets). */
export function loginRow(v, method, shapes) {
  return { login_idp: idpToStore(method, v, shapes), mfa: v.mfa || [], mfa_note: v.mfa_note || null };
}

/** True when the sign-in way was changed on an existing record: the old encrypted secrets must not linger behind the new method. */
export const methodChanged = (rec, method, key = "login_method") => !!rec && (key === "kind" ? rec.kind : methodOf(rec)) !== method;
