// Cards of the DB connections page: one connection, or one project with a Dev / Stage / Prod switch (core/dbFamily.js foldDb).
import { esc } from "../core/util.js";
import { t } from "../core/i18n.js";
import { familyKey, nextFreeEnv, ENV_SHORT } from "../core/linkFamily.js";
import { canBuild } from "../core/connString.js";
import { secretBoxHtml } from "./credView.js";
import { badge, btn, kvLine, urlLine } from "./detailParts.js";
import { formMenu } from "../../shared/ui-form.js";
import { ENV_TONE } from "./enums.js";
import { expiryKv } from "./expiryParts.js";

/** Which member each project card shows (family key -> item id); survives re-renders, starts on the first (Dev first). */
const picked = new Map();
export const pickMember = (famKey, id) => picked.set(famKey, id);

const envBadge = (it) => (it.env ? badge(ENV_TONE[it.env], t(`env.${it.env}`), 'data-size="sm"') : "");
const engineBadge = (it) => (it.engine ? badge("neutral", t(`engine.${it.engine}`), 'data-size="sm" data-outline') : "");

/** Top-right of the card head: Edit, then ⋯ with Connection string / Copy env (only while an environment is free).
 * The menu also starts with Edit for phones, where the Edit button is hidden and a tap on the card edits (CSS: [data-phone-only]). */
function headActs(it, siblings) {
  const id = `data-id="${it.id}"`;
  const menu = formMenu([
    { label: t("common.edit"), attrs: `data-act="edit-item" ${id} data-phone-only` },
    canBuild(it) && { label: t("cs.open"), attrs: `data-act="connstr" ${id}` },
    (!siblings || nextFreeEnv(siblings)) && { label: t("db.copy"), attrs: `data-act="copy-env" ${id}` },
  ], { label: t("common.more") });
  return `<span class="db-head-acts">${btn("edit-item", t("common.edit"), id, "ghost")}${menu}</span>`;
}

function rowsHtml(it) {
  const hostPort = [it.host, it.port].filter(Boolean).join(":");
  const meta = [kvLine(t("f.tenant"), it.tenant), kvLine(t("f.username"), it.username, "copy"), kvLine(t("f.host"), hostPort, "copy"), kvLine(t("f.dbname"), it.db_name, "copy"), kvLine(t("f.notes"), it.notes), expiryKv("vault_item", it)].join("");
  return `${urlLine(t("f.login_url"), it.url)}<dl class="kv">${meta}${secretBoxHtml(it)}</dl>`;
}

function oneCard(it) {
  return `<li class="card item" data-item="${it.id}"><div class="cred-head"><span class="item-title"><strong>${esc(it.label)}</strong> ${envBadge(it)}${engineBadge(it)}</span>${headActs(it)}</div>
    ${rowsHtml(it)}</li>`;
}

const tabLabel = (it) => ENV_SHORT[it.env] || t("db.general");

function famCard({ name, items }) {
  const key = familyKey(items[0]);
  const cur = items.find((x) => x.id === picked.get(key)) || items[0];
  const engines = [...new Set(items.map((x) => x.engine).filter(Boolean))];
  const tabs = items.map((it) => `<button type="button" data-dbenv="${it.id}" aria-pressed="${it === cur}" title="${esc(it.label)}">${esc(tabLabel(it))}</button>`).join("");
  const bodies = items.map((it) => `<div class="dbfam-body" data-item="${it.id}"${it === cur ? "" : " hidden"}>
    <div class="cred-head"><span class="item-title">${esc(it.label)} ${envBadge(it)}</span>${headActs(it, items)}</div>${rowsHtml(it)}</div>`).join("");
  return `<li class="card item dbfam" data-fam="${esc(key)}"><div class="cred-head"><span class="item-title"><strong>${esc(name)}</strong> ${engines.map((e) => engineBadge({ engine: e })).join("")}<small class="muted">${esc(t("db.envCount", { n: items.length }))}</small></span></div>
    <div class="ui-seg dbenv" role="group" aria-label="${esc(t("f.env"))}" data-fill>${tabs}</div>${bodies}</li>`;
}

/** Cards from foldDb(). */
export const dbCardsHtml = (cards) => cards.map((c) => (c.kind === "fam" ? famCard(c) : oneCard(c.it))).join("");

/** Switch a project card to another environment without redrawing the page; true when the click was a tab. */
export function onDbEnvClick(e) {
  const b = e.target.closest("[data-dbenv]");
  if (!b) return false;
  const card = b.closest("[data-fam]");
  pickMember(card.dataset.fam, b.dataset.dbenv);
  card.querySelectorAll("[data-dbenv]").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
  card.querySelectorAll(".dbfam-body").forEach((x) => { x.hidden = x.dataset.item !== b.dataset.dbenv; });
  return true;
}
