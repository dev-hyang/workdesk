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
