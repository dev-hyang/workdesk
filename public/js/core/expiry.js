// Expiry dates of portals, DB connections and credentials: how many days are left, how early to warn, what "Renewed" changes.
// Pure (no DOM, no saving): dates are plain "YYYY-MM-DD" strings in the user's local calendar.
import { currentOf } from "./workspace.js";

export const DEFAULT_WINDOW = 30;
/** Choices offered in the forms (days). */
export const RENEW_CHOICES = [30, 60, 90, 180, 365];
export const WARN_CHOICES = [0, 3, 7, 14, 30, 60, 90];

const DAY = 86_400_000;
const pad = (n) => String(n).padStart(2, "0");
const isDate = (s) => /^\d{4}-\d\d-\d\d/.test(s || "");

/** Today in the local calendar as YYYY-MM-DD. */
export const localDate = (now = new Date()) => `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;

/** iso + n days (calendar days, no time-zone drift). */
export function addDays(iso, n) {
  const d = new Date(Date.parse(`${iso.slice(0, 10)}T00:00:00Z`) + n * DAY);
  return d.toISOString().slice(0, 10);
}

/** Whole days from today to the date (negative = already past); null when there is no date. */
export function daysLeft(date, now = new Date()) {
  if (!isDate(date)) return null;
  return Math.round((Date.parse(`${date.slice(0, 10)}T00:00:00Z`) - Date.parse(`${localDate(now)}T00:00:00Z`)) / DAY);
}

const num = (v) => (v === null || v === undefined || v === "" || Number.isNaN(Number(v)) ? null : Number(v));

/** The employer's default warning window (days). */
export const defaultWindow = (data) => num(data?.workspace && currentOf(data)?.remind_days) ?? DEFAULT_WINDOW;

/** How many days ahead this record is flagged: its own setting, else the employer's default. */
export const windowOf = (rec, data) => num(rec?.remind_days) ?? defaultWindow(data);

/** "danger" when past, "warn" inside the window, else "". */
export function toneOf(rec, data, now = new Date()) {
  const left = daysLeft(rec?.expires_on, now);
  if (left === null) return "";
  return left < 0 ? "danger" : left <= windowOf(rec, data) ? "warn" : "";
}

/** What "Renewed" writes: the next date (today + renew-every days) and, for credentials, today as last verified. Null when it has no renew-every. */
export function renewPatch(rec, table, now = new Date()) {
  const every = num(rec?.rotate_days);
  if (!every) return null;
  const today = localDate(now);
  return { expires_on: addDays(today, every), ...(table === "credential" ? { last_verified: today } : {}) };
}

/** The three expiry columns from form values; a renew-every without a date starts counting today. */
export function expiryValues(v, now = new Date()) {
  const rotate_days = num(v.rotate_days), remind_days = num(v.remind_days);
  const expires_on = isDate(v.expires_on) ? v.expires_on.slice(0, 10) : rotate_days ? addDays(localDate(now), rotate_days) : null;
  return { expires_on, rotate_days, remind_days };
}
