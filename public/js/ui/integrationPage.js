// One integration: header, tabs (Procedure · Profile), and the lifecycle steps.
import { esc } from "../core/util.js";
import { t } from "../core/i18n.js";
import { data, partyById } from "../core/state.js";
import { saveRow } from "../core/api.js";
import { stepsOf, stateChange, currentStep } from "../core/lifecycle.js";
import { formMenu } from "../../shared/ui-form.js";
import { profileHtml, badge } from "./detailParts.js";
import { mapCardHtml } from "./mapCard.js";
import { integrationForm, stepForm } from "./integrationForm.js";
import { stepsListHtml, nowBadge, progressText, lifecycleStepperHtml } from "./integrationParts.js";
import { revealCurrentStep } from "./stepper.js";
import { changed } from "./forms.js";
import { itemsOf, itemsOfStep } from "../core/items.js";
import { stepItemsHtml } from "./stepItems.js";
import { openItemForm } from "./stepItemForm.js";
import { renderLinksTab } from "./integrationLinks.js";
import { seqPair } from "./listNav.js";

const TABS = ["procedure", "links", "profile"];

const tabsHtml = (id, tab) => `<nav class="itabs" aria-label="${esc(t("intg.tabs"))}">${TABS.map((k) => `<a href="#/i/${encodeURIComponent(id)}/${k}"${tab === k ? ' aria-current="page"' : ""}>${esc(t(`intg.tab.${k}`))}</a>`).join("")}</nav>`;

function profileTab(party, map) {
  const link = `<a class="ui-btn" data-size="sm" href="#/p/${encodeURIComponent(party.id)}">${esc(t("intg.openParty", { name: party.name }))}</a>`;
  return `${map ? `<section class="card"><div class="card-head"><h3>${esc(t("map.titleOne"))}</h3></div><ul class="map-list">${mapCardHtml(map, party.name)}</ul></section>` : ""}
    <div class="card-head" style="margin:0 2px 8px"><span></span>${link}</div>${profileHtml(party)}`;
}

export function renderIntegration(root, id, tab = "procedure") {
  const it = data.integration.find((x) => x.id === id), party = it && partyById(it.party_id);
  if (!it || !party) { root.innerHTML = `<a class="ui-btn" data-tone="ghost" href="#/int/clients">‹ ${esc(t("common.back"))}</a><div class="empty"><strong>${esc(t("err.notFound"))}</strong></div>`; return; }
  const map = it.map_id ? data.tenant_map.find((m) => m.id === it.map_id) : null, steps = stepsOf(data, id), items = itemsOf(data, id), now = currentStep(steps);
  const menu = formMenu([{ label: t("common.edit"), attrs: 'data-act="edit-int"' }], { label: t("common.more") });
  const seq = seqPair("integration", id, (x) => data.integration.some((i) => i.id === x), tab === "procedure" ? "" : `/${tab}`);
  const sub = [party.name, map && (map.lessen_name || map.src_name)].filter(Boolean).map(esc).join(" · ");
  root.innerHTML = `<div class="page-head"><div class="back-title"><a class="ui-btn" data-tone="ghost" href="#/p/${encodeURIComponent(party.id)}" aria-label="${esc(t("common.back"))}">‹ <span>${esc(t("common.back"))}</span></a>
      <div><h1>${esc(it.name)}</h1><small class="muted">${sub}</small><div class="badges">${nowBadge(steps)}${it.established ? badge("neutral", t("intg.established"), 'data-size="sm" data-outline') : ""}<small class="muted">${esc(progressText(steps))}</small></div></div></div>
      <span class="acts">${menu}</span></div>${seq.bar}${tabsHtml(id, tab)}
    ${tab === "profile" ? profileTab(party, map) : tab === "links" ? '<div id="ilinks"></div>' : `<section class="card">${lifecycleStepperHtml(steps)}</section>${it.history_note ? `<section class="card"><small class="muted">${esc(t("intg.history"))}</small><p class="step-sum">${esc(it.history_note).replace(/\n/g, "<br>")}</p></section>` : ""}${stepsListHtml(steps, (s) => stepItemsHtml(itemsOfStep(items, s.step), s.step, s.id === now?.id))}`}${seq.row}`;
  if (tab === "links") renderLinksTab(root.querySelector("#ilinks"), it, items);
  revealCurrentStep(root);
  root.onclick = (e) => {
    const b = e.target.closest("[data-act]");
    if (b?.dataset.act === "edit-int") integrationForm(party, map, it);
    if (b?.dataset.act === "edit-item") openItemForm(it, { item: items.find((x) => x.id === b.dataset.id) });
    if (b?.dataset.act === "edit-step") stepForm(steps.find((s) => s.id === b.dataset.id));
  };
  root.onchange = async (e) => {
    const add = e.target.closest("[data-act=add-item]");
    if (add) { const kind = add.value; add.value = ""; if (kind) openItemForm(it, { kind, step: add.dataset.step }); return; }
    const sel = e.target.closest("[data-act=step-state]");
    if (!sel) return;
    const row = steps.find((s) => s.id === sel.dataset.id);
    await saveRow("integration_step", row.id, { integration_id: row.integration_id, step: row.step, ...stateChange(row, sel.value, new Date().toISOString().slice(0, 10)) });
    await changed("common.saved");
  };
}
