import { test } from "node:test";
import assert from "node:assert/strict";
import { planTable, planMeta, planAll, summarize, toIso, toLocalStamp } from "../public/js/cloud/plan.js";
import { SYNC_TABLES, SYNC_META_KEYS } from "../public/js/cloud/tables.js";
import { SYNC_TABLES as SERVER_TABLES, SYNC_META_KEYS as SERVER_META, LOCAL_ONLY_TABLES } from "../server/schema.js";

const row = (id, updated_at, extra = {}) => ({ id, updated_at, created_at: "2026-01-01 00:00:00", ...extra });
const none = new Map();
const tomb = (id, deleted_at) => new Map([[id, { tbl: "t", id, deleted_at }]]);

test("client and server agree on what is synced; a table flagged local-only never is", () => {
  assert.deepEqual(SYNC_TABLES, SERVER_TABLES);
  assert.deepEqual(SYNC_META_KEYS, SERVER_META);
  for (const t of LOCAL_ONLY_TABLES) assert.ok(!SYNC_TABLES.includes(t), t);
});

test("timestamps: local and cloud formats compare equal; round trips", () => {
  assert.equal(toIso("2026-12-02 10:00:00"), "2026-12-02T10:00:00.000Z");
  assert.equal(toLocalStamp("2026-12-02T10:00:00.789+00:00"), "2026-12-02 10:00:00");
});

test("newest side wins; equal (even with sub-second differences) does nothing", () => {
  const p = planTable(
    [row("a", "2026-12-02 10:00:05"), row("b", "2026-12-02 10:00:00"), row("c", "2026-12-02 10:00:00")],
    [row("a", "2026-12-02T10:00:01.000Z"), row("b", "2026-12-02T10:00:09.000Z"), row("c", "2026-12-02T10:00:00.900Z")], none, none);
  assert.deepEqual(p.upCloud.map((r) => r.id), ["a"]);
  assert.deepEqual(p.upLocal.map((r) => r.id), ["b"]);
});

test("a row missing on one side is copied there", () => {
  const p = planTable([row("only-local", "2026-12-02 10:00:00")], [row("only-cloud", "2026-12-02T10:00:00Z")], none, none);
  assert.deepEqual(p.upCloud.map((r) => r.id), ["only-local"]);
  assert.deepEqual(p.upLocal.map((r) => r.id), ["only-cloud"]);
});

test("deleted locally (tombstone newer than the cloud row): deleted in the cloud, not resurrected", () => {
  const p = planTable([], [row("x", "2026-12-02T09:00:00Z")], tomb("x", "2026-12-02 10:00:00"), none);
  assert.deepEqual(p.delCloud.map((d) => d.id), ["x"]);
  assert.equal(p.upLocal.length, 0);
});

test("deleted in the cloud: deleted locally", () => {
  const p = planTable([row("y", "2026-12-02 09:00:00")], [], none, tomb("y", "2026-12-02T10:00:00Z"));
  assert.deepEqual(p.delLocal.map((d) => d.id), ["y"]);
});

test("edited after the other side deleted it: the edit wins and the row comes back", () => {
  const p = planTable([row("z", "2026-12-02 11:00:00")], [], none, tomb("z", "2026-12-02T10:00:00Z"));
  assert.deepEqual(p.upCloud.map((r) => r.id), ["z"]);
  assert.equal(p.delLocal.length, 0);
});

test("settings: copy missing, local wins for plain settings, differing vaults abort", () => {
  assert.deepEqual(planMeta({ plan_url: "https://a.test" }, { jira_base: "https://j.test/" }), { error: null, toCloud: [{ key: "plan_url", value: "https://a.test" }], toLocal: [{ key: "jira_base", value: "https://j.test/" }] });
  assert.deepEqual(planMeta({ plan_url: "https://new.test" }, { plan_url: "https://old.test" }).toCloud, [{ key: "plan_url", value: "https://new.test" }]);
  assert.equal(planMeta({ vault: "A" }, { vault: "B" }).error, "vault-mismatch");
  assert.equal(planMeta({ vault: "A" }, { vault: "A" }).error, null);
});

test("planAll: party deleted on one side drops its children's operations; vault mismatch changes nothing", () => {
  const local = { party: [], contact: [row("k1", "2026-12-02 08:00:00", { party_id: "p1" })], tombstone: [{ tbl: "party", id: "p1", deleted_at: "2026-12-02 10:00:00" }], meta: {} };
  const cloud = { party: [row("p1", "2026-12-02T09:00:00Z")], contact: [row("k1", "2026-12-02T08:00:00Z", { party_id: "p1" }), row("k2", "2026-12-02T08:30:00Z", { party_id: "p1" })], tombstone: [], meta: {} };
  const plan = planAll(local, cloud);
  assert.deepEqual(plan.tables.party.delCloud.map((d) => d.id), ["p1"]);
  assert.equal(plan.tables.contact.upLocal.length, 0, "k2 must not be pulled into a deleted party");
  assert.deepEqual(summarize(plan), { toCloud: 0, toLocal: 0, deletedInCloud: 1, deletedLocally: 0 });
  const bad = planAll({ ...local, meta: { vault: "A" } }, { ...cloud, meta: { vault: "B" } });
  assert.equal(bad.error, "vault-mismatch");
  assert.deepEqual(bad.tables, {});
});
