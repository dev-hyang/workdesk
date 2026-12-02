// Passphrase prompt. The vault is only needed when a secret is revealed or saved, so browsing never asks for it.
import { esc } from "../core/util.js";
import { t } from "../core/i18n.js";
import { data } from "../core/state.js";
import { saveVaultMeta } from "../core/api.js";
import { createVault, unlock, lock, isUnlocked, getKey } from "../core/vault.js";
import { formBar } from "../../shared/ui-form.js";

const MIN_LEN = 10;

/** Resolves with the vault key once unlocked; rejects with Error("cancelled") if the user backs out. */
export async function ensureUnlocked() {
  if (isUnlocked()) return getKey();
  await prompt(data.meta.vault || null);
  return getKey();
}

async function submit(meta, pass, again) {
  if (!meta) {
    if (pass.length < MIN_LEN) throw new Error(t("vault.short"));
    if (pass !== again) throw new Error(t("vault.mismatch"));
    const metaText = await createVault(pass);
    try { await saveVaultMeta(metaText); } catch (e) { lock(); throw e; }
    data.meta.vault = metaText;
    return;
  }
  try { await unlock(pass, meta); } catch { throw new Error(t("vault.bad")); }
}

function prompt(meta) {
  return new Promise((resolve, reject) => {
    const dlg = document.getElementById("gate");
    const create = !meta;
    const bar = formBar("dialog", [{ role: "cancel", label: t("common.cancel"), attrs: 'data-act="close"' }, { role: "save", label: t(create ? "vault.create" : "vault.unlock"), attrs: 'type="submit"' }]);
    dlg.innerHTML = `<form class="sheet-form"><h2>${esc(t(create ? "vault.createTitle" : "vault.unlockTitle"))}</h2>
      ${create ? `<p class="muted">${esc(t("vault.warn"))}</p>` : ""}
      <label class="fld"><span>${esc(t("vault.pass"))}</span><input type="password" name="p1" autocomplete="${create ? "new-password" : "current-password"}" required></label>
      ${create ? `<label class="fld"><span>${esc(t("vault.confirm"))}</span><input type="password" name="p2" autocomplete="new-password" required></label>` : ""}
      <p class="form-err" role="alert" hidden></p>${bar}</form>`;
    const form = dlg.querySelector("form"), err = form.querySelector(".form-err");
    let done = false;
    const finish = (ok) => { done = true; dlg.close(); ok ? resolve() : reject(new Error("cancelled")); };
    dlg.addEventListener("close", () => { dlg.innerHTML = ""; if (!done) reject(new Error("cancelled")); }, { once: true });
    form.addEventListener("click", (e) => { if (e.target.closest("[data-act=close]")) finish(false); });
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      err.hidden = true;
      try { await submit(meta, form.p1.value, form.p2?.value); finish(true); }
      catch (ex) { err.textContent = ex.message; err.hidden = false; form.p1.select(); }
    });
    dlg.showModal();
    form.p1.focus();
  });
}
