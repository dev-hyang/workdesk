import { zh } from "../i18n/zh.js";
import { en as enBase } from "../i18n/en.js";
import { zhInt } from "../i18n/zh.int.js";
import { enInt } from "../i18n/en.int.js";
import { zhLogin } from "../i18n/zh.login.js";
import { enLogin } from "../i18n/en.login.js";
import { zhLinks } from "../i18n/zh.links.js";
import { enLinks } from "../i18n/en.links.js";
import { zhExpiry } from "../i18n/zh.expiry.js";
import { enExpiry } from "../i18n/en.expiry.js";
import { zhDb } from "../i18n/zh.db.js";
import { enDb } from "../i18n/en.db.js";

const en = { ...enBase, ...enInt, ...enLogin, ...enLinks, ...enExpiry, ...enDb };
const DICTS = { zh: { ...zh, ...zhInt, ...zhLogin, ...zhLinks, ...zhExpiry, ...zhDb }, en };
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
