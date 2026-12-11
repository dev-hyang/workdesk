// Environments & credentials sub-page: a toolbar (search, environment, type, sort, collapse all) and one collapsible section for the
// platform plus one per tenant mapping. Inside, each environment lists its accounts as compact table rows (cards on a phone).
import { esc } from "../core/util.js";
import { t } from "../core/i18n.js";
import { data } from "../core/state.js";
import { buildSections, accountOf, SORTS } from "../core/envView.js";
import { toneOf } from "../core/expiry.js";
import { badge, btn, urlLine, copyAttrs } from "./detailParts.js";
import { secretBoxHtml } from "./credView.js";
import { ENVS, ENV_TONE, CRED_KINDS, opts } from "./enums.js";
import { freeTypeMap } from "./envChoices.js";

const view = { pid: "", q: "", env: "", kind: "", sort: "name" };   // survives re-renders while you stay on one client / vendor
const STORE = "wd-env-collapsed";
const closedSet = () => { try { return new Set(JSON.parse(sessionStorage.getItem(STORE) || "[]")); } catch { return new Set(); } };
const saveClosed = (s) => { try { sessionStorage.setItem(STORE, JSON.stringify([...s])); } catch { /* private mode: not remembered */ } };
const ctx = () => ({ order: ENVS, envName: (k) => t(`env.${k}`) });
const attrs = (env, map) => `data-env="${esc(env)}" data-map="${esc(map)}"`;
const head = () => `<div class="cred-row head" role="row"><span>${esc(t("col.name"))}</span><span>${esc(t("col.account"))}</span><span>${esc(t("col.secret"))}</span><span>${esc(t("col.expires"))}</span><span></span></div>`;

function rowHtml(c) {
  const acct = accountOf(c), tone = toneOf(c, data);   // inside its own warning window (or the employer default)
  const note = c.notes ? `<small class="muted c-note" title="${esc(c.notes)}">${esc(c.notes)}</small>` : "";
  return `<div class="cred-row" role="row"><div class="c-name"><strong>${esc(c.label)}</strong> ${badge("neutral", t(`ckind.${c.kind}`), 'data-size="sm"')}${note}</div>
    <div class="c-acct${acct ? "" : " c-empty"}" data-label="${esc(t("col.account"))}">${acct ? `<span class="c-val">${esc(acct)}</span>${btn("copy", t("common.copy"), copyAttrs(acct, t("col.account")), "ghost")}` : '<span class="muted">—</span>'}</div>
    <div class="c-secret" data-label="${esc(t("col.secret"))}">${secretBoxHtml(c, true)}</div>
    <div class="c-exp${c.expires_on ? "" : " c-empty"}" data-label="${esc(t("col.expires"))}">${c.expires_on ? (tone ? badge(tone, c.expires_on, 'data-size="sm"') : esc(c.expires_on)) : '<span class="muted">—</span>'}</div>
    <div class="c-act">${btn("edit-cred", t("common.edit"), `data-id="${c.id}"`, "ghost")}</div></div>`;
}

const table = (creds) => (creds.length ? `<div class="cred-table" role="table">${creds.map(rowHtml).join("")}</div>` : `<small class="muted">${esc(t("env.noCreds"))}</small>`);

function groupHtml(g, mapId) {
  const e = g.env, tag = g.fallback ? badge("neutral", t("env.platformUrls"), 'data-size="sm"') : "";
  const edit = g.fallback ? btn("add-env", t("env.useOwn"), `${attrs("", mapId)} data-type="${e.env}"`, "ghost") : btn("edit-env", t("common.edit"), `data-id="${e.id}"`, "ghost");
  return `<div class="env-grp" data-env="${e.env}"><div class="env-grp-head"><span class="env-name">${badge(ENV_TONE[e.env], t(`env.${e.env}`), e.env === "live" ? `title="${esc(t("env.liveWarn"))}"` : "")} ${tag}</span>
    <span class="env-urls">${urlLine(t("env.login"), e.login_url)}${urlLine(t("env.api"), e.api_url)}</span>
    <span class="acts">${btn("add-cred", t("add.cred"), attrs(e.id, mapId))}${edit}</span></div>${table(g.creds)}</div>`;
}

