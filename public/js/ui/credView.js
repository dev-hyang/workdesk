// Reveal / copy decrypted credential secrets. Plaintext only lives in a JS property and the DOM for 20 seconds.
import { esc, toast, copyText } from "../core/util.js";
import { t } from "../core/i18n.js";
import { decryptJson, onLockChange } from "../core/vault.js";
import { ensureUnlocked } from "./vaultGate.js";
import { SECRET_FIELDS, MAIN_SECRETS } from "./enums.js";
import { CRED_SHAPE } from "../core/credModel.js";
import { SHAPE, mainSecret } from "../core/loginModel.js";

/** The record's own main secret key: a credential by its kind, a portal by its way of signing in ("" = it has none, only extras). */
const mainKey = (rec) => (rec.kind ? mainSecret(CRED_SHAPE, rec.kind) : mainSecret(SHAPE, rec.login_method || "password"));

const AUTO_HIDE_MS = 20_000;
const timers = new WeakMap();

/** The secret as one more row of the record's field list (same label column and alignment as Username): masked + Reveal, or "not stored". */
export function secretBoxHtml(rec, compact = false) {
  if (compact) return `<div class="secret-box" data-compact="1">${rec.secret_enc ? `<span class="muted" aria-hidden="true">••••••••</span><button type="button" class="ui-btn" data-size="sm" data-tone="soft" data-act="reveal" data-id="${rec.id}" aria-label="${esc(t("common.reveal"))}">${esc(t("secret.show"))}</button>` : `<small class="muted">${esc(t("secret.none"))}</small>`}</div>`;
  const mk = mainKey(rec), label = t(mk === "secrets" ? "secret.group" : `s.${mk}`);
  const val = rec.secret_enc
    ? `<span class="muted" aria-hidden="true">••••••••</span><button type="button" class="ui-btn" data-size="sm" data-tone="soft" data-act="reveal" data-id="${rec.id}" aria-label="${esc(t("common.reveal"))}">${esc(t("secret.show"))}</button>`
    : `<small>${esc(t("secret.empty"))}</small>`;
  return `<div class="secret-box"><dt>${esc(label)}</dt><dd>${val}</dd></div>`;
}

export function hideBox(box) {
  clearTimeout(timers.get(box));
  box._secrets = null;
  delete box.dataset.open;
  box.innerHTML = box._orig ?? "";
}

/** Copy the record's main secret (password, client secret, key or token) and say so. Silent when the browser refuses the clipboard. */
async function autoCopy(obj, cred) {
  const key = [mainKey(cred), ...MAIN_SECRETS].find((k) => obj[k]);
  if (key && await copyText(obj[key])) toast(t("secret.autoCopied", { name: t(`s.${key}`) }));
}

/** copy = the user clicked Show for this one record, so its main secret also goes to the clipboard (never for "show all"). */
export async function revealInto(box, cred, { copy = false } = {}) {
  let obj;
  try {
    const key = await ensureUnlocked();
    obj = await decryptJson(key, cred.secret_enc);
  } catch (e) {
    if (e.message !== "cancelled") toast(t("err.generic", { msg: e.message }));
    return;
  }
  box._orig = box.innerHTML;
  box._secrets = obj;
  box.dataset.open = "1";
  if (box.dataset.compact) {   // table row: opens as a full-width panel under the row, one line per secret "name | value | ⧉", then hint + Hide
    const items = SECRET_FIELDS.filter((k) => obj[k]).map((k) => `<div class="sec-item"><small class="muted">${esc(t(`s.${k}`))}</small><code>${esc(obj[k])}</code><button type="button" class="ui-btn" data-size="sm" data-tone="ghost" data-act="copy-secret" data-k="${k}" title="${esc(t("common.copy"))}" aria-label="${esc(t("common.copy"))} ${esc(t(`s.${k}`))}">${esc(t("common.copy"))}</button></div>`);
    box.innerHTML = `${items.join("") || `<small>${esc(t("secret.empty"))}</small>`}<div class="sec-foot"><small class="muted">${esc(t("secret.autoHide"))}</small><button type="button" class="ui-btn" data-size="sm" data-act="hide">${esc(t("common.hide"))}</button></div>`;
    timers.set(box, setTimeout(() => hideBox(box), AUTO_HIDE_MS));
    if (copy) autoCopy(obj, cred);
    return;
  }
  const rows = SECRET_FIELDS.filter((k) => obj[k]).map((k) =>
    `<dt>${esc(t(`s.${k}`))}</dt><dd><code>${esc(obj[k])}</code><button type="button" class="ui-btn" data-size="sm" data-act="copy-secret" data-k="${k}" title="${esc(t("common.copy"))}" aria-label="${esc(t("common.copy"))} ${esc(t(`s.${k}`))}">${esc(t("common.copy"))}</button></dd>`);
  box.innerHTML = `${rows.join("") || `<dt>${esc(t("s.password"))}</dt><dd><small>${esc(t("secret.empty"))}</small></dd>`}
    <dt><small>${esc(t("secret.autoHide"))}</small></dt><dd><button type="button" class="ui-btn" data-size="sm" data-act="hide">${esc(t("common.hide"))}</button></dd>`;
  timers.set(box, setTimeout(() => hideBox(box), AUTO_HIDE_MS));
  if (copy) autoCopy(obj, cred);
}

export async function copySecret(box, k) {
  const ok = await copyText(box._secrets?.[k] ?? "");
  toast(ok ? t("common.copied") : t("err.generic", { msg: "clipboard" }));
}

// Idle auto-lock or manual lock: wipe anything currently revealed.
onLockChange((unlocked) => { if (!unlocked) document.querySelectorAll(".secret-box[data-open]").forEach(hideBox); });
