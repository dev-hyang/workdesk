// Expiry dates as a calendar file (.ics, RFC 5545): one all-day event per portal / DB connection / credential with an alarm
// N days before (its warning window), so Outlook / Google / Apple Calendar remind you even when Workdesk is closed.
// Names and dates only: never a username, a URL or a secret.
import { daysLeft, windowOf } from "./expiry.js";
import { isMuted } from "./reminders.js";

const SOURCES = [
  ["credential", (r) => r.label],
  ["quick_link", (r) => r.title],
  ["vault_item", (r) => r.label],
];

/** RFC 5545 text escaping. */
export const icsText = (s) => String(s ?? "").replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");

const utf8 = new TextEncoder();
/** A line longer than 75 bytes continues on the next line after a space; never splits a character. */
export function fold(line) {
  const out = [];
  let cur = "", size = 0;
  for (const ch of line) {
    const n = utf8.encode(ch).length;
    if (size + n > 73) { out.push(cur); cur = ""; size = 1; }   // the leading space of a continuation counts too
    cur += ch; size += n;
  }
  out.push(cur);
  return out.join("\r\n ");
}

/** A credential of a deactivated client / vendor is history, and so is an archived portal: no reminder. */
const active = (data, table, rec) => (table === "quick_link" ? !rec.archived_on : table !== "credential" || (data.party || []).find((p) => p.id === rec.party_id)?.status === "activated");

const ymd = (iso) => iso.slice(0, 10).replace(/-/g, "");
const stamp = (now) => now.toISOString().replace(/[-:]/g, "").replace(/\.\d+Z$/, "Z");
const nextDay = (iso) => ymd(new Date(Date.parse(`${iso.slice(0, 10)}T00:00:00Z`) + 864e5).toISOString());

/** Records that still lie ahead (today included), soonest first: [{ table, rec, name }]. `keep(table)` = which kinds this employer uses. */
export function upcoming(data, now = new Date(), keep = () => true) {
  const out = [];
  for (const [table, name] of SOURCES) {
    if (!keep(table)) continue;
    for (const rec of data[table] || []) if ((daysLeft(rec.expires_on, now) ?? -1) >= 0 && active(data, table, rec) && !isMuted(rec)) out.push({ table, rec, name: name(rec) });
  }
  return out.sort((a, b) => a.rec.expires_on.localeCompare(b.rec.expires_on));
}

/** labels = { summary(name, kind), kind(table, rec), alarm(name) }: the texts in the user's language. */
export function buildIcs(data, labels, now = new Date(), keep = () => true) {
  const events = upcoming(data, now, keep).map(({ table, rec, name }) => {
    const warn = windowOf(rec, data), kind = labels.kind(table, rec);
    return ["BEGIN:VEVENT", `UID:${table}-${rec.id}@workdesk`, `DTSTAMP:${stamp(now)}`,
      `DTSTART;VALUE=DATE:${ymd(rec.expires_on)}`, `DTEND;VALUE=DATE:${nextDay(rec.expires_on)}`,
      `SUMMARY:${icsText(labels.summary(name, kind))}`, `DESCRIPTION:${icsText(`Workdesk · ${kind}`)}`, "TRANSP:TRANSPARENT",
      "BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${icsText(labels.alarm(name))}`, `TRIGGER:-P${warn}D`, "END:VALARM", "END:VEVENT"];
  });
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Workdesk//Expiry reminders//EN", "CALSCALE:GREGORIAN", "X-WR-CALNAME:Workdesk", ...events.flat(), "END:VCALENDAR"]
    .map(fold).join("\r\n") + "\r\n";
}
