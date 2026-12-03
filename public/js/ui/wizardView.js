// HTML of the onboarding wizard: stepper, step 1 (basics + platform mapping), step 2 (details), mapping cards + inline editor.
import { esc } from "../core/util.js";
import { t } from "../core/i18n.js";
import { formBar } from "../../shared/ui-form.js";
import { groupFields } from "../core/formState.js";
import { isDirect, showMapping } from "../core/wizardLogic.js";
import { stageOpts } from "../core/enumLabels.js";
import { field } from "./formFields.js";
import { mapFields } from "./mapFields.js";
import { mapCardHtml } from "./mapCard.js";
import { KINDS, STATUSES, STAGES, PLATFORMS, ITYPES, opts } from "./enums.js";

const grid = (fields, values) => `<div class="grid">${fields.map((f) => field(f, values)).join("")}</div>`;

const basicsFields = () => [
  { name: "kind", label: t("f.kind"), type: "select", options: opts("kind", KINDS) },
  { name: "name", label: t("f.name"), required: true }, { name: "short_name", label: t("f.short_name") },
  { name: "platform_type", label: t("f.platform_type"), type: "select", options: [{ v: "", l: "—" }, ...opts("platform", PLATFORMS)], hint: t("platform.hint") },
  { name: "stage", label: t("wiz.platformStage"), type: "select", options: stageOpts(STAGES), hint: t("wiz.platformStageHint") },
];

const detailFields = () => [
  { name: "code", label: t("f.code") }, { name: "external_id", label: t("f.external_id") }, { name: "email", label: t("f.email"), type: "email" },
  { name: "status", label: t("f.status"), type: "select", options: opts("status", STATUSES) },
  { name: "onboarding_date", label: t("f.onboarding_date"), type: "date" }, { name: "live_date", label: t("f.live_date"), type: "date" },
  { name: "integration_types", label: t("f.integration_types"), type: "checks", options: opts("itype", ITYPES) },
  { name: "address", label: t("f.address"), full: true }, { name: "notes", label: t("f.notes"), type: "textarea", full: true },
];

function stepper(w) {
  const names = [t("wiz.step1"), t("wiz.step2")];
  return `<ol class="wiz-steps" aria-label="${esc(t("wiz.steps"))}">${names.map((n, i) => `<li><button type="button" data-act="step" data-step="${i}"${i === w.step ? ' aria-current="step"' : ""}><span class="wiz-num" aria-hidden="true">${i + 1}</span><span>${esc(n)}</span></button></li>`).join("")}</ol>`;
}

function editorHtml(w, direct) {
  const { draft, isNew } = w.edit;
  const secs = groupFields(mapFields({ direct, keepStage: draft.stage_id || "" })).map((g) => `<h4 class="fsec">${esc(g.title)}</h4>${grid(g.fields, draft)}`).join("");
  const remove = isNew ? "" : `<button type="button" class="ui-btn" data-tone="danger" data-act="map-remove">${esc(t("map.remove"))}</button>`;
  return `<li class="map-editor-li"><form class="map-editor" autocomplete="off" aria-label="${esc(t(isNew ? "map.new" : "map.edit"))}">${secs}
    <div class="map-editor-acts">${remove}<span class="grow"></span><button type="button" class="ui-btn" data-tone="ghost" data-act="map-cancel">${esc(t("common.cancel"))}</button><button type="submit" class="ui-btn" data-tone="primary">${esc(t("map.done"))}</button></div></form></li>`;
}

function mappingHtml(w) {
  const v = w.values;
  if (!showMapping(v, w.maps)) return "";
  const direct = isDirect(v), canAdd = !w.edit && !(direct && w.maps.length >= 1);
  const cards = w.maps.map((m) => mapCardHtml(m, v.name, w.edit?.id === m.id) + (w.edit?.id === m.id ? editorHtml(w, direct) : "")).join("");
  const adding = w.edit?.isNew ? editorHtml(w, direct) : "";
  const empty = !w.maps.length && !adding ? `<li class="empty"><small>${esc(t(direct ? "map.emptyOne" : "map.empty"))}</small></li>` : "";
  return `<section class="card map-sec"><div class="card-head"><div><h3>${esc(t(direct ? "map.titleOne" : "map.titleMany"))}</h3><small class="muted">${esc(t(direct ? "map.hintOne" : "map.hintMany"))}</small></div>
    ${canAdd ? `<button type="button" class="ui-btn" data-size="sm" data-act="add-map">${esc(t("map.add"))}</button>` : ""}</div><ul class="map-list">${cards}${adding}${empty}</ul></section>`;
}

function directBox(v) {
  if (!v.platform_type) return "";
  return `<label class="chk wiz-direct"><input type="checkbox" name="direct_map" value="1"${isDirect(v) ? " checked" : ""}> <span>${esc(t("wiz.direct"))}</span></label><small class="wiz-hint">${esc(t("wiz.directHint"))}</small>`;
}

function stepOne(w) {
  return `<section class="card"><h2 class="fsec">${esc(t("sec.basics"))}</h2><form class="wiz-form" data-step="0" autocomplete="off">${grid(basicsFields(), w.values)}${directBox(w.values)}</form></section>${mappingHtml(w)}`;
}

const stepTwo = (w) => `<section class="card"><h2 class="fsec">${esc(t("sec.details"))}</h2><form class="wiz-form" data-step="1" autocomplete="off">${grid(detailFields(), w.values)}</form></section>`;

function bar(w) {
  const last = w.step === 1;
  return formBar("wizard", [
    { role: "cancel", label: t("common.cancel"), attrs: 'data-act="cancel"' },
    w.step > 0 && { role: "back", label: t("wiz.back"), attrs: 'data-act="back"' },
    !last && { role: "next", label: t("wiz.next"), attrs: 'data-act="next"' },
    (last || w.editing) && { role: "save", label: t(w.editing ? "common.save" : "wiz.create"), attrs: 'data-act="save"' },
  ]);
}

export function wizardHtml(w) {
  const title = t(w.editing ? "title.party.edit" : "title.party.new");
  const errs = w.errors.length ? `<ul class="form-err wiz-err" role="alert">${w.errors.map((k) => `<li>${esc(t(k))}</li>`).join("")}</ul>` : "";
  return `<div class="page-head formhead"><div class="back-title"><button type="button" class="ui-btn" data-tone="ghost" data-act="cancel" aria-label="${esc(t("common.back"))}">‹ <span>${esc(t("common.back"))}</span></button><div><h1>${esc(title)}</h1><small class="muted">${esc(t("wiz.stepOf", { n: w.step + 1, total: 2 }))}</small></div></div></div>
    <div class="formpage wizard">${stepper(w)}${w.step === 0 ? stepOne(w) : stepTwo(w)}${errs}${bar(w)}</div>`;
}
