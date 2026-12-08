// "Current filters" chip row under a filter bar (same idea as home-pantry's filters-wide.js): every changed filter is a chip,
// a tap removes that one, "Clear all" removes them all. The search word is a chip on laptop only (on a phone it is visible in the search box).
import { esc } from "../core/util.js";
import { t } from "../core/i18n.js";

/** Pure: [{ k, label }] for the search word (when non-empty) and every dropdown that is not "All" (a `noAll` field such as a sort order never counts). */
export function activeChips(values, fields) {
  const out = [];
  if (String(values.q || "").trim()) out.push({ k: "q", label: `${t("filter.search")}: ${String(values.q).trim()}` });
  for (const f of fields) {
    const o = !f.noAll && values[f.name] ? f.options.find((x) => x.v === values[f.name]) : null;
    if (o) out.push({ k: f.name, label: `${f.label}: ${o.l}` });
  }
  return out;
}

/** The inside of the chip row; "" when nothing is filtered. */
export function chipsInnerHtml(values, fields) {
  const chips = activeChips(values, fields);
  if (!chips.length) return "";
  const chip = (c) => `<button type="button" class="fchip" data-act="fchip" data-k="${esc(c.k)}" aria-label="${esc(t("filter.removeOne"))}: ${esc(c.label)}"><span>${esc(c.label)}</span><i aria-hidden="true">✕</i></button>`;
  return `${chips.map(chip).join("")}<button type="button" class="fchips-clear" data-act="fclearall">${esc(t("filter.clearAll"))}</button>`;
}

export const chipsHtml = (values, fields) => { const inner = chipsInnerHtml(values, fields); return `<div class="fchips" role="group" aria-label="${esc(t("filter.current"))}"${inner ? "" : " hidden"}>${inner}</div>`; };

const fire = (el, type) => el.dispatchEvent(new Event(type, { bubbles: true }));

/** Remove one filter ("q" = the search box); the page's own input / change handler repaints. */
export function resetOne(bar, k) {
  const el = k === "q" ? bar.querySelector('input[data-f="q"]') : bar.querySelector(`.fpanel [data-f="${k}"]`);
  if (!el || el.value === "" || (el.tagName === "SELECT" && !el.querySelector('option[value=""]'))) return;
  el.value = "";
  fire(el, k === "q" ? "input" : "change");
}

/** Reset the search box and every dropdown that has an "All" option. */
export function resetAll(bar, withSearch = true) {
  if (withSearch) resetOne(bar, "q");
  bar.querySelectorAll(".fpanel select[data-f]").forEach((s) => { if (s.value !== "" && s.querySelector('option[value=""]')) resetOne(bar, s.dataset.f); });
}
