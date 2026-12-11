import { test } from "node:test";
import assert from "node:assert/strict";
import { ENGINE_LIST, ENGINE_GROUPS, baseOf, defaultPort, engineOf } from "../public/js/core/dbEngines.js";
import { buildConnString, canBuild } from "../public/js/core/connString.js";
import { en } from "../public/js/i18n/en.js";
import { zh } from "../public/js/i18n/zh.js";
import { enDb } from "../public/js/i18n/en.db.js";
import { zhDb } from "../public/js/i18n/zh.db.js";

test("every engine has a unique key, a known group, a name and a group name in both languages", () => {
  assert.equal(new Set(ENGINE_LIST.map((e) => e.k)).size, ENGINE_LIST.length);
  for (const dict of [{ ...en, ...enDb }, { ...zh, ...zhDb }]) {
    for (const e of ENGINE_LIST) { assert.ok(ENGINE_GROUPS.includes(e.group), e.k); assert.ok(dict[`engine.${e.k}`], e.k); }
    for (const g of ENGINE_GROUPS) assert.ok(dict[`engineGroup.${g}`], g);
  }
});

test("a base is always one of the five buildable engines; the original five are their own base", () => {
  for (const e of ENGINE_LIST.filter((x) => x.base)) assert.ok(["postgres", "mysql", "mssql", "mongodb", "redis"].includes(e.base), e.k);
  for (const k of ["postgres", "mysql", "mssql", "mongodb", "redis"]) assert.equal(baseOf(k), k);
  assert.equal(engineOf("no-such"), undefined);
  assert.equal(baseOf("snowflake"), "");
});

test("compatible cloud / warehouse types get strings in their base's format, with their own default port", () => {
  const it = { host: "h.example.test", db_name: "d", username: "u" };
  assert.equal(defaultPort("redshift"), "5439");
  assert.equal(buildConnString({ ...it, engine: "redshift" }, { lang: "java" }).text, "jdbc:redshift://h.example.test:5439/d?user=u&password={password}");
  assert.match(buildConnString({ ...it, engine: "redshift" }, { lang: "python" }).text, /^redshift\+redshift_connector:\/\/u:\{password\}@h\.example\.test:5439\/d$/);
  assert.match(buildConnString({ ...it, engine: "aurora_pg" }, { lang: "csharp" }).text, /^Host=h\.example\.test;Port=5432;/);
  assert.match(buildConnString({ ...it, engine: "azure_sql" }, { lang: "csharp", ssl: true }).text, /^Server=h\.example\.test,1433;.*Encrypt=True/);
  assert.match(buildConnString({ ...it, engine: "documentdb" }, { lang: "node", ssl: true }).text, /^mongodb:\/\/u:\{password\}@h\.example\.test:27017\/d\?tls=true$/);
  assert.equal(canBuild({ engine: "bigquery" }), false);
});
