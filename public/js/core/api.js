// Facade over the two backends: this computer's server (local mode) or Supabase (cloud mode, when served from the web).
// Screens import from here and never need to know which one is active.
import { MODE } from "./mode.js";
import * as local from "./api-local.js";
import { noteSave, noteDelete, noteMeta } from "./pendingWrites.js";
import { storedWorkspace, withWorkspace } from "./workspace.js";

let impl;
const use = async () => (impl ??= MODE === "cloud" ? (await import("../cloud/appApi.js")).appApi : local);

export const loadAll = async () => { const b = await use(); return MODE === "cloud" ? b.loadAll() : b.loadAll(storedWorkspace() || "first"); };   // the web scopes by employer itself
/** Only the named tables (web: one parallel request each). Local mode has no per-table call and returns everything. */
export const loadTables = async (names) => { const b = await use(); return b.loadTables ? b.loadTables(names) : b.loadAll(); };
export const saveRow = async (table, id, data) => { const row = await (await use()).saveRow(table, id, MODE === "cloud" ? data : withWorkspace(table, data)); noteSave(table, row?.id ? row : null); return row; };
export const deleteRow = async (table, id) => { await (await use()).deleteRow(table, id); noteDelete(table, id); };
/** Save (or clear, with "") the link to today's report. */
export const savePlanUrl = async (value) => { await (await use()).savePlanUrl(value); noteMeta("plan_url", value); };
/** Save (or clear, with "") the Jira base URL used to turn ticket keys into links. */
export const saveJiraBase = async (value) => { await (await use()).saveJiraBase(value); noteMeta("jira_base", value); };
export const saveVaultMeta = async (value) => { await (await use()).saveVaultMeta(value); noteMeta("vault", value); };
/** Fire-and-forget: count one open of a link/party/item for the "most used" ranking. */
export const recordUsage = (type, id) => { use().then((b) => b.recordUsage(type, id)).catch(() => {}); };
