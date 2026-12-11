// Pure: DB connections of one project in several environments (vault_item.family + env), the same way portals group (core/linkFamily.js).
import { familyKey, nextFreeEnv, retitle, LINK_ENVS } from "./linkFamily.js";

const envRank = (it) => { const i = LINK_ENVS.indexOf(it.env); return i < 0 ? -1 : i; };   // no environment first
const byEnv = (a, b) => envRank(a) - envRank(b) || String(a.label).localeCompare(String(b.label));

/** Every connection of the same project as `it` (itself included), Dev → Stage → Prod; [it] when it has no project. */
export function dbSiblings(it, all) {
  const k = familyKey(it);
  return k ? all.filter((x) => x.kind === it.kind && familyKey(x) === k).sort(byEnv) : [it];
}

/** Copy of a connection as another environment of the same project: engine / port / database / user kept, host and password not
 * (another environment has its own server and secret). The project defaults to the original's label. */
export function dbCopy(it, all) {
  const family = String(it.family || "").trim() || String(it.label).trim();
  const { id, secret_enc, created_at, updated_at, host, expires_on, ...rest } = it;   // eslint-disable-line no-unused-vars
  const env = nextFreeEnv(dbSiblings({ ...it, family }, all).concat(it));
  return { ...rest, family, env, host: "", label: retitle(it.label, env) };
}

/** Fold a (filtered, sorted) list into cards: [{ kind: "one", it } | { kind: "fam", name, items }]; a project card takes its first member's place. */
export function foldDb(list) {
  const out = [], seen = new Map();
  for (const it of list) {
    const k = familyKey(it);
    if (!k) { out.push({ kind: "one", it }); continue; }
    if (!seen.has(k)) { const card = { kind: "fam", name: String(it.family).trim(), items: [] }; seen.set(k, card); out.push(card); }
    seen.get(k).items.push(it);
  }
  for (const c of seen.values()) c.items.sort(byEnv);
  return out;
}
