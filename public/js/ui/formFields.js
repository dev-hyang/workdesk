// Field markup shared by the form page: describe fields, get accessible controls.
import { esc } from "../core/util.js";
import { whenAttrs, optsAttrs } from "./formWhen.js";

export function control(f, v) {
  const a = `name="${f.name}"${f.required ? " required" : ""}${f.placeholder ? ` placeholder="${esc(f.placeholder)}"` : ""}`;
  if (f.type === "select") return `<select ${a}${optsAttrs(f)}>${f.options.map((o) => `<option value="${esc(o.v)}"${o.v === (v ?? "") ? " selected" : ""}>${esc(o.l)}</option>`).join("")}</select>`;
  if (f.type === "textarea") return `<textarea ${a} rows="${f.rows || 3}">${esc(v)}</textarea>`;
  if (f.type === "secret") return `<input type="password" autocomplete="new-password" spellcheck="false" ${a}${v ? ` value="${esc(v)}"` : ""}>`;   // v only after a language rebuild
  if (f.list) return `<input type="text" ${a} value="${esc(v)}" list="dl-${f.name}" autocomplete="off"><datalist id="dl-${f.name}">${f.list.map((x) => `<option value="${esc(x)}">`).join("")}</datalist>`;
  return `<input type="${f.type || "text"}" ${a} value="${esc(v)}">`;
}

export function field(f, values) {
  const v = values[f.name];
  if (f.type === "checks") {
    const boxes = f.options.map((o) => `<label class="chk"><input type="checkbox" name="${f.name}" value="${esc(o.v)}"${(v || []).includes(o.v) ? " checked" : ""}> ${esc(o.l)}</label>`);
    return `<fieldset class="fld full${f.chips ? " chips" : ""}"${whenAttrs(f)}><legend>${esc(f.label)}</legend><div>${boxes.join("")}</div>${f.hint ? `<small>${esc(f.hint)}</small>` : ""}</fieldset>`;
  }
  const hint = f.hint ? `<small>${esc(f.hint)}</small>` : "";
  return `<label class="fld${f.full ? " full" : ""}"${whenAttrs(f)}><span>${esc(f.label)}${f.required ? " *" : ""}</span>${control(f, v)}${hint}</label>`;
}

/** Form values: empty text -> null, checkbox groups -> arrays. */
export function readForm(form, fields) {
  const fd = new FormData(form), out = {};
  for (const f of fields.filter((x) => x.name)) {
    if (f.type === "checks") out[f.name] = fd.getAll(f.name);
    else { const s = String(fd.get(f.name) ?? "").trim(); out[f.name] = s === "" ? null : s; }
  }
  return out;
}
