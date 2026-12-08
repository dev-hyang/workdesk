// Optional passphrase hint, written by the owner. Stored as PLAIN text (meta key "vault_hint", synced like the other settings),
// so it must be a nudge, never the passphrase: the dialog warns, and this check refuses a hint that contains it.
export const HINT_MAX = 120;
export const HINT_KEY = "vault_hint";

const squash = (s) => String(s ?? "").toLowerCase().replace(/\s+/g, "");

/** Returns an i18n key for the problem, or null when the hint may be saved. Empty = no hint (allowed). */
export function hintProblem(hint, pass) {
  const h = String(hint ?? "").trim();
  if (!h) return null;
  if (h.length > HINT_MAX) return "vault.hintLong";
  if (pass && squash(h).includes(squash(pass))) return "vault.hintHasPass";
  return null;
}

/** What to store: trimmed text, "" clears it. */
export const cleanHint = (hint) => String(hint ?? "").trim();
