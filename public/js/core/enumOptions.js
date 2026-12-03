// Editable status names (zh + en). Two sets: "stage" = the platform / party integration stage (4 fixed stages, rename only),
// "tenant_stage" = the status of one tenant mapping (custom ones can be added). Each option stands for one fixed base stage
// (initiated | building | released | live) which drives colour and counts. Pure helpers: pass the rows and the language.
import { STAGES } from "../ui/enums.js";

const bySort = (a, b) => (a.sort ?? 0) - (b.sort ?? 0) || String(a.name_en).localeCompare(String(b.name_en));
/** Display name in the given language (falls back to the other language if one is empty). */
export const optionName = (o, lang) => (lang === "zh" ? o.name_zh || o.name_en : o.name_en || o.name_zh) || "";

/** All options of one set, in display order. */
export const optionsOf = (rows, domain) => rows.filter((o) => o.domain === domain).sort(bySort);

/** Options a form may offer: enabled ones, plus `keepId` (the current one, even if disabled). */
export const selectableOptions = (rows, domain, keepId = "") => optionsOf(rows, domain).filter((o) => o.enabled || o.id === keepId);

/** Name of a fixed stage ("building") using the renamed option when there is one; `fallback` is the built-in name. */
export function stageName(rows, code, lang, fallback) {
  const o = optionsOf(rows, "stage").find((x) => x.base === code);
  return o ? optionName(o, lang) : fallback;
}

/** A tenant status may be deleted when no mapping uses it; the four fixed stages never. */
export const enumDeletable = (o, maps) => o.domain === "tenant_stage" && !maps.some((m) => m.stage_id === o.id);

/** The tenant-mapping option with this id, or null. */
export const tenantOption = (rows, id) => (id && rows.find((o) => o.id === id && o.domain === "tenant_stage")) || null;

/** Base stage of a tenant-mapping option (for the badge colour); "initiated" when it has none. */
export const baseOf = (o) => (o && STAGES.includes(o.base) ? o.base : "initiated");
