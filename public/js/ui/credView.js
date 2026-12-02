// Reveal / copy decrypted credential secrets. Plaintext only lives in a JS property and the DOM for 20 seconds.
import { esc, toast, copyText } from "../core/util.js";
import { t } from "../core/i18n.js";
import { decryptJson, onLockChange } from "../core/vault.js";
import { ensureUnlocked } from "./vaultGate.js";
import { SECRET_FIELDS } from "./enums.js";

const AUTO_HIDE_MS = 20_000;
const timers = new WeakMap();

export function hideBox(box) {
  clearTimeout(timers.get(box));
  box._secrets = null;
  delete box.dataset.open;
  box.innerHTML = box._orig ?? "";
}

export async function revealInto(box, cred) {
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
  const rows = SECRET_FIELDS.filter((k) => obj[k]).map((k) =>
    `<div><dt>${esc(t(`s.${k}`))}</dt><dd><code>${esc(obj[k])}</code><button type="button" class="ui-btn" data-size="sm" data-act="copy-secret" data-k="${k}">${esc(t("common.copy"))}</button></dd></div>`);
  box.innerHTML = `<dl class="secrets">${rows.join("") || `<small>${esc(t("secret.empty"))}</small>`}</dl>
    <small>${esc(t("secret.autoHide"))}</small> <button type="button" class="ui-btn" data-size="sm" data-act="hide">${esc(t("common.hide"))}</button>`;
  timers.set(box, setTimeout(() => hideBox(box), AUTO_HIDE_MS));
}

export async function copySecret(box, k) {
  const ok = await copyText(box._secrets?.[k] ?? "");
  toast(ok ? t("common.copied") : t("err.generic", { msg: "clipboard" }));
}

// Idle auto-lock or manual lock: wipe anything currently revealed.
onLockChange((unlocked) => { if (!unlocked) document.querySelectorAll(".secret-box[data-open]").forEach(hideBox); });
