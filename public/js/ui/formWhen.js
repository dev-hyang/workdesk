// Dynamic fields on the form page.
//  - `showWhen: { name, in: [...] }`: shown only while that other field holds one of the values. A hidden field is disabled, so validation
//    and readForm skip it (it reads as empty).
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

export function applyWhen(form) {
  repopulate(form);
  for (const el of form.querySelectorAll("[data-when]")) {
    const ctl = form.elements[el.dataset.when];
    const show = el.dataset.in.split(",").includes(ctl ? ctl.value : "");
    el.hidden = !show;
    el.querySelectorAll("input,select,textarea").forEach((c) => { c.disabled = !show; });
  }
}
