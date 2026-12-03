import { esc, toast, copyText } from "../core/util.js";
import { t } from "../core/i18n.js";
import { data, partyById } from "../core/state.js";
import { formMenu } from "../../shared/ui-form.js";
import { toggleActive } from "./partyActions.js";
import { partyForm, contactForm, envForm, credForm } from "./forms.js";
import { profileHtml, contactsHtml, envsHtml, badge } from "./detailParts.js";
import { traceHtml } from "./traceParts.js";
import { mapsHtml } from "./detailMaps.js";
import { mapForm } from "./mapForm.js";
import { integrationsHtml, integrationLinksHtml } from "./detailIntegrations.js";
import { integrationForm } from "./integrationForm.js";
import { traceForm, jiraBaseForm } from "./traceForms.js";
import { revealInto, hideBox, copySecret } from "./credView.js";
import { seqPair } from "./listNav.js";
import { stageLabel } from "../core/enumLabels.js";
import { STAGE_TONE, STATUS_TONE } from "./enums.js";

const byId = (table, id) => data[table].find((r) => r.id === id);

export function renderDetail(root, id) {
  const p = partyById(id);
  const back = `#/int/${p?.kind === "vendor" ? "vendors" : "clients"}`;
  if (!p) { root.innerHTML = `<a class="back" href="#/int/clients">‹ ${esc(t("common.back"))}</a><div class="empty"><strong>${esc(t("err.notFound"))}</strong></div>`; return; }
  const on = p.status === "activated";
  const menu = formMenu([
    { label: t("party.vaults"), attrs: 'data-act="vaults"' },
    { label: t(on ? "party.deactivate" : "party.reactivate"), attrs: 'data-act="toggle"', tone: on ? "danger" : "" },
  ], { label: t("common.more") });
  const tags = [badge("neutral", t(`kind.${p.kind}`)), badge(STAGE_TONE[p.stage] || "neutral", stageLabel(p.stage), 'data-icon="dot"'),
    p.platform_type ? badge("neutral", t(`platform.${p.platform_type}`), "data-outline") : "", on ? "" : badge(STATUS_TONE[p.status] || "neutral", t(`status.${p.status}`), 'data-icon="dot"'),
    p.short_name ? badge("neutral", p.short_name, "data-outline") : ""].join("");
  const backBtn = `<a class="ui-btn" data-tone="ghost" href="${back}" aria-label="${esc(t("common.back"))}">‹ <span>${esc(t("common.back"))}</span></a>`;
  const seq = seqPair("party", p.id, (x) => !!partyById(x));
  root.innerHTML = `<div class="page-head"><div class="back-title">${backBtn}<div><h1>${esc(p.name)}</h1><div class="badges">${tags}</div></div></div>
    <span class="acts"><button type="button" class="ui-btn" data-tone="primary" data-act="edit-party">${esc(t("common.edit"))}</button>${menu}</span></div>
    ${seq.row}${seq.bar}${profileHtml(p)}${integrationsHtml(p)}${integrationLinksHtml(p)}${mapsHtml(p)}${envsHtml(p)}${traceHtml(p)}${contactsHtml(p)}`;
  root.onclick = (e) => onClick(e, p);
}

async function onClick(e, p) {
  const b = e.target.closest("[data-act]");
  if (!b) return;
  const { act, id, side, env, val, k } = b.dataset;
  const box = b.closest(".secret-box");
  switch (act) {
    case "edit-party": return partyForm(p);
    case "toggle": return toggleActive(p);
    case "vaults": location.hash = `#/int/vaults/${encodeURIComponent(p.id)}`; return;
    case "start-int": return integrationForm(p, b.dataset.map ? byId("tenant_map", b.dataset.map) : null);
    case "add-map": return mapForm(p);
    case "open-map": return mapForm(p, byId("tenant_map", id));
    case "add-trace": return traceForm(p.id);
    case "edit-trace": return traceForm(p.id, byId("trace", id));
    case "jira-base": return jiraBaseForm();
    case "add-contact": return contactForm(p.id, side, null, b.dataset.map || null);
    case "edit-contact": return contactForm(p.id, side, byId("contact", id));
    case "add-env": return envForm(p.id);
    case "edit-env": return envForm(p.id, byId("environment", id));
    case "add-cred": return credForm(p.id, env);
    case "edit-cred": return credForm(p.id, null, byId("credential", id));
    case "copy": return toast((await copyText(val)) ? t("common.copied") : t("err.generic", { msg: "clipboard" }));
    case "reveal": return revealInto(box, byId("credential", id));
    case "hide": return hideBox(box);
    case "copy-secret": return copySecret(box, k);
  }
}
