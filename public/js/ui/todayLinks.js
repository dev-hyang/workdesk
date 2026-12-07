// Today's quick-links card: most-used tiles first, then every group with its links as chips. A click opens the link in a new tab
// (editing happens on the Quick Links page); a group with more links than fit shows "+n more" that opens the page filtered to it.
import { esc, safeHref } from "../core/util.js";
import { t, getLang } from "../core/i18n.js";
import { data } from "../core/state.js";
import { topUsed } from "../core/rank.js";
import { NO_GROUP, sectionsOf, groupLabelOf } from "../core/linkGroups.js";
import { tagBadges } from "./links.js";
import { sectionCount, countBadge } from "./linksStats.js";

const TILES = 12, PER_GROUP = 8;
const lang = () => (getLang() === "zh" ? "zh" : "en");

/** The link as <a> (opens in a new tab, counted as a use) or a plain <span> when its address is not a safe web link. */
function opener(l, cls, inner) {
  const href = safeHref(l.url);
  return href ? `<a class="${cls}" href="${esc(href)}" target="_blank" rel="noopener noreferrer" data-link="${l.id}" title="${esc(l.url)}">${inner}</a>` : `<span class="${cls}">${inner}</span>`;
}

const tile = (l) => opener(l, "ltile", `<span class="lt-main"><strong>${esc(l.title)}</strong><small>${esc(groupLabelOf(l, data.link_group, lang()))}</small></span><span class="lgo" aria-hidden="true">↗</span>`);
const chip = (l) => opener(l, "chip", `<span class="chip-t">${esc(l.title)}</span>${tagBadges(l)}`);
const chips = (ls) => (ls.length ? `<div class="chips">${ls.map(chip).join("")}</div>` : "");

function groupHtml(s) {
  const own = s.own.slice(0, PER_GROUP), subs = s.subs.map((g) => ({ ...g, shown: g.links.slice(0, PER_GROUP) }));
  const hidden = sectionCount(s) - own.length - subs.reduce((n, g) => n + g.shown.length, 0);
  const subHtml = subs.map((g) => `<h5 class="subgrp">${esc(g.label)}</h5>${chips(g.shown)}`).join("");
  const more = hidden ? `<a class="tmore" href="#/links" data-side-group="${esc(s.key || NO_GROUP)}">${esc(t("today.more", { n: hidden }))}</a>` : "";
  return `<section class="tgrp"><h4 class="t-h">${esc(s.label || t("links.other"))} ${countBadge(sectionCount(s))}</h4>${chips(own)}${subHtml}${more}</section>`;
}

export function todayLinksHtml() {
  const head = `<div class="card-head"><h3>${esc(t("links.title"))}</h3><a href="#/links">${esc(t("nav.links"))} ›</a></div>`;
  if (!data.quick_link.length) return `${head}<p class="muted">${esc(t("links.empty"))}</p>`;
  const used = topUsed(data.quick_link, "link", data.usage, TILES);
  const tiles = used.length ? `<h4 class="t-h">★ ${esc(t("links.mostUsed"))}</h4><div class="ltiles">${used.map(tile).join("")}</div>` : "";
  return `${head}${tiles}<div class="tgroups">${sectionsOf(data.quick_link, data.link_group, lang()).map(groupHtml).join("")}</div>`;
}
