// Quick Links dashboard: how many links each top-level group holds (sub-groups included). A tile filters the list below.
import { esc } from "../core/util.js";
import { t } from "../core/i18n.js";
import { NO_GROUP, sectionsOf } from "../core/linkGroups.js";
import { hueMap, hueAttr } from "../core/groupHue.js";

/** Links in a page section: its own plus those of its sub-groups. */
export const sectionCount = (s) => s.own.length + s.subs.reduce((n, g) => n + g.links.length, 0);

/** The little circle holding a number, shown behind group names. */
export const countBadge = (n) => `<span class="ui-badge gcount" data-shape="count" aria-label="${n}">${n}</span>`;

function tile(num, label, group, pressed, hue = "") {
  return `<button type="button" class="stat"${hue} data-act="stat-group" data-group="${esc(group)}" aria-pressed="${pressed}"><b>${num}</b><small>${esc(label)}</small></button>`;
}

/** links = every link (not the filtered ones); `selected` = the page's current group filter. */
export function linksStatsHtml(links, groups, lang, selected) {
  if (!links.length) return "";
  const hues = hueMap(groups);
  const tiles = sectionsOf(links, groups, lang).map((s) => tile(sectionCount(s), s.label || t("links.other"), s.key || NO_GROUP, selected === (s.key || NO_GROUP), hueAttr(hues, s.key)));
  return `<div class="card-head"><h3>${esc(t("links.dash"))}</h3></div><div class="stats">${tile(links.length, t("links.dashAll"), "", !selected)}${tiles.join("")}</div>`;
}
