// Field markup shared by the form page: describe fields, get accessible controls.
import { esc } from "../core/util.js";
import { whenAttrs, optsAttrs } from "./formWhen.js";

/** One <option>; `kw` = extra words the searchable dropdown (shared/ui-select.js) matches. */
const optionHtml = (o, v) => `<option value="${esc(o.v)}"${o.v === (v ?? "") ? " selected" : ""}${o.kw ? ` data-kw="${esc(o.kw)}"` : ""}>${esc(o.l)}</option>`;

/** Options with a `group` go into <optgroup label> blocks in the order of f.groups ([{ k, l }]); the others stay on top. */
function optionsHtml(f, v) {
  if (!f.groups) return f.options.map((o) => optionHtml(o, v)).join("");
  const loose = f.options.filter((o) => !o.group).map((o) => optionHtml(o, v)).join("");
  return loose + f.groups.map((g) => {
    const inGroup = f.options.filter((o) => o.group === g.k);
    return inGroup.length ? `<optgroup label="${esc(g.l)}">${inGroup.map((o) => optionHtml(o, v)).join("")}</optgroup>` : "";
  }).join("");
}

export function control(f, v) {
  const a = `name="${f.name}"${f.required ? " required" : ""}${f.placeholder ? ` placeholder="${esc(f.placeholder)}"` : ""}`;
  if (f.type === "select") return `<select ${a}${optsAttrs(f)}${f.search ? " data-search" : ""}>${optionsHtml(f, v)}</select>`;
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
