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
import { fabHtml } from "./fab.js";

/** Shortcuts in display order. `pick` = needs a client / vendor first; `local` = only exists on this computer. */
const ACTIONS = [
  { k: "link", icon: "🔗", need: "links" }, { k: "client", icon: "🏢", need: "integrations" }, { k: "vendor", icon: "🔌", need: "integrations" },
  { k: "integration", icon: "🧩", pick: true, need: "integrations" }, { k: "cred", icon: "🔐", pick: true, need: "integrations" }, { k: "account", icon: "👤", local: true, need: "vault" },
];
const visible = (features) => ACTIONS.filter((a) => (!a.local || MODE === "local") && features.includes(a.need));

const activeParties = () => data.party.filter((p) => p.status === "activated").sort((a, b) => a.name.localeCompare(b.name));

export function quickAddHtml(features = ["links", "vault", "integrations"]) {
  if (!visible(features).length) return "";
  const b = (a) => `<button type="button" class="ui-btn qa-btn" data-qa="${a.k}"><span aria-hidden="true">${a.icon}</span> ${esc(t(`qa.${a.k}`))}</button>`;
  return `<section class="qadd" aria-label="${esc(t("qa.title"))}"><strong class="qa-t">＋ ${esc(t("qa.title"))}</strong><div class="qa-btns">${visible(features).map(b).join("")}</div><div class="qa-pick" hidden></div></section>${fabHtml("qa-toggle", t("qa.title"))}`;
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

/** Phone: the strip is a sheet above the round + button; laptop: the strip is always visible and the button is hidden by CSS. */
function setSheet(root, open) {
  const sheet = root.querySelector(".qadd"), fab = root.querySelector("[data-act=qa-toggle]");
  sheet.toggleAttribute("data-open", open);
  fab?.setAttribute("aria-expanded", String(open));
  if (!open) { const pick = sheet.querySelector(".qa-pick"); pick.hidden = true; pick.innerHTML = ""; }
}

/** Click handler for the strip; returns true when the click was for it. */
export function onQuickAdd(e, root) {
  const sheet = root.querySelector(".qadd");
  if (!sheet) return false;
  if (e.target.closest("[data-act=qa-toggle]")) { setSheet(root, !sheet.hasAttribute("data-open")); return true; }
  if (sheet.hasAttribute("data-open") && !e.target.closest(".qadd")) setSheet(root, false);   // tap outside closes the sheet
  const go = e.target.closest("[data-qa-go]");
  if (go) {
    const party = data.party.find((p) => p.id === root.querySelector("#qa-sel")?.value);
    if (party) (go.dataset.qaGo === "integration" ? integrationForm(party) : credForm(party.id, null));
    return true;
  }
  const b = e.target.closest("[data-qa]");
  if (!b) return false;
  const a = ACTIONS.find((x) => x.k === b.dataset.qa);
  if (a.pick) showPicker(root, a.k); else { setSheet(root, false); OPEN[a.k](); }
  return true;
}
