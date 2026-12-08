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
