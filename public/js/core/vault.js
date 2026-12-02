// Client-side vault: secrets are encrypted in the browser (AES-GCM, key from PBKDF2 of the passphrase).
// The server and the database only ever see ciphertext. The key lives in memory only and auto-locks when idle.

const ITER = 600_000;
const IDLE_MS = 10 * 60 * 1000;
const enc = new TextEncoder(), dec = new TextDecoder();

const toB64 = (u8) => { let s = ""; for (const b of u8) s += String.fromCharCode(b); return btoa(s); };
const fromB64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

let key = null, timer = null;
const listeners = new Set();

function arm() {
  clearTimeout(timer);
  if (key) timer = setTimeout(lock, IDLE_MS);
}
function setKey(k) { key = k; arm(); listeners.forEach((f) => f(!!key)); }

async function derive(pass, salt, iterations) {
  const base = await crypto.subtle.importKey("raw", enc.encode(pass), "PBKDF2", false, ["deriveKey"]);
  return crypto.subtle.deriveKey({ name: "PBKDF2", hash: "SHA-256", salt, iterations }, base, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
}

export async function encryptJson(k, obj) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, k, enc.encode(JSON.stringify(obj))));
  return `v1.${toB64(iv)}.${toB64(ct)}`;
}

export async function decryptJson(k, text) {
  const [v, iv, ct] = String(text).split(".");
  if (v !== "v1" || !iv || !ct) throw new Error("bad-ciphertext");
  const pt = await crypto.subtle.decrypt({ name: "AES-GCM", iv: fromB64(iv) }, k, fromB64(ct));
  return JSON.parse(dec.decode(pt));
}

/** First-time setup: returns the meta string to store (salt + a check value) and unlocks the vault. */
export async function createVault(pass, iter = ITER) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const k = await derive(pass, salt, iter);
  const check = await encryptJson(k, { ok: "workdesk" });
  setKey(k);
  return JSON.stringify({ v: 1, iter, salt: toB64(salt), check });
}

/** Unlock with the stored meta string; throws Error("bad-passphrase") on a wrong passphrase. */
export async function unlock(pass, metaText) {
  const m = JSON.parse(metaText);
  const k = await derive(pass, fromB64(m.salt), m.iter);
  try { await decryptJson(k, m.check); } catch { throw new Error("bad-passphrase"); }
  setKey(k);
}

export const isUnlocked = () => !!key;
export function getKey() { arm(); return key; }
export function lock() { clearTimeout(timer); key = null; listeners.forEach((f) => f(false)); }
export const onLockChange = (f) => { listeners.add(f); return () => listeners.delete(f); };
