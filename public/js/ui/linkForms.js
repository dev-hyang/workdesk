// Quick-link forms (pages): add / edit a link, bulk import. Groups come from the link_group table.
import { uuid, toast } from "../core/util.js";
import { t, getLang } from "../core/i18n.js";
import { data, refresh } from "../core/state.js";
import { saveRow, deleteRow } from "../core/api.js";
import { parseLinks, KNOWN_TAGS } from "../core/linkImport.js";
import { selectableGroups, groupName } from "../core/linkGroups.js";
import { openForm } from "./formKit.js";

const lang = () => (getLang() === "zh" ? "zh" : "en");
export const changed = async (msg) => { await refresh(); window.dispatchEvent(new Event("data-changed")); toast(t(msg)); };

export function linkForm(l = null) {
  const groups = selectableGroups(data.link_group, l?.group_id || "");
  const fields = [
    { name: "title", label: t("f.name"), required: true },
    { name: "url", label: t("f.url"), type: "url", required: true, full: true, placeholder: "https://" },
    { name: "group_id", label: t("f.group"), type: "select", options: [{ v: "", l: "—" }, ...groups.map((g) => ({ v: g.id, l: groupName(g, lang()) + (g.enabled ? "" : ` (${t("groups.disabled")})`) }))], hint: t("groups.formHint") },
    { name: "tags", label: t("f.tags"), type: "checks", options: KNOWN_TAGS.map((k) => ({ v: k, l: t(`tag.${k}`) })) },
  ];
  openForm({
    title: t("title.link"), fields, values: l || { tags: [] }, deleteName: l?.title, rebuild: () => linkForm(l),
    onSave: async (v) => { await saveRow("quick_link", l?.id || uuid(), { title: v.title, url: v.url, group_id: v.group_id, group_name: null, tags: v.tags }); await changed("common.saved"); },
    onDelete: l && (async () => { await deleteRow("quick_link", l.id); await changed("common.deleted"); }),
  });
}

/** Group id for an imported group name: an existing group (either language, any case) or a new custom one. */
async function groupIdFor(name, known) {
  if (!name) return null;
  const hit = known.find((g) => [g.name_zh, g.name_en].some((x) => x.trim().toLowerCase() === name.trim().toLowerCase()));
  if (hit) return hit.id;
  const g = { id: uuid(), name_zh: name.trim(), name_en: name.trim(), enabled: 1, sort: 100 };
  await saveRow("link_group", g.id, g);
  known.push(g);
  return g.id;
}

export function importForm() {
  openForm({
    title: t("title.import"), rebuild: () => importForm(), fields: [{ name: "text", label: t("f.text"), type: "textarea", required: true, full: true, hint: t("links.importHint"), rows: 8 }],
    onSave: async ({ text }) => {
      const { items, errors } = parseLinks(text);
      if (errors.length) throw new Error(t("links.importBad", { lines: errors.join(", ") }));
      if (!items.length) throw new Error(t("links.importNone"));
      const known = [...data.link_group];
      for (const { group_name, ...it } of items) await saveRow("quick_link", uuid(), { ...it, group_id: await groupIdFor(group_name, known), group_name: null });
      await changed("common.saved");
    },
  });
}
