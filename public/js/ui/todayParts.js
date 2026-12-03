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

/** Big tiles for the main entries, each with a count. */
export function entriesHtml() {
  const n = (k) => data.party.filter((p) => (k === "vendor" ? p.kind === "vendor" : p.kind !== "vendor")).length;
  const tile = (href, icon, label, count) => `<a class="entry" href="${href}"><span aria-hidden="true">${icon}</span><strong>${esc(label)}</strong><small>${count}</small></a>`;
  return `<div class="entries">${tile("#/links", "🔗", t("nav.links"), data.quick_link.length)}${tile("#/int/clients", "🏢", t("int.clients"), n("client"))}
    ${tile("#/int/vendors", "🔌", t("int.vendors"), n("vendor"))}${tile("#/int/vaults", "🔐", t("int.vaults"), data.credential.length)}</div>`;
}

/** One-line highlight: how many integrations are live / being built. */
export function highlightHtml() {
  const c = (s) => data.party.filter((p) => p.status === "activated" && p.stage === s).length;
  if (!data.party.length) return "";
  return `<p class="highlight">${esc(t("today.highlight", { live: c("live"), building: c("building"), initiated: c("initiated") }))}</p>`;
}
