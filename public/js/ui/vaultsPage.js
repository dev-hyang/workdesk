// Integrations › Vaults: every credential of every client and vendor, with the shared filter bar (type, environment, eye = show secrets).
import { esc, copyText, toast } from "../core/util.js";
import { t } from "../core/i18n.js";
import { data, partyById } from "../core/state.js";
import { onLockChange } from "../core/vault.js";
import { searchCreds } from "../core/credSearch.js";
import { track } from "../core/track.js";
import { revealInto, hideBox, copySecret } from "./credView.js";
import { credSectionsHtml, credCardHtml, setVaultFolded, showAllCreds } from "./vaultSections.js";
import { credForm } from "./forms.js";
import { filterBarHtml, syncFilterBar } from "./filterBar.js";
import { ENVS } from "./enums.js";
import { vaultTabsHtml } from "./vaultTabs.js";
import { vaultHeadHtml, vaultFabHtml, onVaultNew } from "./vaultNew.js";
import { onRenewClick } from "./expiryParts.js";
import { tappedCard } from "./cardTap.js";

// Module-level so search + filters survive re-renders; `eye` resets when the vault locks.
const view = { q: "", kind: "", env: "", eye: false };
onLockChange((open) => { if (!open) view.eye = false; });

const fieldsFor = () => [
  { name: "kind", label: t("filter.kind"), options: [{ v: "client", l: t("int.clients") }, { v: "vendor", l: t("int.vendors") }] },
  { name: "env", label: t("filter.env"), options: ENVS.map((v) => ({ v, l: t(`env.${v}`) })) },
];

const eyeHtml = () => `<button type="button" class="ui-btn" data-act="eye" aria-pressed="${view.eye}">${view.eye ? "🙈" : "👁"} ${esc(t(view.eye ? "vaults.hideAll" : "vaults.showAllSecrets"))}</button>`;

function paint(root) {
  const found = searchCreds(data, { ...view, partyId: root._partyId });
  const none = !data.credential.length;
  const empty = `<ul class="items"><li class="empty"><strong>${esc(t(none ? "vaults.empty" : "list.empty"))}</strong>${esc(t(none ? "vaults.emptyHint" : "list.emptyHint"))}</li></ul>`;
  const list = root._partyId ? `<ul class="items vgrid">${found.map((r) => credCardHtml(r)).join("")}</ul>` : credSectionsHtml(found, !!(view.q || view.kind || view.env));
  root.querySelector("#items").innerHTML = found.length ? list : empty;
  root.querySelector("#count").textContent = t("list.count", { n: found.length });
  syncFilterBar(root, view, fieldsFor());
  if (view.eye) root.querySelectorAll("[data-cred]").forEach((li) => { const c = data.credential.find((x) => x.id === li.dataset.cred); if (c?.secret_enc) revealInto(li.querySelector(".secret-box"), c); });
}

export function renderVaults(root, partyId = "") {
  root._partyId = partyId;
  const party = partyId && partyById(partyId);
  root.innerHTML = `<div class="vtop">${vaultHeadHtml(vaultTabsHtml("creds"))}
    ${filterBarHtml({ placeholder: t("vaults.search"), values: view, fields: fieldsFor(), extra: eyeHtml() })}</div>
    ${party ? `<p class="scope"><span>${esc(t("vaults.only", { name: party.name }))}</span> <a href="#/int/vaults">${esc(t("vaults.showAll"))}</a></p>` : ""}
    <small id="count" aria-live="polite"></small><div id="items" class="vlist"></div>${vaultFabHtml()}`;
  paint(root);
  root.oninput = root.onchange = (e) => { const f = e.target.dataset.f; if (f) { view[f] = e.target.value; paint(root); } };
  root.onclick = (e) => onClick(e, root);
}

async function onClick(e, root) {
  if (onVaultNew(e, root) || onRenewClick(e)) return;
  const tap = tappedCard(e, "[data-cred]");
  if (tap) { const c = data.credential.find((x) => x.id === tap.dataset.cred); return c && credForm(c.party_id, null, c); }
  const b = e.target.closest("[data-act]");
  if (!b) return;
  const { act, id, val, k } = b.dataset;
  const cred = data.credential.find((c) => c.id === (id || b.closest("[data-cred]")?.dataset.cred));
  const box = b.closest(".secret-box");
  if (act === "vgrp-fold") { setVaultFolded(b.dataset.key, b.getAttribute("aria-expanded") === "true"); return paint(root); }
  if (act === "vgrp-more") { showAllCreds(b.dataset.key); return paint(root); }
  if (act === "eye") { view.eye = !view.eye; return renderVaults(root, root._partyId); }
  if (act === "edit-cred") return credForm(cred.party_id, null, cred);
  if (act === "copy") return toast((await copyText(val)) ? t("common.copied") : t("err.generic", { msg: "clipboard" }));
  if (act === "reveal") { track("party", cred.party_id); return revealInto(box, cred, { copy: true }); }
  if (act === "hide") return hideBox(box);
  if (act === "copy-secret") return copySecret(box, k);
}
