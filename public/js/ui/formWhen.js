// Conditional fields: a field with `showWhen: { name, in: [...] }` is shown only while that other field holds one of the values.
// A hidden field is disabled, so it is skipped by validation and by readForm (it reads as empty).
export const whenAttrs = (f) => (f.showWhen ? ` data-when="${f.showWhen.name}" data-in="${f.showWhen.in.join(",")}"` : "");

export function applyWhen(form) {
  for (const el of form.querySelectorAll("[data-when]")) {
    const ctl = form.elements[el.dataset.when];
    const show = el.dataset.in.split(",").includes(ctl ? ctl.value : "");
    el.hidden = !show;
    el.querySelectorAll("input,select,textarea").forEach((c) => { c.disabled = !show; });
  }
}
