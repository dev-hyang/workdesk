// Today's quick-links card: most-used tiles first, then every group with its links as chips. A click opens the link in a new tab
// (editing happens on the Quick Links page); a group with more links than fit shows "+n more" that opens the page filtered to it.
import { inUse } from "../core/linkArchive.js";
import { esc } from "../core/util.js";
import { t, getLang } from "../core/i18n.js";
import { data } from "../core/state.js";
import { topUsed } from "../core/rank.js";
import { NO_GROUP, sectionsOf } from "../core/linkGroups.js";
import { hueMap, hueAttr, hueOfLink } from "../core/groupHue.js";
import { mostUsedCap } from "../core/prefs.js";
import { opener, tile } from "./linkTile.js";
import { tagBadges } from "./links.js";
import { sectionCount, countBadge } from "./linksStats.js";
import { foldFamilies } from "../core/linkFamily.js";
import { envButtons } from "./linkEnv.js";

const PER_GROUP = 8;
const lang = () => (getLang() === "zh" ? "zh" : "en");

const chip = (l) => opener(l, "chip", `<span class="chip-t">${esc(l.title)}</span>${tagBadges(l)}`);
/** A tool in several environments: its name, then an Open button per environment (Dev / Stage / | Prod). */
const famChip = (c) => `<span class="chip-fam"><span class="chip-t">${esc(c.name)}</span>${envButtons(c.links, c.name)}</span>`;
const cardOf = (c) => (c.kind === "fam" ? famChip(c) : chip(c.link));
const chips = (cards) => (cards.length ? `<div class="chips">${cards.map(cardOf).join("")}</div>` : "");
/** The first `n` cards (a tool counts once) and how many portals they hold. */
const firstCards = (ls, n) => { const cards = foldFamilies(ls).slice(0, n); return { cards, n: cards.reduce((k, c) => k + (c.kind === "fam" ? c.links.length : 1), 0) }; };

function groupHtml(s, hues) {
  const own = firstCards(s.own, PER_GROUP), subs = s.subs.map((g) => ({ ...g, shown: firstCards(g.links, PER_GROUP) }));
  const hidden = sectionCount(s) - own.n - subs.reduce((n, g) => n + g.shown.n, 0);
  const subHtml = subs.map((g) => `<h5 class="subgrp">${esc(g.label)}</h5>${chips(g.shown.cards)}`).join("");
  const more = hidden ? `<a class="tmore" href="#/links" data-side-group="${esc(s.key || NO_GROUP)}">${esc(t("today.more", { n: hidden }))}</a>` : "";
  return `<section class="tgrp"${hueAttr(hues, s.key)}><h4 class="t-h">${esc(s.label || t("links.other"))} ${countBadge(sectionCount(s))}</h4>${chips(own.cards)}${subHtml}${more}</section>`;
}

export function todayLinksHtml() {
  const links = inUse(data.quick_link);   // archived portals stay off Today
  const head = `<div class="card-head"><h3>${esc(t("links.title"))}</h3><a href="#/links">${esc(t("nav.links"))} ›</a></div>`;
  if (!links.length) return `${head}<p class="muted">${esc(t("links.empty"))}</p>`;
  const used = topUsed(links, "link", data.usage, mostUsedCap()), hues = hueMap(data.link_group);
  const tiles = used.length ? `<h4 class="t-h">★ ${esc(t("links.mostUsed"))}</h4><div class="ltiles">${used.map((l) => tile(l, hueOfLink(hues, l, data.link_group))).join("")}</div>` : "";
  return `${head}${tiles}<div class="tgroups">${sectionsOf(links, data.link_group, lang()).map((s) => groupHtml(s, hues)).join("")}</div>`;
}
