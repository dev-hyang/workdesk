// Dashboard numbers for the Clients / Vendors pages. Pure functions over `data.party` rows.
import { STAGES, PLATFORMS } from "../ui/enums.js";

/** The date a party counts for in time filters: onboarding date, else the day the row was created. */
export const partyDate = (p) => (p.onboarding_date || p.created_at || "").slice(0, 10);

const quarterOf = (iso) => `${iso.slice(0, 4)}-Q${Math.floor((Number(iso.slice(5, 7)) - 1) / 3) + 1}`;

/** Time-filter choices present in the data: "all", every year, every year-quarter (newest first). */
export function periodOptions(parties) {
  const days = parties.map(partyDate).filter((d) => /^\d{4}-\d\d/.test(d));
  const years = [...new Set(days.map((d) => d.slice(0, 4)))].sort().reverse();
  const quarters = [...new Set(days.map(quarterOf))].sort().reverse();
  return ["all", ...years.flatMap((y) => [y, ...quarters.filter((q) => q.startsWith(y))])];
}

/** period: "all" | "2026" | "2026-Q4". */
export function inPeriod(p, period) {
  if (!period || period === "all") return true;
  const d = partyDate(p);
  return period.includes("Q") ? quarterOf(d) === period : d.startsWith(period);
}

/** { total, active, byStage, byPlatform, platforms } — "platforms" counts distinct platform names (short_name or name) of multi-tenant parties once. */
export function integrationStats(parties) {
  const byStage = Object.fromEntries(STAGES.map((s) => [s, 0]));
  const byPlatform = Object.fromEntries([...PLATFORMS, "unset"].map((k) => [k, 0]));
  for (const p of parties) {
    byStage[STAGES.includes(p.stage) ? p.stage : "initiated"]++;
    byPlatform[PLATFORMS.includes(p.platform_type) ? p.platform_type : "unset"]++;
  }
  return { total: parties.length, active: parties.filter((p) => p.status === "activated").length, byStage, byPlatform };
}
