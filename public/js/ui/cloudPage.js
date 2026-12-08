// "Cloud" page (local mode only): sign in with MFA, then "Sync now" to mirror this computer with Supabase.
import { esc } from "../core/util.js";
import { t } from "../core/i18n.js";
import { refresh, data } from "../core/state.js";
import * as localApi from "../core/api-local.js";
import { getCloud } from "../cloud/client.js";
import { runSync, SyncError } from "../cloud/sync.js";
import { renderAuthPanel } from "./authPanel.js";

const LAST_KEY = "workdesk.lastSync";
const lastSync = () => { try { return localStorage.getItem(LAST_KEY) || ""; } catch { return ""; } };
const remember = (iso) => { try { localStorage.setItem(LAST_KEY, iso); } catch { /* storage blocked: only the "last sync" note is lost */ } };

const resultText = (s) => (s.toCloud + s.toLocal + s.deletedInCloud + s.deletedLocally === 0 ? t("cloud.upToDate") : t("cloud.result", s));

const infoText = (email) => { const last = lastSync(); return t("cloud.signedInAs", { email }) + (last ? ` · ${t("cloud.lastSync", { time: new Date(last).toLocaleString() })}` : ""); };

function showSync(host, { email }) {
  host.innerHTML = `<div class="card-head"><h3>${esc(t("cloud.syncTitle"))}</h3></div>
    <p class="muted" id="syncinfo">${esc(infoText(email))}</p>${data.workspace.length > 1 ? `<p class="muted">${esc(t("ws.syncNote"))}</p>` : ""}
    <div class="acts"><button type="button" class="ui-btn" data-tone="primary" data-act="sync">${esc(t("cloud.syncNow"))}</button>
    <button type="button" class="ui-btn" data-tone="ghost" data-act="signout">${esc(t("auth.signOut"))}</button></div>
    <p id="syncmsg" class="muted" role="status" aria-live="polite"></p>`;
  const msg = host.querySelector("#syncmsg"), btn = host.querySelector("[data-act=sync]");
  host.onclick = async (e) => {
    const act = e.target.closest("[data-act]")?.dataset.act;
    if (act === "signout") { await (await getCloud()).signOut(); renderCloudPage(host.closest("main") || host.parentElement); }
    if (act !== "sync") return;
    btn.disabled = true;
    msg.className = "muted"; msg.textContent = t("cloud.syncing");
    try {
      const summary = await runSync({ local: localApi, cloudDb: (await getCloud()).db });
      await refresh();
      remember(new Date().toISOString());
      host.querySelector("#syncinfo").textContent = infoText(email);
      msg.textContent = resultText(summary);
    } catch (ex) {
      msg.className = "form-err";
      msg.textContent = ex instanceof SyncError && ex.code === "vault-mismatch" ? t("cloud.vaultMismatch") : t("err.generic", { msg: ex.message });
    } finally { btn.disabled = false; }
  };
}

export function renderCloudPage(root) {
  root.innerHTML = `<div class="page-head"><h1>${esc(t("cloud.title"))}</h1></div>
    <p class="muted">${esc(t("cloud.intro"))}</p><p class="muted">🔒 ${esc(t("cloud.localOnlyNote"))}</p>
    <section class="card" id="cloudcard"></section>`;
  const card = root.querySelector("#cloudcard");
  renderAuthPanel(card, { onReady: (st) => showSync(card, st) });
}
