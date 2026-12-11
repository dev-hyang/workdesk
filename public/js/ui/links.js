// Quick links: most-used row, grouped row cards (each opens the link detail page), add / bulk import; chips for Today.
import { esc } from "../core/util.js";
import { t, getLang } from "../core/i18n.js";
import { data } from "../core/state.js";
import { topUsed } from "../core/rank.js";
import { hueMap, hueAttr, hueOfLink } from "../core/groupHue.js";
import { mostUsedCap } from "../core/prefs.js";
import { tile } from "./linkTile.js";
import { KNOWN_TAGS } from "../core/linkImport.js";
import { sectionsOf } from "../core/linkGroups.js";
import { formMenu } from "../../shared/ui-form.js";
import { linkForm, importForm } from "./linkForms.js";
import { countBadge, sectionCount } from "./linksStats.js";
import { methodOf, mfaOf } from "../core/loginModel.js";
import { foldFamilies } from "../core/linkFamily.js";
import { envButtons } from "./linkEnv.js";

/** 🔑 when the portal has a saved way to sign in (🛡 added when it also has extra verification); hover / screen reader say which way. */
function loginBadge(l) {
  const m = methodOf(l);
  if (m === "none" && !l.secret_enc) return "";
  const label = `${t("links.hasLogin")}: ${t(`lm.${m}`)}`;
  return ` <span class="ui-badge" data-size="sm" title="${esc(label)}" aria-label="${esc(label)}">🔑${mfaOf(l).length ? "🛡" : ""}</span>`;
}

export { linkForm, importForm };

export const tagBadges = (l) => (l.tags || []).map((k) => `<span class="ui-badge" data-tone="warn" data-size="sm">${esc(KNOWN_TAGS.includes(k) ? t(`tag.${k}`) : k)}</span>`).join("");

/** One link as a row card: title, badges, what it is for; the whole card opens the detail page. */
function rowCard(l) {
  const arch = l.archived_on ? ` <span class="ui-badge" data-size="sm" title="${esc(l.archived_on)}">${esc(t("links.archived"))}</span>` : "";
  const note = l.note ? `<small class="lnote">${esc(l.note)}</small>` : "";
  return `<li><a class="ui-row lrow" data-variant="card" href="#/links/${esc(l.id)}"><span class="lmain"><strong>${esc(l.title)}${tagBadges(l)}${loginBadge(l)}${arch}</strong>${note}</span><span class="lgo" aria-hidden="true">›</span></a></li>`;
}

/** One tool in several environments: the name (opens the first one's detail page, never the site) and an Open button per environment. */
function famCard(c) {
  const first = c.links[0], note = c.links.find((l) => l.note)?.note, tags = [...new Set(c.links.flatMap((l) => l.tags || []))];
  const login = c.links.map(loginBadge).find(Boolean) || "";   // 🔑 when any environment has a saved login
  const head = `<a class="lmain lfam-head" href="#/links/${esc(first.id)}"><strong>${esc(c.name)}${tagBadges({ tags })}${login}</strong>${note ? `<small class="lnote">${esc(note)}</small>` : ""}</a>`;
  return `<li><div class="ui-row lrow lfam" data-variant="card">${head}${envButtons(c.links, c.name)}</div></li>`;
}

/** A list of portals; portals of the same tool fold into one card. */
export const cardList = (ls) => `<ul class="lrows">${foldFamilies(ls).map((c) => (c.kind === "fam" ? famCard(c) : rowCard(c.link))).join("")}</ul>`;

/** Add (laptop) and the ⋯ menu with Import / Manage groups / Merge. */
export function linksActsHtml() {
  const menu = formMenu([
    { label: t("links.import"), attrs: 'data-act="import-links"' },
    { label: t("groups.manage"), attrs: 'data-act="manage-groups"' },
    { label: t("merge.menu"), attrs: 'data-act="merge-accounts"' },
  ], { label: t("common.more") });
  return `<button type="button" class="ui-btn hide-phone" data-size="sm" data-act="add-link">${esc(t("links.add"))}</button>${menu}`;
}

/** Page header: title + the actions (on a wide screen the actions live in the sticky toolbar instead, see portals.css). */
export const linksHeadHtml = () => `<div class="page-head"><h1>${esc(t("links.title"))}</h1><span class="acts">${linksActsHtml()}</span></div>`;

/** "Most used": one row of tiles under the dashboard (all links, not the filtered ones). Empty when nothing was opened yet. */
export function mostUsedHtml(links) {
  const used = topUsed(links, "link", data.usage, mostUsedCap()), hues = hueMap(data.link_group);
  if (!used.length) return "";
  return `<div class="card-head"><h3>★ ${esc(t("links.mostUsed"))}</h3></div><div class="used-row">${used.map((l) => tile(l, hueOfLink(hues, l, data.link_group))).join("")}</div>`;
}

/** The list under the filter bar, grouped; each top-level group has its own quiet tint. */
export function linksBodyHtml(links) {
  if (!data.quick_link.length) return `<div class="empty">${esc(t("links.empty"))}</div>`;
  if (!links.length) return `<div class="empty">${esc(t("links.noMatch"))}</div>`;
  const hues = hueMap(data.link_group);
  const list = cardList;
  const sub = (s) => `<h5 class="subgrp">${esc(s.label)} ${countBadge(s.links.length)}</h5>${list(s.links)}`;
  const section = (title, own, subs = [], count = null, key = "") => `<section class="card grp"${hueAttr(hues, key)}><h4>${esc(title)}${count == null ? "" : ` ${countBadge(count)}`}</h4>${own.length ? list(own) : ""}${subs.map(sub).join("")}</section>`;
  const lang = getLang() === "zh" ? "zh" : "en";
  const sections = sectionsOf(links, data.link_group, lang);
  // One top-level group on show (chosen from the tiles / filter): its sub-groups become cards of their own, so a wide screen fills several columns instead of one tall card.
  const flat = sections.length === 1 && sections[0].subs.length ? [...(sections[0].own.length ? [section(sections[0].label || t("links.other"), sections[0].own, [], sections[0].own.length, sections[0].key)] : []), ...sections[0].subs.map((s) => section(s.label, s.links, [], s.links.length, sections[0].key))] : null;
  return (flat || sections.map((g) => section(g.label || t("links.other"), g.own, g.subs, sectionCount(g), g.key))).join("");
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
    if (act === "merge-accounts") location.hash = "#/links/merge";
  });
}
