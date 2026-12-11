// Quick Links › Manage groups: add, rename (zh + en), enable / disable, and put a group under a top-level group (one level of sub-groups). A group is deleted only when nothing uses it.
import { esc, uuid } from "../core/util.js";
import { t, getLang } from "../core/i18n.js";
import { data } from "../core/state.js";
import { saveRow, deleteRow } from "../core/api.js";
import { groupName, countByGroup, orderedGroups, parentOf, groupDeletable } from "../core/linkGroups.js";
import { openForm } from "./formKit.js";
import { changed } from "./linkForms.js";
import { fabHtml } from "./fab.js";
import { openConfirm } from "./confirmDialog.js";
import { archiveBody, groupLinksInUse } from "../core/linkArchive.js";

const lang = () => (getLang() === "zh" ? "zh" : "en");
const hasSubs = (g) => data.link_group.some((x) => parentOf(x, data.link_group)?.id === g.id);
const body = (g, v) => ({ name_zh: g.name_zh, name_en: g.name_en, parent_id: g.parent_id ?? null, enabled: g.enabled, sort: g.sort ?? 0, ...v });

/** `parentId` presets the parent when adding a sub-group from a top-level row. */
function groupForm(g = null, parentId = "") {
  const tops = data.link_group.filter((x) => !parentOf(x, data.link_group) && !x.parent_id && x.id !== g?.id);
  const fields = [
    { name: "name_zh", label: t("groups.nameZh"), required: true },
    { name: "name_en", label: t("groups.nameEn"), required: true },
    // A group that already has sub-groups cannot itself become a sub-group (one level only).
    ...(g && hasSubs(g) ? [] : [{ name: "parent_id", label: t("groups.parent"), type: "select", options: [{ v: "", l: t("groups.noParent") }, ...tops.map((x) => ({ v: x.id, l: groupName(x, lang()) }))], hint: t("groups.parentHint") }]),
    { name: "enabled", label: t("groups.status"), type: "checks", options: [{ v: "1", l: t("groups.enabled") }], hint: t("groups.formHint") },
  ];
  const last = Math.max(0, ...data.link_group.map((x) => x.sort ?? 0));
  openForm({
    title: t(g ? "groups.edit" : parentId ? "groups.newSub" : "groups.new"), fields, rebuild: () => groupForm(g, parentId),
    values: g ? { ...g, parent_id: g.parent_id || "", enabled: g.enabled ? ["1"] : [] } : { parent_id: parentId, enabled: ["1"] },
    onSave: async (v) => {
      const parent = g && hasSubs(g) ? null : v.parent_id || null;
      await saveRow("link_group", g?.id || uuid(), { name_zh: v.name_zh, name_en: v.name_en, parent_id: parent, enabled: v.enabled.includes("1") ? 1 : 0, sort: g?.sort ?? last + 10 });
      await changed("common.saved");
    },
    deleteName: g && groupName(g, lang()),
    onDelete: g && groupDeletable(g, data.link_group, data.quick_link) ? async () => { await deleteRow("link_group", g.id); await changed("common.deleted"); } : undefined,
  });
}

function rowHtml(g, counts) {
  const n = counts.get(g.id) || 0, other = lang() === "zh" ? g.name_en : g.name_zh, sub = !!parentOf(g, data.link_group);
  const addSub = sub ? "" : `<button type="button" class="ui-btn" data-size="sm" data-tone="ghost" data-act="new-sub" data-id="${esc(g.id)}">${esc(t("groups.newSub"))}</button>`;
  return `<li class="ui-row grp-row${sub ? " grp-sub" : ""}"><div class="grp-main"><b>${esc(groupName(g, lang()))}</b><small>${esc(other)} · ${esc(t("groups.links", { n }))}</small></div>
    <label class="chk"><input type="checkbox" data-act="toggle-group" data-id="${esc(g.id)}"${g.enabled ? " checked" : ""} aria-label="${esc(t("groups.enabled"))}: ${esc(groupName(g, lang()))}"> ${esc(t("groups.enabled"))}</label>
    ${addSub}<button type="button" class="ui-btn" data-tone="ghost" data-act="edit-group" data-id="${esc(g.id)}">${esc(t("common.edit"))}</button></li>`;
}

export function renderGroupsPage(root) {
  const counts = countByGroup(data.quick_link);
  root.innerHTML = `<div class="page-head"><div class="back-title"><a class="ui-btn" data-tone="ghost" href="#/links" aria-label="${esc(t("common.back"))}">‹ <span>${esc(t("common.back"))}</span></a><div><h1>${esc(t("groups.title"))}</h1><small class="muted">${esc(t("groups.intro"))}</small></div></div>
    <button type="button" class="ui-btn hide-phone" data-size="sm" data-tone="primary" data-act="new-group">${esc(t("groups.new"))}</button></div>
    <section class="card"><ul class="rows">${orderedGroups(data.link_group).map((g) => rowHtml(g, counts)).join("") || `<li class="empty">${esc(t("groups.empty"))}</li>`}</ul></section>${fabHtml("new-group", t("groups.new"))}`;
  root.onclick = async (e) => {
    const b = e.target.closest("[data-act]");
    if (!b) return;
    const g = data.link_group.find((x) => x.id === b.dataset.id);
    if (b.dataset.act === "new-group") groupForm();
    if (b.dataset.act === "new-sub" && g) groupForm(null, g.id);
    if (b.dataset.act === "edit-group" && g) groupForm(g);
    if (b.dataset.act === "toggle-group" && g) await toggleGroup(g, b.checked);
  };
}

/** Enable / disable; disabling a group that still has portals in use (sub-groups included) offers to archive them too (a vendor no longer worked with). */
async function toggleGroup(g, on) {
  await saveRow("link_group", g.id, body(g, { enabled: on ? 1 : 0 }));
  await changed("common.saved");
  const subs = data.link_group.filter((x) => x.parent_id === g.id).map((x) => x.id);
  const links = on ? [] : groupLinksInUse(data.quick_link, g.id, subs);
  if (!links.length) return;
  openConfirm({
    title: t("groups.archiveTitle"), message: t("groups.archiveMsg", { name: groupName(g, lang()), n: links.length }), okLabel: t("groups.archiveOk", { n: links.length }), tone: "primary",
    onOk: async () => { for (const l of links) await saveRow("quick_link", l.id, archiveBody(l, true)); await changed("links.archivedDone"); },
  });
}
