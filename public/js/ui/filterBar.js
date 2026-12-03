// Shared filter bar for list pages: [search box] [Filters (n)] + a panel with the dropdowns (and any `extra` controls).
// Phone: the panel opens on demand and floats over the list, so the list is not pushed down.
// Laptop (≥700px): the panel is laid out inline next to the search box and the button is hidden (pure CSS, same markup).
// Same idea as home-pantry's compact-filters.js, built in instead of rearranging the DOM at run time.
import { esc } from "../core/util.js";
import { t } from "../core/i18n.js";

/** How many of the dropdown filters differ from "All". Pure: exported for tests. */
export const activeCount = (values, fields) => fields.filter((f) => !f.noAll && values[f.name]).length;

/** fields: [{ name, label, options: [{ v, l }], noAll? }]; each select's first option reads "<label>: All" (not for a `noAll` field such as a sort order, which also never counts as an active filter). */
export function filterBarHtml({ placeholder, values, fields, extra = "" }) {
  const select = (f) => `<select data-f="${f.name}" aria-label="${esc(f.label)}">${f.noAll ? "" : `<option value="">${esc(f.label)}: ${esc(t("common.all"))}</option>`}${f.options.map((o) => `<option value="${esc(o.v)}"${values[f.name] === o.v ? " selected" : ""}>${esc(o.l)}</option>`).join("")}</select>`;
  const n = activeCount(values, fields);
  return `<div class="fbar"><input class="q" type="search" data-f="q" value="${esc(values.q)}" placeholder="${esc(placeholder)}" aria-label="${esc(placeholder)}" autocomplete="off">
    <button type="button" class="ui-btn fbar-toggle" data-act="fbar" aria-expanded="false" aria-controls="fpanel">⚙ ${esc(t("filter.button"))} <span class="ui-badge fbar-count" data-shape="count" data-soft${n ? "" : " hidden"}>${n}</span></button>
    <div class="fpanel" id="fpanel"><div class="fpanel-head"><b class="fpanel-title">${esc(t("filter.button"))}</b><button type="button" class="ui-btn fbar-clear" data-act="fclear"${n ? "" : " hidden"}>${esc(t("filter.clear"))}</button></div>${fields.map(select).join("")}${extra}</div></div>`;
}

/** Reset every non-sort dropdown to "All" and the search box to empty, then fire `change` so the page re-renders as usual. */
function clearFilters(bar) {
  bar.querySelectorAll(".fpanel select[data-f]").forEach((s) => {
    if (s.querySelector('option[value=""]') && s.value !== "") { s.value = ""; s.dispatchEvent(new Event("change", { bubbles: true })); }
  });
}

/** Keep the count badge and the dropdown values in step with `values` after the page changed a filter itself (e.g. a stat tile). */
export function syncFilterBar(root, values, fields) {
  for (const f of fields) { const el = root.querySelector(`.fpanel [data-f="${f.name}"]`); if (el) el.value = values[f.name] || ""; }
  const n = activeCount(values, fields), badge = root.querySelector(".fbar-count");
  if (badge) { badge.textContent = String(n); badge.hidden = !n; }
  const clr = root.querySelector(".fbar-clear"); if (clr) clr.hidden = !n;
}

const setOpen = (bar, open) => {
  bar.dataset.open = String(open);
  bar.querySelector(".fbar-toggle")?.setAttribute("aria-expanded", String(open));
};

// One document-level listener (pages re-render and reuse #main): toggle on the button, close on any click outside or on Esc.
if (typeof document !== "undefined") {   // (not in Node tests)
  document.addEventListener("click", (e) => {
    const own = e.target.closest?.(".fbar");
    document.querySelectorAll(".fbar[data-open=true]").forEach((bar) => { if (bar !== own) setOpen(bar, false); });
    if (own && e.target.closest(".fbar-toggle")) setOpen(own, own.dataset.open !== "true");
    if (own && e.target.closest(".fbar-clear")) clearFilters(own);
  });
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    document.querySelectorAll(".fbar[data-open=true]").forEach((bar) => { setOpen(bar, false); bar.querySelector(".fbar-toggle")?.focus(); });
  });
}
