// How you sign in, as data: shared by the portal form and the integration credential form (and their detail views).
// SHAPE[method] = what that way of signing in asks for: plain = visible columns, secret = keys of the encrypted blob, idp = provider choices.
// Pure (no DOM). Everything secret lives in the encrypted blob; the columns only say HOW (method, provider, which extra checks).

export const SOCIAL_IDPS = ["google", "apple", "microsoft", "facebook", "github", "linkedin"];
export const SSO_IDPS = ["okta", "entra", "onelogin", "other"];

/** Ways to sign in to a portal. A credential's `kind` uses the same table (basic = password), see credModel.js. */
export const SHAPE = {
  password: { plain: ["username"], secret: ["password"] },
  social: { plain: ["username"], secret: [], idp: SOCIAL_IDPS },
  sso: { plain: ["username"], secret: [], idp: SSO_IDPS },
  email: { plain: ["username"], secret: [] },
  passkey: { plain: ["username"], secret: [] },
  token: { plain: ["username"], secret: ["token"] },
  none: { plain: [], secret: [] },
};
export const METHODS = Object.keys(SHAPE);

/** Extra verification kinds, and the secrets each can keep. Recovery codes fit every kind. totp_secret is the advanced, opt-in one. */
export const MFA_KINDS = ["totp", "sms", "email", "push", "key"];
export const MFA_SECRETS = { totp: ["totp_secret"], sms: ["phone"] };
export const RECOVERY = "recovery_codes";

/** A portal row's method: the saved one, else legacy rows (username / password only) read as "password", an empty row as "none". */
export const methodOf = (r) => r.login_method || (r.username || r.secret_enc ? "password" : "none");

export const mfaOf = (r) => (Array.isArray(r.mfa) ? r.mfa.filter((k) => MFA_KINDS.includes(k)) : []);

/** Values of a method select for which `key` ("username", "s_password", "idp") is shown; `shapes` is SHAPE or a credential's shape table. */
export function methodsShowing(shapes, key) {
  const own = key === "idp" ? "idp" : key.startsWith("s_") ? "secret" : "plain", name = key.replace(/^s_/, "");
  return Object.keys(shapes).filter((m) => (own === "idp" ? !!shapes[m].idp : (shapes[m][own] || []).includes(name)));
}

/** Provider choices per method as [{ v }] lists keyed by method (labels are added by the form). */
export const idpChoices = (shapes) => Object.fromEntries(Object.entries(shapes).filter(([, s]) => s.idp).map(([m, s]) => [m, s.idp]));

/** The form's two provider fields from a stored provider: a name that is not in the method's list reads as "other" + that name. */
export function idpValues(method, idp, shapes = SHAPE) {
  const known = shapes[method]?.idp || [];
  if (!idp) return { login_idp: "", idp_other: "" };
  return known.includes(idp) || !known.includes("other") ? { login_idp: idp, idp_other: "" } : { login_idp: "other", idp_other: idp };
}

/** The provider to store from the form: "other" becomes the typed name; methods without a provider store nothing. */
export function idpToStore(method, v, shapes = SHAPE) {
  if (!shapes[method]?.idp) return null;
  return v.login_idp === "other" ? (v.idp_other || "").trim() || "other" : v.login_idp || null;
}

/** What to show for the sign-in of a row: { method, idp, mfa } (the labels are the view's job). */
export const loginSummary = (r) => ({ method: methodOf(r), idp: r.login_idp || "", mfa: mfaOf(r) });

/** The one secret to name before it is revealed ("Password", "Token"…): the first secret of the method, else "secrets". */
export const mainSecret = (shapes, key) => shapes[key]?.secret?.[0] || "secrets";

/** Secrets that belong to a way of signing in; changing the way drops them. The extra-verification secrets (recovery codes, phone, setup key) stay. */
export const METHOD_SECRETS = ["password", "client_secret", "api_key", "token", "signing_secret", "private_key", "passphrase", "other"];

/** What to drop from the stored blob when the way of signing in changed: "" nothing (same way), "method" the old method's own secrets, "all" everything
 *  (the new way has no extra verification, so recovery codes and the like must not linger unseen). `mfaOn` = the new way can have extra verification. Pure. */
export const dropMode = (changed, mfaOn) => (!changed ? "" : mfaOn ? "method" : "all");

/** The blob to save: what was stored (minus what `drop` says) plus what was typed. Pure. */
export function mergeSecrets(base, typed, drop = "") {
  const kept = Object.fromEntries(Object.entries(base || {}).filter(([k]) => !(drop === "all" || (drop === "method" && METHOD_SECRETS.includes(k)))));
  return { ...kept, ...typed };
}
