// Quick links card: most-used row, grouped chips, add / edit / bulk import.
import { esc, safeHref, uuid, toast } from "../core/util.js";
import { t } from "../core/i18n.js";
import { data, refresh } from "../core/state.js";
import { saveRow, deleteRow } from "../core/api.js";
import { topUsed } from "../core/rank.js";
import { parseLinks, KNOWN_TAGS } from "../core/linkImport.js";
import { openForm } from "./formKit.js";

const MOST_USED = 6;
const changed = async (msg) => { await refresh(); window.dispatchEvent(new Event("data-changed")); toast(t(msg)); };

const tagBadges = (l) => (l.tags || []).map((k) => `<span class="ui-badge" data-tone="warn" data-size="sm">${esc(KNOWN_TAGS.includes(k) ? t(`tag.${k}`) : k)}</span>`).join("");

function chip(l, edit) {
  const href = safeHref(l.url);
  const body = `${esc(l.title)}${tagBadges(l)}`;
  const link = href ? `<a class="chip" href="${esc(href)}" target="_blank" rel="noopener noreferrer" data-link="${l.id}" title="${esc(l.url)}">${body}</a>` : `<span class="chip">${body}</span>`;
  return `<span class="chip-wrap">${link}${edit ? `<button type="button" class="ui-btn" data-size="sm" data-tone="ghost" data-act="edit-link" data-id="${l.id}" aria-label="${esc(t("common.edit"))}: ${esc(l.title)}">✎</button>` : ""}</span>`;
}

/** HTML of the whole card. */
export function linksCardHtml(edit) {
  const links = data.quick_link;
  const used = topUsed(links, "link", data.usage, MOST_USED);
  const groups = new Map();
  for (const l of links) { const g = l.group_name || t("links.other"); (groups.get(g) || groups.set(g, []).get(g)).push(l); }
  const sorted = [...groups].sort(([a], [b]) => (a === t("links.other")) - (b === t("links.other")) || 0);
  const body = links.length
    ? `${used.length ? `<div class="grp"><h4>★ ${esc(t("links.mostUsed"))}</h4><div class="chips">${used.map((l) => chip(l, false)).join("")}</div></div>` : ""}
       ${sorted.map(([g, ls]) => `<div class="grp"><h4>${esc(g)}</h4><div class="chips">${ls.map((l) => chip(l, edit)).join("")}</div></div>`).join("")}`
    : `<p class="muted">${esc(t("links.empty"))}</p>`;
  const b = (act, label, tone = "") => `<button type="button" class="ui-btn" data-size="sm"${tone ? ` data-tone="${tone}"` : ""} data-act="${act}">${esc(label)}</button>`;
  return `<div class="card-head"><h3>${esc(t("links.title"))}</h3><span class="acts">${b("add-link", t("links.add"))}${b("import-links", t("links.import"), "ghost")}${links.length ? b("toggle-edit", t(edit ? "links.done" : "links.edit"), edit ? "primary" : "ghost") : ""}</span></div>${body}`;
}

export function linkForm(l = null) {
  const groups = [...new Set(data.quick_link.map((x) => x.group_name).filter(Boolean))];
  const fields = [
    { name: "title", label: t("f.name"), required: true },
    { name: "url", label: t("f.url"), type: "url", required: true, full: true, placeholder: "https://" },
    { name: "group_name", label: t("f.group"), list: groups },
    { name: "tags", label: t("f.tags"), type: "checks", options: KNOWN_TAGS.map((k) => ({ v: k, l: t(`tag.${k}`) })) },
  ];
  openForm({
    title: t("title.link"), fields, values: l || { tags: [] }, deleteName: l?.title,
    onSave: async (v) => { await saveRow("quick_link", l?.id || uuid(), { title: v.title, url: v.url, group_name: v.group_name, tags: v.tags }); await changed("common.saved"); },
    onDelete: l && (async () => { await deleteRow("quick_link", l.id); await changed("common.deleted"); }),
  });
}

export function importForm() {
  openForm({
    title: t("title.import"), fields: [{ name: "text", label: t("f.text"), type: "textarea", required: true, full: true, hint: t("links.importHint"), rows: 8 }],
    onSave: async ({ text }) => {
      const { items, errors } = parseLinks(text);
      if (errors.length) throw new Error(t("links.importBad", { lines: errors.join(", ") }));
      if (!items.length) throw new Error(t("links.importNone"));
      for (const it of items) await saveRow("quick_link", uuid(), it);
      await changed("common.saved");
    },
  });
}

/** Compact "most used" chips for the Today page (nothing when no link was ever opened). */
export function topLinksHtml() {
  const used = topUsed(data.quick_link, "link", data.usage, MOST_USED * 2);
  const body = used.length ? `<div class="chips">${used.map((l) => chip(l, false)).join("")}</div>` : `<p class="muted">${esc(t("links.empty"))}</p>`;
  return `<div class="card-head"><h3>★ ${esc(t("links.mostUsed"))}</h3><a href="#/links">${esc(t("nav.links"))} ›</a></div>${body}`;
}

/** Wire the add / import / edit buttons of linksCardHtml inside `el`; `repaint` redraws the card. */
export function bindLinksCard(el, state, repaint) {
  el.addEventListener("click", (e) => {
    const b = e.target.closest("[data-act]");
    if (!b) return;
    const act = b.dataset.act;
    if (act === "add-link") linkForm();
    if (act === "import-links") importForm();
    if (act === "toggle-edit") { state.edit = !state.edit; repaint(); }
    if (act === "edit-link") linkForm(data.quick_link.find((l) => l.id === b.dataset.id));
  });
}
