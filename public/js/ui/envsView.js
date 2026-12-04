// Environments & credentials sub-page. The platform card holds its shared links; each tenant mapping gets its own card with its own
// environments, or the platform's links as a fallback, and always its own accounts.
import { esc } from "../core/util.js";
import { t } from "../core/i18n.js";
import { data, childrenOf } from "../core/state.js";
import { mapsOf } from "../core/tenantView.js";
import { envsOfScope, effectiveEnvs, resolveEnv, mapLabel } from "../core/credModel.js";
import { badge, btn, urlLine, credHtml } from "./detailParts.js";
import { ENVS, ENV_TONE } from "./enums.js";
import { freeTypeMap } from "./envChoices.js";

const attrs = (env, map) => `data-env="${esc(env)}" data-map="${esc(map)}"`;
const usedBy = (creds, e) => creds.filter((c) => resolveEnv(data, c)?.id === e.id);
const none = (key) => `<small>${esc(t(key))}</small>`;

/** One environment: its links and the accounts that use it. fallback = a tenant showing the platform's links. */
function envCard(e, creds, map, fallback = false) {
  const tag = fallback ? badge("neutral", t("env.platformUrls"), 'data-size="sm"') : "";
  const edit = fallback ? btn("add-env", t("env.useOwn"), `${attrs("", map)} data-type="${e.env}"`, "ghost") : btn("edit-env", t("common.edit"), `data-id="${e.id}"`, "ghost");
  return `<div class="env" data-env="${e.env}"><div class="card-head"><span>${badge(ENV_TONE[e.env], t(`env.${e.env}`))} ${tag}</span>
    <span class="acts">${btn("add-cred", t("add.cred"), attrs(e.id, map))}${edit}</span></div>
    ${e.env === "live" ? `<small>${esc(t("env.liveWarn"))}</small>` : ""}${urlLine(t("f.login_url"), e.login_url)}${urlLine(t("f.api_url"), e.api_url)}
    ${e.notes ? `<small>${esc(e.notes)}</small>` : ""}${creds.map((c) => credHtml(c, !map)).join("") || none("env.noCreds")}</div>`;
}

const general = (creds, label) => (creds.length ? `<div class="env"><div class="card-head"><span>${badge("neutral", label)}</span></div>${creds.map((c) => credHtml(c, false)).join("")}</div>` : "");

function platformCard(p, creds, hasMaps) {
  const mine = creds.filter((c) => !c.map_id), envs = ENVS.map((k) => envsOfScope(data, p.id, null).find((e) => e.env === k)).filter(Boolean);
  const canAddEnv = Object.values(freeTypeMap(p.id)).some((l) => l.length);
  const sub = hasMaps ? `<small class="muted">${esc(t("env.platformHint"))}</small>` : "";
  return `<section class="card"><div class="card-head"><div><h3>${esc(t(hasMaps ? "env.platformTitle" : "sec.environments"))}</h3>${sub}</div>
    <span class="acts">${canAddEnv ? btn("add-env", t("add.env")) : ""}${btn("add-cred", t("add.cred"), attrs("", ""))}</span></div>
    ${envs.map((e) => envCard(e, usedBy(mine, e), "")).join("") || none("env.empty")}${general(mine.filter((c) => !resolveEnv(data, c)), t("env.general"))}</section>`;
}

function tenantCard(p, m, creds) {
  const mine = creds.filter((c) => c.map_id === m.id);
  const cards = effectiveEnvs(data, p.id, m.id, ENVS).filter((x) => !x.fallback || usedBy(mine, x.env).length)
    .map((x) => envCard(x.env, usedBy(mine, x.env), m.id, x.fallback)).join("");
  const loose = general(mine.filter((c) => !resolveEnv(data, c)), t("env.general"));
  return `<section class="card" data-map="${esc(m.id)}"><div class="card-head"><h3>${esc(mapLabel(m))}</h3>
    <span class="acts">${btn("add-env", t("add.env"), attrs("", m.id), "ghost")}${btn("add-cred", t("add.cred"), attrs("", m.id))}</span></div>
    ${cards || loose ? "" : none("env.tenantEmpty")}${cards}${loose}</section>`;
}

export function envsHtml(p) {
  const maps = mapsOf(data, p.id), creds = childrenOf("credential", p.id);
  return platformCard(p, creds, maps.length > 0) + maps.map((m) => tenantCard(p, m, creds)).join("");
}
