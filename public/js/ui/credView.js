// Reveal / copy decrypted credential secrets. Plaintext only lives in a JS property and the DOM for 20 seconds.
import { esc, toast, copyText } from "../core/util.js";
import { t } from "../core/i18n.js";
import { decryptJson, onLockChange } from "../core/vault.js";
import { ensureUnlocked } from "./vaultGate.js";
import { SECRET_FIELDS } from "./enums.js";
import { CRED_SHAPE } from "../core/credModel.js";

const AUTO_HIDE_MS = 20_000;
const timers = new WeakMap();

/** The secret as one more row of the record's field list (same label column and alignment as Username): masked + Reveal, or "not stored". */
export function secretBoxHtml(rec, compact = false) {
  if (compact) return `<div class="secret-box" data-compact="1">${rec.secret_enc ? `<span class="muted" aria-hidden="true">••••••••</span><button type="button" class="ui-btn" data-size="sm" data-tone="soft" data-act="reveal" data-id="${rec.id}" aria-label="${esc(t("common.reveal"))}">${esc(t("secret.show"))}</button>` : `<small class="muted">${esc(t("secret.none"))}</small>`}</div>`;
  const label = t(`s.${CRED_SHAPE[rec.kind]?.secret[0] || "password"}`);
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
  if (box.dataset.compact) {   // one table cell: each secret as "name value ⧉", then Hide
    const items = SECRET_FIELDS.filter((k) => obj[k]).map((k) => `<span class="sec-item"><small class="muted">${esc(t(`s.${k}`))}</small><code>${esc(obj[k])}</code><button type="button" class="ui-btn" data-size="sm" data-act="copy-secret" data-k="${k}" aria-label="${esc(t("common.copy"))}">${esc(t("common.copy"))}</button></span>`);
    box.innerHTML = `${items.join("") || `<small>${esc(t("secret.empty"))}</small>`}<button type="button" class="ui-btn" data-size="sm" data-act="hide">${esc(t("common.hide"))}</button>`;
    timers.set(box, setTimeout(() => hideBox(box), AUTO_HIDE_MS));
    return;
  }
  const rows = SECRET_FIELDS.filter((k) => obj[k]).map((k) =>
    `<dt>${esc(t(`s.${k}`))}</dt><dd><code>${esc(obj[k])}</code><button type="button" class="ui-btn" data-size="sm" data-act="copy-secret" data-k="${k}">${esc(t("common.copy"))}</button></dd>`);
  box.innerHTML = `${rows.join("") || `<dt>${esc(t("s.password"))}</dt><dd><small>${esc(t("secret.empty"))}</small></dd>`}
    <dt><small>${esc(t("secret.autoHide"))}</small></dt><dd><button type="button" class="ui-btn" data-size="sm" data-act="hide">${esc(t("common.hide"))}</button></dd>`;
  timers.set(box, setTimeout(() => hideBox(box), AUTO_HIDE_MS));
}

export async function copySecret(box, k) {
  const ok = await copyText(box._secrets?.[k] ?? "");
  toast(ok ? t("common.copied") : t("err.generic", { msg: "clipboard" }));
}

// Idle auto-lock or manual lock: wipe anything currently revealed.
onLockChange((unlocked) => { if (!unlocked) document.querySelectorAll(".secret-box[data-open]").forEach(hideBox); });
