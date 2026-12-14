// Forms for my own vault entries: old website accounts (kind=account), DB connections (kind=db), machines & systems without a web address (kind=host).
import { t } from "../core/i18n.js";
import { uuid, toast } from "../core/util.js";
import { saveRow, deleteRow } from "../core/api.js";
import { openForm } from "./formKit.js";
import { packSecrets } from "./forms.js";
import { ENVS, opts } from "./enums.js";
import { expiryFields, expiryFormValues } from "./expiryParts.js";
import { expiryValues } from "../core/expiry.js";
import { familyNames } from "../core/linkFamily.js";
import { dbCopy } from "../core/dbFamily.js";
import { ENGINE_LIST, ENGINE_GROUPS } from "../core/dbEngines.js";

/** Database type: grouped (relational, cloud, warehouse, NoSQL / cache) and searchable by name or vendor ("aws", "azure"…). */
const engineField = () => ({
  name: "engine", label: t("f.engine"), type: "select", search: true,
  options: ENGINE_LIST.map((e) => ({ v: e.k, l: t(`engine.${e.k}`), group: e.group, kw: e.kw })),
  groups: ENGINE_GROUPS.map((g) => ({ k: g, l: t(`engineGroup.${g}`) })),
});
import { data, refresh } from "../core/state.js";
import { VAULT_SECRETS } from "../core/vaultKinds.js";

const TITLES = { account: "title.account", db: "title.db", host: "title.host" };

const changed = async (msg) => { await refresh(); window.dispatchEvent(new Event("data-changed")); toast(t(msg)); };

function fieldsFor(kind, editing) {
  const env = { name: "env", label: t("f.env"), type: "select", options: [{ v: "", l: "—" }, ...opts("env", ENVS)] };
  const secrets = VAULT_SECRETS[kind].map((k) => ({
    name: `s_${k}`, label: t(k === "other" && kind === "db" ? "s.connstr" : `s.${k}`), type: k === "private_key" ? "textarea" : "secret", rows: 4, full: k === "other" || k === "private_key",
    hint: k === "password" ? t(editing ? "secret.hint" : "secret.hintNew") : "",
  }));
  const notes = [{ name: "notes", label: t("f.notesPlain"), type: "textarea", full: true }, ...expiryFields()];
  if (kind === "account") {
    return [{ name: "label", label: t("f.label"), required: true, full: true }, { name: "tenant", label: t("f.tenant") }, env,
      { name: "url", label: t("f.login_url"), type: "url", full: true, placeholder: "https://" }, { name: "username", label: t("f.username") }, ...secrets, ...notes];
  }
  if (kind === "host") {
    return [{ name: "label", label: t("f.label"), required: true, full: true, placeholder: t("host.labelPh") }, env,
      { name: "host", label: t("f.hostname"), hint: t("host.hostHint") }, { name: "username", label: t("f.username") }, ...secrets, ...notes];
  }
  const family = { name: "family", label: t("db.family"), list: familyNames(data.vault_item.filter((i) => i.kind === "db")), hint: t("db.familyHint") };
  return [{ name: "label", label: t("f.label"), required: true, full: true }, family, env,
    engineField(),
    { name: "host", label: t("f.host") }, { name: "port", label: t("f.port"), inputmode: "numeric" }, { name: "db_name", label: t("f.dbname") },
    { name: "username", label: t("f.username") }, ...secrets, ...notes];
}

/** item = existing row to edit, or null to create a new one of `kind`; copy = { draft, source } adds `source` as another environment. */
export function itemForm(kind, item = null, copy = null) {
  const fields = fieldsFor(kind, !!item);
  const keep = fields.filter((f) => f.name && !f.name.startsWith("s_")).map((f) => f.name);
  openForm({
    title: t(copy ? "db.copyTitle" : TITLES[kind]), fields, values: item ? { ...item, ...expiryFormValues(item) } : copy ? copy.draft : { env: "", engine: "postgres" }, deleteName: item?.label, rebuild: () => itemForm(kind, item, copy),
    onSave: async (v) => {
      const row = Object.fromEntries(keep.map((k) => [k, v[k]]));
      if ("family" in row) row.family = (row.family || "").trim() || null;
      await saveRow("vault_item", item?.id || uuid(), { ...row, kind, ...expiryValues(v), ...(await packSecrets(v, item)) });
      if (copy && row.family && !copy.source.family) await saveRow("vault_item", copy.source.id, { ...copy.source, family: row.family });   // the original joins the same card
      await changed("common.saved");
    },
    onDelete: item && (async () => { await deleteRow("vault_item", item.id); await changed("common.deleted"); }),
  });
}

/** Add a copy of DB connection `src` as another environment of the same project (no host, no password). */
export const dbCopyForm = (src) => itemForm("db", null, { draft: dbCopy(src, data.vault_item), source: src });
