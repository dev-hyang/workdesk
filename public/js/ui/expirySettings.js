// 我的 › Settings: the "Expiry reminders" card: the employer's default warning window, notifications on this device, and the calendar file.
import { esc, toast } from "../core/util.js";
import { t } from "../core/i18n.js";
import { data, ensure } from "../core/state.js";
import { WARN_CHOICES, DEFAULT_WINDOW, defaultWindow } from "../core/expiry.js";
import { saveRemindDays } from "../core/employerMeta.js";
import { buildIcs, upcoming } from "../core/calendar.js";
import { remKey } from "../core/reminders.js";
import { featuresOf } from "../core/features.js";
import { notifyOn, setNotifyOn } from "../core/prefs.js";
import { askPermission, canNotify, startNotifier } from "./notifier.js";

const CHOICES = WARN_CHOICES.filter((n) => n > 0);
const NEEDS = { credential: "integrations", quick_link: "links", vault_item: "vault" };

export function expirySettingsHtml() {
  const cur = defaultWindow(data);
  const opts = CHOICES.map((n) => `<option value="${n}"${n === cur ? " selected" : ""}>${esc(t("exp.remindN", { n }))}</option>`).join("");
  const on = notifyOn() && canNotify() && Notification.permission === "granted";
  return `<section class="card exp-set"><div class="card-head"><h3>${esc(t("pref.expiry"))}</h3></div>
    <div class="fld"><label for="pref-window">${esc(t("pref.window"))}</label><select id="pref-window">${opts}</select><small class="muted">${esc(t("pref.windowHint"))}</small></div>
    <div class="fld"><label class="chk"><input type="checkbox" id="pref-notify"${on ? " checked" : ""}> ${esc(t("pref.notify"))}</label><small class="muted" id="pref-notify-hint">${esc(t(canNotify() ? "pref.notifyHint" : "pref.notifyUnsupported"))}</small></div>
    <div class="fld"><button type="button" class="ui-btn" data-tone="soft" data-act="ics">📅 ${esc(t("pref.ics"))}</button><small class="muted">${esc(t("pref.icsHint"))}</small></div></section>`;
}

async function toggleNotify(box) {
  if (!box.checked) { setNotifyOn(false); toast(t("common.saved")); return; }
  const p = await askPermission();
  if (p !== "granted") {
    box.checked = false;
    document.getElementById("pref-notify-hint").textContent = t(p === "unsupported" ? "pref.notifyUnsupported" : "pref.notifyDenied");
    return;
  }
  setNotifyOn(true);
  startNotifier();
  toast(t("common.saved"));
}

/** Build the .ics file from every future expiry date of this employer and hand it to the browser as a download. */
async function downloadIcs() {
  await ensure(["party", "credential", "quick_link", "vault_item"]);
  const f = featuresOf(data), keep = (table) => f.includes(NEEDS[table]);
  const n = upcoming(data, new Date(), keep).length;
  if (!n) { toast(t("pref.icsNone")); return; }
  const labels = { kind: (table, rec) => t(remKey(table, rec)), summary: (name, kind) => t("cal.summary", { name, kind }), alarm: (name) => t("cal.alarm", { name }) };
  const url = URL.createObjectURL(new Blob([buildIcs(data, labels, new Date(), keep)], { type: "text/calendar;charset=utf-8" }));
  const a = Object.assign(document.createElement("a"), { href: url, download: "workdesk-expiry.ics" });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
  toast(t("pref.icsDone", { n }));
}

const fail = (err) => toast(t("err.generic", { msg: err.message }));

/** Change handler piece: true when the change belonged to this card. */
export function onExpirySettings(e) {
  if (e.target.id === "pref-notify") { toggleNotify(e.target).catch(fail); return true; }
  if (e.target.id !== "pref-window") return false;
  saveRemindDays(Number(e.target.value) === DEFAULT_WINDOW ? null : e.target.value).then(() => toast(t("common.saved")), fail);
  return true;
}

/** Click handler piece: the calendar download. */
export function onExpiryClick(e) {
  if (!e.target.closest("[data-act=ics]")) return false;
  downloadIcs().catch(fail);
  return true;
}
