// Pure helpers for what belongs to an integration step: stakeholders, requirements, support notes, docs, meetings, links.
import { STEPS } from "./lifecycle.js";

export const KINDS = ["stakeholder", "requirement", "support", "doc", "meeting", "link"];
export const LINK_TYPES = ["jira", "confluence", "api", "repo", "other"];
/** Items that show up in the Links tab. */
export const LINK_KINDS = ["doc", "link"];

export const itemsOf = (data, integrationId) => data.integration_item.filter((i) => i.integration_id === integrationId);
export const itemsOfStep = (items, step) => items.filter((i) => i.step === step);

/** Counts per kind, e.g. { stakeholder: 2, link: 1 } (kinds with none are absent). */
export const countKinds = (items) => items.reduce((m, i) => ({ ...m, [i.kind]: (m[i.kind] || 0) + 1 }), {});

const byCreated = (a, b) => String(a.created_at || "").localeCompare(String(b.created_at || "")) || String(a.id).localeCompare(String(b.id));
const text = (i) => `${i.title || ""} ${i.url || ""} ${i.body || ""} ${i.link_type || ""}`.toLowerCase();

/**
 * Links tab: docs and links of the given items, filtered and sorted.
 * view = { q, step ("" = all | "none" = not tied to a step | step code), type ("" = all | link type), sort: "new" | "old" | "name" }
 */
export function filterLinkItems(items, view) {
  const q = String(view.q || "").trim().toLowerCase();
  const list = items.filter((i) => LINK_KINDS.includes(i.kind)
    && (!view.step || (view.step === "none" ? !i.step : i.step === view.step))
    && (!view.type || i.link_type === view.type)
    && (!q || text(i).includes(q)));
  if (view.sort === "name") return list.sort((a, b) => String(a.title).localeCompare(String(b.title)));
  return list.sort(view.sort === "old" ? byCreated : (a, b) => byCreated(b, a));
}

/** Step options for the filter: every step of the lifecycle plus "not tied to a step". */
export const STEP_FILTER = [...STEPS, "none"];
