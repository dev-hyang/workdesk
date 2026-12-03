// What sits under a lifecycle step: stakeholders, requirements, support notes, docs, meetings, links.
import { esc, safeHref } from "../core/util.js";
import { t } from "../core/i18n.js";
import { KINDS, countKinds } from "../core/items.js";

const ICON = { stakeholder: "👤", requirement: "📋", support: "🛠", doc: "📄", meeting: "🗓", link: "🔗" };

const link = (url) => { const h = safeHref(url); return h ? `<a href="${esc(h)}" target="_blank" rel="noopener noreferrer">${esc(url)}</a>` : esc(url); };

/** Second line of an item row, by kind. */
function detail(i) {
  const bits = [i.role && esc(i.role), i.email && `<a href="mailto:${esc(i.email)}">${esc(i.email)}</a>`, i.phone && esc(i.phone), i.happened_on && esc(i.happened_on),
    i.link_type && esc(t(`ltype.${i.link_type}`)), i.url && link(i.url)].filter(Boolean);
  return bits.join(" · ");
}

export function itemRowHtml(i) {
  return `<li class="sitem"><span class="sitem-icon" aria-hidden="true">${ICON[i.kind]}</span><div class="sitem-main"><strong>${esc(i.title)}</strong>
    ${detail(i) ? `<small>${detail(i)}</small>` : ""}${i.body ? `<small class="sitem-body">${esc(i.body).replace(/\n/g, "<br>")}</small>` : ""}</div>
    <button type="button" class="ui-btn" data-tone="ghost" data-act="edit-item" data-id="${esc(i.id)}" aria-label="${esc(t("common.edit"))}: ${esc(i.title)}">✎</button></li>`;
}

const addSelect = (step) => `<select class="add-item" data-act="add-item" data-step="${esc(step)}" aria-label="${esc(t("item.add"))}"><option value="">＋ ${esc(t("item.add"))}</option>${KINDS.map((k) => `<option value="${k}">${ICON[k]} ${esc(t(`item.${k}`))}</option>`).join("")}</select>`;

/** The items block of one step card: counts in the summary, the list, and the Add picker. `open` = expanded (current step). */
export function stepItemsHtml(items, step, open) {
  const counts = countKinds(items), sum = KINDS.filter((k) => counts[k]).map((k) => `${ICON[k]} ${counts[k]}`).join("  ");
  const groups = KINDS.filter((k) => counts[k]).map((k) => `<h5>${esc(t(`item.${k}s`))}</h5><ul class="sitems">${items.filter((i) => i.kind === k).map(itemRowHtml).join("")}</ul>`).join("");
  return `<details class="step-items"${open ? " open" : ""}><summary>${esc(t("item.title"))}${sum ? ` <span class="muted">${sum}</span>` : ""}</summary>${groups || `<small class="muted">${esc(t("item.empty"))}</small>`}${addSelect(step)}</details>`;
}
