// Today homepage: report link, search across clients + links, quick links, frequently opened clients.
import { inUse } from "../core/linkArchive.js";
import { esc, safeHref } from "../core/util.js";
import { t, getLang } from "../core/i18n.js";
import { data } from "../core/state.js";
import { track } from "../core/track.js";
import { topUsed } from "../core/rank.js";
import { norm, scoreFields, searchParties } from "../core/search.js";
import { renderPlanCard } from "./planCard.js";
import { todayLinksHtml } from "./todayLinks.js";
import { remindersHtml, overviewHtml } from "./todayParts.js";
import { quickAddHtml, onQuickAdd } from "./quickAdd.js";
import { featuresOf } from "../core/features.js";
import { onRenewClick } from "./expiryParts.js";
import { onRemIgnoreClick } from "./remIgnore.js";

const RESULTS_MAX = 6;

const partyRow = (p) => `<li class="ui-row"><a class="party-link" href="#/p/${encodeURIComponent(p.id)}"><span class="pr-main"><strong>${esc(p.name)}</strong><small>${[p.short_name, p.code].filter(Boolean).map(esc).join(" · ") || "&nbsp;"}</small></span><span class="ui-chev" aria-hidden="true">›</span></a></li>`;

function searchLinks(q) {
  return inUse(data.quick_link)
    .map((l) => ({ l, s: scoreFields(q, [{ text: norm(l.title), w: 3, fuzzy: true }, { text: norm(l.group_name), w: 1 }, { text: norm(l.url), w: 1 }]) }))
    .filter((x) => x.s).sort((a, b) => b.s - a.s).slice(0, RESULTS_MAX).map((x) => x.l);
}

export function resultsHtml(q) {
  const f = featuresOf(data);
  const parties = f.includes("integrations") ? searchParties(data, { q }).slice(0, RESULTS_MAX) : [], links = f.includes("links") ? searchLinks(q) : [];
  if (!parties.length && !links.length) return `<p class="muted">${esc(t("today.noResults"))}</p>`;
  const linkRow = (l) => `<li class="ui-row"><a class="party-link" href="${esc(safeHref(l.url) || "#")}" target="_blank" rel="noopener noreferrer" data-link="${l.id}"><span class="pr-main"><strong>${esc(l.title)}</strong><small>${esc(l.group_name || "")}</small></span><span class="ui-chev" aria-hidden="true">↗</span></a></li>`;
  return `${parties.length ? `<h4>${esc(t("today.clients"))}</h4><ul class="list">${parties.map(partyRow).join("")}</ul>` : ""}${links.length ? `<h4>${esc(t("today.links"))}</h4><ul class="list">${links.map(linkRow).join("")}</ul>` : ""}`;
}

function frequentHtml() {
  const top = topUsed(data.party, "party", data.usage, 5);
  if (!top.length) return "";
  return `<div class="card-head"><h3>${esc(t("clients.frequent"))}</h3><a href="#/int/clients">${esc(t("clients.viewAll"))} ›</a></div>
    ${top.length ? `<ul class="list">${top.map(partyRow).join("")}</ul>` : ""}`;
}

export function renderToday(root) {
  const date = new Date().toLocaleDateString(getLang() === "zh" ? "zh-CN" : "en-US", { weekday: "long", month: "long", day: "numeric" });
  const f = featuresOf(data), freq = f.includes("integrations") ? frequentHtml() : "", rail = `${overviewHtml(f)}${freq ? `<section class="card" id="freq">${freq}</section>` : ""}`;
  root.innerHTML = `<div class="page-head"><div><h1>${esc(t("nav.today"))}</h1><small>${esc(date)}${data.workspace.length > 1 ? ` · ${esc(data.workspace.find((w) => w.id === data.current)?.name || "")}` : ""}</small></div></div>
    <input class="q big" type="search" id="tq" placeholder="${esc(t(f.includes("integrations") ? "today.search" : "today.searchLinks"))}" aria-label="${esc(t("today.search"))}" autocomplete="off">
    <div id="tres" class="tres" aria-live="polite" hidden></div><section class="card plan-flat" id="plan"></section>${quickAddHtml(f)}${remindersHtml(f)}
    <div class="today${f.includes("links") ? "" : " no-main"}">${f.includes("links") ? `<section class="card" id="links">${todayLinksHtml()}</section>` : ""}
    <div class="t-rail">${rail}</div></div>`;
  renderPlanCard(root.querySelector("#plan"));

  const q = root.querySelector("#tq"), res = root.querySelector("#tres");
  q.addEventListener("input", () => { const v = q.value.trim(); res.hidden = !v; if (v) res.innerHTML = resultsHtml(v); });

  const onLink = (e) => { const id = e.target.closest("[data-link]")?.dataset.link; if (id) track("link", id); };
  // Assign (not addEventListener): `root` is reused by every page, so listeners would pile up and over-count.
  root.onclick = (e) => { if (!onRenewClick(e) && !onRemIgnoreClick(e) && !onQuickAdd(e, root)) onLink(e); };
  root.onauxclick = onLink;   // middle-click opens in a new tab too
}
