// Thin client for the local server (LocalAdapter). A CloudAdapter with the same shape comes in the Supabase phase.

async function call(method, path, body) {
  const res = await fetch(path, {
    method,
    headers: { "content-type": "application/json", "x-workdesk": "1" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.error || `HTTP ${res.status}`);
  return json;
}

/** ws = employer id (or "first"); without it the server returns every employer's rows (sync uses that). */
export const loadAll = (ws) => call("GET", ws ? `/api/all?ws=${encodeURIComponent(ws)}` : "/api/all");
export const saveRow = (table, id, data) => call("PUT", `/api/${table}/${id}`, data);
export const deleteRow = (table, id) => call("DELETE", `/api/${table}/${id}`);
/** Save (or clear, with "") the link to today's report. */
export const savePlanUrl = (value) => call("PUT", "/api/meta/plan_url", { value });
/** Fire-and-forget: count one open of a link/party for the "most used" ranking. */
export const recordUsage = (type, id) => { fetch(`/api/usage/${type}/${encodeURIComponent(id)}`, { method: "POST", headers: { "x-workdesk": "1" }, keepalive: true }).catch(() => {}); };
/** Save (or clear, with "") the Jira base URL used to turn ticket keys into links. */
export const saveJiraBase = (value) => call("PUT", "/api/meta/jira_base", { value });
export const saveVaultMeta = (value) => call("PUT", "/api/meta/vault", { value });

// Sync helpers (used by cloud/sync.js). Rows keep their timestamps; deletions carry the time they happened in the cloud.
export const syncPutRow = (table, id, row) => call("PUT", `/api/sync/row/${table}/${id}`, row);
export const syncDeleteRow = (table, id, deleted_at) => call("POST", `/api/sync/delete/${table}/${id}`, { deleted_at });
export const saveMeta = (key, value) => call("PUT", `/api/meta/${key}`, { value });
