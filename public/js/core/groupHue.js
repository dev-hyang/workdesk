// A quiet background tint per top-level portal group, so groups are told apart at a glance (dashboard tiles, group cards, Today).
// Pure: the number (1..HUES, 0 = no tint) follows the group's place in the display order, so it never changes with a filter.
import { orderedGroups, parentOf, groupParentIdOf } from "./linkGroups.js";

export const HUES = 8;

/** Map top-level group id -> 1..HUES. */
export function hueMap(groups) {
  const tops = orderedGroups(groups).filter((g) => !parentOf(g, groups));
  return new Map(tops.map((g, i) => [g.id, (i % HUES) + 1]));
}

/** The attribute to put on an element for a group key ("" when the group has no tint: legacy names, "no group"). */
export const hueAttr = (map, key) => (map.get(key) ? ` data-hue="${map.get(key)}"` : "");

/** The tint attribute of a link: that of its top-level group (a sub-group uses its parent's). */
export const hueOfLink = (map, l, groups) => hueAttr(map, groupParentIdOf(l, groups) || l.group_id || "");
