// 我的 › Settings: the "Expiry reminders" card (how many days ahead dates are flagged for this employer).
import { esc, toast } from "../core/util.js";
import { t } from "../core/i18n.js";
import { data } from "../core/state.js";
import { WARN_CHOICES, DEFAULT_WINDOW, defaultWindow } from "../core/expiry.js";
import { saveRemindDays } from "../core/employerMeta.js";

const CHOICES = WARN_CHOICES.filter((n) => n > 0);

export function expirySettingsHtml() {
  const cur = defaultWindow(data);
  const opts = CHOICES.map((n) => `<option value="${n}"${n === cur ? " selected" : ""}>${esc(t("exp.remindN", { n }))}</option>`).join("");
  return `<section class="card"><div class="card-head"><h3>${esc(t("pref.expiry"))}</h3></div>
    <div class="fld"><label for="pref-window">${esc(t("pref.window"))}</label><select id="pref-window">${opts}</select><small class="muted">${esc(t("pref.windowHint"))}</small></div></section>`;
}

/** Change handler piece: true when the change belonged to this card. */
export function onExpirySettings(e) {
  if (e.target.id !== "pref-window") return false;
  saveRemindDays(Number(e.target.value) === DEFAULT_WINDOW ? null : e.target.value)
    .then(() => toast(t("common.saved")), (err) => toast(t("err.generic", { msg: err.message })));
  return true;
}
