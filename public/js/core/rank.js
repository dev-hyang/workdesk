// "Frecency": how often AND how recently something was opened. Each use counts 1, halving every 30 days,
// so a link you used 20 times last year ranks below one you used 5 times this week.
const DAY = 86_400_000;
const HALF_LIFE_DAYS = 30;

export function frecency(u, now = Date.now()) {
  if (!u || !u.count) return 0;
  const age = Math.max(0, (now - Date.parse(u.last_at)) / DAY);
  return u.count * Math.pow(0.5, age / HALF_LIFE_DAYS);
}

/** usage rows -> Map("link:ID" -> row) */
export const usageMap = (rows) => new Map((rows || []).map((r) => [`${r.ref_type}:${r.ref_id}`, r]));

export const scoreOf = (map, type, id, now) => frecency(map.get(`${type}:${id}`), now);

/** Top `limit` items (that have ever been used) by frecency. */
export function topUsed(items, type, usageRows, limit = 6, now = Date.now()) {
  const map = usageMap(usageRows);
  return items
    .map((item) => ({ item, s: scoreOf(map, type, item.id, now) }))
    .filter((x) => x.s > 0)
    .sort((a, b) => b.s - a.s)
    .slice(0, limit)
    .map((x) => x.item);
}

/** Record one use locally (the server call is made separately) so the UI reorders immediately. */
export function bumpLocal(rows, type, id, now = new Date()) {
  const row = rows.find((r) => r.ref_type === type && r.ref_id === id);
  if (row) { row.count += 1; row.last_at = now.toISOString(); }
  else rows.push({ ref_type: type, ref_id: id, count: 1, last_at: now.toISOString() });
}
