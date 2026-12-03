// ui-stepper HTML (styles: public/stepper.css). One control for the onboarding wizard and the integration lifecycle.
import { esc } from "../core/util.js";

const MARK = { done: "✓", skip: "–" };

/**
 * items: [{ label, state: "done" | "current" | "todo" | "skip", attrs?, hidden? }]
 * `attrs` (e.g. `data-act="step" data-step="2"`) turns the step into a button; without it the step is plain text.
 * `hidden` = extra screen-reader text for the state ("Done"); the current step is marked with aria-current="step".
 */
export function stepperHtml(items, { label = "" } = {}) {
  const li = (it, i) => {
    const tag = it.attrs ? "button" : "div", btn = it.attrs ? ` type="button" ${it.attrs}` : "";
    const cur = it.state === "current" ? ' aria-current="step"' : "";
    const sr = it.hidden ? `<span class="ui-sr">${esc(it.hidden)}</span>` : "";
    return `<li class="ui-step" data-state="${it.state}"><${tag} class="ui-step-in"${btn}${cur}><span class="ui-step-dot" aria-hidden="true">${MARK[it.state] || i + 1}</span><span class="ui-step-label">${esc(it.label)}${sr}</span></${tag}></li>`;
  };
  return `<ol class="ui-stepper"${label ? ` aria-label="${esc(label)}"` : ""}>${items.map(li).join("")}</ol>`;
}

/** Phone: the row scrolls sideways, so bring the current step into view (no page scroll). */
export function revealCurrentStep(root) {
  const cur = root.querySelector(".ui-stepper [aria-current]");
  if (!cur) return;
  const ol = cur.closest(".ui-stepper");
  ol.scrollLeft += cur.getBoundingClientRect().left - ol.getBoundingClientRect().left - 8;
}
