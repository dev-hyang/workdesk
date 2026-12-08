import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { startServer } from "../server/index.js";
import { createCloudDb } from "../public/js/cloud/db.js";
import { createCloud } from "../public/js/cloud/client.js";
import { runSync, SyncError } from "../public/js/cloud/sync.js";
import { createFakeSupabase } from "./helpers/fakeSupabase.js";

const H = { "content-type": "application/json", "x-workdesk": "1" };
const PK = { ws_usage: ["ref_type", "ref_id"], ws_tombstone: ["tbl", "id"], ws_meta: ["key"] };
const CIPHER = "v1.AAAAAAAAAAAAAAAA.AAAAAAAAAAAAAAAAAAAAAAAA";

let srv, base;
before(async () => { srv = await startServer({ dbPath: ":memory:", port: 0 }); base = srv.url; });
after(() => srv.close());

const call = async (method, path, body) => { const r = await fetch(base + path, { method, headers: H, body: body === undefined ? undefined : JSON.stringify(body) }); return r.json(); };
/** The functions cloud/sync.js expects from core/api-local.js, but talking to the test server. */
const local = {
  loadAll: () => call("GET", "/api/all"),
  syncPutRow: (t, id, row) => call("PUT", `/api/sync/row/${t}/${id}`, row),
  syncDeleteRow: (t, id, deleted_at) => call("POST", `/api/sync/delete/${t}/${id}`, { deleted_at }),
  saveMeta: (key, value) => call("PUT", `/api/meta/${key}`, { value }),
};
const newCloud = () => { const sb = createFakeSupabase({ pk: PK }); return { sb, cloudDb: createCloudDb(sb) }; };
const idsOf = (sb, t) => [...(sb.tables[`ws_${t}`] ?? new Map()).keys()];

test("cloud db: ws_ prefix, upsert, delete leaves a tombstone, errors are thrown", async () => {
  const { sb, cloudDb } = newCloud();
  await cloudDb.upsertRows("party", [{ id: "p1", kind: "client", name: "Acme" }]);
  assert.deepEqual(idsOf(sb, "party"), ["p1"]);
  await cloudDb.deleteRows("party", [{ id: "p1", deleted_at: "2026-12-02T10:00:00.000Z" }]);
  assert.deepEqual(idsOf(sb, "party"), []);
  assert.deepEqual((await cloudDb.fetchSnapshot()).tombstone, [{ tbl: "party", id: "p1", deleted_at: "2026-12-02T10:00:00.000Z" }]);
  await cloudDb.bumpUsage("link", "l1"); await cloudDb.bumpUsage("link", "l1");
  assert.equal((await cloudDb.loadUsage())[0].count, 2);
  const broken = createCloudDb(createFakeSupabase({ failOn: "ws_party" }));
  await assert.rejects(() => broken.fetchSnapshot(), /fake failure on ws_party/);
});

test("sync end to end: push, pull newer, local delete is not resurrected, then idempotent", async () => {
  const { sb, cloudDb } = newCloud();
  // p1 is created "in the past" so the later cloud edit and local delete have a realistic order
  await call("PUT", "/api/sync/row/party/p1", { kind: "client", name: "Acme", created_at: "2020-01-01 00:00:00", updated_at: "2020-01-01 00:00:00" });
  await call("PUT", "/api/contact/k1", { party_id: "p1", side: "party", full_name: "Dana" });
  await call("PUT", "/api/credential/c1", { party_id: "p1", kind: "basic", label: "x", secret_enc: CIPHER });
  await call("PUT", "/api/vault_item/v1", { kind: "db", label: "Dev DB", secret_enc: CIPHER });   // personal DB connection: syncs as ciphertext
  await call("PUT", "/api/meta/plan_url", { value: "https://notion.example.test/report" });

  let s = await runSync({ local, cloudDb });
  assert.equal(s.toCloud, 4 + 5 + 11 + 8 + 4 + 1 + 1);   // the first employer + party + contact + credential + plan_url + the 5 default link groups + their 11 default sub-groups + the 8 default status names + 4 more default tenant statuses
  assert.deepEqual(idsOf(sb, "party"), ["p1"]);
  assert.equal(idsOf(sb, "credential").length, 1);
  assert.deepEqual(idsOf(sb, "vault_item"), ["v1"]);
  assert.equal(sb.tables.ws_vault_item.get("v1").secret_enc, CIPHER, "only ciphertext is in the cloud");
  assert.equal(sb.tables.ws_meta.get("plan_url").value, "https://notion.example.test/report");
  assert.deepEqual(await runSync({ local, cloudDb }), { toCloud: 0, toLocal: 0, deletedInCloud: 0, deletedLocally: 0 });

  // someone edits in the cloud (newer than local) -> pulled; timestamp preserved so it does not bounce back
  await cloudDb.upsertRows("party", [{ ...sb.tables.ws_party.get("p1"), name: "Acme Renamed", updated_at: "2021-01-01T00:00:00.000Z" }]);
  s = await runSync({ local, cloudDb });
  assert.equal(s.toLocal, 1);
  assert.equal((await local.loadAll()).party[0].name, "Acme Renamed");
  assert.deepEqual(await runSync({ local, cloudDb }), { toCloud: 0, toLocal: 0, deletedInCloud: 0, deletedLocally: 0 });

  // delete locally -> deleted in cloud (children cascade), tombstone kept, never resurrected
  await call("DELETE", "/api/party/p1");
  s = await runSync({ local, cloudDb });
  assert.equal(s.deletedInCloud, 1);
  assert.deepEqual(idsOf(sb, "party"), []);
  assert.equal(sb.tables.ws_tombstone.get("party|p1") !== undefined, true);
  assert.deepEqual(await runSync({ local, cloudDb }), { toCloud: 0, toLocal: 0, deletedInCloud: 0, deletedLocally: 0 });
  assert.equal((await local.loadAll()).party.length, 0);
});

