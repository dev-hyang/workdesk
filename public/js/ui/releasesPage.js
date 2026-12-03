// 我的 › Release notes: search + filters + two views (by day / just lines), like home-pantry's release page.
import { esc } from "../core/util.js";
import { t, getLang } from "../core/i18n.js";
import { APP_VERSION } from "../core/version.js";
import { RELEASES } from "./releasesData.js";
import { filterBarHtml, syncFilterBar } from "./filterBar.js";
import { filterReleases, groupByDay, toLines } from "./releasesLogic.js";

const TONE = { new: "ok", better: "accent", fix: "warn" };
const KEY = "workdesk.rel.view";
const state = { q: "", k: "", range: "", view: localStorage.getItem(KEY) === "lines" ? "lines" : "day" };

const fields = () => [
  { name: "k", label: t("rel.type"), options: ["new", "better", "fix"].map((v) => ({ v, l: t(`rel.${v}`) })) },
  { name: "range", label: t("rel.time"), options: ["d7", "d30", "d90"].map((v) => ({ v, l: t(`rel.${v}`) })) },
];
const kindBadge = (k) => `<span class="ui-badge" data-tone="${TONE[k] || "neutral"}" data-size="sm">${esc(t(`rel.${k}`))}</span>`;
const verBadge = (v) => `<span class="ui-badge" data-tone="neutral" data-size="sm">v${esc(v)}${v === APP_VERSION ? ` · ${esc(t("rel.current"))}` : ""}</span>`;

function dayLabel(day, lang) {
  try { return new Date(`${day}T12:00:00`).toLocaleDateString(lang === "zh" ? "zh-CN" : "en-US", { year: "numeric", month: "short", day: "numeric", weekday: "short" }); } catch { return day; }
}
const releaseCard = (r, lang) => `<div class="rel-ver"><div class="card-head"><h3>${esc(r.title[lang])}</h3>${verBadge(r.v)}</div>
  <ul class="rel">${r.items.map((i) => `<li>${kindBadge(i.k)} ${esc(i[lang])}</li>`).join("")}</ul></div>`;

const dayView = (list, lang) => groupByDay(list).map((g) => `<section class="card"><h2 class="rel-day">${esc(dayLabel(g.day, lang))}</h2>${g.releases.map((r) => releaseCard(r, lang)).join("")}</section>`).join("");
const linesView = (list, lang) => `<section class="card"><ul class="rel rel-lines">${toLines(list, lang).map((l) => `<li>${kindBadge(l.k)} <span class="rel-text">${esc(l.text)}</span> <small class="rel-v">v${esc(l.v)}</small></li>`).join("")}</ul></section>`;

function viewToggle() {
  return `<div class="rel-seg" role="group" aria-label="${esc(t("rel.view"))}">${["day", "lines"].map((v) => `<button type="button" class="ui-btn" data-act="rel-view" data-v="${v}" aria-pressed="${state.view === v}">${esc(t(`rel.view.${v}`))}</button>`).join("")}</div>`;
}

function paint(root) {
  const lang = getLang() === "zh" ? "zh" : "en";
  const list = filterReleases(RELEASES, state, lang);
  const notes = list.reduce((n, r) => n + r.items.length, 0);
  root.querySelector("#relBody").innerHTML = list.length
    ? `<p class="muted rel-count">${esc(t("rel.count", { v: list.length, n: notes }))}</p>${state.view === "day" ? dayView(list, lang) : linesView(list, lang)}`
    : `<div class="empty">${esc(t("rel.empty"))}</div>`;
  root.querySelectorAll("[data-act=rel-view]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.v === state.view)));
  syncFilterBar(root, state, fields());
}

export function renderReleases(root) {
  root.innerHTML = `<div class="page-head"><h1>${esc(t("me.releases"))}</h1></div>
    ${filterBarHtml({ placeholder: t("rel.search"), values: state, fields: fields(), extra: viewToggle() })}<div id="relBody"></div>`;
  paint(root);
  root.oninput = (e) => { if (e.target.dataset.f === "q") { state.q = e.target.value; paint(root); } };
  root.onchange = (e) => { const f = e.target.dataset.f; if (f && f !== "q") { state[f] = e.target.value; paint(root); } };
  root.onclick = (e) => {
    const b = e.target.closest("[data-act=rel-view]");
    if (!b) return;
    state.view = b.dataset.v; localStorage.setItem(KEY, state.view); paint(root);
  };
}
