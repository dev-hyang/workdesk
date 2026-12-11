// Pure: which portal groups start folded and how many cards a group shows before "Show N more".
// A long list (more than BIG portals) folds the groups none of whose portals were ever opened, but only once something
// has been opened at all (a fresh import stays open). What the user folds / opens by hand is remembered and always wins.
export const BIG = 30;
export const LIMIT = 8;
/** Hiding only one or two cards behind a button is not worth the click: then the whole group shows. */
export const SLACK = 2;

/** All portals of a page section (its own plus its sub-groups'). */
export const linksOfSection = (s) => [...(s.own || []), ...(s.subs || []).flatMap((g) => g.links)];

/** ctx = { all (search / group filter / archived view: everything open, no limit), total, used: Set of opened portal ids }; prefs = { [key]: 1 folded | 0 open }. */
export function isFolded(s, prefs, ctx) {
  if (ctx.all) return false;
  const k = s.key || "";
  if (prefs[k] === 1 || prefs[k] === 0) return prefs[k] === 1;
  return ctx.total > BIG && ctx.used.size > 0 && !linksOfSection(s).some((l) => ctx.used.has(l.id));
}

/**
 * Split a section's cards (own first, then each sub-group's) into what shows and how many wait behind "Show more".
 * parts = [{ cards }] in order → { parts: [{ cards }] cut to `limit` in total, hidden }.
 */
export function cutCards(parts, limit = LIMIT) {
  const total = parts.reduce((n, p) => n + p.cards.length, 0);
  if (total <= limit + SLACK) return { parts, hidden: 0 };
  let left = limit, hidden = 0;
  const out = parts.map((p) => {
    const take = Math.max(0, Math.min(left, p.cards.length));
    left -= take; hidden += p.cards.length - take;
    return { ...p, cards: p.cards.slice(0, take) };
  });
  return { parts: out, hidden };
}
