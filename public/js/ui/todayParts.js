// Building blocks of the Today overview: reminder banner, main-entry tiles, integration highlights.
import { inUse } from "../core/linkArchive.js";
import { esc } from "../core/util.js";
import { t } from "../core/i18n.js";
import { data } from "../core/state.js";
import { dueItems, remKey } from "../core/reminders.js";
import { leftText, renewBtn } from "./expiryParts.js";
import { ignoreBtn, ignoredHtml } from "./remIgnore.js";

const REM_MAX = 6;
const NEEDS = { credential: "integrations", quick_link: "links", vault_item: "vault" };   // only what this employer uses

/** One reminder: what it is (portal / DB connection / credential of a client), the days left, and Renewed when it has a renew-every. */
const remRow = ({ table, rec, name, where, href, daysLeft }) => `<li><a href="${href}"><small class="muted">${esc(t(remKey(table, rec)))}</small> <strong>${esc(name)}</strong>${where ? ` · ${esc(where)}` : ""}</a>
    <span class="rem-act"><span class="ui-badge" data-tone="${daysLeft < 0 ? "danger" : "warn"}" data-size="sm">${esc(leftText(daysLeft))}</span>${renewBtn(table, rec)}${ignoreBtn(table, rec, name)}</span></li>`;

/** Banner listing portals, DB connections and credentials inside their warning window (or past), plus the ignored ones folded below.
 *  Only ignored ones left: a quiet card with just that fold. Empty string when all is calm. */
export function remindersHtml(features = ["links", "vault", "integrations"], now = new Date()) {
  const mine = (x) => features.includes(NEEDS[x.table]);
  const due = dueItems(data, now).filter(mine), ignored = dueItems(data, now, { muted: true }).filter(mine);
  if (!due.length && !ignored.length) return "";
  const head = `<div class="card-head"><h3>${due.length ? "⚠ " : ""}${esc(t("rem.title"))}</h3></div>`;
  if (!due.length) return `<section class="card rem-calm" role="region" aria-label="${esc(t("rem.title"))}">${head}<p class="muted">${esc(t("rem.allIgnored"))}</p>${ignoredHtml(ignored)}</section>`;
  const more = due.length > REM_MAX ? `<li class="muted">${esc(t("rem.more", { n: due.length - REM_MAX }))}</li>` : "";
  return `<section class="card banner" role="region" aria-label="${esc(t("rem.title"))}">${head}<ul class="rem">${due.slice(0, REM_MAX).map(remRow).join("")}${more}</ul>${ignoredHtml(ignored)}</section>`;
}

/** Overview card: integrations per stage (activated ones) and a count per main area, each row a shortcut. */
export function overviewHtml(features = ["links", "vault", "integrations"]) {
  const has = (k) => features.includes(k);
  const stage = (s) => data.party.filter((p) => p.status === "activated" && p.stage === s).length;
  const kind = (k) => data.party.filter((p) => (k === "vendor" ? p.kind === "vendor" : p.kind !== "vendor")).length;
  const num = (s) => `<div class="ov-n"><b>${stage(s)}</b><small>${esc(t(`stage.${s}`))}</small></div>`;
  const row = (href, icon, label, count) => `<a class="ov-row" href="${href}"><span aria-hidden="true">${icon}</span><span class="ov-l">${esc(label)}</span><b>${count}</b></a>`;
  return `<section class="card"><div class="card-head"><h3>${esc(t("today.overview"))}</h3></div>
    ${has("integrations") && data.party.length ? `<div class="ov-nums">${["live", "building", "initiated"].map(num).join("")}</div>` : ""}
    ${has("integrations") ? row("#/int/clients", "🏢", t("int.clients"), kind("client")) + row("#/int/vendors", "🔌", t("int.vendors"), kind("vendor")) : ""}
    ${has("vault") ? row(has("integrations") ? "#/int/vaults" : "#/accounts", "🔐", t("int.vaults"), (has("integrations") ? data.credential.length : 0) + data.vault_item.length) : ""}${has("links") ? row("#/links", "🔗", t("nav.links"), inUse(data.quick_link).length) : ""}</section>`;
}
