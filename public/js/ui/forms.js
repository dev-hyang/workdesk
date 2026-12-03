// Entity forms (party / contact / environment / credential). Each saves, refreshes data and announces "data-changed".
import { t } from "../core/i18n.js";
import { uuid, toast } from "../core/util.js";
import { saveRow, deleteRow } from "../core/api.js";
import { refresh, childrenOf } from "../core/state.js";
import { encryptJson, decryptJson } from "../core/vault.js";
import { openForm } from "./formKit.js";
import { ensureUnlocked } from "./vaultGate.js";
import { KINDS, STATUSES, STAGES, PLATFORMS, ITYPES, ENVS, CRED_KINDS, SECRET_FIELDS, ROLES, opts } from "./enums.js";

export const changed = async (msg) => { await refresh(); window.dispatchEvent(new Event("data-changed")); toast(t(msg)); };
const remover = (table, id, after) => async () => { await deleteRow(table, id); after?.(); await changed("common.deleted"); };

/** defaults: values for a new party (e.g. { kind } from the page it was started on). Parties are deactivated, never deleted. */
export function partyForm(p = null, defaults = {}) {
  const fields = [
    { section: t("sec.basics") },
    { name: "kind", label: t("f.kind"), type: "select", options: opts("kind", KINDS) },
    { name: "name", label: t("f.name"), required: true },
    { name: "short_name", label: t("f.short_name") }, { name: "code", label: t("f.code") },
    { name: "external_id", label: t("f.external_id") }, { name: "email", label: t("f.email"), type: "email" },
    { section: t("sec.stageDates") },
    { name: "onboarding_date", label: t("f.onboarding_date"), type: "date" }, { name: "live_date", label: t("f.live_date"), type: "date" },
    { name: "stage", label: t("f.stage"), type: "select", options: opts("stage", STAGES) },
    { name: "platform_type", label: t("f.platform_type"), type: "select", options: [{ v: "", l: "—" }, ...opts("platform", PLATFORMS)], hint: t("platform.hint") },
    { name: "status", label: t("f.status"), type: "select", options: opts("status", STATUSES) },
    { name: "integration_types", label: t("f.integration_types"), type: "checks", options: opts("itype", ITYPES) },
    { section: t("sec.details") },
    { name: "address", label: t("f.address"), full: true }, { name: "notes", label: t("f.notes"), type: "textarea", full: true },
  ];
  const id = p?.id || uuid();
  openForm({
    title: t(p ? "title.party.edit" : "title.party.new"), fields, values: p || { kind: "client", status: "activated", stage: "initiated", ...defaults },
    onSave: async (v) => { await saveRow("party", id, v); await changed("common.saved"); if (!p) location.hash = `#/p/${id}`; },
  });
}

export function contactForm(partyId, side, c = null) {
  const fields = [
    { name: "full_name", label: t("f.full_name"), required: true },
    { name: "role", label: t("f.role"), type: "select", options: [{ v: "", l: "—" }, ...opts("role", ROLES[side])] },
    { name: "email", label: t("f.email"), type: "email" }, { name: "phone", label: t("f.phone"), type: "tel" },
  ];
  openForm({
    title: t("title.contact"), fields, values: c || {}, deleteName: c?.full_name,
    onSave: async (v) => { await saveRow("contact", c?.id || uuid(), { ...v, party_id: partyId, side }); await changed("common.saved"); },
    onDelete: c && remover("contact", c.id),
  });
}

export function envForm(partyId, e = null) {
  const used = childrenOf("environment", partyId).map((x) => x.env);
  const free = ENVS.filter((k) => k === e?.env || !used.includes(k));
  const fields = [
    { name: "env", label: t("f.env"), type: "select", options: opts("env", free) },
    { name: "login_url", label: t("f.login_url"), type: "url", full: true, placeholder: "https://" },
    { name: "api_url", label: t("f.api_url"), type: "url", full: true, placeholder: "https://" },
    { name: "notes", label: t("f.notes"), type: "textarea", full: true },
  ];
  openForm({
    title: t("title.env"), fields, values: e || { env: free[0] }, deleteName: e ? t(`env.${e.env}`) : "",
    onSave: async (v) => { await saveRow("environment", e?.id || uuid(), { ...v, party_id: partyId }); await changed("common.saved"); },
    onDelete: e && remover("environment", e.id),
  });
}

/** Secrets typed into the form are merged into the existing encrypted blob; blank inputs keep the current value. */
export async function packSecrets(v, existing) {
  const typed = Object.fromEntries(SECRET_FIELDS.filter((k) => v[`s_${k}`]).map((k) => [k, v[`s_${k}`]]));
  if (!Object.keys(typed).length) return {};
  const key = await ensureUnlocked();
  const merged = { ...(existing?.secret_enc ? await decryptJson(key, existing.secret_enc) : {}), ...typed };
  return { secret_enc: await encryptJson(key, merged) };
}

export function credForm(partyId, envId, c = null) {
  const envs = childrenOf("environment", partyId);
  const fields = [
    { section: t("sec.access") },
    { name: "label", label: t("f.label"), required: true, full: true },
    { name: "kind", label: t("f.credkind"), type: "select", options: opts("ckind", CRED_KINDS) },
    { name: "environment_id", label: t("f.environment"), type: "select", options: [{ v: "", l: t("env.general") }, ...envs.map((e) => ({ v: e.id, l: t(`env.${e.env}`) }))] },
    { name: "username", label: t("f.username") }, { name: "client_id", label: t("f.client_id") },
    { section: t("sec.secrets") },
    ...SECRET_FIELDS.map((k) => ({ name: `s_${k}`, label: t(`s.${k}`), type: "secret", full: k === "other", hint: k === "password" ? t(c ? "secret.hint" : "secret.hintNew") : "" })),
    { section: t("sec.datesNotes") },
    { name: "expires_on", label: t("f.expires_on"), type: "date" }, { name: "last_verified", label: t("f.last_verified"), type: "date" },
    { name: "notes", label: t("f.notesPlain"), type: "textarea", full: true },
  ];
  openForm({
    title: t("title.cred"), fields, values: { kind: "basic", ...(c || {}), environment_id: c ? c.environment_id : envId }, deleteName: c?.label,
    onSave: async (v) => {
      const row = { party_id: partyId, environment_id: v.environment_id, kind: v.kind, label: v.label, username: v.username, client_id: v.client_id, expires_on: v.expires_on, last_verified: v.last_verified, notes: v.notes };
      await saveRow("credential", c?.id || uuid(), { ...row, ...(await packSecrets(v, c)) });
      await changed("common.saved");
    },
    onDelete: c && remover("credential", c.id),
  });
}
