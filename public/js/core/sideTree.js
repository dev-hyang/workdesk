// Pure: the group list shown under "Quick Links" in the wide-screen sidebar (same groups and order as the page's group filter).
import { filterGroupOptions, groupKeyOf, groupName, parentOf, NO_GROUP } from "./linkGroups.js";

/** -> [{ v, label, count, sub }]; `v` is the page's group-filter value, `count` includes the sub-groups of a top-level group. */
export function linkTreeItems(groups, links, lang, otherLabel) {
  const count = new Map();
  for (const l of links) count.set(groupKeyOf(l), (count.get(groupKeyOf(l)) || 0) + 1);
  const byId = new Map(groups.map((g) => [g.id, g]));
  const items = filterGroupOptions(groups, links, lang).map(({ v, l }) => {
    const g = byId.get(v), sub = !!(g && parentOf(g, groups));
    const kids = g && !sub ? groups.filter((x) => parentOf(x, groups)?.id === g.id).reduce((n, x) => n + (count.get(x.id) || 0), 0) : 0;
    return { v, label: g ? groupName(g, lang) + (g.enabled ? "" : " ⦸") : l, count: (count.get(v) || 0) + kids, sub };
  });
  if (count.get("")) items.push({ v: NO_GROUP, label: otherLabel, count: count.get(""), sub: false });
  return items;
}
