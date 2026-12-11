// "Connection string" dialog for a DB connection: pick a language, SSL, timeout, and placeholder or real password; copy the result.
// The real password is decrypted only on request, lives in a JS variable and the dialog for 20 seconds, and is dropped when the vault locks.
import { esc, toast, copyText } from "../core/util.js";
import { t } from "../core/i18n.js";
import { decryptJson, onLockChange } from "../core/vault.js";
import { LANGS, TIMEOUTS, PW_PLACEHOLDER, buildConnString } from "../core/connString.js";
import { connStrPrefs, setConnStrPrefs } from "../core/prefs.js";
import { ensureUnlocked } from "./vaultGate.js";

const REAL_MS = 20_000;
let state = null;   // { item, opts, password, timer } while the dialog is open

const LANG_LABEL = { csharp: "C#", python: "Python", node: "Node.js", java: "Java", go: "Go" };

const optionsHtml = (o) => `
  <div class="ui-seg cs-langs" role="group" aria-label="${esc(t("cs.lang"))}" data-fill>${LANGS.map((l) => `<button type="button" data-cs-lang="${l}" aria-pressed="${o.lang === l}">${LANG_LABEL[l]}</button>`).join("")}</div>
  <div class="cs-opts">
    <label class="chk"><input type="checkbox" data-cs="ssl"${o.ssl ? " checked" : ""}> ${esc(t("cs.ssl"))}</label>
    <label class="fld cs-timeout"><span>${esc(t("cs.timeout"))}</span><select data-cs="timeout">${TIMEOUTS.map((s) => `<option value="${s}"${s === o.timeout ? " selected" : ""}>${esc(s ? t("cs.seconds", { n: s }) : t("cs.timeoutNone"))}</option>`).join("")}</select></label>
  </div>
  <fieldset class="fld cs-pw"><legend>${esc(t("cs.password"))}</legend><div>
    <label class="chk"><input type="radio" name="cs-pw" value="ph" checked> ${esc(t("cs.pwPlaceholder", { ph: PW_PLACEHOLDER }))}</label>
    <label class="chk"><input type="radio" name="cs-pw" value="real"> ${esc(t("cs.pwReal"))}</label></div></fieldset>`;

function paint(dlg) {
  const r = buildConnString(state.item, state.opts, state.password);
  dlg.querySelector(".cs-out code").textContent = r.text;
  dlg.querySelector(".cs-lib").textContent = t("cs.lib", { lib: r.lib });
  const skip = dlg.querySelector(".cs-skip");
  skip.hidden = !r.skipped.length;
  skip.textContent = r.skipped.length ? t("cs.skipped", { what: r.skipped.map((k) => t(`cs.${k}`)).join(" / ") }) : "";
  dlg.querySelector(".cs-real").hidden = state.password == null;
}

function dropPassword(dlg) {
  clearTimeout(state?.timer);
  if (!state) return;
  state.password = null;
  const ph = dlg.querySelector("input[name=cs-pw][value=ph]");
  if (ph) ph.checked = true;
  paint(dlg);
}

async function useRealPassword(dlg) {
  try {
    const obj = await decryptJson(await ensureUnlocked(), state.item.secret_enc);
    if (!obj?.password) throw new Error(t("cs.noPassword"));
    state.password = obj.password;
    state.timer = setTimeout(() => dropPassword(dlg), REAL_MS);
    paint(dlg);
  } catch (e) {
    if (e.message !== "cancelled") toast(e.message === t("cs.noPassword") ? e.message : t("err.generic", { msg: e.message }));
    dropPassword(dlg);
  }
}

function onChange(e, dlg) {
  const k = e.target.dataset.cs;
  if (k === "ssl") state.opts.ssl = e.target.checked;
  if (k === "timeout") state.opts.timeout = Number(e.target.value);
  if (e.target.name === "cs-pw") return e.target.value === "real" ? useRealPassword(dlg) : dropPassword(dlg);
  setConnStrPrefs(state.opts);
  paint(dlg);
}

async function onClick(e, dlg) {
  const lang = e.target.closest("[data-cs-lang]")?.dataset.csLang;
  if (lang) {
    state.opts.lang = lang;
    dlg.querySelectorAll("[data-cs-lang]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.csLang === lang)));
    setConnStrPrefs(state.opts);
    return paint(dlg);
  }
  const act = e.target.closest("[data-act]")?.dataset.act;
  if (act === "cs-close") return dlg.close();
  if (act === "cs-copy") toast((await copyText(dlg.querySelector(".cs-out code").textContent)) ? t("common.copied") : t("err.generic", { msg: "clipboard" }));
}

/** Opens the dialog for one vault_item of kind db (its engine must be buildable: see canBuild). */
export function openConnString(item) {
  const dlg = document.getElementById("sheet");
  state = { item, opts: connStrPrefs(), password: null, timer: null };
  dlg.innerHTML = `<div class="sheet-form cs-form"><h2>${esc(t("cs.title"))} · ${esc(item.label)}</h2>
    ${optionsHtml(state.opts)}
    <pre class="cs-out"><code></code></pre>
    <small class="muted cs-lib"></small><p class="cs-skip muted" hidden></p>
    <p class="cs-real" role="status" hidden>⚠️ ${esc(t("cs.realWarn"))}</p>
    <div class="cs-bar"><button type="button" class="ui-btn" data-act="cs-close">${esc(t("cs.close"))}</button><button type="button" class="ui-btn" data-tone="primary" data-act="cs-copy">${esc(t("common.copy"))}</button></div></div>`;
  paint(dlg);
  const form = dlg.querySelector(".cs-form");
  form.addEventListener("change", (e) => onChange(e, dlg));
  form.addEventListener("click", (e) => onClick(e, dlg));
  dlg.addEventListener("close", () => { clearTimeout(state?.timer); state = null; }, { once: true });
  if (!dlg.open) dlg.showModal();
}

onLockChange((open) => { if (!open && state?.password != null) dropPassword(document.getElementById("sheet")); });
