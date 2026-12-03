// Integrations › Vaults: every credential of every client and vendor, with search + a filter panel (type, environment, eye = show secrets).
import { esc } from "../core/util.js";
import { t } from "../core/i18n.js";
import { data, partyById } from "../core/state.js";
import { onLockChange } from "../core/vault.js";
import { searchCreds, credEnv } from "../core/credSearch.js";
import { track } from "../core/track.js";
import { badge, btn, kvLine } from "./detailParts.js";
import { revealInto, hideBox, copySecret } from "./credView.js";
import { credForm } from "./forms.js";
import { ENVS, ENV_TONE } from "./enums.js";
import { copyText, toast } from "../core/util.js";

// Module-level so search + filters survive re-renders; `eye` resets when the vault locks.
const view = { q: "", kind: "", env: "", eye: false };
onLockChange((open) => { if (!open) view.eye = false; });

const sel = (name, label, options) =>
  `<label class="fld"><span>${esc(label)}</span><select data-f="${name}"><option value="">${esc(t("common.all"))}</option>${options.map((o) => `<option value="${o.v}"${view[name] === o.v ? " selected" : ""}>${esc(o.l)}</option>`).join("")}</select></label>`;

function cardHtml({ cred, party }) {
  const env = credEnv(data, cred);
  const meta = [kvLine(t("f.username"), cred.username, "copy"), kvLine(t("f.client_id"), cred.client_id, "copy"), kvLine(t("f.expires_on"), cred.expires_on), kvLine(t("f.notes"), cred.notes)].join("");
  const secret = cred.secret_enc ? btn("reveal", t("common.reveal"), `data-id="${cred.id}"`, "soft") : `<small>${esc(t("secret.empty"))}</small>`;
  return `<li class="card item" data-cred="${cred.id}"><div class="cred-head"><span class="item-title"><strong>${esc(cred.label)}</strong>
    ${badge("neutral", t(`ckind.${cred.kind}`), 'data-size="sm"')}${env ? badge(ENV_TONE[env], t(`env.${env}`), 'data-size="sm"') : ""}</span>${btn("edit-cred", t("common.edit"), `data-id="${cred.id}"`, "ghost")}</div>
    <a class="vault-party" href="#/p/${encodeURIComponent(party.id)}">${esc(party.name)} · ${esc(t(`kind.${party.kind}`))}</a>
    ${meta ? `<dl class="kv">${meta}</dl>` : ""}<div class="secret-box">${secret}</div></li>`;
}

function paint(root) {
  const found = searchCreds(data, { ...view, partyId: root._partyId });
  const none = !data.credential.length;
  root.querySelector("#items").innerHTML = found.map(cardHtml).join("")
    || `<li class="empty"><strong>${esc(t(none ? "vaults.empty" : "list.empty"))}</strong>${esc(t(none ? "vaults.emptyHint" : "list.emptyHint"))}</li>`;
  root.querySelector("#count").textContent = t("list.count", { n: found.length });
  const active = [view.kind, view.env].filter(Boolean).length;
  root.querySelector("#fcount").textContent = active ? String(active) : "";
  if (view.eye) root.querySelectorAll("[data-cred]").forEach((li) => { const c = data.credential.find((x) => x.id === li.dataset.cred); if (c?.secret_enc) revealInto(li.querySelector(".secret-box"), c); });
}

export function renderVaults(root, partyId = "") {
  root._partyId = partyId;
  const party = partyId && partyById(partyId);
  const kinds = [{ v: "client", l: t("int.clients") }, { v: "vendor", l: t("int.vendors") }];
  root.innerHTML = `<div class="page-head"><h1>${esc(t("int.vaults"))}</h1></div>
    ${party ? `<p class="scope"><span>${esc(t("vaults.only", { name: party.name }))}</span> <a href="#/int/vaults">${esc(t("vaults.showAll"))}</a></p>` : ""}
    <div class="vault-bar"><input class="q" type="search" data-f="q" value="${esc(view.q)}" placeholder="${esc(t("vaults.search"))}" aria-label="${esc(t("vaults.search"))}" autocomplete="off">
    <details class="filter-pop"><summary class="ui-btn" aria-label="${esc(t("vaults.filter"))}">⚙ ${esc(t("vaults.filter"))} <span class="ui-badge" data-shape="count" id="fcount"></span></summary>
      <div class="filter-panel">${sel("kind", t("filter.kind"), kinds)}${sel("env", t("filter.env"), ENVS.map((v) => ({ v, l: t(`env.${v}`) })))}
      <button type="button" class="ui-btn" data-act="eye" aria-pressed="${view.eye}">${view.eye ? "🙈" : "👁"} ${esc(t(view.eye ? "vaults.hideAll" : "vaults.showAllSecrets"))}</button></div></details></div>
    <small id="count" aria-live="polite"></small><ul class="items" id="items"></ul>`;
  paint(root);
  root.oninput = root.onchange = (e) => { const f = e.target.dataset.f; if (f) { view[f] = e.target.value; paint(root); } };
  root.onclick = (e) => onClick(e, root);
}

async function onClick(e, root) {
  const b = e.target.closest("[data-act]");
  if (!b) return;
  const { act, id, val, k } = b.dataset;
  const li = b.closest("[data-cred]");
  const cred = data.credential.find((c) => c.id === (id || li?.dataset.cred));
  const box = b.closest(".secret-box");
  if (act === "eye") { view.eye = !view.eye; return renderVaults(root, root._partyId); }
  if (act === "edit-cred") return credForm(cred.party_id, null, cred);
  if (act === "copy") return toast((await copyText(val)) ? t("common.copied") : t("err.generic", { msg: "clipboard" }));
  if (act === "reveal") { track("party", cred.party_id); return revealInto(box, cred); }
  if (act === "hide") return hideBox(box);
  if (act === "copy-secret") return copySecret(box, k);
}
