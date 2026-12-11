// "DB connections" page (#/accounts): personal database connections, searchable, with encrypted secrets. Logins of websites live on the portals now (Portals › Merge accounts moves the old ones over).
import { esc, toast, copyText } from "../core/util.js";
import { t } from "../core/i18n.js";
import { data } from "../core/state.js";
import { track } from "../core/track.js";
import { searchItems } from "../core/search.js";
import { revealInto, hideBox, copySecret } from "./credView.js";
import { dbCardsHtml, onDbEnvClick } from "./dbCards.js";
import { foldDb } from "../core/dbFamily.js";
import { itemForm, dbCopyForm } from "./itemForms.js";
import { openConnString } from "./connStringDialog.js";
import { vaultTabsHtml } from "./vaultTabs.js";
import { vaultHeadHtml, vaultFabHtml, onVaultNew } from "./vaultNew.js";
import { onRenewClick } from "./expiryParts.js";
import { tappedCard } from "./cardTap.js";

// Module-level so tab + search survive re-renders (e.g. after saving).
const view = { kind: "db", q: "" };

function paint(root) {
  const found = searchItems(data, view);
  const none = !data.vault_item.some((i) => i.kind === view.kind);
  root.querySelector("#items").innerHTML = dbCardsHtml(foldDb(found))
    || `<li class="empty"><strong>${esc(t(none ? "items.empty" : "list.empty"))}</strong>${esc(t(none ? "items.emptyHint" : "list.emptyHint"))}</li>`;
}

export function renderItems(root) {
  root.innerHTML = `<div class="vtop">${vaultHeadHtml(vaultTabsHtml("mine"))}
    <input class="q big" type="search" id="iq" value="${esc(view.q)}" placeholder="${esc(t("items.search"))}" aria-label="${esc(t("items.search"))}" autocomplete="off"></div>
    <p class="muted local-note">🔒 ${esc(t("items.localOnly"))}</p><ul class="items vgrid" id="items"></ul>${vaultFabHtml()}`;
  paint(root);
  root.oninput = (e) => { if (e.target.id === "iq") { view.q = e.target.value; paint(root); } };
  root.onauxclick = null;
  root.onclick = (e) => onClick(e, root);
}

async function onClick(e, root) {
  if (onVaultNew(e, root) || onRenewClick(e) || onDbEnvClick(e)) return;
  const tap = tappedCard(e, "[data-item]");
  if (tap) { const it = data.vault_item.find((x) => x.id === tap.dataset.item); return it && itemForm(it.kind, it); }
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
