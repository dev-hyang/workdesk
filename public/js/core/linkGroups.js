// Pure helpers for quick-link groups: names per language, enabled / disabled, one level of sub-groups, labels for links.
export const NO_GROUP = "__none";   // filter value for links without a group ("Other")
const bySort = (a, b) => (a.sort ?? 0) - (b.sort ?? 0) || String(a.name_en).localeCompare(String(b.name_en));
const byId = (groups, id) => groups.find((g) => g.id === id);

/** Display name of a group in the current language (falls back to the other language if one is empty). */
export const groupName = (g, lang) => (lang === "zh" ? g.name_zh || g.name_en : g.name_en || g.name_zh) || "";

/** The top-level group a sub-group sits under; null for top-level groups (and for orphans or deeper nesting, which show as top-level). */
export function parentOf(g, groups) {
  const p = g.parent_id && g.parent_id !== g.id ? byId(groups, g.parent_id) : null;
  return p && !p.parent_id ? p : null;
}

/** "Development › Dev environment" for a sub-group, the plain name for a top-level group. */
export function groupLabel(g, groups, lang) {
  const p = parentOf(g, groups);
  return p ? `${groupName(p, lang)} › ${groupName(g, lang)}` : groupName(g, lang);
}

/** All groups in display order: each top-level group followed by its sub-groups. */
export function orderedGroups(groups) {
  const tops = groups.filter((g) => !parentOf(g, groups)).sort(bySort);
  return tops.flatMap((p) => [p, ...groups.filter((g) => parentOf(g, groups)?.id === p.id).sort(bySort)]);
}

/** Groups the link form may offer: enabled ones, plus `keepId` (the link's current group, even if disabled). */
export const selectableGroups = (groups, keepId = "") => orderedGroups(groups).filter((g) => g.enabled || g.id === keepId);

/** Key a link is filtered / grouped by: its group id, or a legacy "name:<text>" for old rows not converted yet, or "". */
export const groupKeyOf = (l) => l.group_id || (l.group_name ? `name:${l.group_name}` : "");

/** Label for a link's group, with its parent ("" when it has none). */
export function groupLabelOf(l, groups, lang) {
  const g = l.group_id && byId(groups, l.group_id);
  return g ? groupLabel(g, groups, lang) : l.group_name || "";
}

/** Id of the top-level group a link's group belongs to when it is a sub-group ("" otherwise): lets a parent filter include its sub-groups. */
export function groupParentIdOf(l, groups) {
  const g = l.group_id && byId(groups, l.group_id);
  return (g && parentOf(g, groups)?.id) || "";
}

/**
 * Page sections for the given links: one per top-level group (links straight in it + its sub-groups), in group order,
 * legacy names after, "no group" ("" key) last. -> [{ key, label, own: [link], subs: [{ key, label, links }] }]
 */
export function sectionsOf(links, groups, lang) {
  const rank = new Map(orderedGroups(groups).map((g, i) => [g.id, i]));
  const sections = new Map();
  const section = (key, label) => sections.get(key) || sections.set(key, { key, label, own: [], subs: new Map() }).get(key);
  for (const l of links) {
    const g = l.group_id && byId(groups, l.group_id), p = g && parentOf(g, groups);
    if (!g) section(groupKeyOf(l), l.group_name || "").own.push(l);
    else if (!p) section(g.id, groupName(g, lang)).own.push(l);
    else {
      const s = section(p.id, groupName(p, lang));
      (s.subs.get(g.id) || s.subs.set(g.id, { key: g.id, label: groupName(g, lang), links: [] }).get(g.id)).links.push(l);
    }
  }
  const pos = (k) => (!k ? Infinity : rank.get(k) ?? 1e9);
  return [...sections.values()].sort((a, b) => pos(a.key) - pos(b.key) || a.label.localeCompare(b.label))
    .map((s) => ({ ...s, subs: [...s.subs.values()].sort((a, b) => pos(a.key) - pos(b.key)) }));
}

/**
 * Options for the page's group filter: enabled groups, plus any disabled group (or legacy name) that links still use
 * (and the parent of a used sub-group). Returns [{ v, l }] in group order (sub-groups right after their parent), legacy names last.
 */
export function filterGroupOptions(groups, links, lang) {
  const used = new Set(links.map(groupKeyOf));
  for (const g of groups) if (used.has(g.id) && parentOf(g, groups)) used.add(parentOf(g, groups).id);
  const known = orderedGroups(groups).filter((g) => g.enabled || used.has(g.id)).map((g) => ({ v: g.id, l: groupLabel(g, groups, lang) + (g.enabled ? "" : " ⦸") }));
  const legacy = [...used].filter((k) => k.startsWith("name:")).sort().map((k) => ({ v: k, l: k.slice(5) }));
  return [...known, ...legacy];
}

/** A group may be deleted only when no link and no sub-group uses it (otherwise it can only be disabled). */
export const groupDeletable = (g, groups, links) => !links.some((l) => l.group_id === g.id) && !groups.some((x) => x.parent_id === g.id);

/** Number of links per group key (for the management page). */
export const countByGroup = (links) => links.reduce((m, l) => m.set(groupKeyOf(l), (m.get(groupKeyOf(l)) || 0) + 1), new Map());
