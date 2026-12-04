// What the Environments & credentials page shows: one section for the platform and one per tenant mapping, each with its environments
// (own links, or the platform's as a fallback) and the accounts that use them. Pure (no DOM): search, filters and sorting live here.
import { norm } from "./search.js";
import { envsOfScope, effectiveEnvs, resolveEnv, mapLabel } from "./credModel.js";

export const SORTS = ["name", "expires", "updated"];
const byName = (a, b) => String(a.label).localeCompare(String(b.label));
const bySort = {
  name: byName,
  expires: (a, b) => (a.expires_on || "9999").localeCompare(b.expires_on || "9999") || byName(a, b),   // soonest first, no date last
  updated: (a, b) => String(b.updated_at || "").localeCompare(String(a.updated_at || "")) || byName(a, b),
};

/** "danger" when the date is past, "warn" within `days` days, else "". */
export function expiryTone(date, today = new Date().toISOString().slice(0, 10), days = 30) {
  if (!date) return "";
  if (date < today) return "danger";
  const limit = new Date(Date.parse(today) + days * 864e5).toISOString().slice(0, 10);
  return date <= limit ? "warn" : "";
}

const credText = (c, ...extra) => norm([c.label, c.username, c.client_id, c.notes, c.kind, ...extra].filter(Boolean).join(" "));
const envText = (e, name) => norm([e.env, name(e.env), e.login_url, e.api_url, e.notes].filter(Boolean).join(" "));

function scopeGroups(data, partyId, mapId, mine, order) {
  const eff = effectiveEnvs(data, partyId, mapId, order);
  const used = (e) => mine.filter((c) => resolveEnv(data, c)?.id === e.id);
  return {
    groups: eff.map((x) => ({ env: x.env, fallback: x.fallback, creds: used(x.env) })).filter((g) => !g.fallback || g.creds.length),
    loose: mine.filter((c) => !resolveEnv(data, c)),
  };
}

/**
 * view = { q, env, kind, sort }; ctx = { order: [env types], envName(type) }.
 * Returns { sections: [{ key, map, title, groups: [{ env, fallback, creds }], loose }], total, shown, filtered }.
 * With no search / filter everything is listed (empty environments and tenants too, so they can be added to); with one, only what matches.
 */
export function buildSections(data, partyId, view, ctx) {
  const { q = "", env = "", kind = "", sort = "name" } = view, nq = norm(q), filtered = !!(nq || env || kind);
  const all = (data.credential || []).filter((c) => c.party_id === partyId), cmp = bySort[sort] || byName;
  const maps = (data.tenant_map || []).filter((m) => m.party_id === partyId), hasMaps = maps.length > 0;
  const keep = (c, hit) => (!kind || c.kind === kind) && (!nq || hit || credText(c).includes(nq));
  const sections = [null, ...maps].map((m) => {
    const mine = all.filter((c) => (c.map_id || null) === (m ? m.id : null)), title = m ? mapLabel(m) : null;
    const sec = scopeGroups(data, partyId, m ? m.id : null, mine, ctx.order), secHit = !!(m && nq && norm(title).includes(nq));
    const groups = sec.groups.filter((g) => !env || g.env.env === env).map((g) => {
      const hit = !!(nq && (secHit || envText(g.env, ctx.envName).includes(nq)));
      return { ...g, creds: g.creds.filter((c) => keep(c, hit || secHit)).sort(cmp) };
    }).filter((g) => !filtered || g.creds.length);
    const loose = env ? [] : sec.loose.filter((c) => keep(c, secHit)).sort(cmp);
    return { key: m ? m.id : "platform", map: m, title, hasMaps, groups, loose };
  }).filter((s) => !filtered || s.groups.length || s.loose.length);
  const shown = sections.reduce((n, s) => n + s.loose.length + s.groups.reduce((k, g) => k + g.creds.length, 0), 0);
  return { sections, total: all.length, shown, filtered };
}

/** The identity column of a row: the username, else the client id (OAuth), else nothing. */
export const accountOf = (c) => c.username || c.client_id || "";
