// The employer the user is working in. Remembered in this browser only; the server maps an unknown or missing id to the first employer.
/** Tables that belong to one employer directly (the same list as server/workspaces.js; a test keeps them equal). */
export const ROOT_TABLES = ["party", "link_group", "quick_link", "enum_option", "vault_item"];

const KEY = "workdesk.workspace";
export const storedWorkspace = () => { try { return localStorage.getItem(KEY) || ""; } catch { return ""; } };
export const rememberWorkspace = (id) => { try { localStorage.setItem(KEY, id); } catch { /* storage blocked: the first employer is used next time */ } };

/** A row for a top-level table gets the current employer unless it already names one. */
export const withWorkspace = (table, row) => (ROOT_TABLES.includes(table) && !row.workspace_id && storedWorkspace() ? { ...row, workspace_id: storedWorkspace() } : row);
