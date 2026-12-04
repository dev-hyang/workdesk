// HTML builders for the client/vendor detail page. Everything from the database goes through esc().
import { esc, safeHref } from "../core/util.js";
import { t } from "../core/i18n.js";
import { childrenOf, data } from "../core/state.js";
import { credMap, mapLabel } from "../core/credModel.js";
import { stageLabel } from "../core/enumLabels.js";
import { ENVS, STATUS_TONE, ENV_TONE } from "./enums.js";

export const badge = (tone, text, extra = "") => `<span class="ui-badge" data-tone="${tone}" ${extra}>${esc(text)}</span>`;
export const btn = (act, label, attrs = "", tone = "") => `<button type="button" class="ui-btn" data-size="sm"${tone ? ` data-tone="${tone}"` : ""} data-act="${act}" ${attrs}>${esc(label)}</button>`;
const kv = (label, html) => (html ? `<dt>${esc(label)}</dt><dd>${html}</dd>` : "");
const link = (url) => { const h = safeHref(url); return h ? `<a href="${esc(h)}" target="_blank" rel="noopener noreferrer">${esc(url)}</a>` : esc(url); };

export function profileHtml(p) {
  const itypes = (p.integration_types || []).map((k) => badge("accent", t(`itype.${k}`), "data-outline")).join(" ");
  const wide = (label, html) => (html ? `<dt class="kv-wide">${esc(label)}</dt><dd class="kv-wide">${html}</dd>` : "");
  return `<section class="card"><div class="card-head"><h3>${esc(t("sec.profile"))}</h3></div><dl class="kv">
    ${kv(t("f.name"), esc(p.name))}${kv(t("f.short_name"), esc(p.short_name))}${kv(t("f.kind"), esc(t(`kind.${p.kind}`)))}
    ${kv(t("f.status"), badge(STATUS_TONE[p.status] || "neutral", t(`status.${p.status}`), 'data-icon="dot"'))}
    ${kv(t("f.stage"), esc(stageLabel(p.stage)))}${kv(t("f.platform_type"), p.platform_type ? esc(t(`platform.${p.platform_type}`)) : "")}
    ${kv(t("f.code"), esc(p.code))}${kv(t("f.external_id"), esc(p.external_id))}
    ${kv(t("f.integration_types"), itypes)}
    ${kv(t("f.onboarding_date"), esc(p.onboarding_date))}${kv(t("f.live_date"), esc(p.live_date))}
    ${wide(t("f.notes"), esc(p.notes).replace(/\n/g, "<br>"))}</dl></section>`;
}

/** tag = optional first word of the small line (e.g. "Source contact" for a tenant contact). */
export function personHtml(c, tag = "") {
  const contact = [c.email ? `<a href="mailto:${esc(c.email)}">${esc(c.email)}</a>` : "", c.phone ? `<a href="tel:${esc(c.phone)}">${esc(c.phone)}</a>` : ""].filter(Boolean).join(" · ");
  return `<li class="person"><span class="who"><strong>${esc(c.full_name)}</strong><small>${[tag, c.role && t(`role.${c.role}`)].filter(Boolean).map(esc).join(" · ")}${(tag || c.role) && contact ? " · " : ""}${contact}</small>${[c.address, c.notes].filter(Boolean).length ? `<small class="muted">${[c.address, c.notes].filter(Boolean).map(esc).join(" · ")}</small>` : ""}</span>${btn("edit-contact", t("common.edit"), `data-id="${c.id}" data-side="${c.side}"`, "ghost")}</li>`;
}

export function contactsHtml(p) {
  const rows = childrenOf("contact", p.id).filter((c) => !c.map_id);   // tenant contacts live under their mapping
  const block = (side, title) => {
    const list = rows.filter((c) => c.side === side);
    return `<section class="card"><div class="card-head"><h3>${esc(title)}</h3>${btn("add-contact", t("add.contact"), `data-side="${side}"`)}</div>
      ${list.length ? `<ul class="people">${list.map(personHtml).join("")}</ul>` : `<small>—</small>`}</section>`;
  };
  return block("party", t("sec.contacts")) + block("lessen", t("sec.lessen"));
}

/** Which tenant mapping a credential belongs to; nothing for a platform-wide one. */
export const scopeBadge = (c) => { const m = credMap(data, c); return m ? badge("accent", mapLabel(m), 'data-size="sm"') : ""; };

function credHtml(c) {
  const meta = [kvLine(t("f.username"), c.username, "copy"), kvLine(t("f.client_id"), c.client_id, "copy"), kvLine(t("f.expires_on"), c.expires_on), kvLine(t("f.last_verified"), c.last_verified), kvLine(t("f.notes"), c.notes)].join("");
  const secret = c.secret_enc ? btn("reveal", t("common.reveal"), `data-id="${c.id}"`, "soft") : `<small>${esc(t("secret.empty"))}</small>`;
  return `<div class="cred"><div class="cred-head"><span><strong>${esc(c.label)}</strong> ${badge("neutral", t(`ckind.${c.kind}`), 'data-size="sm"')}${scopeBadge(c)}</span>${btn("edit-cred", t("common.edit"), `data-id="${c.id}"`, "ghost")}</div>
    ${meta ? `<dl class="kv">${meta}</dl>` : ""}<div class="secret-box">${secret}</div></div>`;
}

export function kvLine(label, value, copy = "") {
  if (!value) return "";
  const c = copy ? ` ${btn("copy", t("common.copy"), `data-val="${esc(value)}"`, "ghost")}` : "";
  return `<dt>${esc(label)}</dt><dd>${esc(value)}${c}</dd>`;
}

export function urlLine(label, url) {
  return url ? `<div class="url-line"><small>${esc(label)}</small> ${link(url)} ${btn("copy", t("common.copy"), `data-val="${esc(url)}"`, "ghost")}</div>` : "";
}

export function envsHtml(p) {
  const envs = ENVS.map((k) => childrenOf("environment", p.id).find((e) => e.env === k)).filter(Boolean);
  const creds = childrenOf("credential", p.id);
  const card = (e) => `<div class="env" data-env="${e.env}"><div class="card-head"><span>${badge(ENV_TONE[e.env], t(`env.${e.env}`))}</span>
      <span class="acts">${btn("add-cred", t("add.cred"), `data-env="${e.id}"`)}${btn("edit-env", t("common.edit"), `data-id="${e.id}"`, "ghost")}</span></div>
      ${e.env === "live" ? `<small>${esc(t("env.liveWarn"))}</small>` : ""}${urlLine(t("f.login_url"), e.login_url)}${urlLine(t("f.api_url"), e.api_url)}
      ${e.notes ? `<small>${esc(e.notes)}</small>` : ""}${creds.filter((c) => c.environment_id === e.id).map(credHtml).join("") || `<small>${esc(t("env.noCreds"))}</small>`}</div>`;
  const general = creds.filter((c) => !c.environment_id || !envs.some((e) => e.id === c.environment_id));
  const canAddEnv = envs.length < ENVS.length;
  return `<section class="card"><div class="card-head"><h3>${esc(t("sec.environments"))}</h3><span class="acts">${canAddEnv ? btn("add-env", t("add.env")) : ""}${btn("add-cred", t("add.cred"), 'data-env=""')}</span></div>
    ${envs.map(card).join("") || `<small>${esc(t("env.empty"))}</small>`}
    ${general.length ? `<div class="env"><div class="card-head"><span>${badge("neutral", t("env.general"))}</span></div>${general.map(credHtml).join("")}</div>` : ""}</section>`;
}
