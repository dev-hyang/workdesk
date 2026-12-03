// Quick Links › Manage groups: add, rename (zh + en) and enable / disable. Groups are never deleted.
import { esc, uuid } from "../core/util.js";
import { t, getLang } from "../core/i18n.js";
import { data } from "../core/state.js";
import { saveRow } from "../core/api.js";
import { groupName, countByGroup } from "../core/linkGroups.js";
import { openForm } from "./formKit.js";
import { changed } from "./linkForms.js";
import { fabHtml } from "./fab.js";

const lang = () => (getLang() === "zh" ? "zh" : "en");
const ordered = () => [...data.link_group].sort((a, b) => (a.sort ?? 0) - (b.sort ?? 0) || String(a.name_en).localeCompare(String(b.name_en)));

function groupForm(g = null) {
  const fields = [
    { name: "name_zh", label: t("groups.nameZh"), required: true },
    { name: "name_en", label: t("groups.nameEn"), required: true },
    { name: "enabled", label: t("groups.status"), type: "checks", options: [{ v: "1", l: t("groups.enabled") }], hint: t("groups.formHint") },
  ];
  const last = Math.max(0, ...data.link_group.map((x) => x.sort ?? 0));
  openForm({
    title: t(g ? "groups.edit" : "groups.new"), fields, values: g ? { ...g, enabled: g.enabled ? ["1"] : [] } : { enabled: ["1"] }, rebuild: () => groupForm(g),
    onSave: async (v) => { await saveRow("link_group", g?.id || uuid(), { name_zh: v.name_zh, name_en: v.name_en, enabled: v.enabled.includes("1") ? 1 : 0, sort: g?.sort ?? last + 10 }); await changed("common.saved"); },
  });
}

function rowHtml(g, counts) {
  const n = counts.get(g.id) || 0, other = lang() === "zh" ? g.name_en : g.name_zh;
  return `<li class="ui-row grp-row"><div class="grp-main"><b>${esc(groupName(g, lang()))}</b><small>${esc(other)} · ${esc(t("groups.links", { n }))}</small></div>
    <label class="chk"><input type="checkbox" data-act="toggle-group" data-id="${esc(g.id)}"${g.enabled ? " checked" : ""} aria-label="${esc(t("groups.enabled"))}: ${esc(groupName(g, lang()))}"> ${esc(t("groups.enabled"))}</label>
    <button type="button" class="ui-btn" data-tone="ghost" data-act="edit-group" data-id="${esc(g.id)}">${esc(t("common.edit"))}</button></li>`;
}

export function renderGroupsPage(root) {
  const counts = countByGroup(data.quick_link);
  root.innerHTML = `<div class="page-head"><div class="back-title"><a class="ui-btn" data-tone="ghost" href="#/links" aria-label="${esc(t("common.back"))}">‹ <span>${esc(t("common.back"))}</span></a><div><h1>${esc(t("groups.title"))}</h1><small class="muted">${esc(t("groups.intro"))}</small></div></div>
    <button type="button" class="ui-btn hide-phone" data-size="sm" data-tone="primary" data-act="new-group">${esc(t("groups.new"))}</button></div>
    <section class="card"><ul class="rows">${ordered().map((g) => rowHtml(g, counts)).join("") || `<li class="empty">${esc(t("groups.empty"))}</li>`}</ul></section>${fabHtml("new-group", t("groups.new"))}`;
  root.onclick = async (e) => {
    const b = e.target.closest("[data-act]");
    if (!b) return;
    const g = data.link_group.find((x) => x.id === b.dataset.id);
    if (b.dataset.act === "new-group") groupForm();
    if (b.dataset.act === "edit-group" && g) groupForm(g);
    if (b.dataset.act === "toggle-group" && g) await saveRow("link_group", g.id, { name_zh: g.name_zh, name_en: g.name_en, enabled: b.checked ? 1 : 0, sort: g.sort ?? 0 }).then(() => changed("common.saved"));
  };
}
