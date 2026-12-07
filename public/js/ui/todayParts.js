// Building blocks of the Today overview: reminder banner, main-entry tiles, integration highlights.
import { esc } from "../core/util.js";
import { t } from "../core/i18n.js";
import { data } from "../core/state.js";
import { expiringCreds } from "../core/reminders.js";

/** Banner listing credentials that expire within 30 days (or already did). Empty string when all is calm. */
export function remindersHtml(now = new Date()) {
  const due = expiringCreds(data, now).slice(0, 5);
  if (!due.length) return "";
  const row = ({ cred, party, daysLeft }) => `<li><a href="#/p/${encodeURIComponent(party.id)}"><strong>${esc(cred.label)}</strong> · ${esc(party.name)}</a>
    <span class="ui-badge" data-tone="${daysLeft < 0 ? "danger" : "warn"}" data-size="sm">${esc(daysLeft < 0 ? t("rem.expired", { n: -daysLeft }) : t("rem.inDays", { n: daysLeft }))}</span></li>`;
  return `<section class="card banner" role="region" aria-label="${esc(t("rem.title"))}"><div class="card-head"><h3>⚠ ${esc(t("rem.title"))}</h3></div><ul class="rem">${due.map(row).join("")}</ul></section>`;
}

/** Overview card: integrations per stage (activated ones) and a count per main area, each row a shortcut. */
export function overviewHtml() {
  const stage = (s) => data.party.filter((p) => p.status === "activated" && p.stage === s).length;
  const kind = (k) => data.party.filter((p) => (k === "vendor" ? p.kind === "vendor" : p.kind !== "vendor")).length;
  const num = (s) => `<div class="ov-n"><b>${stage(s)}</b><small>${esc(t(`stage.${s}`))}</small></div>`;
  const row = (href, icon, label, count) => `<a class="ov-row" href="${href}"><span aria-hidden="true">${icon}</span><span class="ov-l">${esc(label)}</span><b>${count}</b></a>`;
  return `<section class="card"><div class="card-head"><h3>${esc(t("today.overview"))}</h3></div>
    ${data.party.length ? `<div class="ov-nums">${["live", "building", "initiated"].map(num).join("")}</div>` : ""}
    ${row("#/int/clients", "🏢", t("int.clients"), kind("client"))}${row("#/int/vendors", "🔌", t("int.vendors"), kind("vendor"))}
    ${row("#/int/vaults", "🔐", t("int.vaults"), data.credential.length)}${row("#/links", "🔗", t("nav.links"), data.quick_link.length)}</section>`;
}
