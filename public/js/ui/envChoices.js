// Environment choices per relationship (platform or one tenant mapping), shared by the credential and environment forms.
// A tenant works with its own environment of a type, else the platform's links (fallback); it can add its own any time.
import { t } from "../core/i18n.js";
import { data } from "../core/state.js";
import { mapsOf } from "../core/tenantView.js";
import { NEW_ENV, mapLabel, envsOfScope, effectiveEnvs } from "../core/credModel.js";
import { ENVS, opts } from "./enums.js";

export const scopeOptions = (partyId) => [{ v: "", l: t("scope.platform") }, ...mapsOf(data, partyId).map((m) => ({ v: m.id, l: mapLabel(m) }))];
const scopeKeys = (partyId) => ["", ...mapsOf(data, partyId).map((m) => m.id)];

/** Environment types this scope has no environment of its own for yet (exceptId = the one being edited). */
export function freeTypes(partyId, mapId, exceptId = null) {
  const used = envsOfScope(data, partyId, mapId || null).filter((e) => e.id !== exceptId).map((e) => e.env);
  return ENVS.filter((k) => !used.includes(k));
}

/** { scope: [{ v, l }] } environment-type options a new environment of that scope may take. */
export const freeTypeMap = (partyId, exceptId = null) => Object.fromEntries(scopeKeys(partyId).map((k) => [k, opts("env", freeTypes(partyId, k, exceptId))]));

/** { scope: [{ v, l }] } environments a credential of that scope can point at, plus "not tied" and "new environment". */
export function envChoiceMap(partyId) {
  return Object.fromEntries(scopeKeys(partyId).map((k) => {
    const list = effectiveEnvs(data, partyId, k || null, ENVS).map(({ env, fallback }) => ({ v: env.id, l: t(`env.${env.env}`) + (fallback ? ` · ${t("env.platformUrls")}` : "") }));
    const add = freeTypes(partyId, k).length ? [{ v: NEW_ENV, l: t(k ? "env.newOwn" : "env.new") }] : [];
    return [k, [{ v: "", l: t("env.general") }, ...list, ...add]];
  }));
}
