// Version rules shared by scripts/bump-version.mjs and tests/version.test.js (same rules as home-pantry's check:dist).
const RE = /^(\d{4}-\d\d-\d\d)\.(\d+)$/;

export const isVersion = (v) => RE.test(v);

/** Next version: N+1 when `current` is from `today` (YYYY-MM-DD), otherwise `today.1`. */
export function nextVersion(current, today) {
  const m = RE.exec(current || "");
  return m && m[1] === today ? `${today}.${Number(m[2]) + 1}` : `${today}.1`;
}

/** Month files (YYYY-MM.js) that are not listed in js/releases/index.js, e.g. a new month nobody registered. */
export const unregisteredMonths = (files, indexText) => files.filter((f) => /^\d{4}-\d\d\.js$/.test(f) && !indexText.includes(`"./${f}"`));

/** Problems with the release list / current version (empty array = fine). `releases` is newest first. */
export function checkReleases(current, releases) {
  const problems = [];
  if (!isVersion(current)) problems.push(`APP_VERSION "${current}" is not YYYY-MM-DD.N`);
  if (releases[0]?.v !== current) problems.push(`top release note is "${releases[0]?.v}", expected the current version "${current}"`);
  const seen = new Set();
  releases.forEach((r, i) => {
    if (!isVersion(r.v)) return problems.push(`release #${i} has a bad version "${r.v}"`);
    if (seen.has(r.v)) problems.push(`duplicate release ${r.v}`);
    seen.add(r.v);
    if (!r.title?.zh || !r.title?.en) problems.push(`${r.v}: title needs zh and en`);
    if (!r.items?.length || r.items.length > 4) problems.push(`${r.v}: 1–4 bullets required`);
    for (const it of r.items || []) {
      if (!["new", "better", "fix"].includes(it.k) || !it.zh || !it.en) problems.push(`${r.v}: every bullet needs k (new|better|fix), zh and en`);
    }
  });
  // Per day the numbers must run 1..n without gaps (list is newest first, so walk it backwards).
  const perDay = new Map();
  for (const r of [...releases].reverse()) {
    const m = RE.exec(r.v);
    if (!m) continue;
    const want = (perDay.get(m[1]) || 0) + 1;
    if (Number(m[2]) !== want) problems.push(`${r.v}: expected ${m[1]}.${want} (a new day starts at 1, same-day numbers are consecutive)`);
    perDay.set(m[1], want);
  }
  return problems;
}
