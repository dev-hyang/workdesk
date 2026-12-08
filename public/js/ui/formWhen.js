// Dynamic fields on the form page.
//  - `showWhen: { name, in: [...] }`: shown only while that other field holds one of the values (a select's value, a single checkbox when ticked,
//    or any ticked box of a checkbox group). A hidden field is disabled, so validation and readForm skip it (it reads as empty), and a field that
//    depends on a hidden one is hidden too (fields are handled in page order).
//  - `optionsBy: { name, map: { <value of that field>: [{ v, l }] } }` (selects): the option list follows another field, keeping the
//    current choice when it is still on offer.
import { esc } from "../core/util.js";

export const whenAttrs = (f) => (f.showWhen ? ` data-when="${f.showWhen.name}" data-in="${f.showWhen.in.join(",")}"` : "");
export const optsAttrs = (f) => (f.optionsBy ? ` data-optsby="${esc(f.optionsBy.name)}" data-optsmap="${esc(JSON.stringify(f.optionsBy.map))}"` : "");

function repopulate(form) {
  for (const sel of form.querySelectorAll("select[data-optsby]")) {
    const ctl = form.elements[sel.dataset.optsby], list = JSON.parse(sel.dataset.optsmap)[ctl ? ctl.value : ""] || [], keep = sel.value;
    sel.innerHTML = list.map((o) => `<option value="${esc(o.v)}">${esc(o.l)}</option>`).join("");
    sel.value = list.some((o) => o.v === keep) ? keep : list[0]?.v ?? "";
  }
}

/** The values a controlling field currently holds: [] when it is hidden, unticked or has no ticked box. */
export function valuesOf(form, name) {
  const ctl = form.elements[name];
  if (!ctl) return [""];
  if (typeof RadioNodeList !== "undefined" && ctl instanceof RadioNodeList) return [...ctl].filter((c) => c.checked && !c.disabled).map((c) => c.value);
  if (ctl.type === "checkbox") return ctl.checked && !ctl.disabled ? [ctl.value] : [];
  return ctl.disabled ? [] : [ctl.value];
}

export function applyWhen(form) {
  repopulate(form);
  for (const el of form.querySelectorAll("[data-when]")) {
    const want = el.dataset.in.split(","), show = valuesOf(form, el.dataset.when).some((v) => want.includes(v));
    el.hidden = !show;
    el.querySelectorAll("input,select,textarea").forEach((c) => { c.disabled = !show; });
  }
}
