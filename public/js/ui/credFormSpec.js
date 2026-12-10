// The credential form, in the order the business thinks: relationship (platform or one tenant) → environment → account.
// The account section follows the credential type; one environment can hold several accounts ("save and add another").
import { t } from "../core/i18n.js";
import { uuid } from "../core/util.js";
import { saveRow } from "../core/api.js";
import { esc } from "../core/util.js";
import { data, partyById } from "../core/state.js";
import { mapsOf } from "../core/tenantView.js";
import { encryptJson, decryptJson } from "../core/vault.js";
import { mergeSecrets, dropMode } from "../core/loginModel.js";
import { NEW_ENV, CRED_SHAPE, HUMAN_KINDS, mapLabel, resolveEnv } from "../core/credModel.js";
import { scopeOptions, envChoiceMap, freeTypeMap } from "./envChoices.js";
import { ensureUnlocked } from "./vaultGate.js";
import { CRED_KINDS, SECRET_FIELDS, opts } from "./enums.js";
import { signInFields, loginValues, loginRow, methodChanged } from "./loginFields.js";
import { badge } from "./detailParts.js";
import { expiryFields, expiryFormValues } from "./expiryParts.js";
import { expiryValues } from "../core/expiry.js";

/** Secrets typed into the form are merged into the existing encrypted blob; blank inputs keep the current value.
 *  drop: see loginModel.dropMode (the way of signing in changed: remove the old method's secrets, or everything). */
export async function packSecrets(v, existing, { drop = "" } = {}) {
  const typed = Object.fromEntries(SECRET_FIELDS.filter((k) => v[`s_${k}`]).map((k) => [k, v[`s_${k}`]]));
  if (!Object.keys(typed).length && !(drop && existing?.secret_enc)) return {};
  const key = await ensureUnlocked();
  const merged = mergeSecrets(existing?.secret_enc ? await decryptJson(key, existing.secret_enc) : {}, typed, drop);
  return { secret_enc: Object.keys(merged).length ? await encryptJson(key, merged) : null };
}

function scopeFields(partyId) {
  const maps = mapsOf(data, partyId);
  if (!maps.length) return [];
  return [{ section: t("sec.cred.scope") },
    { name: "map_id", label: t("f.scope"), type: "select", full: true, hint: t("scope.hint"), options: scopeOptions(partyId) }];
}

function envFields(partyId, scope) {
  const choices = envChoiceMap(partyId), free = freeTypeMap(partyId), hasMaps = mapsOf(data, partyId).length > 0;
  const pick = { name: "environment_id", label: t("f.environment"), type: "select", full: true, hint: hasMaps ? t("env.fallbackHint") : "",
    options: choices[scope] || choices[""], optionsBy: { name: "map_id", map: choices } };
  const show = { name: "environment_id", in: [NEW_ENV] };
  return [{ section: t("sec.cred.env") }, pick,
    { name: "n_env", label: t("f.env"), type: "select", required: true, options: free[scope] || free[""], optionsBy: { name: "map_id", map: free }, showWhen: show },
    { name: "n_login_url", label: t("f.login_url"), type: "url", full: true, placeholder: "https://", showWhen: show },
    { name: "n_api_url", label: t("f.api_url"), type: "url", full: true, placeholder: "https://", showWhen: show }];
}

function accountFields(c) {
  const signIn = signInFields({ shapes: CRED_SHAPE, methodName: "kind", mfaIn: HUMAN_KINDS, other: true, editing: !!c?.secret_enc });
  return [{ section: t("sec.cred.account") },
    { name: "label", label: t("f.label"), required: true, full: true },
    { name: "kind", label: t("f.credkind"), type: "select", options: opts("ckind", CRED_KINDS) },
    ...signIn,
    ...expiryFields([{ name: "last_verified", label: t("f.last_verified"), type: "date" }], t("sec.datesNotes")),
    { name: "notes", label: t("f.notesPlain"), type: "textarea", full: true }];
}

/** The environment this credential will point to; a "new environment" is created first. */
async function makeEnv(partyId, v, map_id) {
  if (v.environment_id !== NEW_ENV) return v.environment_id || null;
  const id = uuid();
  await saveRow("environment", id, { party_id: partyId, map_id, env: v.n_env, login_url: v.n_login_url, api_url: v.n_api_url });
  return id;
}

/** Under the title: whose credential this is (client / vendor) and what it applies to; follows the relationship select. */
function contextHtml(partyId, mapId) {
  const p = partyById(partyId), maps = mapsOf(data, partyId), m = maps.find((x) => x.id === mapId);
  const scope = !maps.length ? "" : m ? badge("accent", mapLabel(m)) : badge("neutral", t("scope.platform"));
  return `<strong>${esc(p?.name || "")}</strong>${p ? badge("neutral", t(`kind.${p.kind}`)) : ""}${scope}`;
}

/** defaults = { environment_id, map_id } for a new credential opened from an environment or a tenant. */
export function credSpec({ partyId, c = null, defaults = {}, changed, remover, reopen }) {
  const values = { kind: "basic", ...(c || {}), ...expiryFormValues(c), ...loginValues(c, CRED_SHAPE, c?.kind || "basic"), environment_id: (c ? resolveEnv(data, c)?.id : defaults.environment_id) || "", map_id: (c ? c.map_id : defaults.map_id) || "" };
  const onSave = async (v) => {
    const map_id = ("map_id" in v ? v.map_id : c?.map_id) ?? null, environment_id = await makeEnv(partyId, v, map_id);
    const row = { party_id: partyId, environment_id, map_id, kind: v.kind, label: v.label, username: v.username, client_id: v.client_id, ...loginRow(v, v.kind, CRED_SHAPE), ...expiryValues(v), last_verified: v.last_verified, notes: v.notes };
    await saveRow("credential", c?.id || uuid(), { ...row, ...(await packSecrets(v, c, { drop: dropMode(methodChanged(c, v.kind, "kind"), HUMAN_KINDS.includes(v.kind)) })) });
    await changed("common.saved");
    return { environment_id: environment_id || "", map_id: map_id || "" };
  };
  return {
    title: t("title.cred"), values, context: (v) => contextHtml(partyId, "map_id" in v ? v.map_id : values.map_id), fields: [...scopeFields(partyId), ...envFields(partyId, values.map_id), ...accountFields(c)], deleteName: c?.label,
    rebuild: () => reopen(partyId, c, defaults), onSave, onDelete: c && remover("credential", c.id),
    again: c ? null : { label: t("form.again"), next: (res) => credSpec({ partyId, defaults: res, changed, remover, reopen }) },
  };
}