test("sync: a deletion made in the cloud is applied locally", async () => {
  const { sb, cloudDb } = newCloud();
  await call("PUT", "/api/quick_link/ql1", { title: "Jira", url: "https://jira.example.test", tags: [] });
  await runSync({ local, cloudDb });
  await cloudDb.deleteRows("quick_link", [{ id: "ql1", deleted_at: "2099-01-01T00:00:00.000Z" }]);
  const s = await runSync({ local, cloudDb });
  assert.equal(s.deletedLocally, 1);
  assert.equal((await local.loadAll()).quick_link.length, 0);
  assert.deepEqual(idsOf(sb, "quick_link"), []);
});

test("sync aborts without changing anything when the two sides have different vaults", async () => {
  const { sb, cloudDb } = newCloud();
  const vaultA = JSON.stringify({ v: 1, iter: 1000, salt: "AAAA", check: CIPHER });
  const vaultB = JSON.stringify({ v: 1, iter: 1000, salt: "BBBB", check: CIPHER });
  await call("PUT", "/api/meta/vault", { value: vaultA });
  await call("PUT", "/api/party/pv", { kind: "client", name: "Vault test" });
  await cloudDb.putMeta("vault", vaultB);
  await assert.rejects(() => runSync({ local, cloudDb }), (e) => e instanceof SyncError && e.code === "vault-mismatch");
  assert.deepEqual(idsOf(sb, "party"), [], "nothing must be pushed");
  assert.equal(sb.tables.ws_meta.get("vault").value, vaultB, "cloud vault untouched");
});

test("server: sync endpoints refuse tables that are not synced and keep timestamps", async () => {
  const bad = await fetch(base + "/api/sync/row/usage/v9", { method: "PUT", headers: H, body: JSON.stringify({ ref_type: "link", created_at: "2026-01-01 00:00:00", updated_at: "2026-01-01 00:00:00" }) });
  assert.equal(bad.status, 404);
  const noStamps = await fetch(base + "/api/sync/row/party/s1", { method: "PUT", headers: H, body: JSON.stringify({ kind: "client", name: "x" }) });
  assert.equal(noStamps.status, 400);
  await call("PUT", "/api/sync/row/party/s2", { kind: "client", name: "Kept", created_at: "2020-01-01 00:00:00", updated_at: "2020-06-01 12:00:00" });
  const p = (await local.loadAll()).party.find((x) => x.id === "s2");
  assert.equal(p.updated_at, "2020-06-01 12:00:00");
});

test("auth state machine and enrolment cleanup", async () => {
  const log = [];
  let session = null, level = { currentLevel: "aal1", nextLevel: "aal1" }, factors = { all: [{ id: "old", status: "unverified" }], totp: [] };
  const sb = {
    auth: {
      getSession: async () => ({ data: { session } }),
      signInWithPassword: async ({ email, password }) => { if (password !== "right") return { error: { message: "Invalid login credentials" } }; session = { user: { email } }; return { error: null }; },
      signOut: async () => { session = null; },
      mfa: {
        getAuthenticatorAssuranceLevel: async () => ({ data: level, error: null }),
        listFactors: async () => ({ data: factors, error: null }),
        unenroll: async ({ factorId }) => { log.push(`unenroll:${factorId}`); return { error: null }; },
        enroll: async () => ({ data: { id: "f1", totp: { qr_code: "data:image/svg+xml;utf-8,<svg/>", secret: "SECRET" } }, error: null }),
        challengeAndVerify: async ({ factorId, code }) => { if (code !== "123456") return { error: { message: "Invalid TOTP code entered" } }; log.push(`verified:${factorId}`); level = { currentLevel: "aal2", nextLevel: "aal2" }; return { error: null }; },
      },
    },
    from: () => { throw new Error("not used"); },
  };
  const cloud = createCloud(sb);
  assert.equal((await cloud.state()).step, "signed-out");
  await assert.rejects(() => cloud.signIn("me@example.test", "wrong"), /Invalid login/);
  await cloud.signIn("me@example.test", "right");
  assert.equal((await cloud.state()).step, "need-enroll");
  const e = await cloud.enroll();
  assert.deepEqual(log, ["unenroll:old"]);
  assert.equal(e.factorId, "f1");
  await assert.rejects(() => cloud.verify("000000", e.factorId), /Invalid TOTP/);
  await cloud.verify("123 456", e.factorId);
  assert.equal((await cloud.state()).step, "ready");
  level = { currentLevel: "aal1", nextLevel: "aal2" };
  assert.equal((await cloud.state()).step, "need-code");
  factors = { all: [], totp: [{ id: "f1" }] };
  await cloud.verify("123456");
  assert.equal((await cloud.state()).step, "ready");
});
