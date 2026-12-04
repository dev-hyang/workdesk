// "Previous / Next" on detail pages + coming back to the row you left.
// Lists need no changes: when a row link to a detail page is clicked, the order of the links currently drawn in #main is
// saved (shared/ui-seq.js); the detail page reads it back. The last opened row of each kind is remembered so the page
// you come back to can scroll to it and focus it.
import { t } from "../core/i18n.js";
import { seqSave, seqLoad, seqNav, seqHTML, seqBind } from "../../shared/ui-seq.js";

const KINDS = { party: { prefix: "#/p/", key: "wd-party" }, link: { prefix: "#/links/", key: "wd-link" }, integration: { prefix: "#/i/", key: "wd-int" } };
const lastKey = (kind) => `${kind.key}:last`;
// "#/i/<id>/links" and "#/i/<id>" are the same row; "#/links/groups" is not a row.
const idOf = (href, prefix) => decodeURIComponent(href.slice(prefix.length).split("/")[0]);
const kindOfHref = (href) => Object.values(KINDS).find((k) => href.startsWith(k.prefix) && idOf(href, k.prefix) !== "groups");
const isRowLink = (a, main) => main.contains(a) && !a.closest(".page-head, .itabs, .seq-row, .hub-nav, .hub-info");

/** Row links of one kind in the page, in drawn order, without duplicates. */
function drawnIds(main, kind) {
  const ids = [...main.querySelectorAll(`a[href^="${kind.prefix}"]`)].filter((a) => isRowLink(a, main)).map((a) => idOf(a.getAttribute("href"), kind.prefix));
  return [...new Set(ids.filter((id) => id !== "groups"))];
}

/** Start once: remember the order on click, make ‹ › buttons and ← → keys navigate without adding history. */
export function initListNav(main) {
  seqBind((hash) => { const k = kindOfHref(hash); if (k) sessionStorage.setItem(lastKey(k), idOf(hash, k.prefix)); location.replace(hash); });   // going back later lands on the row last viewed
  document.addEventListener("click", (e) => {
    const a = e.target.closest?.("a[href^='#/']"), href = a?.getAttribute("href") || "", kind = kindOfHref(href);
    if (!kind || !isRowLink(a, main)) return;
    const ids = drawnIds(main, kind);
    if (ids.length > 1) seqSave(kind.key, ids);   // a lone link (e.g. "open client" on an integration page) must not wipe the list's order
    sessionStorage.setItem(lastKey(kind), idOf(href, kind.prefix));
  }, true);
}

/** Detail page: { row (laptop, top right), bar (phone, floating) } — empty strings when the page was not opened from a list.
 *  `suffix` keeps the current sub-tab when switching (e.g. "/links"). */
export function seqPair(kindName, id, has = () => true, suffix = "") {
  const kind = KINDS[kindName], nav = seqNav(seqLoad(kind.key), id, has);
  if (!nav) return { row: "", bar: "" };
  const labels = { prev: t("seq.prev"), next: t("seq.next"), group: t("seq.group") };
  const hashOf = (x) => `${kind.prefix}${encodeURIComponent(x)}${suffix}`;
  return { row: `<div class="seq-row">${seqHTML(nav, labels, "card", hashOf)}</div>`, bar: seqHTML(nav, labels, "bar", hashOf) };
}

/** After a page was drawn because the user navigated back: scroll to the row they left and focus it (once per kind). */
export function restoreRow(main) {
  for (const kind of Object.values(KINDS)) {
    const id = sessionStorage.getItem(lastKey(kind));
    if (!id) continue;
    const a = [...main.querySelectorAll(`a[href^="${kind.prefix}"]`)].find((x) => isRowLink(x, main) && idOf(x.getAttribute("href"), kind.prefix) === id);
    if (!a) continue;   // not on this page: keep it for the page it belongs to
    sessionStorage.removeItem(lastKey(kind));
    a.scrollIntoView({ block: "center" });
    a.focus({ preventScroll: true });
  }
}
