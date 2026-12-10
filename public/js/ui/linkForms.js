// Quick-link forms (pages): add / edit a link, bulk import. Groups come from the link_group table.
import { uuid, toast } from "../core/util.js";
import { t, getLang } from "../core/i18n.js";
import { data, refresh } from "../core/state.js";
import { saveRow, deleteRow } from "../core/api.js";
import { parseLinks, KNOWN_TAGS } from "../core/linkImport.js";
import { selectableGroups, groupLabel } from "../core/linkGroups.js";
import { openForm } from "./formKit.js";
import { packSecrets } from "./forms.js";
import { SHAPE, METHODS, methodOf, dropMode } from "../core/loginModel.js";
import { opts } from "./enums.js";
import { signInFields, loginValues, loginRow, methodChanged } from "./loginFields.js";
import { LINK_ENVS, familyNames, envCopy } from "../core/linkFamily.js";
import { expiryFields, expiryFormValues } from "./expiryParts.js";
import { expiryValues } from "../core/expiry.js";

const lang = () => (getLang() === "zh" ? "zh" : "en");
export const changed = async (msg) => { await refresh(); window.dispatchEvent(new Event("data-changed")); toast(t(msg)); };

const MFA_METHODS = ["password", "social", "sso", "email"];

function signInPart(l) {
  const signIn = signInFields({ shapes: SHAPE, methodName: "login_method", mfaIn: MFA_METHODS, editing: !!l?.secret_enc });
  return [{ section: t("login.section") },
    { name: "login_method", label: t("login.method"), type: "select", full: true, options: opts("lm", METHODS), hint: t("links.loginHint") }, ...signIn];
}

/** Which tool this portal is and which environment: portals with the same tool name show as one card (Dev / Stage / Prod buttons). */
const envPart = () => [{ section: t("lenv.section") },
  { name: "family", label: t("lenv.family"), list: familyNames(data.quick_link), hint: t("lenv.familyHint") },
  { name: "env", label: t("f.env"), type: "select", options: [{ v: "", l: "—" }, ...opts("lenv", LINK_ENVS)], hint: t("lenv.envHint") }];

/** linkForm(link) edits; linkForm(null, { draft, source }) adds a copy of `source` as another environment (see envCopyForm). */
export function linkForm(l = null, copy = null) {
  const base = l || copy?.draft || null;
  const groups = selectableGroups(data.link_group, base?.group_id || "");
  const method = base ? methodOf(base) : "none";
  const fields = [
    { name: "title", label: t("f.name"), required: true },
    { name: "url", label: t("f.url"), type: "url", required: true, full: true, placeholder: "https://" },
    { name: "note", label: t("f.linkNote"), type: "textarea", full: true, rows: 3, hint: t("f.linkNoteHint") },
    { name: "group_id", label: t("f.group"), type: "select", options: [{ v: "", l: "—" }, ...groups.map((g) => ({ v: g.id, l: groupLabel(g, data.link_group, lang()) + (g.enabled ? "" : ` (${t("groups.disabled")})`) }))], hint: t("groups.formHint") },
    { name: "tags", label: t("f.tags"), type: "checks", options: KNOWN_TAGS.map((k) => ({ v: k, l: t(`tag.${k}`) })) },
    ...envPart(),
    ...signInPart(l),
    ...expiryFields(),
  ];
  openForm({
    title: t(copy ? "lenv.copyTitle" : "title.link"), fields, values: { tags: [], ...base, ...expiryFormValues(base), login_method: method, ...loginValues(base, SHAPE, method) }, deleteName: l?.title, rebuild: () => linkForm(l, copy),
    onSave: async (v) => {
      const family = (v.family || "").trim() || null;
      await saveRow("quick_link", l?.id || uuid(), { title: v.title, url: v.url, note: (v.note || "").trim() || null, group_id: v.group_id, group_name: null, tags: v.tags, env: v.env || null, family, ...expiryValues(v), ...(await savedLogin(v, l)) });
      if (copy && family && !copy.source.family) await saveRow("quick_link", copy.source.id, { ...copy.source, family });   // the original joins the same card
      await changed("common.saved");
    },
    onDelete: l && (async () => { await deleteRow("quick_link", l.id); await changed("common.deleted"); }),
  });
}

/** Add a copy of portal `src` as another environment of the same tool (no password copied). */
export const envCopyForm = (src) => linkForm(null, { draft: envCopy(src, data.quick_link), source: src });

/** The sign-in columns + encrypted blob of a portal; switching to a way with no extra verification wipes the old extras. */
async function savedLogin(v, l) {
  const m = v.login_method || "none", drop = dropMode(methodChanged(l, m), MFA_METHODS.includes(m));
  return { login_method: m, username: (v.username || "").trim() || null, ...loginRow(v, m, SHAPE), ...(await packSecrets(v, l, { drop })) };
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
