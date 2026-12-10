// Expiry on forms and pages: the three form fields, the read-only row with its badge, and the "Renewed" button (moves the date on).
import { esc, toast } from "../core/util.js";
import { t } from "../core/i18n.js";
import { data, refresh } from "../core/state.js";
import { saveRow } from "../core/api.js";
import { RENEW_CHOICES, WARN_CHOICES, daysLeft, defaultWindow, toneOf, renewPatch } from "../core/expiry.js";

/** "expires in 5d" / "expires today" / "expired 3d ago". */
export function leftText(left) {
  if (left < 0) return t("rem.expired", { n: -left });
  return left === 0 ? t("rem.today") : t("rem.inDays", { n: left });
}

/** Form section: date, renew-every, warn-ahead. `extra` = more fields for the same section (e.g. last verified); `title` = the section heading. */
export function expiryFields(extra = [], title = t("exp.section")) {
  const warn = WARN_CHOICES.map((n) => ({ v: String(n), l: n ? t("exp.remindN", { n }) : t("exp.remind0") }));
  return [{ section: title },
    { name: "expires_on", label: t("f.expires_on"), type: "date" },
    { name: "rotate_days", label: t("exp.rotate"), type: "select", options: [{ v: "", l: t("exp.rotateNone") }, ...RENEW_CHOICES.map((n) => ({ v: String(n), l: t("exp.days", { n }) }))], hint: t("exp.rotateHint") },
    { name: "remind_days", label: t("exp.remind"), type: "select", options: [{ v: "", l: t("exp.remindDefault", { n: defaultWindow(data) }) }, ...warn] },
    ...extra];
}

/** Form values for a record: the numbers as strings so the selects pick them. */
export const expiryFormValues = (rec) => ({ rotate_days: rec?.rotate_days != null ? String(rec.rotate_days) : "", remind_days: rec?.remind_days != null ? String(rec.remind_days) : "" });

/** A small badge: the date, coloured when it is close or past (with the days left); plain text otherwise. */
export function expiryBadge(rec, size = "sm") {
  if (!rec?.expires_on) return "";
  const tone = toneOf(rec, data), date = rec.expires_on.slice(0, 10);
  if (!tone) return esc(date);
  return `<span class="ui-badge" data-tone="${tone}" data-size="${size}" title="${esc(leftText(daysLeft(date)))}">${esc(date)} · ${esc(leftText(daysLeft(date)))}</span>`;
}

/** The "Renewed" button (only for a record with a renew-every). */
export const renewBtn = (table, rec) => (rec?.rotate_days
  ? `<button type="button" class="ui-btn" data-size="sm" data-tone="soft" data-act="renew" data-table="${table}" data-id="${esc(rec.id)}">↻ ${esc(t("exp.renew"))}</button>` : "");

/** The "Expires" row of a details list (<dl class="kv">); nothing when there is no date. */
export function expiryKv(table, rec) {
  if (!rec?.expires_on) return "";
  const every = rec.rotate_days ? ` <span class="muted">${esc(t("exp.every", { n: rec.rotate_days }))}</span>` : "";
  return `<dt>${esc(t("f.expires_on"))}</dt><dd class="exp-cell">${expiryBadge(rec)}${every} ${renewBtn(table, rec)}</dd>`;
}

/** Save the next date. The whole row goes back (the cloud upsert needs its required columns), only the dates change. */
export async function renewRecord(table, rec) {
  const patch = renewPatch(rec, table);
  if (!patch) return;
  const { id, created_at, updated_at, ...row } = rec;
  await saveRow(table, id, { ...row, ...patch });
  await refresh();
  window.dispatchEvent(new Event("data-changed"));
  toast(t("exp.renewed", { date: patch.expires_on }));
}

/** Click handler piece: true when the click was a "Renewed" button (and it was handled). */
export function onRenewClick(e) {
  const b = e.target.closest("[data-act=renew]");
  if (!b) return false;
  const rec = (data[b.dataset.table] || []).find((r) => r.id === b.dataset.id);
  if (rec) renewRecord(b.dataset.table, rec).catch((err) => toast(t("err.generic", { msg: err.message })));
  return true;
}
