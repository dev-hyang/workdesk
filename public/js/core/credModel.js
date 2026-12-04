// What a credential type asks for. Pure data + helpers (no DOM), shared by the form, the lists and the tests.
// plain = visible columns (username, client_id); secret = keys of the encrypted blob. Every type may also carry an "other" secret.
export const CRED_SHAPE = {
  basic: { plain: ["username"], secret: ["password"] },
  oauth: { plain: ["client_id"], secret: ["client_secret"] },
  apikey: { plain: [], secret: ["api_key"] },
  token: { plain: [], secret: ["token"] },
};

/** Value of the environment select that means "create a new environment together with this credential". */
export const NEW_ENV = "__new";

/** Kinds whose form shows `key` ("username", "s_password", ...); used for each field's showWhen. */
export function kindsShowing(key) {
  const own = key.startsWith("s_") ? "secret" : "plain", name = key.replace(/^s_/, "");
  if (name === "other") return Object.keys(CRED_SHAPE);
  return Object.keys(CRED_SHAPE).filter((k) => CRED_SHAPE[k][own].includes(name));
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
