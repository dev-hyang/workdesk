// Client / vendor hub: a compact info card, then one entry row per section (tap = open that sub-page).
import { esc } from "../core/util.js";
import { t } from "../core/i18n.js";
import { data, childrenOf } from "../core/state.js";
import { mapsOf } from "../core/tenantView.js";
import { integrationsOf, ownIntegration, stepsOf, currentStep } from "../core/lifecycle.js";
import { showMapping } from "../core/wizardLogic.js";
import { stageLabel } from "../core/enumLabels.js";
import { badge } from "./detailParts.js";
import { STATUS_TONE } from "./enums.js";

const dot = (...bits) => bits.filter(Boolean).map(esc).join(" · ");

/** Sub-pages in display order: key, icon, title key. */
export const SUBS = [
  ["integrations", "🧩", "intg.section"], ["tenants", "🏢", "map.titleMany"], ["envs", "🔑", "sec.environments"],
  ["trace", "🛠️", "sec.trace"], ["contacts", "👥", "hub.contacts"], ["profile", "📇", "sec.profile"],
];

function summaries(p) {
  const its = integrationsOf(data, p.id), own = ownIntegration(data, p.id) || its[0];
  const now = own && currentStep(stepsOf(data, own.id));
  const links = data.integration_item.filter((x) => its.some((i) => i.id === x.integration_id)).length;
  const creds = childrenOf("credential", p.id).length, contacts = childrenOf("contact", p.id).filter((c) => !c.map_id);
  const lessen = contacts.filter((c) => c.side === "lessen").length;
  return {
    integrations: dot(its.length && t("hub.intg", { n: its.length }), now && t("intg.current", { step: t(`step.${now.step}`) }), links && t("hub.links", { n: links })),
    tenants: dot(mapsOf(data, p.id).length && t("hub.maps", { n: mapsOf(data, p.id).length })),
    envs: dot(childrenOf("environment", p.id).length && t("hub.envs", { n: childrenOf("environment", p.id).length }), creds && t("hub.creds", { n: creds })),
    trace: dot(childrenOf("trace", p.id).length && t("hub.trace", { n: childrenOf("trace", p.id).length })),
    contacts: dot(contacts.length - lessen && t("hub.people", { n: contacts.length - lessen }), lessen && t("hub.lessenPeople", { n: lessen })),
    profile: dot(p.code, p.external_id, p.notes && p.notes.split("\n")[0]),
  };
}

/** Sections that apply to this party (tenants only for platforms). */
export const visibleSubs = (p) => SUBS.filter(([k]) => k !== "tenants" || showMapping(p, childrenOf("tenant_map", p.id)));

export function entriesHtml(p) {
  const sum = summaries(p);
  const row = ([k, icon, title]) => `<li class="ui-row hub-row" data-variant="card"><a class="hub-link" href="#/p/${encodeURIComponent(p.id)}/${k}">
    <span class="hub-icon" aria-hidden="true">${icon}</span><span class="hub-main"><strong>${esc(t(title))}</strong><small>${sum[k] || esc(t("hub.empty"))}</small></span><span class="hub-go" aria-hidden="true">›</span></a></li>`;
  return `<ul class="hub-nav" aria-label="${esc(t("hub.sections"))}">${visibleSubs(p).filter(([k]) => k !== "profile").map(row).join("")}</ul>`;
}

/** The info card at the top of the hub: the facts you look up most; the rest is under "All details". */
export function summaryHtml(p) {
  const itypes = (p.integration_types || []).map((k) => badge("accent", t(`itype.${k}`), "data-size=\"sm\" data-outline")).join(" ");
  const fact = (label, v) => (v ? `<div><small>${esc(label)}</small><strong>${esc(v)}</strong></div>` : "");
  const facts = [fact(t("f.stage"), stageLabel(p.stage)), fact(t("f.code"), p.code), fact(t("f.external_id"), p.external_id), fact(t("f.onboarding_date"), p.onboarding_date), fact(t("f.live_date"), p.live_date)].join("");
  return `<section class="card hub-info"><div class="card-head"><h3>${esc(t("sec.profile"))}</h3>${p.status !== "activated" ? badge(STATUS_TONE[p.status] || "neutral", t(`status.${p.status}`), 'data-size="sm" data-icon="dot"') : ""}</div>
    ${facts ? `<div class="hub-facts">${facts}</div>` : ""}${itypes ? `<div class="badges hub-types">${itypes}</div>` : ""}
    ${p.notes ? `<p class="hub-notes">${esc(p.notes)}</p>` : ""}
    <a class="ui-btn" data-size="sm" data-tone="ghost" href="#/p/${encodeURIComponent(p.id)}/profile">${esc(t("hub.profileMore"))} ›</a></section>`;
}

/** ⋯ menu entries: the party's own actions plus quick adds that open the form straight away. */
export function menuItems(p, on) {
  const maps = showMapping(p, childrenOf("tenant_map", p.id));
  return [
    { label: t("party.vaults"), attrs: 'data-act="vaults"' },
    { label: t("add.contact"), attrs: 'data-act="add-contact" data-side="party"' },
    { label: t("add.env"), attrs: 'data-act="add-env"' },
    { label: t("add.cred"), attrs: 'data-act="add-cred" data-env=""' },
    { label: t("add.trace"), attrs: 'data-act="add-trace"' },
    maps && { label: t("map.add"), attrs: 'data-act="add-map"' },
    { label: t(on ? "party.deactivate" : "party.reactivate"), attrs: 'data-act="toggle"', tone: on ? "danger" : "" },
  ];
}
