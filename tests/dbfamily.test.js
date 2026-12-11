import { test } from "node:test";
import assert from "node:assert/strict";
import { dbCopy, dbSiblings, foldDb } from "../public/js/core/dbFamily.js";

const prod = { id: "a", kind: "db", label: "Orders DB Prod", env: "live", engine: "postgres", host: "orders.db.example.test", port: "5432", db_name: "orders", username: "app", secret_enc: "v1.x.y", expires_on: "2027-01-01" };

test("copy keeps engine / port / database / user, drops id, host, password and expiry, takes the first free env", () => {
  const c = dbCopy(prod, [prod]);
  assert.equal(c.id, undefined); assert.equal(c.secret_enc, undefined); assert.equal(c.expires_on, undefined);
  assert.equal(c.host, "");
  assert.deepEqual([c.engine, c.port, c.db_name, c.username, c.env, c.family, c.label], ["postgres", "5432", "orders", "app", "dev", "Orders DB Prod", "Orders DB Dev"]);
});

test("copy skips environments the project already has", () => {
  const dev = { ...prod, id: "b", env: "dev", family: "Orders", label: "Orders DB Dev" };
  const c = dbCopy({ ...prod, family: "Orders" }, [{ ...prod, family: "Orders" }, dev]);
  assert.equal(c.env, "sandbox"); assert.equal(c.family, "Orders");
});

test("siblings and fold group by project, case-insensitively, Dev → Stage → Prod", () => {
  const all = [{ ...prod, family: "Orders" }, { ...prod, id: "b", env: "dev", family: " orders " }, { id: "c", kind: "db", label: "Cache" }];
  assert.deepEqual(dbSiblings(all[0], all).map((x) => x.id), ["b", "a"]);
  const cards = foldDb(all);
  assert.equal(cards.length, 2);
  assert.deepEqual(cards[0].items.map((x) => x.env), ["dev", "live"]);
  assert.equal(cards[1].kind, "one");
});
