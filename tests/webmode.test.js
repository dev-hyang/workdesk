// Web (GitHub Pages / phone) mode: the facade must talk to Supabase, hide local-only data, and never reach the local server.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { createCloudDb } from "../public/js/cloud/db.js";
import { setCloudForTests } from "../public/js/cloud/client.js";
import { setReadOnly } from "../public/js/core/workspace.js";
import { createFakeSupabase } from "./helpers/fakeSupabase.js";

const PK = { ws_usage: ["ref_type", "ref_id"], ws_tombstone: ["tbl", "id"], ws_meta: ["key"] };
let api, sb;
before(async () => {
  globalThis.location = { hostname: "someone.github.io" };   // looks like the web, not localhost
  sb = createFakeSupabase({ pk: PK });
  setCloudForTests({ db: createCloudDb(sb) });
  api = await import("../public/js/core/api.js?webmode");
});
after(() => { delete globalThis.location; setCloudForTests(null); });

test("mode switch: non-localhost hosts are cloud mode", async () => {
  const { MODE } = await import("../public/js/core/mode.js?webmode");
  assert.equal(MODE, "cloud");
});

test("web mode: save, load, delete go to the cloud tables; personal accounts sync, other local data is refused", async () => {
  globalThis.fetch = async () => { throw new Error("web mode must never call the local server"); };
  await api.saveRow("party", "p1", { kind: "client", name: "Acme", integration_types: ["api"] });
  await api.saveRow("trace", "t1", { party_id: "p1", title: "x" });
  const d = await api.loadAll();
  assert.equal(d.party[0].name, "Acme");
  assert.deepEqual(d.vault_item, []);
  await api.saveRow("vault_item", "v1", { kind: "account", label: "Hotel" });
  assert.equal((await api.loadAll()).vault_item[0].label, "Hotel");
  await api.deleteRow("vault_item", "v1");
  await assert.rejects(() => api.saveRow("usage", "u1", { ref_type: "link" }), /local-only/);
  await api.deleteRow("party", "p1");
  assert.equal((await api.loadAll()).party.length, 0);
  assert.equal(sb.tables.ws_tombstone.get("party|p1").tbl, "party");
});

test("web mode: a plain setting (the passphrase hint) is saved and cleared in the cloud", async () => {
  await api.saveMeta("vault_hint", "my first dog");
  assert.equal(sb.tables.ws_meta.get("vault_hint").value, "my first dog");
  await api.saveMeta("vault_hint", "");
  assert.equal(sb.tables.ws_meta.has("vault_hint"), false);
});

test("web mode: a new top-level row gets the employer in use, so the page can see it again", async () => {
  const store = {}; globalThis.localStorage = { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = v; } };
  try {
    store["workdesk.workspace"] = "w-main";
    await api.saveRow("vault_item", "v7", { kind: "account", label: "Honeymoon hotel" });
    assert.equal(sb.tables.ws_vault_item.get("v7").workspace_id, "w-main");
    await api.deleteRow("vault_item", "v7");
  } finally { delete globalThis.localStorage; }
});

test("web mode: the report link and Jira base are saved on the employer, and usage counts", async () => {
  await api.saveRow("workspace", "w1", { name: "Acme", status: "active", features: ["links"], plan_url: "https://notion.example.test/r", jira_base: null });
  assert.equal(sb.tables.ws_workspace.get("w1").plan_url, "https://notion.example.test/r");
  assert.equal(sb.tables.ws_meta.has("plan_url"), false, "no longer a global setting");
  setReadOnly(true);   // what state.js does for an ended employer
  await assert.rejects(() => api.saveRow("party", "p9", { name: "x", kind: "client" }), /read-only|只读/, "an ended employer cannot be changed");
  await api.saveRow("workspace", "w1", { name: "Acme", status: "active", features: ["links"], plan_url: null, jira_base: null });   // its own row stays editable, to reopen it
  setReadOnly(false);
  api.recordUsage("link", "l1");
  await new Promise((r) => setTimeout(r, 20));
  assert.equal(sb.tables.ws_usage.get("link|l1").count, 1);
});
