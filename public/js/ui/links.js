// Quick links card: most-used row, grouped chips, add / edit / bulk import.
import { esc, safeHref } from "../core/util.js";
import { t, getLang } from "../core/i18n.js";
import { data } from "../core/state.js";
import { topUsed } from "../core/rank.js";
import { KNOWN_TAGS } from "../core/linkImport.js";
import { groupLabelOf, groupKeyOf } from "../core/linkGroups.js";
import { formMenu } from "../../shared/ui-form.js";
import { linkForm, importForm } from "./linkForms.js";

export { linkForm, importForm };

const MOST_USED = 6;

const tagBadges = (l) => (l.tags || []).map((k) => `<span class="ui-badge" data-tone="warn" data-size="sm">${esc(KNOWN_TAGS.includes(k) ? t(`tag.${k}`) : k)}</span>`).join("");

function chip(l, edit) {
  const href = safeHref(l.url);
  const body = `${esc(l.title)}${tagBadges(l)}`;
  const link = href ? `<a class="chip" href="${esc(href)}" target="_blank" rel="noopener noreferrer" data-link="${l.id}" title="${esc(l.url)}">${body}</a>` : `<span class="chip">${body}</span>`;
  return `<span class="chip-wrap">${link}${edit ? `<button type="button" class="ui-btn" data-size="sm" data-tone="ghost" data-act="edit-link" data-id="${l.id}" aria-label="${esc(t("common.edit"))}: ${esc(l.title)}">✎</button>` : ""}</span>`;
}

/** Groups of the given (already filtered and sorted) links, in the groups' own order; "Other" (no group) last. */
function groupsOf(links) {
  const lang = getLang() === "zh" ? "zh" : "en", order = new Map(data.link_group.map((g, i) => [g.id, (g.sort ?? 0) * 1000 + i]));
  const groups = new Map();
  for (const l of links) {
    const key = groupKeyOf(l), label = groupLabelOf(l, data.link_group, lang) || t("links.other");
    (groups.get(key) || groups.set(key, { label, key, links: [] }).get(key)).links.push(l);
  }
  const rank = (g) => (!g.key ? Infinity : order.get(g.key) ?? 1e9);
  return [...groups.values()].sort((x, y) => rank(x) - rank(y) || x.label.localeCompare(y.label));
}

/** Page header: title, Add (laptop) and a ⋯ menu with Import / Edit links / Manage groups; "Done" shows while editing. */
export function linksHeadHtml(edit) {
  const menu = formMenu([
    { label: t("links.import"), attrs: 'data-act="import-links"' },
    data.quick_link.length ? { label: t(edit ? "links.done" : "links.edit"), attrs: 'data-act="toggle-edit"' } : null,
    { label: t("groups.manage"), attrs: 'data-act="manage-groups"' },
  ], { label: t("common.more") });
  const done = edit ? `<button type="button" class="ui-btn" data-size="sm" data-tone="primary" data-act="toggle-edit">${esc(t("links.done"))}</button>` : "";
  return `<div class="page-head"><h1>${esc(t("links.title"))}</h1><span class="acts">${done}<button type="button" class="ui-btn hide-phone" data-size="sm" data-act="add-link">${esc(t("links.add"))}</button>${menu}</span></div>`;
}

/** The list under the filter bar. `filtering` hides the "most used" row (it would ignore the filters). */
export function linksBodyHtml(edit, links, filtering) {
  if (!data.quick_link.length) return `<div class="empty">${esc(t("links.empty"))}</div>`;
  if (!links.length) return `<div class="empty">${esc(t("links.noMatch"))}</div>`;
  const used = filtering ? [] : topUsed(links, "link", data.usage, MOST_USED);
  const grp = (title, ls, e) => `<section class="card grp"><h4>${esc(title)}</h4><div class="chips">${ls.map((l) => chip(l, e)).join("")}</div></section>`;
  return `${used.length ? grp(`★ ${t("links.mostUsed")}`, used, false) : ""}${groupsOf(links).map((g) => grp(g.label, g.links, edit)).join("")}`;
}

/** Compact "most used" chips for the Today page (nothing when no link was ever opened). */
export function topLinksHtml() {
  const used = topUsed(data.quick_link, "link", data.usage, MOST_USED * 2);
  const body = used.length ? `<div class="chips">${used.map((l) => chip(l, false)).join("")}</div>` : `<p class="muted">${esc(t("links.empty"))}</p>`;
  return `<div class="card-head"><h3>★ ${esc(t("links.mostUsed"))}</h3><a href="#/links">${esc(t("nav.links"))} ›</a></div>${body}`;
}

/** Wire the add / import / edit buttons inside `el`; `repaint` redraws the page header and list. */
export function bindLinksCard(el, state, repaint) {
  el.addEventListener("click", (e) => {
    const b = e.target.closest("[data-act]");
    if (!b) return;
    const act = b.dataset.act;
    if (act === "add-link") linkForm();
    if (act === "import-links") importForm();
    if (act === "toggle-edit") { state.edit = !state.edit; repaint(); }
    if (act === "manage-groups") location.hash = "#/links/groups";
    if (act === "edit-link") linkForm(data.quick_link.find((l) => l.id === b.dataset.id));
  });
}
