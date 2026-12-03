// Quick links: most-used row, grouped row cards (each opens the link detail page), add / bulk import; chips for Today.
import { esc, safeHref } from "../core/util.js";
import { t, getLang } from "../core/i18n.js";
import { data } from "../core/state.js";
import { topUsed } from "../core/rank.js";
import { KNOWN_TAGS } from "../core/linkImport.js";
import { sectionsOf } from "../core/linkGroups.js";
import { formMenu } from "../../shared/ui-form.js";
import { linkForm, importForm } from "./linkForms.js";
import { countBadge, sectionCount } from "./linksStats.js";

export { linkForm, importForm };

const MOST_USED = 6;

const tagBadges = (l) => (l.tags || []).map((k) => `<span class="ui-badge" data-tone="warn" data-size="sm">${esc(KNOWN_TAGS.includes(k) ? t(`tag.${k}`) : k)}</span>`).join("");

function chip(l) {
  const href = safeHref(l.url);
  const body = `${esc(l.title)}${tagBadges(l)}`;
  const link = href ? `<a class="chip" href="${esc(href)}" target="_blank" rel="noopener noreferrer" data-link="${l.id}" title="${esc(l.url)}">${body}</a>` : `<span class="chip">${body}</span>`;
  return `<span class="chip-wrap">${link}</span>`;
}

/** One link as a row card: title, badges, what it is for; the whole card opens the detail page. */
function rowCard(l) {
  const note = l.note ? `<small class="lnote">${esc(l.note)}</small>` : "";
  return `<li><a class="ui-row lrow" data-variant="card" href="#/links/${esc(l.id)}"><span class="lmain"><strong>${esc(l.title)}${tagBadges(l)}</strong>${note}</span><span class="lgo" aria-hidden="true">›</span></a></li>`;
}

/** Page header: title, Add (laptop) and a ⋯ menu with Import / Manage groups. */
export function linksHeadHtml() {
  const menu = formMenu([
    { label: t("links.import"), attrs: 'data-act="import-links"' },
    { label: t("groups.manage"), attrs: 'data-act="manage-groups"' },
  ], { label: t("common.more") });
  return `<div class="page-head"><h1>${esc(t("links.title"))}</h1><span class="acts"><button type="button" class="ui-btn hide-phone" data-size="sm" data-act="add-link">${esc(t("links.add"))}</button>${menu}</span></div>`;
}

/** The list under the filter bar. `filtering` hides the "most used" row (it would ignore the filters). */
export function linksBodyHtml(links, filtering) {
  if (!data.quick_link.length) return `<div class="empty">${esc(t("links.empty"))}</div>`;
  if (!links.length) return `<div class="empty">${esc(t("links.noMatch"))}</div>`;
  const used = filtering ? [] : topUsed(links, "link", data.usage, MOST_USED);
  const list = (ls) => `<ul class="lrows">${ls.map(rowCard).join("")}</ul>`;
  const sub = (s) => `<h5 class="subgrp">${esc(s.label)} ${countBadge(s.links.length)}</h5>${list(s.links)}`;
  const section = (title, own, subs = [], count = null) => `<section class="card grp"><h4>${esc(title)}${count == null ? "" : ` ${countBadge(count)}`}</h4>${own.length ? list(own) : ""}${subs.map(sub).join("")}</section>`;
  const lang = getLang() === "zh" ? "zh" : "en";
  return `${used.length ? section(`★ ${t("links.mostUsed")}`, used) : ""}${sectionsOf(links, data.link_group, lang).map((g) => section(g.label || t("links.other"), g.own, g.subs, sectionCount(g))).join("")}`;
}

/** Compact "most used" chips for the Today page (nothing when no link was ever opened). */
export function topLinksHtml() {
  const used = topUsed(data.quick_link, "link", data.usage, MOST_USED * 2);
  const body = used.length ? `<div class="chips">${used.map(chip).join("")}</div>` : `<p class="muted">${esc(t("links.empty"))}</p>`;
  return `<div class="card-head"><h3>★ ${esc(t("links.mostUsed"))}</h3><a href="#/links">${esc(t("nav.links"))} ›</a></div>${body}`;
}

/** Wire the add / import / manage buttons inside `el`. */
export function bindLinksCard(el) {
  el.addEventListener("click", (e) => {
    const b = e.target.closest("[data-act]");
    if (!b) return;
    const act = b.dataset.act;
    if (act === "add-link") linkForm();
    if (act === "import-links") importForm();
    if (act === "manage-groups") location.hash = "#/links/groups";
  });
}
