// Entity forms (party / contact / environment / credential). Each saves, refreshes data and announces "data-changed".
import { t } from "../core/i18n.js";
import { uuid, toast } from "../core/util.js";
import { saveRow, deleteRow } from "../core/api.js";
import { refresh, childrenOf } from "../core/state.js";
import { openForm } from "./formKit.js";
import { credSpec } from "./credFormSpec.js";
import { ENVS, opts } from "./enums.js";
import { contactFields } from "./contactFields.js";

export const changed = async (msg) => { await refresh(); window.dispatchEvent(new Event("data-changed")); toast(t(msg)); };
const remover = (table, id, after) => async () => { await deleteRow(table, id); after?.(); await changed("common.deleted"); };

/** Create / edit a client, vendor or internal system: the onboarding wizard (parties are deactivated, never deleted). */
export { partyWizard as partyForm } from "./wizard.js";

/** mapId = a contact of that tenant mapping (source tenant's contact or Lessen owner) instead of the whole party. */
export function contactForm(partyId, side, c = null, mapId = null) {
  const fields = contactFields(side);
  openForm({
    title: t("title.contact"), fields, values: c || {}, deleteName: c?.full_name, rebuild: () => contactForm(partyId, side, c, mapId),
    onSave: async (v) => { await saveRow("contact", c?.id || uuid(), { ...v, party_id: partyId, side, map_id: c ? c.map_id ?? null : mapId }); await changed("common.saved"); },
    onDelete: c && remover("contact", c.id),
  });
}

export function envForm(partyId, e = null) {
  const used = childrenOf("environment", partyId).map((x) => x.env);
  const free = ENVS.filter((k) => k === e?.env || !used.includes(k));
  const fields = [
    { name: "env", label: t("f.env"), type: "select", options: opts("env", free) },
    { name: "login_url", label: t("f.login_url"), type: "url", full: true, placeholder: "https://" },
    { name: "api_url", label: t("f.api_url"), type: "url", full: true, placeholder: "https://" },
    { name: "notes", label: t("f.notes"), type: "textarea", full: true },
  ];
  openForm({
    title: t("title.env"), fields, values: e || { env: free[0] }, deleteName: e ? t(`env.${e.env}`) : "", rebuild: () => envForm(partyId, e),
    onSave: async (v) => { await saveRow("environment", e?.id || uuid(), { ...v, party_id: partyId }); await changed("common.saved"); },
    onDelete: e && remover("environment", e.id),
  });
}

export function credForm(partyId, envId, c = null, mapId = null) {
  openForm(credSpec({ partyId, c, defaults: { environment_id: envId, map_id: mapId }, changed, remover, reopen: (p, cc, d) => credForm(p, d.environment_id, cc, d.map_id) }));
}
export { packSecrets } from "./credFormSpec.js";
