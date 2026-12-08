// What a credential type asks for. Pure data + helpers (no DOM), shared by the form, the lists and the tests.
// plain = visible columns (username, client_id); secret = keys of the encrypted blob; idp = provider choices (sso). Every type may also carry an "other" secret.
// The order is the order of the CHECK in server/schema.js (a test compares them).
import { methodsShowing } from "./loginModel.js";

export const CRED_SHAPE = {
  basic: { plain: ["username"], secret: ["password"] },
  oauth: { plain: ["client_id"], secret: ["client_secret"] },
  apikey: { plain: [], secret: ["api_key"] },
  token: { plain: [], secret: ["token"] },
  sso: { plain: ["username"], secret: [], idp: ["okta", "entra", "onelogin", "google", "microsoft", "other"] },   // a client's portal you sign in to through their SSO
  sftp: { plain: ["username"], secret: ["password", "private_key", "passphrase"] },   // SFTP / SSH: a password or a key
  webhook: { plain: [], secret: ["signing_secret"] },
  cert: { plain: [], secret: ["private_key", "passphrase"] },   // certificate / JWT private key
};

/** Kinds that are a person signing in (they can have extra verification); the rest are machine secrets. */
export const HUMAN_KINDS = ["basic", "sso"];

/** Value of the environment select that means "create a new environment together with this credential". */
export const NEW_ENV = "__new";

/** Kinds whose form shows `key` ("username", "s_password", ...); used for each field's showWhen. */
export function kindsShowing(key) {
  if (key === "s_other") return Object.keys(CRED_SHAPE);
  return methodsShowing(CRED_SHAPE, key);
}

/** Short name of a tenant mapping for badges and selects: "Walgreens · WAG/1302". */
export const mapLabel = (m) => [m.src_name, m.lessen_code].filter(Boolean).join(" · ");

/** The tenant mapping a credential belongs to, or null when it covers the whole platform. */
export const credMap = (data, c) => (c.map_id && (data.tenant_map || []).find((m) => m.id === c.map_id)) || null;

/** Environments of one scope: mapId null = the platform's shared ones, otherwise that tenant mapping's own. */
export const envsOfScope = (data, partyId, mapId) => (data.environment || []).filter((e) => e.party_id === partyId && (e.map_id || null) === (mapId || null));

/** What a tenant works with, one per type (order = the given list): its own environment, else the platform's links (fallback = true). */
export function effectiveEnvs(data, partyId, mapId, order) {
  const own = envsOfScope(data, partyId, mapId), shared = envsOfScope(data, partyId, null);
  return order.map((k) => { const o = own.find((e) => e.env === k); return o ? { env: o, fallback: false } : (mapId && shared.find((e) => e.env === k) ? { env: shared.find((e) => e.env === k), fallback: true } : null); }).filter(Boolean);
}

/** The environment a credential really uses: a tenant credential that points at a platform environment switches to the tenant's own one of that type once it exists. */
export function resolveEnv(data, c) {
  const e = (data.environment || []).find((x) => x.id === c.environment_id);
  if (!e || !c.map_id || e.map_id) return e || null;
  return envsOfScope(data, c.party_id, c.map_id).find((x) => x.env === e.env) || e;
}
