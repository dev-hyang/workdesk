// The grouped portal list under the toolbar: one card per group, foldable (remembered on this device), at most LIMIT cards
// until "Show N more". Searching, picking a group or looking at the archived ones shows everything open (core/linkFold.js).
import { esc } from "../core/util.js";
import { t, getLang } from "../core/i18n.js";
import { data } from "../core/state.js";
import { hueMap, hueAttr } from "../core/groupHue.js";
import { sectionsOf } from "../core/linkGroups.js";
import { foldFamilies } from "../core/linkFamily.js";
import { inUse } from "../core/linkArchive.js";
import { isFolded, cutCards } from "../core/linkFold.js";
import { cardsHtml } from "./links.js";
import { countBadge, sectionCount } from "./linksStats.js";

const KEY = "wd-link-fold";
const prefs = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
const unfoldedAll = new Set();   // groups whose "Show more" was used on this visit

/** Remember that the user folded (true) or opened (false) a group. */
export function setFolded(key, folded) {
  const p = prefs();
  p[key] = folded ? 1 : 0;
  try { localStorage.setItem(KEY, JSON.stringify(p)); } catch { /* private mode: just not remembered */ }
}
export const showAllOf = (key) => unfoldedAll.add(key);

function ctxOf(all) {
  const used = new Set((data.usage || []).filter((u) => u.ref_type === "link" && u.count > 0).map((u) => u.ref_id));
  return { all, total: inUse(data.quick_link).length, used };
}

const ul = (cards) => (cards.length ? `<ul class="lrows">${cardsHtml(cards)}</ul>` : "");

function headHtml(s, title, folded, ctx) {
  const label = `${esc(title)} ${countBadge(sectionCount(s))}`;
  if (ctx.all) return `<h4 class="grp-h">${label}</h4>`;
  return `<h4 class="grp-h"><button type="button" class="grp-tog" data-act="grp-fold" data-key="${esc(s.key || "")}" aria-expanded="${!folded}"><span class="grp-chev" aria-hidden="true"></span>${label}</button></h4>`;
}

/** s = { key, own, subs: [{ label, links }] }; hueKey = its top-level group (the tint). */
function sectionHtml(s, title, hues, hueKey, ctx, p) {
  const folded = isFolded(s, p, ctx), key = s.key || "";
  const attrs = `class="card grp"${hueAttr(hues, hueKey)}${folded ? ' data-folded="1"' : ""}`;
  if (folded) return `<section ${attrs}>${headHtml(s, title, true, ctx)}</section>`;
  const parts = [{ cards: foldFamilies(s.own) }, ...s.subs.map((g) => ({ cards: foldFamilies(g.links), label: g.label, n: g.links.length }))];
  const cut = ctx.all || unfoldedAll.has(key) ? { parts, hidden: 0 } : cutCards(parts);
  const body = cut.parts.map((x) => (x.label == null ? ul(x.cards) : x.cards.length ? `<h5 class="subgrp">${esc(x.label)} ${countBadge(x.n)}</h5>${ul(x.cards)}` : "")).join("");
  const more = cut.hidden ? `<button type="button" class="ui-btn grp-more" data-tone="ghost" data-act="grp-more" data-key="${esc(key)}">${esc(t("links.showMore", { n: cut.hidden }))}</button>` : "";
  return `<section ${attrs}>${headHtml(s, title, false, ctx)}${body}${more}</section>`;
}

/** The list under the toolbar, grouped; `all` = searching / filtered / archived view (no folding, no limit). */
export function linksBodyHtml(links, all = true) {
  if (!data.quick_link.length) return `<div class="empty">${esc(t("links.empty"))}</div>`;
  if (!links.length) return `<div class="empty">${esc(t("links.noMatch"))}</div>`;
  const hues = hueMap(data.link_group), ctx = ctxOf(all), p = prefs();
  const sections = sectionsOf(links, data.link_group, getLang() === "zh" ? "zh" : "en"), top = sections[0];
  // One top-level group on show: its sub-groups become cards of their own, so a wide screen fills several columns instead of one tall card.
  if (sections.length === 1 && top.subs.length) {
    const own = top.own.length ? [sectionHtml({ key: top.key, own: top.own, subs: [] }, top.label || t("links.other"), hues, top.key, ctx, p)] : [];
    return [...own, ...top.subs.map((g) => sectionHtml({ key: g.key, own: g.links, subs: [] }, g.label, hues, top.key, ctx, p))].join("");
  }
  return sections.map((s) => sectionHtml(s, s.label || t("links.other"), hues, s.key, ctx, p)).join("");
}
