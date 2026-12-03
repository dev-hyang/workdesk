// Pure: search + group filter + sort for the Quick Links page.
export const NO_GROUP = "__none";   // filter value for links without a group ("Other")

const text = (l) => `${l.title || ""} ${l.url || ""} ${l.group_name || ""} ${(l.tags || []).join(" ")}`.toLowerCase();
const byCreated = (a, b) => String(a.created_at || "").localeCompare(String(b.created_at || "")) || String(a.id).localeCompare(String(b.id));

/** view = { q, group ("" = all | NO_GROUP | group name), sort: "new" | "old" | "name" } */
export function filterLinks(links, view) {
  const q = String(view.q || "").trim().toLowerCase();
  const list = links.filter((l) => {
    if (view.group === NO_GROUP ? l.group_name : view.group && l.group_name !== view.group) return false;
    return !q || text(l).includes(q);
  });
  if (view.sort === "name") return list.sort((a, b) => String(a.title).localeCompare(String(b.title)));
  return list.sort(view.sort === "old" ? byCreated : (a, b) => byCreated(b, a));   // default: newest first
}

/** Number of dropdown filters that differ from their default (the sort is not a filter). */
export const activeFilters = (view) => (view.group ? 1 : 0);
