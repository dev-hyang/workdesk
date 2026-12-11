// Pure: search + group filter + sort for the Quick Links page.
import { NO_GROUP, groupKeyOf } from "./linkGroups.js";
import { isArchived } from "./linkArchive.js";
export { NO_GROUP };

const ENV_WORDS = { dev: "dev", sandbox: "stage sandbox", live: "prod production live" };   // so "grafana prod" finds the Prod portal
const text = (l) => `${l.title || ""} ${l.url || ""} ${l.note || ""} ${l.group_name || ""} ${l.group_label || ""} ${(l.tags || []).join(" ")} ${l.family || ""} ${ENV_WORDS[l.env] || ""}`.toLowerCase();
const byCreated = (a, b) => String(a.created_at || "").localeCompare(String(b.created_at || "")) || String(a.id).localeCompare(String(b.id));

/** view = { q, group ("" = all | NO_GROUP | group name), sort: "new" | "old" | "name", arch ("" = in use | "archived") } */
export function filterLinks(links, view) {
  const q = String(view.q || "").trim().toLowerCase();
  const list = links.filter((l) => {
    if (isArchived(l) !== (view.arch === "archived")) return false;   // in use and archived never mix
    if (view.group === NO_GROUP ? groupKeyOf(l) : view.group && groupKeyOf(l) !== view.group && l.group_parent !== view.group) return false;   // a parent group also shows its sub-groups' links
    return !q || text(l).includes(q);
  });
  if (view.sort === "name") return list.sort((a, b) => String(a.title).localeCompare(String(b.title)));
  return list.sort(view.sort === "old" ? byCreated : (a, b) => byCreated(b, a));   // default: newest first
}

/** Number of dropdown filters that differ from their default (the sort is not a filter). */
export const activeFilters = (view) => (view.group ? 1 : 0);

/** How many archived portals match the search (shown as a hint under the in-use list, so a hidden one is not taken for lost). */
export const archivedMatches = (links, view) => (view.q && view.arch !== "archived" ? filterLinks(links, { ...view, arch: "archived" }).length : 0);
