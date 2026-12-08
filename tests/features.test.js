import { test } from "node:test";
import assert from "node:assert/strict";
import { FEATURES, featuresOf, vaultVisible } from "../public/js/core/features.js";
import { mainItems } from "../public/js/core/navItems.js";
import { parseRoute } from "../public/js/core/route.js";

const data = (features) => ({ workspace: [{ id: "w", features }], current: "w" });

test("modules of the current employer; the web and unknown values mean all", () => {
  assert.deepEqual(featuresOf(data(["links", "bogus"])), ["links"]);
  assert.deepEqual(featuresOf({ workspace: [], current: "" }), FEATURES);
  assert.deepEqual(featuresOf({}), FEATURES);
});

test("main menus follow the modules: Vaults opens on credentials with integrations, on my accounts without", () => {
  const keys = (f, mode) => mainItems(f, mode).map(([k]) => k);
  assert.deepEqual(keys(FEATURES, "local"), ["today", "links", "vault", "integrations"]);
  assert.deepEqual(mainItems(FEATURES, "local").find(([k]) => k === "vault")[1], "#/int/vaults");
  assert.deepEqual(keys(["links", "vault"], "local"), ["today", "links", "vault"]);
  assert.equal(mainItems(["vault"], "local")[1][1], "#/accounts");
  assert.deepEqual(keys(["links", "vault"], "cloud"), ["today", "links"], "on the web my accounts do not exist, so without clients Vaults has nothing to show");
  assert.deepEqual(keys([], "local"), ["today"]);
  assert.equal(vaultVisible(["vault", "integrations"], "cloud"), true);
});

test("a page of a switched-off module opens Today; Vaults without clients becomes my accounts", () => {
  const light = ["links", "vault"];
  assert.equal(parseRoute("#/int/clients", "local", light).name, "today");
  assert.equal(parseRoute("#/p/abc", "local", light).name, "today");
  assert.equal(parseRoute("#/links", "local", ["vault"]).name, "today");
  assert.equal(parseRoute("#/int/vaults", "local", light).name, "accounts");
  assert.equal(parseRoute("#/int/vaults", "cloud", light).name, "today");
  assert.equal(parseRoute("#/accounts", "local", ["links"]).name, "today");
  assert.equal(parseRoute("#/me/profile", "local", []).name, "me-profile", "Me pages never depend on modules");
  assert.equal(parseRoute("#/links", "local").name, "links", "all modules by default");
});
