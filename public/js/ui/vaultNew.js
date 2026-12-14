// Vaults › New: one menu on every Vaults tab to add any kind of entry: a portal (a URL, a login, a password: any of them),
// a database connection, a machine or system without a web address, or a credential of a client / vendor. Same on this computer and on the web. A "+ New" button on a laptop, the round + on a phone.
import { esc } from "../core/util.js";
import { t } from "../core/i18n.js";
import { data } from "../core/state.js";
import { featuresOf } from "../core/features.js";
import { itemForm } from "./itemForms.js";
import { linkForm } from "./linkForms.js";
import { credForm } from "./forms.js";
import { fabHtml } from "./fab.js";
import { showPartyPicker, pickedParty } from "./partyPick.js";

const OPTIONS = [
  { k: "portal", icon: "🔗", need: "links" }, { k: "db", icon: "🗄️", need: "vault" }, { k: "host", icon: "🖥️", need: "vault" }, { k: "cred", icon: "🔑", need: "integrations" },
];
const options = () => { const f = featuresOf(data); return OPTIONS.filter((o) => f.includes(o.need)); };

/** Page header: title, the two Vaults tabs (`tabs`, from vaultTabsHtml) and the New button with its menu; the round + for phones goes after the page content. */
export function vaultHeadHtml(tabs = "") {
  const opts = options();
  const btn = opts.length ? `<div class="vnew-wrap"><button type="button" class="ui-btn hide-phone" data-tone="primary" data-vnew="toggle" aria-haspopup="menu" aria-expanded="false">+ ${esc(t("common.new"))} ▾</button>
    <div class="vnew-pop" role="menu" hidden>${opts.map((o) => `<button type="button" role="menuitem" class="ui-opt" data-vnew="${o.k}"><span aria-hidden="true">${o.icon}</span><span class="vnew-t"><strong>${esc(t(`vnew.${o.k}`))}</strong><small>${esc(t(`vnew.${o.k}Hint`))}</small></span></button>`).join("")}<div class="qa-pick" hidden></div></div></div>` : "";
  return `<div class="page-head vhead"><h1>${esc(t("int.vaults"))}</h1>${tabs}${btn}</div>`;
}
export const vaultFabHtml = () => (options().length ? fabHtml("vnew-toggle", t("common.new")) : "");

const setOpen = (root, open) => {
  const pop = root.querySelector(".vnew-pop");
  if (!pop) return;
  pop.toggleAttribute("data-open", open); pop.hidden = !open;
  root.querySelector("[data-vnew=toggle]")?.setAttribute("aria-expanded", String(open));
  root.querySelector("[data-act=vnew-toggle]")?.setAttribute("aria-expanded", String(open));
  if (!open) { const p = pop.querySelector(".qa-pick"); p.hidden = true; p.innerHTML = ""; }
};

/** Click handler for the menu; true when the click was for it. A click elsewhere on the page closes an open menu. */
export function onVaultNew(e, root) {
  const pop = root.querySelector(".vnew-pop");
  if (!pop) return false;
  const open = !pop.hidden;
  if (e.target.closest("[data-vnew=toggle],[data-act=vnew-toggle]")) { setOpen(root, !open); return true; }
  const go = e.target.closest("[data-vn-go]");
  if (go) { const p = pickedParty(root); if (p) credForm(p.id, null); return true; }
  const b = e.target.closest("[data-vnew]");
  if (!b) { if (open && !e.target.closest(".vnew-pop")) setOpen(root, false); return false; }
  if (b.dataset.vnew === "cred") { showPartyPicker(pop.querySelector(".qa-pick"), { labelKey: "qa.pick.cred", goAttr: "data-vn-go", go: "cred" }); return true; }
  setOpen(root, false);
  if (b.dataset.vnew === "portal") linkForm(); else itemForm(b.dataset.vnew);
  return true;
}
