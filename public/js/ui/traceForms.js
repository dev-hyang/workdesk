import { t } from "../core/i18n.js";
import { uuid } from "../core/util.js";
import { saveRow, deleteRow } from "../core/api.js";
import { saveJiraBase } from "../core/employerMeta.js";
import { data } from "../core/state.js";
import { openForm } from "./formKit.js";
import { changed } from "./forms.js";
import { TRACE_STATUSES, opts } from "./enums.js";

export function traceForm(partyId, x = null) {
  const fields = [
    { name: "jira_key", label: t("f.jira_key"), hint: t("trace.jiraHint") }, { name: "status", label: t("f.status"), type: "select", options: opts("tstatus", TRACE_STATUSES) },
    { name: "title", label: t("f.name"), required: true, full: true },
    { name: "service", label: t("f.service") }, { name: "owner", label: t("f.owner") }, { name: "developer", label: t("f.developer") },
    { name: "repo_url", label: t("f.repo_url"), type: "url", full: true, placeholder: "https://" }, { name: "doc_url", label: t("f.doc_url"), type: "url", full: true, placeholder: "https://" },
    { name: "notes", label: t("f.notes"), type: "textarea", full: true },
  ];
  openForm({
    title: t("title.trace"), fields, values: x || { status: "planned" }, deleteName: x?.title, rebuild: () => traceForm(partyId, x),
    onSave: async (v) => { await saveRow("trace", x?.id || uuid(), { ...v, party_id: partyId }); await changed("common.saved"); },
    onDelete: x && (async () => { await deleteRow("trace", x.id); await changed("common.deleted"); }),
  });
}

/** One global setting: turns bare ticket keys (ABC-123) into links. */
export function jiraBaseForm() {
  openForm({
    title: t("trace.jiraBase"), values: { jira_base: data.meta.jira_base }, rebuild: () => jiraBaseForm(),
    fields: [{ name: "jira_base", label: t("f.jira_base"), type: "url", full: true, placeholder: "https://your-company.atlassian.net/browse/", hint: t("trace.jiraBaseHint") }],
    onSave: async (v) => {
      await saveJiraBase(v.jira_base || "");
      if (v.jira_base) data.meta.jira_base = v.jira_base; else delete data.meta.jira_base;
      await changed("common.saved");
    },
  });
}
