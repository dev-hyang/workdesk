// Pure helpers for the release-notes page (no DOM): filter, group by day, flatten to lines.
const DAY = 864e5;
export const dateOf = (v) => String(v).slice(0, 10);

/** Newest first, by date then by the number after the dot. */
const sortKey = (r) => { const [d, n] = String(r.v).split("."); return `${d}.${String(n || 0).padStart(3, "0")}`; };

/**
 * Keep the bullets that match; drop releases left with none.
 * f = { q, k ("" | new | better | fix), range ("" | d7 | d30 | d90) }; today is injectable for tests.
 */
export function filterReleases(releases, f, lang, today = new Date()) {
  const days = { d7: 7, d30: 30, d90: 90 }[f.range];
  const from = days ? new Date(today.getTime() - (days - 1) * DAY).toISOString().slice(0, 10) : "";
  const q = String(f.q || "").trim().toLowerCase();
  return releases
    .filter((r) => !from || dateOf(r.v) >= from)
    .map((r) => {
      const titleHit = q && String(r.title[lang] || "").toLowerCase().includes(q) || (q && r.v.includes(q));
      const items = r.items.filter((i) => (!f.k || i.k === f.k) && (!q || titleHit || String(i[lang] || "").toLowerCase().includes(q)));
      return { ...r, items };
    })
    .filter((r) => r.items.length)
    .sort((a, b) => sortKey(b).localeCompare(sortKey(a)));
}

/** [{ day, releases: [...] }] keeping the incoming order. */
export function groupByDay(releases) {
  const groups = [];
  for (const r of releases) {
    const day = dateOf(r.v), last = groups[groups.length - 1];
    if (last && last.day === day) last.releases.push(r); else groups.push({ day, releases: [r] });
  }
  return groups;
}

/** One entry per bullet: { v, k, text } — the "just lines" view. */
export const toLines = (releases, lang) => releases.flatMap((r) => r.items.map((i) => ({ v: r.v, k: i.k, text: i[lang] })));
