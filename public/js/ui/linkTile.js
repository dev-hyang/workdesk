// A link as an <a> that opens in a new tab and counts as a use (or a plain <span> when its address is not a safe web link); the tile used by Today and by Portals › Most used.
import { esc, safeHref } from "../core/util.js";
import { getLang } from "../core/i18n.js";
import { data } from "../core/state.js";
import { groupLabelOf } from "../core/linkGroups.js";
import { envBadge } from "./linkEnv.js";

const lang = () => (getLang() === "zh" ? "zh" : "en");

export function opener(l, cls, inner, extra = "") {
  const href = safeHref(l.url);
  return href ? `<a class="${cls}"${extra} href="${esc(href)}" target="_blank" rel="noopener noreferrer" data-link="${l.id}" title="${esc(l.url)}">${inner}</a>` : `<span class="${cls}"${extra}>${inner}</span>`;
}

export const tile = (l, hue = "") => opener(l, "ltile", `<span class="lt-main"><strong>${esc(l.title)}</strong><small>${envBadge(l.env)}${l.env ? " " : ""}${esc(groupLabelOf(l, data.link_group, lang()))}</small></span><span class="lgo" aria-hidden="true">↗</span>`, hue);
