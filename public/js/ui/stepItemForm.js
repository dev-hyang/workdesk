// Form page for one step item (stakeholder, requirement, support note, doc, meeting wrap-up, link).
import { t } from "../core/i18n.js";
import { uuid } from "../core/util.js";
import { saveRow, deleteRow } from "../core/api.js";
import { STEPS } from "../core/lifecycle.js";
import { LINK_TYPES } from "../core/items.js";
import { openForm } from "./formKit.js";
import { changed } from "./forms.js";

const WITH_URL = ["doc", "link", "support"], WITH_TYPE = ["doc", "link"];

/** Field list for a kind; `askStep` adds the step picker (used where the item is not added from a step card). */
export function itemFields(kind, askStep) {
  const f = [];
  if (askStep) f.push({ name: "step", label: t("item.step"), type: "select", options: [{ v: "", l: t("item.noStep") }, ...STEPS.map((v) => ({ v, l: t(`step.${v}`) }))] });
  f.push({ name: "title", label: t(kind === "stakeholder" ? "f.full_name" : "item.titleField"), required: true, full: kind !== "stakeholder" });
  if (kind === "stakeholder") f.push({ name: "role", label: t("f.role") }, { name: "email", label: t("f.email"), type: "email" }, { name: "phone", label: t("f.phone"), type: "tel" });
  if (WITH_URL.includes(kind)) f.push({ name: "url", label: t("f.url"), type: "url", required: kind !== "support", full: true, placeholder: "https://" });
  if (WITH_TYPE.includes(kind)) f.push({ name: "link_type", label: t("item.linkType"), type: "select", options: LINK_TYPES.map((v) => ({ v, l: t(`ltype.${v}`) })) });
  if (kind === "meeting") f.push({ name: "happened_on", label: t("item.happenedOn"), type: "date" });
  f.push({ name: "body", label: t(`item.body.${kind}`), type: "textarea", rows: kind === "meeting" || kind === "requirement" ? 5 : 3, full: true });
  return f;
}

/** openItemForm(integration, { kind, step, item, askStep }) — item = null to add. */
export function openItemForm(integration, { kind, step = "", item = null, askStep = false }) {
  const k = item?.kind || kind;
  openForm({
    title: `${t(`item.${k}`)}`, fields: itemFields(k, askStep || !!item), rebuild: () => openItemForm(integration, { kind, step, item, askStep }), deleteName: item?.title,
    values: item || { step, link_type: WITH_TYPE.includes(k) ? "other" : null },
    onSave: async (v) => {
      await saveRow("integration_item", item?.id || uuid(), { ...v, integration_id: integration.id, kind: k, step: (askStep || item) ? v.step : step || null });
      await changed("common.saved");
    },
    onDelete: item && (async () => { await deleteRow("integration_item", item.id); await changed("common.deleted"); }),
  });
}
