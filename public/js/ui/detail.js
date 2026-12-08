import { esc, toast, copyText } from "../core/util.js";
import { t } from "../core/i18n.js";
import { data, partyById } from "../core/state.js";
import { formMenu } from "../../shared/ui-form.js";
import { SUBS, entriesHtml, summaryHtml, menuItems, visibleSubs } from "./hubParts.js";
import { titleIsLong } from "../core/titleLen.js";
import { toggleActive } from "./partyActions.js";
import { partyForm, contactForm, envForm, credForm } from "./forms.js";
import { profileHtml, contactsHtml, badge } from "./detailParts.js";
import { envsHtml, bindEnvs, envsClick } from "./envsView.js";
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

const BODY = {
  profile: (p) => profileHtml(p), integrations: (p) => integrationsHtml(p) + integrationLinksHtml(p), tenants: (p) => mapsHtml(p),
  envs: (p) => envsHtml(p), trace: (p) => traceHtml(p), contacts: (p) => contactsHtml(p),
};

/** Hub (no `sub`): info card + one entry row per section. Sub-page: that section only, back goes to the hub. */
export function renderDetail(root, id, sub = "") {
  const p = partyById(id);
  const back = `#/int/${p?.kind === "vendor" ? "vendors" : "clients"}`;
  if (!p) { root.innerHTML = `<a class="back" href="#/int/clients">‹ ${esc(t("common.back"))}</a><div class="empty"><strong>${esc(t("err.notFound"))}</strong></div>`; return; }
  if (sub && !visibleSubs(p).some(([k]) => k === sub)) sub = "";
  const on = p.status === "activated";
  const menu = formMenu(menuItems(p, on), { label: t("common.more") });
  const backBtn = `<a class="ui-btn" data-tone="ghost" href="${sub ? `#/p/${encodeURIComponent(p.id)}` : back}" aria-label="${esc(t("common.back"))}">‹ <span>${esc(t("common.back"))}</span></a>`;
  const seq = seqPair("party", p.id, (x) => !!partyById(x), sub ? `/${sub}` : "");
  // Hub: just the name (on a phone a long name gives way to "Client" / "Vendor"; the full name is in the card below). Sub-page: its title + the name.
  const head = sub ? `<div class="sub-head"><h1>${esc(t(SUBS.find(([k]) => k === sub)[2]))}</h1><small class="muted">${esc(p.name)}</small></div>`
    : `<h1 class="hub-title"${titleIsLong(p.name) ? " data-long" : ""}><span class="t-name">${esc(p.name)}</span><span class="t-gen">${esc(t(`kind.${p.kind}`))}</span></h1>`;
  root.innerHTML = `<div class="page-head"><div class="back-title">${backBtn}<div>${head}</div></div><span class="acts">${menu}</span></div>
    ${seq.bar}${sub ? BODY[sub](p) : `<div class="hub-wide">${summaryHtml(p)}${entriesHtml(p)}</div>`}${seq.row}`;
  root.onclick = (e) => onClick(e, p);
  if (sub === "envs") bindEnvs(root, p);
}

async function onClick(e, p) {
  if (envsClick(e, p)) return;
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
    case "add-env": return envForm(p.id, null, b.dataset.map || null, b.dataset.type || null);
    case "edit-env": return envForm(p.id, byId("environment", id));
    case "add-cred": return credForm(p.id, env, null, b.dataset.map || null);
    case "edit-cred": return credForm(p.id, null, byId("credential", id));
    case "copy": return toast((await copyText(val)) ? t("common.copied") : t("err.generic", { msg: "clipboard" }));
    case "reveal": return revealInto(box, byId("credential", id), { copy: true });
    case "hide": return hideBox(box);
    case "copy-secret": return copySecret(box, k);
  }
}
