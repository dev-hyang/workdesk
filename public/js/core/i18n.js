import { zh } from "../i18n/zh.js";
import { en } from "../i18n/en.js";

const DICTS = { zh, en };
const KEY = "workdesk.lang";
let lang = "en";

export function initI18n() {
  let saved = null;
  try { saved = localStorage.getItem(KEY); } catch { /* storage blocked: fall back to browser language */ }
  lang = DICTS[saved] ? saved : (navigator.language || "").toLowerCase().startsWith("zh") ? "zh" : "en";
  document.documentElement.lang = lang === "zh" ? "zh-CN" : "en";
}

export const getLang = () => lang;

export function setLang(next) {
  if (!DICTS[next]) return;
  lang = next;
  try { localStorage.setItem(KEY, next); } catch { /* ignore */ }
  document.documentElement.lang = next === "zh" ? "zh-CN" : "en";
}

/** t("key", { n: 3 }) -> translated text; falls back to English, then to the key itself. */
export function t(key, vars = {}) {
  const s = DICTS[lang][key] ?? en[key] ?? key;
  return s.replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? "");
}
