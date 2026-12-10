// 我的 › Profile and Settings pages.
import { esc, toast } from "../core/util.js";
import { t, getLang } from "../core/i18n.js";
import { MODE } from "../core/mode.js";
import { CAPS, mostUsedCap, setMostUsedCap } from "../core/prefs.js";
import { expirySettingsHtml, onExpirySettings, onExpiryClick } from "./expirySettings.js";

const when = (iso) => (iso ? new Date(iso).toLocaleString(getLang() === "zh" ? "zh-CN" : "en-US", { dateStyle: "medium", timeStyle: "short" }) : "—");

/** "Chrome · Windows" from a user-agent string; falls back to a short prefix. */
export function deviceOf(ua = "") {
  const browser = /Edg\//.test(ua) ? "Edge" : /Firefox\//.test(ua) ? "Firefox" : /Chrome\//.test(ua) ? "Chrome" : /Safari\//.test(ua) ? "Safari" : "";
  const os = /iPhone|iPad/.test(ua) ? "iOS" : /Android/.test(ua) ? "Android" : /Windows/.test(ua) ? "Windows" : /Mac OS X/.test(ua) ? "macOS" : /Linux/.test(ua) ? "Linux" : "";
  return browser && os ? `${browser} · ${os}` : browser || os || ua.slice(0, 40) || "—";
}

const logHtml = ({ rows, available }) => {
  if (!available) return `<p class="muted">${esc(t("prof.logOff"))}</p>`;
  if (!rows.length) return `<p class="muted">${esc(t("prof.logEmpty"))}</p>`;
  return `<ul class="list">${rows.map((r) => `<li class="ui-row" data-variant="detail"><span class="pr-main"><strong>${esc(t("prof.signedIn"))}</strong><small>${esc(deviceOf(r.user_agent))}</small></span><small>${esc(when(r.at))}</small></li>`).join("")}</ul>`;
};

function profileBody(p, log) {
  return `<section class="card profile"><span class="avatar" aria-hidden="true">👤</span><div><h2>${esc(p.name)}</h2><p class="muted">${esc(p.email)}</p></div></section>
    <section class="card"><dl class="kv"><dt>${esc(t("auth.email"))}</dt><dd>${esc(p.email)}</dd><dt>${esc(t("prof.created"))}</dt><dd>${esc(when(p.createdAt))}</dd><dt>${esc(t("prof.last"))}</dt><dd>${esc(when(p.lastSignIn))}</dd></dl></section>
    <section class="card"><div class="card-head"><h3>${esc(t("prof.log"))}</h3></div>${logHtml(log)}</section>`;
}

export async function renderProfile(root) {
  root.innerHTML = `<div class="page-head"><h1>${esc(t("me.profile"))}</h1></div><div id="pbody"><p class="loading">…</p></div>`;
  const body = root.querySelector("#pbody");
  if (MODE !== "cloud") {
    body.innerHTML = `<section class="card profile"><span class="avatar" aria-hidden="true">👤</span><div><h2>${esc(t("prof.local"))}</h2><p class="muted">${esc(t("prof.localHint"))}</p></div></section>`;
    return;
  }
  try {
    const cloud = await (await import("../cloud/client.js")).getCloud();
    body.innerHTML = profileBody(await cloud.profile(), await cloud.signInLog());
  } catch (e) { body.innerHTML = `<p class="form-err" role="alert">${esc(t("err.generic", { msg: e.message }))}</p>`; }
}

/** Per-device preferences (kept in this browser): how many links "Most used" shows. */
export function renderMeSettings(root) {
  const cap = mostUsedCap();
  root.innerHTML = `<div class="page-head"><h1>${esc(t("me.settings"))}</h1></div><section class="card"><div class="fld"><label for="pref-cap">${esc(t("pref.mostUsed"))}</label><select id="pref-cap">${CAPS.map((n) => `<option value="${n}"${n === cap ? " selected" : ""}>${n}</option>`).join("")}</select><small class="muted">${esc(t("pref.mostUsedHint"))}</small></div></section>${expirySettingsHtml()}`;
  root.onclick = (e) => { onExpiryClick(e); };
  root.onchange = (e) => { if (onExpirySettings(e)) return; if (e.target.id === "pref-cap") { setMostUsedCap(e.target.value); toast(t("common.saved")); } };
}
