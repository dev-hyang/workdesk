// Wizard step 4: tenant mapping (platform tenant ⇄ Lessen client / vendor): row cards + inline editor.
import { esc } from "../core/util.js";
import { t } from "../core/i18n.js";
import { groupFields } from "../core/formState.js";
import { showMapping } from "../core/wizardLogic.js";
import { field } from "./formFields.js";
import { mapFields } from "./mapFields.js";
import { mapCardHtml } from "./mapCard.js";
import { tenantContactsHtml } from "./wizardContacts.js";

const grid = (fields, values) => `<div class="grid">${fields.map((f) => field(f, values)).join("")}</div>`;

function editorHtml(w) {
  const { draft, isNew } = w.edit;
  const secs = groupFields(mapFields({ keepStage: draft.stage_id || "" })).map((g) => `<h4 class="fsec">${esc(g.title)}</h4>${grid(g.fields, draft)}`).join("");
  const remove = isNew ? "" : `<button type="button" class="ui-btn" data-tone="danger" data-act="map-remove">${esc(t("map.remove"))}</button>`;
  return `<li class="map-editor-li"><form class="map-editor" autocomplete="off" aria-label="${esc(t(isNew ? "map.new" : "map.edit"))}">${secs}
    <div class="map-editor-acts">${remove}<span class="grow"></span><button type="button" class="ui-btn" data-tone="ghost" data-act="map-cancel">${esc(t("common.cancel"))}</button><button type="submit" class="ui-btn" data-tone="primary">${esc(t("map.done"))}</button></div></form></li>${tenantContactsHtml(w, draft.id)}`;
}

export function mappingStepHtml(w) {
  if (!showMapping(w.values, w.maps)) return `<section class="card"><h3>${esc(t("map.titleMany"))}</h3><p class="muted">${esc(t("wiz.noPlatform"))}</p></section>`;
  const cards = w.maps.map((m) => mapCardHtml(m, w.values.name, w.edit?.id === m.id) + (w.edit?.id === m.id ? editorHtml(w) : "")).join("");
  const adding = w.edit?.isNew ? editorHtml(w) : "";
  const empty = !w.maps.length && !adding ? `<li class="empty"><small>${esc(t("map.empty"))}</small></li>` : "";
  return `<section class="card map-sec"><div class="card-head"><div><h3>${esc(t("map.titleMany"))}</h3><small class="muted">${esc(t("map.hintMany"))}</small></div>
    ${w.edit ? "" : `<button type="button" class="ui-btn" data-size="sm" data-act="add-map">${esc(t("map.add"))}</button>`}</div><ul class="map-list">${cards}${adding}${empty}</ul></section>`;
}
