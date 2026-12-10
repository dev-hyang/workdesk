// Create / edit an employer. A new employer starts empty (default link groups and status names only) and becomes the current one.
import { t } from "../core/i18n.js";
import { uuid } from "../core/util.js";
import { saveRow } from "../core/api.js";
import { rememberWorkspace } from "../core/workspace.js";
import { FEATURES } from "../core/features.js";
import { MODE } from "../core/mode.js";
import { seedRows } from "../core/workspaceDefaults.js";
import { openForm } from "./formKit.js";
import { changed } from "./forms.js";

/** Default link groups and status names for a new employer made on the web. */
async function seedCloud(ws) {
  const rows = seedRows(ws);
  await Promise.all([...rows.link_group.map((r) => saveRow("link_group", r.id, r)), ...rows.enum_option.map((r) => saveRow("enum_option", r.id, r))]);
}

export function employerForm(w = null) {
  const fields = [
    { name: "name", label: t("f.employer"), required: true, full: true },
    { name: "features", label: t("ws.features"), type: "checks", full: true, hint: t("ws.featuresHint"), options: FEATURES.map((k) => ({ v: k, l: t(`feat.${k}`) })) },
    ...(w ? [{ name: "status", label: t("f.status"), type: "select", options: [{ v: "active", l: t("ws.active") }, { v: "ended", l: t("ws.ended") }], hint: t("ws.statusHint") }] : []),
  ];
  openForm({
    title: t("title.employer"), fields, values: w || { status: "active", features: FEATURES }, rebuild: () => employerForm(w),
    onSave: async (v) => {
      const id = w?.id || uuid();
      await saveRow("workspace", id, { name: v.name.trim(), status: v.status || "active", features: v.features || [], plan_url: w?.plan_url ?? null, jira_base: w?.jira_base ?? null, remind_days: w?.remind_days ?? null });
      if (!w && MODE === "cloud") await seedCloud(id);
      if (!w) rememberWorkspace(id);
      await changed("common.saved");
    },
  });
}
