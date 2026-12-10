// Expiry notifications on this device (opt-in, 我的 › Settings): once a day, one system notification that lists what is due.
// Checked when the app opens and every hour while it stays open. Names only, never a secret.
import { t } from "../core/i18n.js";
import { data, ensure } from "../core/state.js";
import { dueItems } from "../core/reminders.js";
import { localDate } from "../core/expiry.js";
import { featuresOf } from "../core/features.js";
import { notifyOn, notifiedOn, setNotifiedOn } from "../core/prefs.js";
import { leftText } from "./expiryParts.js";

const HOUR = 3_600_000;
const NEEDS = { credential: "integrations", quick_link: "links", vault_item: "vault" };
export const canNotify = () => typeof Notification !== "undefined";

/** The text of today's notification, or null when nothing is due. Pure enough to test. */
export function notificationText(due, max = 4) {
  if (!due.length) return null;
  const lines = due.slice(0, max).map((x) => `${x.name} · ${leftText(x.daysLeft)}`);
  if (due.length > max) lines.push(t("rem.more", { n: due.length - max }));
  return { title: t("notify.title", { n: due.length }), body: lines.join("\n") };
}

async function check() {
  if (!notifyOn() || !canNotify() || Notification.permission !== "granted") return;
  const today = localDate();
  if (notifiedOn() === today) return;
  await ensure(["party", "credential", "quick_link", "vault_item"]);
  const f = featuresOf(data), msg = notificationText(dueItems(data).filter((x) => f.includes(NEEDS[x.table])));
  setNotifiedOn(today);   // also on a calm day: nothing more to say until tomorrow
  if (!msg) return;
  const n = new Notification(msg.title, { body: msg.body, tag: "workdesk-expiry" });
  n.onclick = () => { window.focus(); location.hash = "#/"; n.close(); };
}

let timer = null;
/** Start the daily check (safe to call more than once). */
export function startNotifier() {
  const run = () => check().catch(() => {});   // a failed check is simply retried in an hour
  run();
  timer ??= setInterval(run, HOUR);
}

/** Turn notifications on: asks the browser for permission. Resolves "granted" | "denied" | "default" | "unsupported". */
export async function askPermission() {
  if (!canNotify()) return "unsupported";
  const p = Notification.permission === "default" ? await Notification.requestPermission() : Notification.permission;
  if (p === "granted") setNotifiedOn("");   // show today's list straight away
  return p;
}
