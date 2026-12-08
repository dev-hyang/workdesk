// Create / edit an employer. A new employer starts empty (default link groups and status names only) and becomes the current one.
import { t } from "../core/i18n.js";
import { uuid } from "../core/util.js";
import { saveRow } from "../core/api.js";
import { rememberWorkspace } from "../core/workspace.js";
import { openForm } from "./formKit.js";
import { changed } from "./forms.js";

export function employerForm(w = null) {
  const fields = [
    { name: "name", label: t("f.employer"), required: true, full: true },
    ...(w ? [{ name: "status", label: t("f.status"), type: "select", options: [{ v: "active", l: t("ws.active") }, { v: "ended", l: t("ws.ended") }], hint: t("ws.statusHint") }] : []),
  ];
  openForm({
    title: t("title.employer"), fields, values: w || { status: "active" }, rebuild: () => employerForm(w),
    onSave: async (v) => {
      const id = w?.id || uuid();
      await saveRow("workspace", id, { name: v.name.trim(), status: v.status || "active" });
      if (!w) rememberWorkspace(id);
      await changed("common.saved");
    },
  });
}
