// Detail page: add / edit one tenant mapping of an existing platform (a form page, saved straight away).
import { t } from "../core/i18n.js";
import { uuid } from "../core/util.js";
import { saveRow, deleteRow } from "../core/api.js";
import { isDirect, mapRow } from "../core/wizardLogic.js";
import { openForm } from "./formKit.js";
import { changed } from "./forms.js";
import { mapFields, defaultStageId } from "./mapFields.js";

export function mapForm(party, m = null) {
  openForm({
    title: t(m ? "map.edit" : "map.new"), fields: mapFields({ direct: isDirect(party), keepStage: m?.stage_id || "" }), rebuild: () => mapForm(party, m),
    values: m || { stage_id: defaultStageId() }, deleteName: m?.lessen_name || m?.src_name || m?.src_id || "",
    onSave: async (v) => { await saveRow("tenant_map", m?.id || uuid(), mapRow(v, party.id)); await changed("common.saved"); },
    onDelete: m && (async () => { await deleteRow("tenant_map", m.id); await changed("common.deleted"); }),
  });
}
