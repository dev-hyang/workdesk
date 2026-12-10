// Integrations › Vaults: every credential of every client and vendor, with the shared filter bar (type, environment, eye = show secrets).
import { esc, copyText, toast } from "../core/util.js";
import { t } from "../core/i18n.js";
import { data, partyById } from "../core/state.js";
import { onLockChange } from "../core/vault.js";
import { searchCreds, credEnv } from "../core/credSearch.js";
import { track } from "../core/track.js";
import { badge, btn, kvLine, scopeBadge } from "./detailParts.js";
import { revealInto, hideBox, copySecret, secretBoxHtml } from "./credView.js";
import { credForm } from "./forms.js";
import { signInRowsHtml } from "./loginView.js";
import { filterBarHtml, syncFilterBar } from "./filterBar.js";
import { ENVS, ENV_TONE } from "./enums.js";
import { vaultTabsHtml } from "./vaultTabs.js";
import { vaultHeadHtml, vaultFabHtml, onVaultNew } from "./vaultNew.js";
import { expiryKv, onRenewClick } from "./expiryParts.js";

// Module-level so search + filters survive re-renders; `eye` resets when the vault locks.
const view = { q: "", kind: "", env: "", eye: false };
onLockChange((open) => { if (!open) view.eye = false; });

const fieldsFor = () => [
  { name: "kind", label: t("filter.kind"), options: [{ v: "client", l: t("int.clients") }, { v: "vendor", l: t("int.vendors") }] },
  { name: "env", label: t("filter.env"), options: ENVS.map((v) => ({ v, l: t(`env.${v}`) })) },
];

const eyeHtml = () => `<button type="button" class="ui-btn" data-act="eye" aria-pressed="${view.eye}">${view.eye ? "🙈" : "👁"} ${esc(t(view.eye ? "vaults.hideAll" : "vaults.showAllSecrets"))}</button>`;

function cardHtml({ cred, party }) {
  const env = credEnv(data, cred);
  const meta = [signInRowsHtml(cred), kvLine(t("f.account"), cred.username, "copy"), kvLine(t("f.client_id"), cred.client_id, "copy"), kvLine(t("f.notes"), cred.notes), expiryKv("credential", cred)].join("");
  return `<li class="card item" data-cred="${cred.id}"><div class="cred-head"><span class="item-title"><strong>${esc(cred.label)}</strong>
    ${badge("neutral", t(`ckind.${cred.kind}`), 'data-size="sm"')}${env ? badge(ENV_TONE[env], t(`env.${env}`), 'data-size="sm"') : ""}${scopeBadge(cred)}</span>${btn("edit-cred", t("common.edit"), `data-id="${cred.id}"`, "ghost")}</div>
    <a class="vault-party" href="#/p/${encodeURIComponent(party.id)}">${esc(party.name)} · ${esc(t(`kind.${party.kind}`))}</a>
    <dl class="kv">${meta}${secretBoxHtml(cred)}</dl></li>`;
}

function paint(root) {
  const found = searchCreds(data, { ...view, partyId: root._partyId });
  const none = !data.credential.length;
  root.querySelector("#items").innerHTML = found.map(cardHtml).join("")
    || `<li class="empty"><strong>${esc(t(none ? "vaults.empty" : "list.empty"))}</strong>${esc(t(none ? "vaults.emptyHint" : "list.emptyHint"))}</li>`;
  root.querySelector("#count").textContent = t("list.count", { n: found.length });
  syncFilterBar(root, view, fieldsFor());
  if (view.eye) root.querySelectorAll("[data-cred]").forEach((li) => { const c = data.credential.find((x) => x.id === li.dataset.cred); if (c?.secret_enc) revealInto(li.querySelector(".secret-box"), c); });
}

export function renderVaults(root, partyId = "") {
  root._partyId = partyId;
  const party = partyId && partyById(partyId);
  root.innerHTML = `${vaultHeadHtml()}
    ${vaultTabsHtml("creds")}
    ${party ? `<p class="scope"><span>${esc(t("vaults.only", { name: party.name }))}</span> <a href="#/int/vaults">${esc(t("vaults.showAll"))}</a></p>` : ""}
    ${filterBarHtml({ placeholder: t("vaults.search"), values: view, fields: fieldsFor(), extra: eyeHtml() })}
    <small id="count" aria-live="polite"></small><ul class="items vgrid" id="items"></ul>${vaultFabHtml()}`;
  paint(root);
  root.oninput = root.onchange = (e) => { const f = e.target.dataset.f; if (f) { view[f] = e.target.value; paint(root); } };
  root.onclick = (e) => onClick(e, root);
}

async function onClick(e, root) {
  if (onVaultNew(e, root) || onRenewClick(e)) return;
  const b = e.target.closest("[data-act]");
  if (!b) return;
  const { act, id, val, k } = b.dataset;
  const cred = data.credential.find((c) => c.id === (id || b.closest("[data-cred]")?.dataset.cred));
  const box = b.closest(".secret-box");
  if (act === "eye") { view.eye = !view.eye; return renderVaults(root, root._partyId); }
  if (act === "edit-cred") return credForm(cred.party_id, null, cred);
  if (act === "copy") return toast((await copyText(val)) ? t("common.copied") : t("err.generic", { msg: "clipboard" }));
  if (act === "reveal") { track("party", cred.party_id); return revealInto(box, cred, { copy: true }); }
  if (act === "hide") return hideBox(box);
  if (act === "copy-secret") return copySecret(box, k);
}
