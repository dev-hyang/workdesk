// HTML of the onboarding wizard: stepper, the five steps (basics · details · contacts · tenant mapping · review) and the button bar.
import { esc } from "../core/util.js";
import { t } from "../core/i18n.js";
import { formBar } from "../../shared/ui-form.js";
import { STEP_KEYS, LAST_STEP } from "../core/wizardLogic.js";
import { stageOpts } from "../core/enumLabels.js";
import { field } from "./formFields.js";
import { stepperHtml } from "./stepper.js";
import { contactsStepHtml } from "./wizardContacts.js";
import { mappingStepHtml } from "./wizardMapping.js";
import { reviewStepHtml } from "./wizardReview.js";
import { KINDS, STATUSES, STAGES, PLATFORMS, ITYPES, opts } from "./enums.js";

const grid = (fields, values) => `<div class="grid">${fields.map((f) => field(f, values)).join("")}</div>`;

const basicsFields = () => [
  { name: "kind", label: t("f.kind"), type: "select", options: opts("kind", KINDS) },
  { name: "name", label: t("f.name"), required: true }, { name: "short_name", label: t("f.short_name") },
  { name: "platform_type", label: t("f.platform_type"), type: "select", options: [{ v: "", l: "—" }, ...opts("platform", PLATFORMS)], hint: t("platform.hint") },
  { name: "stage", label: t("wiz.platformStage"), type: "select", options: stageOpts(STAGES), hint: t("wiz.platformStageHint") },
];

// (No email / address here: those belong to the people on the Contacts step. Values an older client already has are kept untouched.)
const detailFields = () => [
  { name: "status", label: t("f.status"), type: "select", options: opts("status", STATUSES), hint: t("wiz.statusHint") },
  { name: "onboarding_date", label: t("f.onboarding_date"), type: "date" }, { name: "live_date", label: t("f.live_date"), type: "date" },
  { name: "integration_types", label: t("f.integration_types"), type: "checks", options: opts("itype", ITYPES) },
  { name: "notes", label: t("f.notes"), type: "textarea", full: true },
];

/** Steps before the current one are "done" (green); each is a button that jumps back / ahead. */
const stepper = (w) => stepperHtml(STEP_KEYS.map((_, i) => ({
  label: t(`wiz.step${i + 1}`), state: i < w.step ? "done" : i === w.step ? "current" : "todo", attrs: `data-act="step" data-step="${i}"`, hidden: i < w.step ? t("state.done") : "",
})), { label: t("wiz.steps") });

const form = (n, title, fields, values) => `<section class="card"><h2 class="fsec">${esc(title)}</h2><form class="wiz-form" data-step="${n}" autocomplete="off">${grid(fields, values)}</form></section>`;

const STEPS = [
  (w) => form(0, t("sec.basics"), basicsFields(), w.values),
  (w) => form(1, t("sec.details"), detailFields(), w.values),
  contactsStepHtml, mappingStepHtml, reviewStepHtml,
];

function bar(w) {
  const last = w.step === LAST_STEP;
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
  return `<div class="page-head formhead"><div class="back-title"><button type="button" class="ui-btn" data-tone="ghost" data-act="cancel" aria-label="${esc(t("common.back"))}">‹ <span>${esc(t("common.back"))}</span></button><div><h1>${esc(title)}</h1><small class="muted">${esc(t("wiz.stepOf", { n: w.step + 1, total: STEP_KEYS.length }))}</small></div></div></div>
    <div class="formpage wizard">${stepper(w)}${STEPS[w.step](w)}${errs}${bar(w)}</div>`;
}
