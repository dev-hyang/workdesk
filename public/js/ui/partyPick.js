// Inline "which client / vendor?" picker, shared by Quick add (Today) and the Vaults New menu: a select and a Continue button, no extra page.
import { esc } from "../core/util.js";
import { t } from "../core/i18n.js";
import { data } from "../core/state.js";

export const activeParties = () => data.party.filter((p) => p.status === "activated").sort((a, b) => a.name.localeCompare(b.name));

/** Fill `box` (and show it). `goAttr` is the data attribute the Continue button carries, e.g. "data-qa-go"; its value is `go`. */
export function showPartyPicker(box, { labelKey, goAttr, go }) {
  const list = activeParties();
  if (!list.length) { box.innerHTML = `<p class="muted">${esc(t("qa.noParty"))}</p>`; box.hidden = false; return; }
  const opts = list.map((p) => `<option value="${esc(p.id)}">${esc(p.name)} · ${esc(t(`kind.${p.kind}`))}</option>`).join("");
  box.innerHTML = `<label for="pick-sel">${esc(t(labelKey))}</label><div class="qa-row"><select id="pick-sel" aria-label="${esc(t(labelKey))}">${opts}</select>
    <button type="button" class="ui-btn" data-tone="primary" ${goAttr}="${esc(go)}">${esc(t("qa.go"))}</button></div>`;
  box.hidden = false;
  box.querySelector("select").focus();
}

/** The party chosen in the picker inside `root`, or undefined. */
export const pickedParty = (root) => data.party.find((p) => p.id === root.querySelector("#pick-sel")?.value);
