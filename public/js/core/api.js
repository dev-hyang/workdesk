// Facade over the two backends: this computer's server (local mode) or Supabase (cloud mode, when served from the web).
// Screens import from here and never need to know which one is active.
import { MODE } from "./mode.js";
import * as local from "./api-local.js";
import { noteSave, noteDelete, noteMeta } from "./pendingWrites.js";
import { storedWorkspace, withWorkspace, isReadOnly } from "./workspace.js";
import { t } from "./i18n.js";

let impl;
const use = async () => (impl ??= MODE === "cloud" ? (await import("../cloud/appApi.js")).appApi : local);

/** ws = another employer's id (export / erase); default = the current one. */
export const loadAll = async (ws) => { const b = await use(); return MODE === "cloud" ? b.loadAll(ws) : b.loadAll(ws || storedWorkspace() || "first"); };
const writable = (table, force) => { if (isReadOnly() && table !== "workspace" && !force) throw new Error(t("ws.readOnlyErr")); };   // an ended employer is read-only (its own row stays editable, to reopen it)
/** Only the named tables (web: one parallel request each). Local mode has no per-table call and returns everything. */
export const loadTables = async (names) => { const b = await use(); return b.loadTables ? b.loadTables(names) : b.loadAll(); };
// Both modes stamp the current employer on a top-level row: without one it would be cut from every employer's view.
export const saveRow = async (table, id, data) => { writable(table); const row = await (await use()).saveRow(table, id, withWorkspace(table, data)); noteSave(table, row?.id ? row : null); return row; };
/** force: erasing an ended employer's data. */
export const deleteRow = async (table, id, { force = false } = {}) => { writable(table, force); await (await use()).deleteRow(table, id); noteDelete(table, id); };
export const saveVaultMeta = async (value) => { await (await use()).saveVaultMeta(value); noteMeta("vault", value); };
/** A plain setting (e.g. the passphrase hint); an empty value clears it. */
export const saveMeta = async (key, value) => { await (await use()).saveMeta(key, value); noteMeta(key, value); };
/** Fire-and-forget: count one open of a link/party/item for the "most used" ranking. */
export const recordUsage = (type, id) => { use().then((b) => b.recordUsage(type, id)).catch(() => {}); };
