// Pure helpers for quick-link groups (names per language, enabled / disabled, labels for links).
export const NO_GROUP = "__none";   // filter value for links without a group ("Other")
const bySort = (a, b) => (a.sort ?? 0) - (b.sort ?? 0) || String(a.name_en).localeCompare(String(b.name_en));

/** Display name of a group in the current language (falls back to the other language if one is empty). */
export const groupName = (g, lang) => (lang === "zh" ? g.name_zh || g.name_en : g.name_en || g.name_zh) || "";

/** Groups the link form may offer: enabled ones, plus `keepId` (the link's current group, even if disabled). */
export const selectableGroups = (groups, keepId = "") => groups.filter((g) => g.enabled || g.id === keepId).sort(bySort);

/** Key a link is filtered / grouped by: its group id, or a legacy "name:<text>" for old rows not converted yet, or "". */
export const groupKeyOf = (l) => l.group_id || (l.group_name ? `name:${l.group_name}` : "");

/** Label for a link's group ("" when it has none). */
export function groupLabelOf(l, groups, lang) {
  const g = l.group_id && groups.find((x) => x.id === l.group_id);
  return g ? groupName(g, lang) : l.group_name || "";
}

/**
 * Options for the page's group filter: enabled groups, plus any disabled group (or legacy name) that links still use.
 * Returns [{ v, l }] sorted by the group order, legacy names last.
 */
export function filterGroupOptions(groups, links, lang) {
  const used = new Set(links.map(groupKeyOf));
  const known = groups.filter((g) => g.enabled || used.has(g.id)).sort(bySort).map((g) => ({ v: g.id, l: groupName(g, lang) + (g.enabled ? "" : " ⦸") }));
  const legacy = [...used].filter((k) => k.startsWith("name:")).sort().map((k) => ({ v: k, l: k.slice(5) }));
  return [...known, ...legacy];
}

/** Number of links per group key (for the management page). */
export const countByGroup = (links) => links.reduce((m, l) => m.set(groupKeyOf(l), (m.get(groupKeyOf(l)) || 0) + 1), new Map());
