import { test } from "node:test";
import assert from "node:assert/strict";
import { buildConnString, canBuild, LANGS, PW_PLACEHOLDER } from "../public/js/core/connString.js";

const pg = { engine: "postgres", host: "db.example.test", port: "5432", db_name: "orders", username: "app" };

test("every buildable engine x language gives text and a driver name", () => {
  for (const engine of ["postgres", "mysql", "mssql", "mongodb", "redis"]) {
    for (const lang of LANGS) {
      const r = buildConnString({ ...pg, engine, port: "" }, { lang, ssl: true, timeout: 15 });
      assert.ok(r.text && r.lib, `${engine}/${lang}`);
      assert.ok(Array.isArray(r.skipped));
    }
  }
});

test("other engine and unknown language give null", () => {
  assert.equal(canBuild({ engine: "other" }), false);
  assert.equal(buildConnString({ ...pg, engine: "other" }, { lang: "csharp" }), null);
  assert.equal(buildConnString(pg, { lang: "cobol" }), null);
});

test("C# Npgsql with SSL and timeout; placeholder password by default", () => {
  const r = buildConnString(pg, { lang: "csharp", ssl: true, timeout: 15 });
  assert.equal(r.text, `Host=db.example.test;Port=5432;Database=orders;Username=app;Password=${PW_PLACEHOLDER};SSL Mode=Require;Timeout=15`);
});

test("Python SQLAlchemy URL percent-encodes a real password, keeps the placeholder readable", () => {
  const real = buildConnString(pg, { lang: "python" }, "p@ss:w/rd");
  assert.equal(real.text, "postgresql+psycopg://app:p%40ss%3Aw%2Frd@db.example.test:5432/orders");
  assert.match(buildConnString(pg, { lang: "python" }).text, /app:\{password\}@/);
});

test("ADO.NET quotes values with ; and SQL Server uses host,port", () => {
  const r = buildConnString({ ...pg, engine: "mssql", port: "" }, { lang: "csharp", ssl: false }, 'a;b"c');
  assert.equal(r.text, 'Server=db.example.test,1433;Database=orders;User Id=app;Password="a;b""c";Encrypt=False');
});

test("Go libpq DSN quotes spaces and turns SSL off explicitly", () => {
  const r = buildConnString(pg, { lang: "go", ssl: false }, "two words");
  assert.equal(r.text, "host=db.example.test port=5432 user=app password='two words' dbname=orders sslmode=disable");
});

test("defaults: missing host -> localhost, missing port -> engine port; options a driver cannot take are reported", () => {
  const r = buildConnString({ engine: "redis" }, { lang: "node", ssl: true, timeout: 5 });
  assert.equal(r.text, `rediss://:${PW_PLACEHOLDER}@localhost:6379`);
  assert.deepEqual(r.skipped, ["timeout"]);
  assert.deepEqual(buildConnString({ ...pg, engine: "mysql" }, { lang: "python", ssl: true }).skipped, ["ssl"]);
});

test("Java JDBC SQL Server braces a value with ;", () => {
  const r = buildConnString({ ...pg, engine: "mssql", port: "1444" }, { lang: "java", ssl: true, timeout: 30 }, "x;y");
  assert.equal(r.text, "jdbc:sqlserver://db.example.test:1444;databaseName=orders;user=app;password={x;y};encrypt=true;loginTimeout=30");
});
