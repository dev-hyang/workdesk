// HTML pieces for the integration pages: lifecycle step cards, header badges, the integration row card.
import { esc } from "../core/util.js";
import { t } from "../core/i18n.js";
import { STEPS, STATES, currentStep, progress, startStepOf } from "../core/lifecycle.js";
import { badge } from "./detailParts.js";
import { stepperHtml } from "./stepper.js";

const TONE = { todo: "neutral", doing: "accent", done: "ok", skipped: "neutral", prior: "neutral" };
export const stateBadge = (state) => badge(TONE[state] || "neutral", t(`state.${state}`), `data-size="sm" data-icon="dot"${state === "skipped" || state === "prior" ? " data-outline" : ""}`);

/** "Now: Build" / "All steps finished" for one integration's steps. */
export function nowBadge(steps) {
  const cur = currentStep(steps);
  return cur ? badge("accent", t("intg.current", { step: t(`step.${cur.step}`) }), 'data-size="sm" data-icon="dot"') : badge("ok", t("intg.finished"), 'data-size="sm"');
}

export const progressText = (steps) => { const p = progress(steps); return t("intg.progress", { done: p.done, total: p.total }); };

const dates = (s) => [s.started_on && `${t("step.startedOn")} ${s.started_on}`, s.done_on && `${t("step.doneOn")} ${s.done_on}`].filter(Boolean).map(esc).join(" · ");

/** One lifecycle step: number, name, state (quick select), dates, summary; `extra` = the step's items (added in a later version). */
export function stepCardHtml(s, i, extra = "") {
  const sel = `<select data-act="step-state" data-id="${esc(s.id)}" aria-label="${esc(t("step.state"))}: ${esc(t(`step.${s.step}`))}">${STATES.map((v) => `<option value="${v}"${v === s.state ? " selected" : ""}>${esc(t(`state.${v}`))}</option>`).join("")}</select>`;
  return `<li class="step" data-state="${s.state}"><span class="step-n" aria-hidden="true">${i + 1}</span>
    <div class="step-body"><div class="step-head"><strong>${esc(t(`step.${s.step}`))}</strong>${stateBadge(s.state)}<span class="step-acts">${sel}<button type="button" class="ui-btn" data-tone="ghost" data-act="edit-step" data-id="${esc(s.id)}">${esc(t("common.edit"))}</button></span></div>
      ${dates(s) ? `<small class="muted">${dates(s)}</small>` : ""}${s.summary ? `<p class="step-sum">${esc(s.summary).replace(/\n/g, "<br>")}</p>` : ""}${extra}</div></li>`;
}

const STEPPER_STATE = { done: "done", prior: "done", doing: "current", skipped: "skip", todo: "todo" };

/** The lifecycle at a glance: one ui-stepper step per lifecycle step, spread over the page width. */
export const lifecycleStepperHtml = (steps) => stepperHtml(steps.map((s) => ({
  label: t(`step.${s.step}`), state: STEPPER_STATE[s.state] || "todo", hidden: t(`state.${s.state}`),
})), { label: t("wiz.steps") });

export const stepsListHtml = (steps, extraOf = () => "") => `<ol class="steps">${steps.map((s, i) => stepCardHtml(s, i, extraOf(s))).join("")}</ol>`;

/** Row card for an integration on a party page; `own` tints the platform's own integration. */
export function integrationCardHtml(it, steps, { own = false, tenant = "" } = {}) {
  const established = it.established ? badge("neutral", t("intg.established"), 'data-size="sm" data-outline') : "";
  return `<li class="ui-row int-card" data-variant="card"${own ? " data-own" : ""}><a class="pcard-link" href="#/i/${encodeURIComponent(it.id)}">
    <span class="pr-main"><strong>${esc(it.name)}</strong><small>${esc(tenant || t(own ? "intg.own" : "intg.plain"))}</small></span>
    <span class="pr-badges">${nowBadge(steps)}${established}</span><small class="pcard-meta">${esc(progressText(steps))}</small></a></li>`;
}

export { STEPS, startStepOf };
