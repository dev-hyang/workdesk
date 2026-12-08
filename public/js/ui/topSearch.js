// Wide-screen top-bar search over clients and links (the box is hidden by CSS below 1200px). "/" focuses it, Enter opens the first hit.
import { t } from "../core/i18n.js";
import { esc } from "../core/util.js";
import { ensure, data } from "../core/state.js";
import { featuresOf } from "../core/features.js";
import { track } from "../core/track.js";
import { resultsHtml } from "./today.js";

const TABLES = ["party", "link_group", "quick_link", "usage"];
const box = () => document.getElementById("tsq"), pop = () => document.getElementById("tsres");

export const topSearchHtml = () => `<div class="tsearch" role="search"><input type="search" id="tsq" class="tsq" placeholder="${esc(t(featuresOf(data).includes("integrations") ? "today.search" : "today.searchLinks"))}" aria-label="${esc(t("today.search"))}" aria-controls="tsres" autocomplete="off"><kbd aria-hidden="true">/</kbd><div id="tsres" class="tsres" aria-live="polite" hidden></div></div>`;

function close(clear = false) {
  if (pop()) pop().hidden = true;
  if (clear && box()) box().value = "";
}

async function search() {
  try { await ensure(TABLES); } catch { return; }   // e.g. typed before the web login finished
  const v = box()?.value.trim();
  if (!v) return close();
  pop().innerHTML = resultsHtml(v);
  pop().hidden = false;
}

export function initTopSearch() {
  document.addEventListener("input", (e) => { if (e.target.id === "tsq") search(); });
  document.addEventListener("focusin", (e) => { if (e.target.id === "tsq" && e.target.value.trim()) search(); });
  document.addEventListener("click", (e) => {
    const a = e.target.closest("#tsres a");
    if (a) { const id = a.dataset.link; if (id) track("link", id); close(true); }
    else if (!e.target.closest(".tsearch")) close();
  });
  document.addEventListener("keydown", (e) => {
    if (e.target.id === "tsq") {
      if (e.key === "Escape") close(true);
      if (e.key === "Enter") pop()?.querySelector("a")?.click();
      return;
    }
    const typing = e.target.closest?.("input,textarea,select,[contenteditable]");
    if (e.key === "/" && !typing && !e.ctrlKey && !e.metaKey && box()?.offsetParent) { e.preventDefault(); box().focus(); }
  });
  window.addEventListener("hashchange", () => close(true));
}
