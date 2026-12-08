// Shared filter bar for list pages, one look everywhere (same pattern as home-pantry's filter button):
//   laptop (≥1100px): [search] [dropdown] [dropdown] … [extra controls], and under it a row of chips for what is filtered + "Clear all"
//   narrower:         [search] [⚙ Filters (n)]; the dropdowns open in a panel under the bar, the chips sit below as a swipeable row
//   phone (≤640px):   the panel is a bottom sheet with a Done button
// One markup for all of them; the layout is CSS (filters.css), so a page just calls filterBarHtml() and syncFilterBar().
import { esc } from "../core/util.js";
import { t } from "../core/i18n.js";
import { chipsHtml, chipsInnerHtml, resetOne, resetAll } from "./filterChips.js";

/** How many of the dropdown filters differ from "All". Pure: exported for tests. */
export const activeCount = (values, fields) => fields.filter((f) => !f.noAll && values[f.name]).length;

const ICON = `<svg class="fbar-ico" viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true" focusable="false"><path d="M2 6h16M2 14h16"/><circle cx="7" cy="6" r="2.2" fill="var(--surface)"/><circle cx="13" cy="14" r="2.2" fill="var(--surface)"/></svg>`;

/** fields: [{ name, label, options: [{ v, l }], noAll? }]; each select's first option reads "<label>: All" (not for a `noAll` field such as a sort order, which also never counts as an active filter). */
export function filterBarHtml({ placeholder, values, fields, extra = "" }) {
  const select = (f) => `<select data-f="${f.name}" aria-label="${esc(f.label)}">${f.noAll ? "" : `<option value="">${esc(f.label)}: ${esc(t("common.all"))}</option>`}${f.options.map((o) => `<option value="${esc(o.v)}"${values[f.name] === o.v ? " selected" : ""}>${esc(o.l)}</option>`).join("")}</select>`;
  const n = activeCount(values, fields);
  return `<div class="fbar"><input class="q" type="search" data-f="q" value="${esc(values.q)}" placeholder="${esc(placeholder)}" aria-label="${esc(placeholder)}" autocomplete="off">
    <button type="button" class="fbar-toggle" data-act="fbar" aria-expanded="false" aria-controls="fpanel">${ICON}<span>${esc(t("filter.button"))}</span> <span class="ui-badge fbar-count" data-shape="count" data-soft${n ? "" : " hidden"}>${n}</span></button>
    <div class="fbar-back" data-act="fdone"></div>
    <div class="fpanel" id="fpanel"><div class="fpanel-head"><b class="fpanel-title">${esc(t("filter.button"))}</b><button type="button" class="ui-btn fbar-clear" data-act="fclear"${n ? "" : " hidden"}>${esc(t("filter.clear"))}</button></div>${fields.map(select).join("")}${extra}<div class="fpanel-foot"><button type="button" class="ui-btn" data-tone="primary" data-act="fdone">${esc(t("common.done"))}</button></div></div>
    ${chipsHtml(values, fields)}</div>`;
}

/** Keep the count badge, the dropdown values and the chips in step with `values` after the page changed a filter itself (e.g. a stat tile). */
export function syncFilterBar(root, values, fields) {
  for (const f of fields) { const el = root.querySelector(`.fpanel [data-f="${f.name}"]`); if (el) el.value = values[f.name] || ""; }
  const n = activeCount(values, fields), badge = root.querySelector(".fbar-count");
  if (badge) { badge.textContent = String(n); badge.hidden = !n; }
  const clr = root.querySelector(".fbar-clear"); if (clr) clr.hidden = !n;
  const row = root.querySelector(".fchips");
  if (row) { const inner = chipsInnerHtml(values, fields); if (row.innerHTML !== inner) row.innerHTML = inner; row.hidden = !inner; }
}

const setOpen = (bar, open) => {
  bar.dataset.open = String(open);
  bar.querySelector(".fbar-toggle")?.setAttribute("aria-expanded", String(open));
};

// One document-level listener (pages re-render and reuse #main): toggle on the button, close on any click outside, on Done or on Esc.
if (typeof document !== "undefined") {   // (not in Node tests)
  document.addEventListener("click", (e) => {
    const own = e.target.closest?.(".fbar");
    document.querySelectorAll(".fbar[data-open=true]").forEach((bar) => { if (bar !== own) setOpen(bar, false); });
    if (!own) return;
    const act = e.target.closest("[data-act]")?.dataset.act;
    if (act === "fbar") setOpen(own, own.dataset.open !== "true");
    else if (act === "fdone") setOpen(own, false);
    else if (act === "fclear") resetAll(own, false);
    else if (act === "fclearall") resetAll(own);
    else if (act === "fchip") resetOne(own, e.target.closest("[data-k]").dataset.k);
  });
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    document.querySelectorAll(".fbar[data-open=true]").forEach((bar) => { setOpen(bar, false); bar.querySelector(".fbar-toggle")?.focus(); });
  });
}
