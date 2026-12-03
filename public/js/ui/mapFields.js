// Field list of ONE tenant mapping (source side · contact · Lessen side · status). Used inline in the wizard and as a page on the detail screen.
import { t, getLang } from "../core/i18n.js";
import { data } from "../core/state.js";
import { selectableOptions, optionName } from "../core/enumOptions.js";

/** direct = the platform maps to one client / vendor: then the source tenant ID is required. */
export function mapFields({ direct = false, keepStage = "" } = {}) {
  const lang = getLang() === "zh" ? "zh" : "en";
  const stages = selectableOptions(data.enum_option, "tenant_stage", keepStage).map((o) => ({ v: o.id, l: optionName(o, lang) + (o.enabled ? "" : ` (${t("groups.disabled")})`) }));
  return [
    { section: t("map.src") },
    { name: "src_name", label: t("f.src_name") },
    { name: "src_id", label: t("f.src_id"), required: direct, hint: t(direct ? "map.srcIdRequired" : "map.srcIdOptional") },
    { section: t("map.contact") },
    { name: "contact_name", label: t("f.full_name") }, { name: "contact_email", label: t("f.email"), type: "email" },
    { name: "contact_phone", label: t("f.phone"), type: "tel" },
    { section: t("map.lessen") },
    { name: "lessen_name", label: t("f.lessen_name"), full: true },
    { name: "lessen_code", label: t("f.lessen_code") }, { name: "lessen_id", label: t("f.lessen_id") },
    { section: t("map.status") },
    { name: "stage_id", label: t("f.map_status"), type: "select", options: [{ v: "", l: "—" }, ...stages], hint: t("map.statusHint") },
    { name: "notes", label: t("f.notes"), type: "textarea", full: true },
  ];
}

/** Default tenant status for a new mapping: the first enabled one. */
export const defaultStageId = () => selectableOptions(data.enum_option, "tenant_stage")[0]?.id || null;
