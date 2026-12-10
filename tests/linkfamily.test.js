// Portals in several environments: folding into one card, fixed Dev → Stage → Prod order, copy as another environment, search, labels.
import { test } from "node:test";
import assert from "node:assert/strict";
import { foldFamilies, siblingsOf, nextFreeEnv, familyNames, envCopy, familyKey, retitle, LINK_ENVS } from "../public/js/core/linkFamily.js";
import { filterLinks } from "../public/js/core/linkFilter.js";
import { enLinks } from "../public/js/i18n/en.links.js";
import { zhLinks } from "../public/js/i18n/zh.links.js";

const L = (id, title, family = null, env = null, extra = {}) => ({ id, title, url: `https://${id}.example.test`, family, env, ...extra });
const links = [L("p", "Grafana Prod", "Grafana", "live"), L("j", "Jira"), L("d", "Grafana Dev", " grafana ", "dev"), L("s", "Grafana Stage", "GRAFANA", "sandbox"), L("w", "Wiki")];

test("foldFamilies: one card per tool where its first member was, members always Dev → Stage → Prod", () => {
  const cards = foldFamilies(links);
  assert.deepEqual(cards.map((c) => c.kind), ["fam", "one", "one"]);
  assert.equal(cards[0].name, "Grafana");
  assert.deepEqual(cards[0].links.map((l) => l.env), ["dev", "sandbox", "live"]);
  assert.deepEqual(cards.slice(1).map((c) => c.link.id), ["j", "w"]);
});

test("foldFamilies: a member without an environment comes first; a lone family member still gets a card", () => {
  const cards = foldFamilies([L("a", "Portal Prod", "Portal", "live"), L("b", "Portal home", "Portal")]);
  assert.deepEqual(cards[0].links.map((l) => l.id), ["b", "a"]);
  assert.equal(foldFamilies([L("x", "X", "Tool", "dev")])[0].kind, "fam");
});

test("siblings, next free environment, family names", () => {
  assert.deepEqual(siblingsOf(links[0], links).map((l) => l.id), ["d", "s", "p"]);
  assert.deepEqual(siblingsOf(links[1], links).map((l) => l.id), ["j"]);
  assert.equal(nextFreeEnv([L("a", "A", "T", "dev")]), "sandbox");
  assert.equal(nextFreeEnv(links.filter((l) => familyKey(l) === "grafana")), "");
  assert.deepEqual(familyNames(links), ["Grafana"]);
  assert.deepEqual(LINK_ENVS, ["dev", "sandbox", "live"]);
});

test("envCopy: same tool, next free environment, no id and no password", () => {
  const src = L("j", "Jira", null, "dev", { secret_enc: "v1.x.y", username: "me", login_method: "password", created_at: "2026-01-01" });
  const c = envCopy(src, [src]);
  assert.equal(c.family, "Jira");
  assert.equal(c.env, "sandbox");
  assert.equal(c.username, "me");
  for (const k of ["id", "secret_enc", "created_at"]) assert.equal(k in c, false, k);
  assert.equal(c.title, "Jira Stage");
  assert.equal(envCopy(L("p", "Grafana Prod", null, "live"), []).title, "Grafana Dev");
});

test("retitle swaps an environment word, else appends one", () => {
  assert.equal(retitle("Portal (staging)", "live"), "Portal (Prod)");
  assert.equal(retitle("Internal portal", "dev"), "Internal portal Dev");
  assert.equal(retitle("Devices", "live"), "Devices Prod");   // whole words only
});

test("search finds a portal by tool + environment words", () => {
  const hit = (q) => filterLinks(links.map((l) => ({ ...l })), { q, sort: "name" }).map((l) => l.id);
  assert.deepEqual(hit("grafana prod"), ["p"]);
  assert.deepEqual(hit("production"), ["p"]);
  assert.deepEqual(hit("stage"), ["s"]);
});

test("environment labels exist in both languages", () => {
  assert.deepEqual(Object.keys(zhLinks).sort(), Object.keys(enLinks).sort());
  for (const e of LINK_ENVS) assert.ok(enLinks[`lenv.${e}`] && zhLinks[`lenv.${e}`], e);
});
