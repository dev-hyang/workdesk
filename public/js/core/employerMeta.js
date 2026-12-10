// The report link (Today) and the Jira base URL are settings of the current employer, stored on its workspace row.
import { data } from "./state.js";
import { saveRow } from "./api.js";
import { currentOf, overlayMeta } from "./workspace.js";

async function setField(col, value) {
  const w = currentOf(data);
  if (!w) throw new Error("No employer yet");
  const v = value === null || value === undefined || value === "" ? null : typeof value === "number" ? value : String(value).trim();   // "" clears it
  await saveRow("workspace", w.id, { name: w.name, status: w.status, features: w.features, sort: w.sort, plan_url: w.plan_url ?? null, jira_base: w.jira_base ?? null, remind_days: w.remind_days ?? null, [col]: v });
  w[col] = v;
  overlayMeta(data);
}

/** Save (or clear, with "") the link to today's report. */
export const savePlanUrl = (value) => setField("plan_url", value);
/** Save (or clear, with "") the Jira base URL used to turn ticket keys into links. */
export const saveJiraBase = (value) => setField("jira_base", value);
/** Save (or clear, with "") how many days ahead expiry dates are flagged for this employer. */
export const saveRemindDays = (value) => setField("remind_days", value === "" || value == null ? null : Number(value));
