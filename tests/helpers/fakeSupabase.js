// Minimal in-memory stand-in for the parts of supabase-js that cloud/db.js and cloud/client.js use.
// Not a Supabase emulator: it only supports the exact calls the app makes.

/** Tables keyed by primary key columns; every call returns { data, error } like supabase-js. */
export function createFakeSupabase({ pk = {}, failOn = null } = {}) {
  const tables = {};
  const keyOf = (name, row) => (pk[name] || ["id"]).map((c) => row[c]).join("|");
  const calls = [];

  const builder = (name) => {
    const rows = (tables[name] ??= new Map());
    const q = { op: "select", filters: [], payload: null, single: false };
    const run = () => {
      calls.push({ table: name, op: q.op });
      if (failOn && failOn === name) return { data: null, error: { message: `fake failure on ${name}` } };
      const match = (r) => q.filters.every(([c, v, many]) => (many ? v.includes(r[c]) : r[c] === v));
      if (q.op === "select") {
        const out = [...rows.values()].filter(match).map((r) => ({ ...r }));
        return { data: q.single ? out[0] ?? null : out, error: null };
      }
      if (q.op === "upsert") {
        for (const r of [].concat(q.payload)) rows.set(keyOf(name, r), { ...(rows.get(keyOf(name, r)) || {}), ...r });
        return { data: null, error: null };
      }
      const removed = [];
      for (const [k, r] of [...rows]) if (match(r)) { rows.delete(k); removed.push(r); }
      // Postgres ON DELETE CASCADE: deleting a party removes its children (the real migration declares these foreign keys).
      if (name === "ws_party") {
        const gone = new Set(removed.map((r) => r.id));
        for (const child of ["ws_contact", "ws_environment", "ws_credential", "ws_trace"]) {
          for (const [k, r] of [...(tables[child] ?? new Map())]) if (gone.has(r.party_id)) tables[child].delete(k);
        }
      }
      return { data: null, error: null };
    };
    const api = {
      select() { q.op = "select"; return api; },
      upsert(p) { q.op = "upsert"; q.payload = p; return api; },
      delete() { q.op = "delete"; return api; },
      eq(c, v) { q.filters.push([c, v, false]); return api; },
      in(c, v) { q.filters.push([c, v, true]); return api; },
      maybeSingle() { q.single = true; return api; },
      then(res, rej) { return Promise.resolve(run()).then(res, rej); },
    };
    return api;
  };

  return { from: builder, tables, calls };
}
