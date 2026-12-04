// Wizard step 5: review. One collapsible section per earlier step; opening the next one folds the previous and marks it checked.
import { esc } from "../core/util.js";
import { t } from "../core/i18n.js";
import { contactsOf, tenantContactsOf, CONTACT_SIDES } from "../core/wizardLogic.js";
import { allChecked } from "../core/reviewLogic.js";
import { stageLabel, tenantStageLabel } from "../core/enumLabels.js";
import { contactLine } from "./contactFields.js";

const SECTIONS = ["wiz.step1", "wiz.step2", "wiz.step3", "wiz.step4"];
const dl = (rows) => `<dl class="rv-dl">${rows.filter(([, v]) => v).map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join("") || `<small class="muted">${esc(t("wiz.rvEmpty"))}</small>`}</dl>`;
const list = (items) => (items.length ? `<ul class="rv-list">${items.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>` : `<small class="muted">${esc(t("wiz.rvEmpty"))}</small>`);

function basics(v) {
  return dl([[t("f.kind"), t(`kind.${v.kind}`)], [t("f.name"), v.name], [t("f.short_name"), v.short_name],
    [t("f.platform_type"), v.platform_type && t(`platform.${v.platform_type}`)], [t("wiz.platformStage"), stageLabel(v.stage)]]);
}

function details(v) {
  return dl([[t("f.status"), t(`status.${v.status}`)], [t("f.onboarding_date"), v.onboarding_date], [t("f.live_date"), v.live_date],
    [t("f.integration_types"), (v.integration_types || []).map((x) => t(`itype.${x}`)).join(", ")], [t("f.notes"), v.notes]]);
}

const contacts = (w) => CONTACT_SIDES.map((s) => `<h4 class="fsec">${esc(t(s === "party" ? "wiz.cParty" : "wiz.cLessen"))}</h4>${list(contactsOf(w.contacts, s).map(contactLine))}`).join("");

function mapping(w) {
  const line = (m) => `${w.values.name || "—"}${m.src_name ? ` : ${m.src_name}` : ""}${m.src_id ? ` (ID ${m.src_id})` : ""}  ⇄  ${[m.lessen_name, m.lessen_code].filter(Boolean).join(" ") || "—"}${m.tenant_type ? ` · ${t(`tenantType.${m.tenant_type}`)}` : ""}${m.stage_id ? ` · ${tenantStageLabel(m.stage_id)}` : ""}`;
  const people = (m) => tenantContactsOf(w.contacts, m.id).map((c) => `${t(c.side === "party" ? "wiz.srcShort" : "wiz.ownerShort")}: ${contactLine(c)}`);
  return list(w.maps.map((m) => [line(m), ...people(m)].join("\n")));
}

const BODY = [(w) => basics(w.values), (w) => details(w.values), contacts, mapping];

function sectionHtml(w, i) {
  const open = w.review.open.includes(i), done = w.review.checked.includes(i);
  const body = open ? `<div class="rv-body">${BODY[i](w)}<div class="rv-acts"><button type="button" class="ui-btn" data-size="sm" data-tone="ghost" data-act="step" data-step="${i}">${esc(t("common.edit"))}</button>
    <button type="button" class="ui-btn" data-size="sm" data-tone="primary" data-act="review-done" data-i="${i}">${esc(t(i + 1 < SECTIONS.length ? "wiz.rvNext" : "wiz.rvDone"))}</button></div></div>` : "";
  return `<section class="card rv" data-checked="${done}"><h3 class="rv-h"><button type="button" class="rv-head" data-act="review-toggle" data-i="${i}" aria-expanded="${open}">
    <span class="rv-title">${i + 1}. ${esc(t(SECTIONS[i]))}</span><span class="rv-mark" aria-label="${esc(t(done ? "wiz.checked" : "wiz.unchecked"))}">${done ? `✓ ${esc(t("wiz.checked"))}` : ""}</span><span class="rv-caret" aria-hidden="true">${open ? "▾" : "▸"}</span></button></h3>${body}</section>`;
}

export function reviewStepHtml(w) {
  const n = SECTIONS.length;
  const bar = `<div class="rv-bar"><small class="muted">${esc(t("wiz.rvCount", { n: w.review.checked.length, total: n }))}${allChecked(w.review, n) ? ` · ${esc(t("wiz.rvAll"))}` : ""}</small>
    <span class="acts"><button type="button" class="ui-btn" data-size="sm" data-tone="ghost" data-act="review-open-all">${esc(t("wiz.openAll"))}</button><button type="button" class="ui-btn" data-size="sm" data-tone="ghost" data-act="review-close-all">${esc(t("wiz.closeAll"))}</button></span></div>`;
  return `${bar}${SECTIONS.map((_, i) => sectionHtml(w, i)).join("")}`;
}
