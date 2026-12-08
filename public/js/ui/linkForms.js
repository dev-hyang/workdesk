// Quick-link forms (pages): add / edit a link, bulk import. Groups come from the link_group table.
import { uuid, toast } from "../core/util.js";
import { t, getLang } from "../core/i18n.js";
import { data, refresh } from "../core/state.js";
import { saveRow, deleteRow } from "../core/api.js";
import { parseLinks, KNOWN_TAGS } from "../core/linkImport.js";
import { selectableGroups, groupLabel } from "../core/linkGroups.js";
import { openForm } from "./formKit.js";
import { packSecrets } from "./forms.js";

const lang = () => (getLang() === "zh" ? "zh" : "en");
export const changed = async (msg) => { await refresh(); window.dispatchEvent(new Event("data-changed")); toast(t(msg)); };

export function linkForm(l = null) {
  const groups = selectableGroups(data.link_group, l?.group_id || "");
  const fields = [
    { name: "title", label: t("f.name"), required: true },
    { name: "url", label: t("f.url"), type: "url", required: true, full: true, placeholder: "https://" },
    { name: "username", label: t("f.username"), hint: t("links.loginHint") },
    { name: "s_password", label: t("s.password"), type: "secret", hint: t(l?.secret_enc ? "secret.hint" : "secret.hintNew") },
    { name: "note", label: t("f.linkNote"), type: "textarea", full: true, rows: 3, hint: t("f.linkNoteHint") },
    { name: "group_id", label: t("f.group"), type: "select", options: [{ v: "", l: "—" }, ...groups.map((g) => ({ v: g.id, l: groupLabel(g, data.link_group, lang()) + (g.enabled ? "" : ` (${t("groups.disabled")})`) }))], hint: t("groups.formHint") },
    { name: "tags", label: t("f.tags"), type: "checks", options: KNOWN_TAGS.map((k) => ({ v: k, l: t(`tag.${k}`) })) },
  ];
  openForm({
    title: t("title.link"), fields, values: l || { tags: [] }, deleteName: l?.title, rebuild: () => linkForm(l),
    onSave: async (v) => { await saveRow("quick_link", l?.id || uuid(), { title: v.title, url: v.url, note: (v.note || "").trim() || null, username: (v.username || "").trim() || null, ...(await packSecrets(v, l)), group_id: v.group_id, group_name: null, tags: v.tags }); await changed("common.saved"); },
    onDelete: l && (async () => { await deleteRow("quick_link", l.id); await changed("common.deleted"); }),
  });
}

/** An existing group with this name (either language, any case) under  ("" = top level), or a new custom one. */
async function ensureGroup(name, parentId, known) {
  const n = name.trim().toLowerCase();
  const hit = known.find((g) => (g.parent_id || "") === parentId && [g.name_zh, g.name_en].some((x) => x.trim().toLowerCase() === n));
  if (hit) return hit.id;
  const g = { id: uuid(), name_zh: name.trim(), name_en: name.trim(), parent_id: parentId || null, enabled: 1, sort: 100 };
  await saveRow("link_group", g.id, g);
  known.push(g);
  return g.id;
}

/** Group id for an imported group text: "Group" or "Group > Sub-group" (created when missing); null when empty. */
async function groupIdFor(text, known) {
  let id = null;
  for (const name of String(text || "").split(/s*[>›]s*/).filter(Boolean).slice(0, 2)) id = await ensureGroup(name, id || "", known);
  return id;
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
