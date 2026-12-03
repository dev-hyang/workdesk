// Row actions shared by the list cards and the detail page.
import { t } from "../core/i18n.js";
import { toast } from "../core/util.js";
import { saveRow } from "../core/api.js";
import { refresh } from "../core/state.js";
import { openConfirm } from "./formKit.js";

/** Deactivate (we never hard-delete) or reactivate. Sends the full row so cloud upserts satisfy NOT NULL. */
export function toggleActive(p) {
  const off = p.status === "activated";
  const apply = async () => {
    const { id, created_at, updated_at, ...row } = p;
    await saveRow("party", id, { ...row, status: off ? "deactivated" : "activated" });
    await refresh();
    window.dispatchEvent(new Event("data-changed"));
    toast(t(off ? "party.deactivated" : "party.reactivated"));
  };
  if (!off) return apply();
  return openConfirm({ title: t("party.confirmOff", { name: p.name }), message: t("party.confirmOffMsg"), okLabel: t("party.deactivate"), onOk: apply });
}
