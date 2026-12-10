// Pure: portals of one tool in several environments (quick_link.family + env). Portals with the same family show as one card with
// an Open button per environment, always in the fixed order Dev → Stage → Prod, so the production button never moves.
export const LINK_ENVS = ["dev", "sandbox", "live"];   // display order; labels: Dev / Stage / Prod

/** Key two portals share when they are the same tool: trimmed, case-folded family ("" = not part of a family). */
export const familyKey = (l) => String(l?.family || "").trim().toLowerCase();

const envRank = (l) => { const i = LINK_ENVS.indexOf(l.env); return i < 0 ? -1 : i; };   // no environment first: it is the "general" link
const byEnv = (a, b) => envRank(a) - envRank(b) || String(a.title).localeCompare(String(b.title));

/**
 * Fold a (filtered, sorted) list into cards: [{ kind: "one", link } | { kind: "fam", name, links }].
 * A family card takes the place of its first member in the list; its members are in environment order.
 * A family with a single member in view is still a family card, so its environment stays visible.
 */
export function foldFamilies(links) {
  const out = [], seen = new Map();
  for (const l of links) {
    const k = familyKey(l);
    if (!k) { out.push({ kind: "one", link: l }); continue; }
    if (!seen.has(k)) { const card = { kind: "fam", name: String(l.family).trim(), links: [] }; seen.set(k, card); out.push(card); }
    seen.get(k).links.push(l);
  }
  for (const c of seen.values()) c.links.sort(byEnv);
  return out;
}

/** Every portal of the same family as `l` (itself included), in environment order; [l] when it has none. */
export function siblingsOf(l, all) {
  const k = familyKey(l);
  return k ? all.filter((x) => familyKey(x) === k).sort(byEnv) : [l];
}

/** The first environment none of `links` uses yet (for "Copy as another environment"); "" when all three are taken. */
export const nextFreeEnv = (links) => LINK_ENVS.find((e) => !links.some((l) => l.env === e)) || "";

/** Family names already in use (first spelling wins), for the form's suggestions. */
export function familyNames(all) {
  const m = new Map();
  for (const l of all) { const k = familyKey(l); if (k && !m.has(k)) m.set(k, String(l.family).trim()); }
  return [...m.values()].sort((a, b) => a.localeCompare(b));
}

/** Short label of an environment; the same in both languages (Dev / Stage / Prod). */
export const ENV_SHORT = { dev: "Dev", sandbox: "Stage", live: "Prod" };
const ENV_WORD_RE = /\b(dev|development|stage|staging|sandbox|uat|qa|test|prod|production|live)\b/i;

/** "Grafana Prod" → "Grafana Dev": swap an environment word in the title, or add the new one at the end. */
export function retitle(title, env) {
  const t = String(title || "").trim(), label = ENV_SHORT[env];
  if (!label) return t;
  return ENV_WORD_RE.test(t) ? t.replace(ENV_WORD_RE, label) : `${t} ${label}`;
}

/** Copy of a portal as a new environment of the same tool: same address / login way / group, no password (another environment, another secret). */
export function envCopy(l, all) {
  const family = String(l.family || "").trim() || String(l.title).trim();
  const { id, secret_enc, created_at, updated_at, ...rest } = l;   // eslint-disable-line no-unused-vars
  const env = nextFreeEnv(siblingsOf({ ...l, family }, all).concat(l));
  return { ...rest, family, env, title: retitle(l.title, env) };
}
