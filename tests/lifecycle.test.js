// Integration lifecycle: pure rules, the database round trip, and the routes.
import { test } from "node:test";
import assert from "node:assert/strict";
import { openDb } from "../server/db.js";
import { route } from "../server/api.js";
import { SYNC_TABLES } from "../server/schema.js";
import { parseRoute, subTab } from "../public/js/core/route.js";
import { STEPS, initialSteps, stepsOf, currentStep, progress, ownIntegration, integrationForMap, defaultName, startStepOf, stateChange } from "../public/js/core/lifecycle.js";

test("initialSteps: earlier steps are prior, the start step is doing, later ones to do", () => {
  const rows = initialSteps("i1", "build");
  assert.deepEqual(rows.map((r) => r.state), ["prior", "prior", "prior", "doing", "todo", "todo", "todo", "todo"]);
  assert.equal(rows[0].id, "i1-discovery");
  assert.ok(rows.every((r) => /^[\w-]{1,64}$/.test(r.id)), "ids must pass the API id rule");
  assert.equal(initialSteps("i1")[0].state, "doing");               // default: from the start
  assert.equal(initialSteps("i1", "nonsense")[0].state, "doing");   // unknown step falls back to the first
});

test("currentStep, progress, startStepOf", () => {
  const steps = initialSteps("i1", "design");
  assert.equal(currentStep(steps).step, "design");
  assert.deepEqual(progress(steps), { done: 2, total: STEPS.length });
  assert.equal(startStepOf(steps), "design");
  const finished = steps.map((s) => ({ ...s, state: "done" }));
  assert.equal(currentStep(finished), null);
  assert.equal(progress(finished).done, STEPS.length);
  assert.equal(currentStep(steps.map((s) => ({ ...s, state: s.state === "doing" ? "done" : s.state }))).step, "build");   // next not started
});

test("stateChange stamps dates only when empty", () => {
  assert.deepEqual(stateChange({}, "doing", "2026-12-03"), { state: "doing", started_on: "2026-12-03" });
  assert.deepEqual(stateChange({ started_on: "2026-01-01" }, "doing", "2026-12-03"), { state: "doing" });
  assert.deepEqual(stateChange({}, "done", "2026-12-03"), { state: "done", done_on: "2026-12-03" });
  assert.deepEqual(stateChange({}, "todo", "2026-12-03"), { state: "todo" });
});

test("lookups and naming", () => {
  const data = { integration: [{ id: "a", party_id: "p1", map_id: null }, { id: "b", party_id: "p1", map_id: "m1" }], integration_step: initialSteps("a").reverse() };
  assert.equal(ownIntegration(data, "p1").id, "a");
  assert.equal(integrationForMap(data, "m1").id, "b");
  assert.equal(integrationForMap(data, "zz"), null);
  assert.equal(stepsOf(data, "a")[0].step, "discovery");   // sorted into lifecycle order
  assert.equal(defaultName({ name: "OfficeTrax" }, { lessen_name: "Walgreens" }), "Walgreens — OfficeTrax");
  assert.equal(defaultName({ name: "Acme" }, null), "Acme");
});

test("database: integration + steps round trip, cascade on delete, bad step rejected", () => {
  const db = openDb(":memory:");
  route(db, "PUT", "/api/party/p1", { kind: "client", name: "Acme" });
  route(db, "PUT", "/api/integration/i1", { party_id: "p1", name: "Acme integration", established: 1 });
  for (const s of initialSteps("i1", "release")) route(db, "PUT", `/api/integration_step/${s.id}`, s);
  let all = route(db, "GET", "/api/all");
  assert.equal(all.integration.length, 1);
  assert.equal(all.integration_step.length, STEPS.length);
  assert.throws(() => route(db, "PUT", "/api/integration_step/i1-x", { integration_id: "i1", step: "party", state: "todo" }), /Rejected/);
  assert.throws(() => route(db, "PUT", "/api/integration_step/i1-test2", { integration_id: "i1", step: "test", state: "todo" }), /Rejected/);   // one row per step
  route(db, "PUT", "/api/integration_step/i1-release", { integration_id: "i1", step: "release", state: "done", done_on: "2026-12-03" });   // updates the same row, summary untouched
  const rel = route(db, "GET", "/api/all").integration_step.filter((s) => s.id === "i1-release");
  assert.deepEqual([rel.length, rel[0].state, rel[0].done_on], [1, "done", "2026-12-03"]);
  route(db, "DELETE", "/api/integration/i1");
  all = route(db, "GET", "/api/all");
  assert.equal(all.integration_step.length, 0);
  db.close();
});

test("sync order and routes", () => {
  assert.ok(SYNC_TABLES.indexOf("tenant_map") < SYNC_TABLES.indexOf("integration") && SYNC_TABLES.indexOf("integration") < SYNC_TABLES.indexOf("integration_step"));
  assert.deepEqual(parseRoute("#/i/abc"), { name: "integration", id: "abc", tab: "procedure", section: "integrations" });
  assert.equal(parseRoute("#/i/abc/profile").tab, "profile");
  assert.equal(subTab({ name: "integration" }, { kind: "vendor" }), "vendors");
  assert.equal(subTab({ name: "integration" }, { kind: "client" }), "clients");
});
