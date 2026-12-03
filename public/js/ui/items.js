// "Accounts & DBs" page: personal test accounts and DB connections, searchable, with encrypted secrets.
import { esc, toast, copyText } from "../core/util.js";
import { t } from "../core/i18n.js";
import { data } from "../core/state.js";
import { track } from "../core/track.js";
import { searchItems } from "../core/search.js";
import { revealInto, hideBox, copySecret } from "./credView.js";
import { badge, btn, kvLine, urlLine } from "./detailParts.js";
import { itemForm } from "./itemForms.js";
import { ENV_TONE } from "./enums.js";
import { fabHtml } from "./fab.js";

// Module-level so tab + search survive re-renders (e.g. after saving).
const view = { kind: "account", q: "" };

function cardHtml(it) {
  const hostPort = [it.host, it.port].filter(Boolean).join(":");
  const meta = [kvLine(t("f.tenant"), it.tenant), kvLine(t("f.username"), it.username, "copy"), kvLine(t("f.host"), hostPort, "copy"), kvLine(t("f.dbname"), it.db_name, "copy"), kvLine(t("f.notes"), it.notes)].join("");
  const secret = it.secret_enc ? btn("reveal", t("common.reveal"), `data-id="${it.id}"`, "soft") : `<small>${esc(t("secret.empty"))}</small>`;
  const tags = `${it.env ? badge(ENV_TONE[it.env], t(`env.${it.env}`), 'data-size="sm"') : ""}${it.engine ? badge("neutral", t(`engine.${it.engine}`), 'data-size="sm" data-outline') : ""}`;
  return `<li class="card item" data-item="${it.id}"><div class="cred-head"><span class="item-title"><strong>${esc(it.label)}</strong> ${tags}</span>${btn("edit-item", t("common.edit"), `data-id="${it.id}"`, "ghost")}</div>
    ${urlLine(t("f.login_url"), it.url)}${meta ? `<dl class="kv">${meta}</dl>` : ""}<div class="secret-box">${secret}</div></li>`;
}

function paint(root) {
  const found = searchItems(data, view);
  const none = !data.vault_item.some((i) => i.kind === view.kind);
  root.querySelector("#items").innerHTML = found.map(cardHtml).join("")
    || `<li class="empty"><strong>${esc(t(none ? "items.empty" : "list.empty"))}</strong>${esc(t(none ? "items.emptyHint" : "list.emptyHint"))}</li>`;
}

export function renderItems(root) {
  const tab = (k, label) => `<button type="button" class="ui-btn" data-tone="${view.kind === k ? "primary" : "ghost"}" data-act="tab" data-kind="${k}" aria-pressed="${view.kind === k}">${esc(label)}</button>`;
  root.innerHTML = `<div class="page-head"><h1>${esc(t("items.title"))}</h1><button type="button" class="ui-btn hide-phone" data-tone="primary" data-act="new-item">+ ${esc(t("common.new"))}</button></div>
    <div class="seg">${tab("account", t("items.tabAccounts"))}${tab("db", t("items.tabDbs"))}</div>
    <input class="q big" type="search" id="iq" value="${esc(view.q)}" placeholder="${esc(t("items.search"))}" aria-label="${esc(t("items.search"))}" autocomplete="off">
    <p class="muted local-note">🔒 ${esc(t("items.localOnly"))}</p><ul class="items" id="items"></ul>${fabHtml("new-item")}`;
  paint(root);
  root.oninput = (e) => { if (e.target.id === "iq") { view.q = e.target.value; paint(root); } };
  root.onauxclick = null;
  root.onclick = (e) => onClick(e, root);
}

async function onClick(e, root) {
  const a = e.target.closest("a[href^=http]");
  const card = e.target.closest("[data-item]");
  if (a && card) track("item", card.dataset.item);
  const b = e.target.closest("[data-act]");
  if (!b) return;
  const { act, id, kind, val, k } = b.dataset;
  const item = data.vault_item.find((i) => i.id === (id || card?.dataset.item));
  const box = b.closest(".secret-box");
  switch (act) {
    case "tab": view.kind = kind; return renderItems(root);
    case "new-item": return itemForm(view.kind);
    case "edit-item": return itemForm(item.kind, item);
    case "copy": track("item", item.id); return toast((await copyText(val)) ? t("common.copied") : t("err.generic", { msg: "clipboard" }));
    case "reveal": track("item", item.id); return revealInto(box, item);
    case "hide": return hideBox(box);
    case "copy-secret": return copySecret(box, k);
  }
}
