// Integrations › Settings › Status names: rename the integration stages and manage the tenant-mapping statuses (zh + en).
// The four stages are renamed only; a tenant status can be deleted when no mapping uses it, otherwise disabled. The same name may be used twice (rows are told apart by id).
import { esc, uuid } from "../core/util.js";
import { t, getLang } from "../core/i18n.js";
import { data } from "../core/state.js";
import { saveRow, deleteRow } from "../core/api.js";
import { optionsOf, optionName, enumDeletable } from "../core/enumOptions.js";
import { openForm } from "./formKit.js";
import { changed } from "./linkForms.js";
import { badge } from "./detailParts.js";
import { STAGES, STAGE_TONE, opts } from "./enums.js";

const lang = () => (getLang() === "zh" ? "zh" : "en");
const SETS = [["stage", "enum.stageSet", "enum.stageHint", false], ["tenant_stage", "enum.tenantSet", "enum.tenantHint", true]];

function optionForm(domain, o = null) {
  const fields = [
    { name: "name_zh", label: t("groups.nameZh"), required: true }, { name: "name_en", label: t("groups.nameEn"), required: true },
    ...(domain === "stage" ? [] : [{ name: "base", label: t("enum.base"), type: "select", options: opts("stage", STAGES), hint: t("enum.baseHint") }]),
    { name: "enabled", label: t("groups.status"), type: "checks", options: [{ v: "1", l: t("groups.enabled") }], hint: t("enum.enabledHint") },
  ];
  const last = Math.max(0, ...optionsOf(data.enum_option, domain).map((x) => x.sort ?? 0));
  openForm({
    title: t(o ? "enum.edit" : "enum.new"), fields, rebuild: () => optionForm(domain, o),
    values: o ? { ...o, enabled: o.enabled ? ["1"] : [] } : { base: "building", enabled: ["1"] },
    onSave: async (v) => {
      const row = { domain, base: domain === "stage" ? o.base : v.base || "building", name_zh: v.name_zh, name_en: v.name_en, enabled: v.enabled.includes("1") ? 1 : 0, sort: o?.sort ?? last + 10 };
      await saveRow("enum_option", o?.id || uuid(), row);
      await changed("common.saved");
    },
    deleteName: o && optionName(o, lang()),
    onDelete: o && enumDeletable(o, data.tenant_map) ? async () => { await deleteRow("enum_option", o.id); await changed("common.deleted"); } : undefined,
  });
}

function rowHtml(o) {
  const other = lang() === "zh" ? o.name_en : o.name_zh;
  return `<li class="ui-row grp-row"><div class="grp-main"><b>${esc(optionName(o, lang()))}</b><small>${esc(other)}${o.enabled ? "" : ` · ${esc(t("groups.disabled"))}`}</small></div>
    ${badge(STAGE_TONE[o.base] || "neutral", t(`stage.${o.base}`), 'data-size="sm" data-outline')}
    <button type="button" class="ui-btn" data-tone="ghost" data-act="edit-opt" data-id="${esc(o.id)}">${esc(t("common.edit"))}</button></li>`;
}

function setHtml([domain, title, hint, canAdd]) {
  return `<section class="card"><div class="card-head"><div><h3>${esc(t(title))}</h3><small class="muted">${esc(t(hint))}</small></div>
    ${canAdd ? `<button type="button" class="ui-btn" data-size="sm" data-act="new-opt" data-domain="${domain}">${esc(t("enum.new"))}</button>` : ""}</div>
    <ul class="rows">${optionsOf(data.enum_option, domain).map(rowHtml).join("")}</ul></section>`;
}

export function renderEnumsPage(root) {
  root.innerHTML = `<div class="page-head"><div class="back-title"><a class="ui-btn" data-tone="ghost" href="#/int/settings" aria-label="${esc(t("common.back"))}">‹ <span>${esc(t("common.back"))}</span></a><div><h1>${esc(t("enum.title"))}</h1><small class="muted">${esc(t("enum.intro"))}</small></div></div></div>
    ${SETS.map(setHtml).join("")}`;
  root.onclick = (e) => {
    const b = e.target.closest("[data-act]");
    if (!b) return;
    const o = data.enum_option.find((x) => x.id === b.dataset.id);
    if (b.dataset.act === "new-opt") optionForm(b.dataset.domain);
    if (b.dataset.act === "edit-opt" && o) optionForm(o.domain, o);
  };
}
