// Actions for an ended employer on the Employers page: export its data, or erase it (typed confirmation).
import { t } from "../core/i18n.js";
import { exportEmployer, eraseEmployer } from "../core/employerData.js";
import { openConfirm } from "./confirmDialog.js";
import { toast } from "../core/util.js";
import { changed } from "./forms.js";

export async function doExport(w) {
  try { await exportEmployer(w); toast(t("ws.exported")); } catch (ex) { toast(t("err.generic", { msg: ex.message })); }
}

export function askErase(w) {
  openConfirm({
    title: t("ws.eraseTitle", { name: w.name }), message: t("ws.eraseMsg", { name: w.name }), okLabel: t("ws.erase"), expect: w.name,
    onOk: async () => { await eraseEmployer(w); await changed("ws.erased"); },
  });
}
