// Small per-device preferences (kept in this browser only, never synced).
const KEY = "wd.mostUsed";
export const CAPS = [5, 6, 8, 10, 12, 20];
export const DEFAULT_CAP = 6;

export const normCap = (v) => (CAPS.includes(Number(v)) ? Number(v) : DEFAULT_CAP);

/** How many links "Most used" shows (Portals page and Today). */
export function mostUsedCap() {
  try { return normCap(localStorage.getItem(KEY)); } catch { return DEFAULT_CAP; }
}
export function setMostUsedCap(n) {
  try { localStorage.setItem(KEY, String(normCap(n))); } catch { /* private mode: the default stays */ }
}

// Expiry notifications on this device: on / off, and the last day one was shown (at most one a day).
const NOTIFY = "wd.notifyExpiry", NOTIFIED = "wd.notifiedOn";
const read = (k) => { try { return localStorage.getItem(k) || ""; } catch { return ""; } };
const write = (k, v) => { try { if (v) localStorage.setItem(k, v); else localStorage.removeItem(k); } catch { /* private mode: not remembered */ } };
export const notifyOn = () => read(NOTIFY) === "1";
export const setNotifyOn = (on) => write(NOTIFY, on ? "1" : "");
export const notifiedOn = () => read(NOTIFIED);
export const setNotifiedOn = (day) => write(NOTIFIED, day);

// Connection-string dialog: last language / SSL / timeout on this device (never the password mode).
const CONNSTR = "wd.connStr";
export function connStrPrefs() {
  try { const o = JSON.parse(read(CONNSTR) || "{}"); return { lang: o.lang || "csharp", ssl: o.ssl !== false, timeout: Number(o.timeout) || 0 }; } catch { return { lang: "csharp", ssl: true, timeout: 0 }; }
}
export const setConnStrPrefs = ({ lang, ssl, timeout }) => write(CONNSTR, JSON.stringify({ lang, ssl, timeout }));
