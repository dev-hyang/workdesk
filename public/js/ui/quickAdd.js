// Today › Quick add: one row of shortcuts to create a link, client, vendor, integration, credential or personal account.
// Integration and credential belong to a client / vendor, so they first ask which one (inline select, no extra page).
import { esc } from "../core/util.js";
import { t } from "../core/i18n.js";
import { data } from "../core/state.js";
import { MODE } from "../core/mode.js";
import { linkForm } from "./linkForms.js";
import { partyForm, credForm } from "./forms.js";
import { integrationForm } from "./integrationForm.js";
import { itemForm } from "./itemForms.js";

/** Shortcuts in display order. `pick` = needs a client / vendor first; `local` = only exists on this computer. */
const ACTIONS = [
  { k: "link", icon: "🔗" }, { k: "client", icon: "🏢" }, { k: "vendor", icon: "🔌" },
  { k: "integration", icon: "🧩", pick: true }, { k: "cred", icon: "🔐", pick: true }, { k: "account", icon: "👤", local: true },
];
const visible = () => ACTIONS.filter((a) => !a.local || MODE === "local");

const activeParties = () => data.party.filter((p) => p.status === "activated").sort((a, b) => a.name.localeCompare(b.name));

export function quickAddHtml() {
  const b = (a) => `<button type="button" class="ui-btn qa-btn" data-qa="${a.k}"><span aria-hidden="true">${a.icon}</span> ${esc(t(`qa.${a.k}`))}</button>`;
  return `<section class="qadd" aria-label="${esc(t("qa.title"))}"><strong class="qa-t">＋ ${esc(t("qa.title"))}</strong><div class="qa-btns">${visible().map(b).join("")}</div><div class="qa-pick" hidden></div></section>`;
}

function showPicker(root, kind) {
  const box = root.querySelector(".qa-pick"), list = activeParties();
  if (!list.length) { box.innerHTML = `<p class="muted">${esc(t("qa.noParty"))}</p>`; box.hidden = false; return; }
  const opts = list.map((p) => `<option value="${esc(p.id)}">${esc(p.name)} · ${esc(t(`kind.${p.kind}`))}</option>`).join("");
  box.innerHTML = `<label for="qa-sel">${esc(t(`qa.pick.${kind}`))}</label><div class="qa-row"><select id="qa-sel" aria-label="${esc(t(`qa.pick.${kind}`))}">${opts}</select>
    <button type="button" class="ui-btn" data-tone="primary" data-qa-go="${kind}">${esc(t("qa.go"))}</button></div>`;
  box.hidden = false;
  box.querySelector("select").focus();
}

const OPEN = {
  link: () => linkForm(),
  client: () => partyForm(null, { kind: "client" }),
  vendor: () => partyForm(null, { kind: "vendor" }),
  account: () => itemForm("account"),
};

/** Click handler for the strip; returns true when the click was for it. */
export function onQuickAdd(e, root) {
  const go = e.target.closest("[data-qa-go]");
  if (go) {
    const party = data.party.find((p) => p.id === root.querySelector("#qa-sel")?.value);
    if (party) (go.dataset.qaGo === "integration" ? integrationForm(party) : credForm(party.id, null));
    return true;
  }
  const b = e.target.closest("[data-qa]");
  if (!b) return false;
  const a = ACTIONS.find((x) => x.k === b.dataset.qa);
  if (a.pick) showPicker(root, a.k); else OPEN[a.k]();
  return true;
}
