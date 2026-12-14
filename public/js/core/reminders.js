// Today-page reminders (archived portals never remind) derived from the data (no extra tables): credentials, portals and DB connections that expire soon or already expired.
import { daysLeft, windowOf } from "./expiry.js";

/** Where each kind of record lives, and how it is named in a reminder. */
const SOURCES = [
  { table: "credential", rows: (d) => d.credential || [], name: (r) => r.label, href: (r) => `#/p/${encodeURIComponent(r.party_id)}/envs` },
  { table: "quick_link", rows: (d) => (d.quick_link || []).filter((r) => !r.archived_on), name: (r) => r.title, href: (r) => `#/links/${encodeURIComponent(r.id)}` },
  { table: "vault_item", rows: (d) => d.vault_item || [], name: (r) => r.label, href: (r) => (r.kind === "host" ? "#/hosts" : "#/accounts") },
];

/** The user ignored this expiry on Today: quiet while the date is the one they ignored (a new date, by editing or Renewed, reminds again). */
export const isMuted = (rec) => !!rec?.remind_off && rec.remind_off === rec.expires_on;

/** i18n key naming a record's kind in a reminder ("DB connection", "Machine"...). */
export const remKey = (table, rec) => (table === "vault_item" && rec?.kind === "host" ? "rem.host" : `rem.${table}`);

/** Credentials only count while their client / vendor is active (a deactivated one is history). */
const partyOf = (data, rec) => (data.party || []).find((p) => p.id === rec.party_id);
const live = (data, table, rec) => table !== "credential" || partyOf(data, rec)?.status === "activated";

/**
 * Everything inside its warning window (or past), soonest first:
 * [{ table, rec, name, where, href, daysLeft }]; where = the client / vendor name for a credential. muted: true = only the ignored ones instead.
 */
export function dueItems(data, now = new Date(), { muted = false } = {}) {
  const out = [];
  for (const src of SOURCES) {
    for (const rec of src.rows(data)) {
      const left = daysLeft(rec.expires_on, now);
      if (left === null || left > windowOf(rec, data) || !live(data, src.table, rec) || isMuted(rec) !== muted) continue;
      out.push({ table: src.table, rec, name: src.name(rec), where: src.table === "credential" ? partyOf(data, rec)?.name || "" : "", href: src.href(rec), daysLeft: left });
    }
  }
  return out.sort((a, b) => a.daysLeft - b.daysLeft || String(a.name).localeCompare(String(b.name)));
}

/** [{ cred, party, daysLeft }] for credentials only (older callers). */
export const expiringCreds = (data, now = new Date()) =>
  dueItems(data, now).filter((x) => x.table === "credential").map((x) => ({ cred: x.rec, party: partyOf(data, x.rec), daysLeft: x.daysLeft }));
