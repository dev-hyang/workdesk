// Quick link detail page (#/links/<id>): what the portal is, where it lives, with Edit in the top-right corner.
import { esc, safeHref } from "../core/util.js";
import { t, getLang } from "../core/i18n.js";
import { data } from "../core/state.js";
import { track } from "../core/track.js";
import { groupLabelOf } from "../core/linkGroups.js";
import { KNOWN_TAGS } from "../core/linkImport.js";
import { linkForm } from "./linkForms.js";
import { seqPair } from "./listNav.js";

const lang = () => (getLang() === "zh" ? "zh" : "en");
const tagName = (k) => (KNOWN_TAGS.includes(k) ? t(`tag.${k}`) : k);

/** The address, then a compact Open button right behind it (replaces the big button under the card). */
function urlCell(l) {
  const href = safeHref(l.url);
  if (!href) return esc(l.url);
  const attrs = `href="${esc(href)}" target="_blank" rel="noopener noreferrer" data-link="${esc(l.id)}"`;
  return `<a ${attrs}>${esc(l.url)}</a><a class="ui-btn url-open" data-size="sm" data-tone="soft" ${attrs} aria-label="${esc(t("links.open"))}">↗ ${esc(t("links.open"))}</a>`;
}

function rows(l) {
  const group = groupLabelOf(l, data.link_group, lang());
  const tags = (l.tags || []).map((k) => `<span class="ui-badge" data-tone="warn" data-size="sm">${esc(tagName(k))}</span>`).join(" ");
  const note = l.note ? `<span class="pre">${esc(l.note)}</span>` : `<span class="muted">${esc(t("links.noNote"))}</span>`;
  return [[t("f.name"), esc(l.title)], [t("f.url"), urlCell(l), "url-cell"], [t("links.about"), note], [t("f.group"), esc(group || t("links.other"))], tags ? [t("f.tags"), tags] : null]
    .filter(Boolean).map(([k, v, cls]) => `<dt>${esc(k)}</dt><dd${cls ? ` class="${cls}"` : ""}>${v}</dd>`).join("");
}

export function renderLinkPage(root, id) {
  const l = data.quick_link.find((x) => x.id === id);
  if (!l) { location.hash = "#/links"; return; }   // deleted (or a stale link): back to the list
  const back = `<a class="ui-btn" data-tone="ghost" href="#/links" aria-label="${esc(t("common.back"))}">‹ <span>${esc(t("common.back"))}</span></a>`;
  const seq = seqPair("link", id, (x) => data.quick_link.some((q) => q.id === x));
  root.innerHTML = `<div class="page-head"><div class="back-title">${back}<h1>${esc(l.title)}</h1></div></div>
    ${seq.bar}<section class="card"><div class="card-head"><h3>${esc(t("links.section"))}</h3>
      <button type="button" class="ui-btn" data-tone="primary" data-act="edit-link">${esc(t("common.edit"))}</button></div><dl class="kv">${rows(l)}</dl></section>${seq.row}`;
  const onLink = (e) => { if (e.target.closest("[data-link]")) track("link", id); };
  root.onclick = (e) => { onLink(e); if (e.target.closest("[data-act=edit-link]")) linkForm(l); };
  root.onauxclick = onLink;
}
