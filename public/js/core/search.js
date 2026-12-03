// Fuzzy search over metadata only (names, codes, ids, emails, addresses, contacts, URLs, credential labels/usernames).
// Secrets are never part of the haystack. Every query word must match somewhere (AND); typos tolerated on short name-like fields.

import { usageMap, scoreOf } from "./rank.js";
import { inPeriod } from "./stats.js";

export const norm = (s) => String(s ?? "").toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "");

function isSubsequence(needle, hay) {
  let i = 0;
  for (const ch of hay) if (ch === needle[i] && ++i === needle.length) return true;
  return false;
}

/** 0 = no match; higher = better (prefix > word start > inside > subsequence). */
export function fieldScore(token, text, fuzzy) {
  if (!text) return 0;
  const i = text.indexOf(token);
  if (i === 0) return 6;
  if (i > 0) return /[\s@._\-/:]/.test(text[i - 1]) ? 5 : 4;
  return fuzzy && token.length >= 3 && text.length <= 60 && isSubsequence(token, text) ? 1 : 0;
}

/** fields: [{ text, w, fuzzy }] (text already normalised). Returns 0 when any word fails to match. */
export function scoreFields(query, fields) {
  const tokens = norm(query).split(/\s+/).filter(Boolean);
  if (!tokens.length) return 1;
  let total = 0;
  for (const tok of tokens) {
    const best = Math.max(0, ...fields.map((f) => fieldScore(tok, f.text, f.fuzzy) * f.w));
    if (!best) return 0;
    total += best;
  }
  return total;
}

function partyFields(p, data) {
  const f = (text, w, fuzzy = false) => ({ text: norm(text), w, fuzzy });
  const of = (rows) => rows.filter((r) => r.party_id === p.id);
  const envs = of(data.environment), creds = of(data.credential), contacts = of(data.contact);
  return [
    f(p.name, 3, true), f(p.short_name, 3, true), f(p.code, 3, true), f(p.external_id, 3), f(p.email, 2), f(p.address, 1),
    ...contacts.flatMap((c) => [f(c.full_name, 1.5), f(c.email, 1.5)]),
    ...envs.flatMap((e) => [f(e.login_url, 1.5), f(e.api_url, 1.5)]),
    ...of(data.trace || []).flatMap((x) => [f(x.jira_key, 3), f(x.title, 1.5), f(x.service, 2, true), f(x.owner, 1.5), f(x.developer, 1.5)]),
    ...creds.flatMap((c) => [f(c.label, 1.5), f(c.username, 1.5), f(c.client_id, 1.5)]),
  ];
}

/** Does party p pass the exact-match filters? kind may be one value or a list; env = has an environment row of that type. */
function passes(p, data, { kind, status, stage, platform, env, period }) {
  const kinds = [].concat(kind || []);
  if (kinds.length && !kinds.includes(p.kind)) return false;
  if ((status && p.status !== status) || (stage && p.stage !== stage) || (platform && p.platform_type !== platform)) return false;
  if (period && !inPeriod(p, period)) return false;
  return !env || data.environment.some((e) => e.party_id === p.id && e.env === env);
}

/** Filter + rank parties. filters: { q, kind, status, stage, platform, env, period }. Ties on match quality go to the most-used (frecency), then name. */
export function searchParties(data, filters = {}) {
  const used = usageMap(data.usage);
  const q = filters.q || "";
  const out = [];
  for (const p of data.party) {
    if (!passes(p, data, filters)) continue;
    const s = scoreFields(q, partyFields(p, data));
    if (s) out.push({ p, s, u: scoreOf(used, "party", p.id) });
  }
  out.sort((a, b) => b.s - a.s || b.u - a.u || a.p.name.localeCompare(b.p.name));
  return out.map((x) => x.p);
}

/** Search personal accounts / DB connections (metadata only). filters: { q, kind }. Ties go to the most-used, then label. */
export function searchItems(data, { q = "", kind = "" } = {}) {
  const used = usageMap(data.usage), f = (text, w, fuzzy = false) => ({ text: norm(text), w, fuzzy });
  const out = [];
  for (const it of data.vault_item) {
    if (kind && it.kind !== kind) continue;
    const s = scoreFields(q, [f(it.label, 3, true), f(it.tenant, 2, true), f(it.host, 2), f(it.db_name, 2), f(it.url, 1), f(it.username, 1.5), f(it.engine, 1), f(it.env, 1), f(it.notes, 0.5)]);
    if (s) out.push({ it, s, u: scoreOf(used, "item", it.id) });
  }
  out.sort((a, b) => b.s - a.s || b.u - a.u || a.it.label.localeCompare(b.it.label));
  return out.map((x) => x.it);
}
