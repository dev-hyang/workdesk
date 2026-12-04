// The credential form, in the order the business thinks: relationship (platform or one tenant) → environment → account.
// The account section follows the credential type; one environment can hold several accounts ("save and add another").
import { t } from "../core/i18n.js";
import { uuid } from "../core/util.js";
import { saveRow } from "../core/api.js";
import { esc } from "../core/util.js";
import { data, childrenOf, partyById } from "../core/state.js";
import { mapsOf } from "../core/tenantView.js";
import { encryptJson, decryptJson } from "../core/vault.js";
import { NEW_ENV, kindsShowing, mapLabel } from "../core/credModel.js";
import { ensureUnlocked } from "./vaultGate.js";
import { ENVS, CRED_KINDS, SECRET_FIELDS, opts } from "./enums.js";
import { badge } from "./detailParts.js";

/** Secrets typed into the form are merged into the existing encrypted blob; blank inputs keep the current value. */
export async function packSecrets(v, existing) {
  const typed = Object.fromEntries(SECRET_FIELDS.filter((k) => v[`s_${k}`]).map((k) => [k, v[`s_${k}`]]));
  if (!Object.keys(typed).length) return {};
  const key = await ensureUnlocked();
  const merged = { ...(existing?.secret_enc ? await decryptJson(key, existing.secret_enc) : {}), ...typed };
  return { secret_enc: await encryptJson(key, merged) };
}

const when = (key) => ({ name: "kind", in: kindsShowing(key) });
const freeEnvs = (partyId, c) => { const used = childrenOf("environment", partyId).filter((e) => e.id !== c?.environment_id).map((e) => e.env); return ENVS.filter((k) => !used.includes(k)); };

function scopeFields(partyId) {
  const maps = mapsOf(data, partyId);
  if (!maps.length) return [];
  return [{ section: t("sec.cred.scope") },
    { name: "map_id", label: t("f.scope"), type: "select", full: true, hint: t("scope.hint"), options: [{ v: "", l: t("scope.platform") }, ...maps.map((m) => ({ v: m.id, l: mapLabel(m) }))] }];
}

function envFields(partyId, c) {
  const envs = childrenOf("environment", partyId), free = freeEnvs(partyId, c);
  const pick = { name: "environment_id", label: t("f.environment"), type: "select", full: true,
    options: [{ v: "", l: t("env.general") }, ...envs.map((e) => ({ v: e.id, l: t(`env.${e.env}`) })), ...(free.length ? [{ v: NEW_ENV, l: t("env.new") }] : [])] };
  const show = { name: "environment_id", in: [NEW_ENV] };
  return [{ section: t("sec.cred.env") }, pick,
    { name: "n_env", label: t("f.env"), type: "select", required: true, options: opts("env", free), showWhen: show },
    { name: "n_login_url", label: t("f.login_url"), type: "url", full: true, placeholder: "https://", showWhen: show },
    { name: "n_api_url", label: t("f.api_url"), type: "url", full: true, placeholder: "https://", showWhen: show }];
}

function accountFields(c) {
  const plain = [["username", "f.username"], ["client_id", "f.client_id"]].map(([name, key]) => ({ name, label: t(key), showWhen: when(name) }));
  const secrets = SECRET_FIELDS.map((k) => ({ name: `s_${k}`, label: t(`s.${k}`), type: "secret", full: k === "other", showWhen: when(`s_${k}`),
    hint: k !== "other" ? t(c ? "secret.hint" : "secret.hintNew") : "" }));
  return [{ section: t("sec.cred.account") },
    { name: "label", label: t("f.label"), required: true, full: true },
    { name: "kind", label: t("f.credkind"), type: "select", options: opts("ckind", CRED_KINDS) },
    ...plain, ...secrets,
    { section: t("sec.datesNotes") },
    { name: "expires_on", label: t("f.expires_on"), type: "date" }, { name: "last_verified", label: t("f.last_verified"), type: "date" },
    { name: "notes", label: t("f.notesPlain"), type: "textarea", full: true }];
}

/** The environment this credential will point to; a "new environment" is created first. */
async function resolveEnv(partyId, v) {
  if (v.environment_id !== NEW_ENV) return v.environment_id || null;
  const id = uuid();
  await saveRow("environment", id, { party_id: partyId, env: v.n_env, login_url: v.n_login_url, api_url: v.n_api_url });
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
  const values = { kind: "basic", ...(c || {}), environment_id: (c ? c.environment_id : defaults.environment_id) || "", map_id: (c ? c.map_id : defaults.map_id) || "" };
  const onSave = async (v) => {
    const environment_id = await resolveEnv(partyId, v), map_id = "map_id" in v ? v.map_id : c?.map_id ?? null;
    const row = { party_id: partyId, environment_id, map_id, kind: v.kind, label: v.label, username: v.username, client_id: v.client_id, expires_on: v.expires_on, last_verified: v.last_verified, notes: v.notes };
    await saveRow("credential", c?.id || uuid(), { ...row, ...(await packSecrets(v, c)) });
    await changed("common.saved");
    return { environment_id: environment_id || "", map_id: map_id || "" };
  };
  return {
    title: t("title.cred"), values, context: (v) => contextHtml(partyId, "map_id" in v ? v.map_id : values.map_id), fields: [...scopeFields(partyId), ...envFields(partyId, c), ...accountFields(c)], deleteName: c?.label,
    rebuild: () => reopen(partyId, c, defaults), onSave, onDelete: c && remover("credential", c.id),
    again: c ? null : { label: t("form.again"), next: (res) => credSpec({ partyId, defaults: res, changed, remover, reopen }) },
  };
}

