// Forms (pages) for integrations: start / edit one, edit one lifecycle step.
import { t } from "../core/i18n.js";
import { uuid } from "../core/util.js";
import { saveRow, deleteRow } from "../core/api.js";
import { STEPS, STATES, initialSteps, defaultName } from "../core/lifecycle.js";
import { openForm } from "./formKit.js";
import { changed } from "./forms.js";

const stepOptions = () => STEPS.map((v) => ({ v, l: t(`step.${v}`) }));

/** Start (it = null) or edit an integration of `party`, optionally for one tenant mapping `map`. */
export function integrationForm(party, map = null, it = null) {
  const fields = [
    { name: "name", label: t("intg.name"), required: true, full: true },
    ...(it ? [] : [{ name: "start_step", label: t("intg.startStep"), type: "select", options: stepOptions(), hint: t("intg.startHint"), full: true }]),
    { name: "history_note", label: t("intg.history"), type: "textarea", hint: t("intg.historyHint"), full: true },
    ...(it ? [{ name: "notes", label: t("f.notes"), type: "textarea", full: true }] : []),
  ];
  openForm({
    title: t(it ? "intg.edit" : "intg.new"), fields, rebuild: () => integrationForm(party, map, it), deleteName: it?.name,
    values: it || { name: defaultName(party, map), start_step: STEPS[0] },
    onSave: async (v) => {
      const id = it?.id || uuid();
      const base = { party_id: party.id, map_id: map?.id || it?.map_id || null, name: v.name, history_note: v.history_note };
      if (it) { await saveRow("integration", id, { ...base, notes: v.notes }); return changed("common.saved"); }
      const start = v.start_step || STEPS[0];
      await saveRow("integration", id, { ...base, established: STEPS.indexOf(start) > 0 ? 1 : 0 });
      for (const s of initialSteps(id, start)) await saveRow("integration_step", s.id, s);
      await changed("common.saved");
      location.hash = `#/i/${id}`;
    },
    onDelete: it && (async () => { await deleteRow("integration", it.id); await changed("common.deleted"); location.hash = `#/p/${encodeURIComponent(party.id)}`; }),
  });
}

/** Edit one step of an integration: state, dates, summary. */
export function stepForm(row) {
  const fields = [
    { name: "state", label: t("step.state"), type: "select", options: STATES.map((v) => ({ v, l: t(`state.${v}`) })) },
    { name: "started_on", label: t("step.startedOn"), type: "date" }, { name: "done_on", label: t("step.doneOn"), type: "date" },
    { name: "summary", label: t("step.summary"), type: "textarea", rows: 4, full: true },
  ];
  openForm({
    title: t(`step.${row.step}`), fields, values: row, rebuild: () => stepForm(row),
    onSave: async (v) => { await saveRow("integration_step", row.id, { integration_id: row.integration_id, step: row.step, ...v, state: v.state || "todo" }); await changed("common.saved"); },
  });
}
