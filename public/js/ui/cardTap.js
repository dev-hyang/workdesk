// Phones: a tap on the plain part of a vault card opens its editor (the Edit button is then only for screen readers / keyboards).
// Buttons, links, the secret box and copyable values keep their own job; long-press stays the browser's (select / copy text).
const PHONE = "(max-width: 640px)";
const OWN = "button, a, input, select, textarea, label, summary, code, .secret-box, .ui-more, [data-act]";

/** The card (closest `sel`) a phone tap landed on, or null: not a phone, an interactive element, or text was being selected. */
export function tappedCard(e, sel) {
  if (!window.matchMedia(PHONE).matches || e.target.closest(OWN)) return null;
  if (String(window.getSelection?.() || "")) return null;
  return e.target.closest(sel);
}