function sectionHtml(p, s, closed) {
  const n = s.loose.length + s.groups.reduce((k, g) => k + g.creds.length, 0), mapId = s.map ? s.map.id : "";
  const envs = [...new Set(s.groups.map((g) => t(`env.${g.env.env}`)))];
  const meta = [t(n === 1 ? "env.account1" : "env.accounts", { n }), ...(envs.length ? [envs.join(", ")] : [])].join(" · ");
  const canAddEnv = s.map || Object.values(freeTypeMap(p.id)).some((l) => l.length);
  const loose = s.loose.length ? `<div class="env-grp"><div class="env-grp-head"><span class="env-name">${badge("neutral", t("env.general"))}</span></div>${table(s.loose)}</div>` : "";
  const empty = s.groups.length || s.loose.length ? "" : `<small class="muted">${esc(t(s.map ? "env.tenantEmpty" : "env.empty"))}</small>`;
  return `<section class="card env-sec" data-sec="${esc(s.key)}"><div class="env-sec-head"><button type="button" class="env-sec-toggle" data-act="sec-toggle" data-key="${esc(s.key)}" aria-expanded="${!closed}">
    <span class="chev" aria-hidden="true"></span><h3>${esc(s.title || t(s.hasMaps ? "env.platformTitle" : "sec.environments"))}</h3><span class="muted env-meta">${esc(meta)}</span></button>
    <span class="acts">${canAddEnv ? btn("add-env", t("add.env"), attrs("", mapId), s.map ? "ghost" : "") : ""}${btn("add-cred", t("add.cred"), attrs("", mapId))}</span></div>
    <div class="env-sec-body"${closed ? " hidden" : ""}>${n ? head() : ""}${s.groups.map((g) => groupHtml(g, mapId)).join("")}${loose}${empty}</div></section>`;
}

function listHtml(p) {
  const r = buildSections(data, p.id, view, ctx()), closed = closedSet();
  const count = `<small class="env-count" aria-live="polite">${esc(t(r.filtered ? "env.countOf" : "env.count", { n: r.shown, m: r.total }))}</small>`;
  const body = r.sections.map((s) => sectionHtml(p, s, !r.filtered && closed.has(`${p.id}:${s.key}`))).join("");
  return count + (body || `<div class="empty"><strong>${esc(t("list.empty"))}</strong></div>`);
}

const allLabel = (p) => { const closed = closedSet(); return t(buildSections(data, p.id, {}, ctx()).sections.some((s) => !closed.has(`${p.id}:${s.key}`)) ? "env.collapseAll" : "env.expandAll"); };

function barHtml(p) {
  const sel = (name, label, options, all = true) => `<select data-ef="${name}" aria-label="${esc(label)}">${all ? `<option value="">${esc(label)}</option>` : ""}${options.map((o) => `<option value="${esc(o.v)}"${view[name] === o.v ? " selected" : ""}>${esc(o.l)}</option>`).join("")}</select>`;
  return `<div class="env-bar"><input class="q" type="search" data-ef="q" value="${esc(view.q)}" placeholder="${esc(t("env.search"))}" aria-label="${esc(t("env.search"))}" autocomplete="off">
    ${sel("env", t("env.allEnvs"), opts("env", ENVS))}${sel("kind", t("env.allKinds"), opts("ckind", CRED_KINDS))}${sel("sort", t("env.sortBy"), SORTS.map((v) => ({ v, l: t(`env.sort.${v}`) })), false)}
    <button type="button" class="ui-btn" data-act="sec-all" id="env-all">${esc(allLabel(p))}</button></div>`;
}

export function envsHtml(p) {
  if (view.pid !== p.id) Object.assign(view, { pid: p.id, q: "", env: "", kind: "", sort: "name" });
  return `${barHtml(p)}<div id="env-list">${listHtml(p)}</div>`;
}

const paint = (root, p) => { root.querySelector("#env-list").innerHTML = listHtml(p); root.querySelector("#env-all").textContent = allLabel(p); };

/** Search / filter / sort inputs re-draw only the list (the toolbar keeps its focus). */
export function bindEnvs(root, p) {
  root.oninput = root.onchange = (e) => { const f = e.target.dataset.ef; if (f) { view[f] = e.target.value; paint(root, p); } };
}

/** Section toggles; true when the click was one of them. */
export function envsClick(e, p) {
  const b = e.target.closest("[data-act=sec-toggle],[data-act=sec-all]");
  if (!b) return false;
  const root = e.currentTarget, closed = closedSet(), keys = buildSections(data, p.id, {}, ctx()).sections.map((s) => `${p.id}:${s.key}`);
  if (b.dataset.act === "sec-toggle") { const k = `${p.id}:${b.dataset.key}`; closed.has(k) ? closed.delete(k) : closed.add(k); }
  else if (keys.some((k) => !closed.has(k))) keys.forEach((k) => closed.add(k));
  else keys.forEach((k) => closed.delete(k));
  saveClosed(closed); paint(root, p);
  return true;
}
