// "DB connections" page (#/accounts): personal database connections, searchable, with encrypted secrets. Logins of websites live on the portals now (Portals › Merge accounts moves the old ones over).
import { esc, toast, copyText } from "../core/util.js";
import { t } from "../core/i18n.js";
import { data } from "../core/state.js";
import { track } from "../core/track.js";
import { searchItems } from "../core/search.js";
import { revealInto, hideBox, copySecret, secretBoxHtml } from "./credView.js";
import { badge, btn, kvLine, urlLine } from "./detailParts.js";
import { itemForm, dbCopyForm } from "./itemForms.js";
import { openConnString } from "./connStringDialog.js";
import { canBuild } from "../core/connString.js";
import { ENV_TONE } from "./enums.js";
import { fabHtml } from "./fab.js";
import { vaultTabsHtml } from "./vaultTabs.js";
import { vaultHeadHtml, vaultFabHtml, onVaultNew } from "./vaultNew.js";
import { expiryKv, onRenewClick } from "./expiryParts.js";

// Module-level so tab + search survive re-renders (e.g. after saving).
const view = { kind: "db", q: "" };

function cardHtml(it) {
  const hostPort = [it.host, it.port].filter(Boolean).join(":");
  const meta = [kvLine(t("f.tenant"), it.tenant), kvLine(t("f.username"), it.username, "copy"), kvLine(t("f.host"), hostPort, "copy"), kvLine(t("f.dbname"), it.db_name, "copy"), kvLine(t("f.notes"), it.notes), expiryKv("vault_item", it)].join("");
  const tags = `${it.env ? badge(ENV_TONE[it.env], t(`env.${it.env}`), 'data-size="sm"') : ""}${it.engine ? badge("neutral", t(`engine.${it.engine}`), 'data-size="sm" data-outline') : ""}`;
  return `<li class="card item" data-item="${it.id}"><div class="cred-head"><span class="item-title"><strong>${esc(it.label)}</strong> ${tags}</span><span class="acts">${canBuild(it) ? btn("connstr", t("cs.open"), `data-id="${it.id}"`, "ghost") : ""}${btn("copy-env", t("db.copy"), `data-id="${it.id}"`, "ghost")}${btn("edit-item", t("common.edit"), `data-id="${it.id}"`, "ghost")}</span></div>
    ${urlLine(t("f.login_url"), it.url)}<dl class="kv">${meta}${secretBoxHtml(it)}</dl></li>`;
}

function paint(root) {
  const found = searchItems(data, view);
  const none = !data.vault_item.some((i) => i.kind === view.kind);
  root.querySelector("#items").innerHTML = found.map(cardHtml).join("")
    || `<li class="empty"><strong>${esc(t(none ? "items.empty" : "list.empty"))}</strong>${esc(t(none ? "items.emptyHint" : "list.emptyHint"))}</li>`;
}

export function renderItems(root) {
  root.innerHTML = `${vaultHeadHtml()}
    ${vaultTabsHtml("mine")}
    <input class="q big" type="search" id="iq" value="${esc(view.q)}" placeholder="${esc(t("items.search"))}" aria-label="${esc(t("items.search"))}" autocomplete="off">
    <p class="muted local-note">🔒 ${esc(t("items.localOnly"))}</p><ul class="items vgrid" id="items"></ul>${vaultFabHtml()}`;
  paint(root);
  root.oninput = (e) => { if (e.target.id === "iq") { view.q = e.target.value; paint(root); } };
  root.onauxclick = null;
  root.onclick = (e) => onClick(e, root);
}

async function onClick(e, root) {
  if (onVaultNew(e, root) || onRenewClick(e)) return;
  const a = e.target.closest("a[href^=http]");
  const card = e.target.closest("[data-item]");
  if (a && card) track("item", card.dataset.item);
  const b = e.target.closest("[data-act]");
  if (!b) return;
  const { act, id, val, k } = b.dataset;
  const item = data.vault_item.find((i) => i.id === (id || card?.dataset.item));
  const box = b.closest(".secret-box");
  switch (act) {
    case "edit-item": return itemForm(item.kind, item);
    case "copy-env": return dbCopyForm(item);
    case "connstr": track("item", item.id); return openConnString(item);
    case "copy": track("item", item.id); return toast((await copyText(val)) ? t("common.copied") : t("err.generic", { msg: "clipboard" }));
    case "reveal": track("item", item.id); return revealInto(box, item, { copy: true });
    case "hide": return hideBox(box);
    case "copy-secret": return copySecret(box, k);
  }
}
