/* Release notes are split by month (same layout as home-pantry): newest month first.
 * New month: create js/releases/YYYY-MM.js and add one line at the top of MONTHS.
 * Only the release-notes page reads them (all months, when opened); `node scripts/bump-version.mjs --check` and `npm test`
 * make sure every month file is listed here. */
export const MONTHS = [
  () => import("./2026-12.js"),
];

/** Only the newest month (enough to read the current version's note). */
export async function loadLatestReleases() { return (await MONTHS[0]()).RELEASES; }
/** Every month, newest first (the release-notes page). */
export async function loadAllReleases() { return (await Promise.all(MONTHS.map((m) => m()))).flatMap((m) => m.RELEASES); }
