// Connection strings for a saved DB connection, per programming language and driver. Pure functions (no DOM), tested in tests/connstring.test.js.
// The password is never part of the record: the caller passes the decrypted one, or null for a placeholder the user fills in.

import { baseOf, defaultPort } from "./dbEngines.js";

export const LANGS = ["csharp", "python", "node", "java", "go"];
export const TIMEOUTS = [0, 5, 15, 30, 60];
export const PW_PLACEHOLDER = "{password}";
/** Engines we can build strings for: those with a wire-compatible base (Aurora, Redshift, Azure SQL…); Snowflake, BigQuery, "other"… have none. */
export const canBuild = (item) => !!baseOf(item?.engine);

// ---- escaping per syntax ----
const uriPart = (v) => encodeURIComponent(v);
/** ADO.NET style (Key=Value;): quote a value holding ; = or quotes, or edge spaces. */
const ado = (v) => (/[;="']|^\s|\s$/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);
/** libpq keyword DSN (key=value key=value): quote empty values and ones with spaces, quotes or backslashes. */
const kw = (v) => (v === "" || /[\s'\\]/.test(v) ? `'${v.replace(/[\\']/g, "\\$&")}'` : v);
/** JDBC SQL Server (key=value;): braces around a value with ; or braces. */
const brace = (v) => (/[;{}]/.test(v) ? `{${v.replace(/}/g, "}}")}}` : v);

const pairs = (list, sep, join, esc) => list.filter(([, v]) => v !== "" && v != null).map(([k, v]) => `${k}${sep}${esc(String(v))}`).join(join);
const query = (list) => { const s = list.filter(([, v]) => v !== "" && v != null).map(([k, v]) => `${k}=${v}`).join("&"); return s ? `?${s}` : ""; };

/** The record + options flattened: host, port, db, user, pw (already escaped by the caller of userinfo). */
function parts(item, password) {
  return {
    engine: item.engine, h: item.host || "localhost", p: String(item.port || defaultPort(item.engine)), d: item.db_name || "", u: item.username || "",
    pw: password ?? PW_PLACEHOLDER, real: password != null,
  };
}
/** user:password@ for URIs; the placeholder stays readable (not percent-encoded). */
const userinfo = (x) => {
  if (!x.u) return "";
  const pw = x.real ? uriPart(x.pw) : x.pw;
  return `${uriPart(x.u)}:${pw}@`;
};

// ---- builders: (x, o) -> { text, lib, skipped? } ; o = { ssl, timeout } ----
const postgres = {
  csharp: (x, o) => ({ lib: "Npgsql", text: pairs([["Host", x.h], ["Port", x.p], ["Database", x.d], ["Username", x.u], ["Password", x.pw], ["SSL Mode", o.ssl ? "Require" : ""], ["Timeout", o.timeout || ""]], "=", ";", ado) }),
  python: (x, o) => ({ lib: x.engine === "redshift" ? "SQLAlchemy + sqlalchemy-redshift" : "SQLAlchemy + psycopg", text: `${x.engine === "redshift" ? "redshift+redshift_connector" : "postgresql+psycopg"}://${userinfo(x)}${x.h}:${x.p}/${x.d}${query([["sslmode", o.ssl ? "require" : ""], ["connect_timeout", o.timeout || ""]])}` }),
  node: (x, o) => ({ lib: "pg (node-postgres)", skipped: o.timeout ? ["timeout"] : [], text: `postgresql://${userinfo(x)}${x.h}:${x.p}/${x.d}${query([["sslmode", o.ssl ? "require" : ""]])}` }),
  java: (x, o) => ({ lib: x.engine === "redshift" ? "JDBC (Amazon Redshift driver)" : "JDBC (pgjdbc)", text: `jdbc:${x.engine === "redshift" ? "redshift" : "postgresql"}://${x.h}:${x.p}/${x.d}${query([["user", x.u && uriPart(x.u)], ["password", x.u && (x.real ? uriPart(x.pw) : x.pw)], ["sslmode", o.ssl ? "require" : ""], ["connectTimeout", o.timeout || ""]])}` }),
  go: (x, o) => ({ lib: "pgx / lib/pq", text: pairs([["host", x.h], ["port", x.p], ["user", x.u], ["password", x.u ? x.pw : ""], ["dbname", x.d], ["sslmode", o.ssl ? "require" : "disable"], ["connect_timeout", o.timeout || ""]], "=", " ", kw) }),
};

const mysql = {
  csharp: (x, o) => ({ lib: "MySqlConnector", text: pairs([["Server", x.h], ["Port", x.p], ["Database", x.d], ["User ID", x.u], ["Password", x.pw], ["SslMode", o.ssl ? "Required" : ""], ["Connection Timeout", o.timeout || ""]], "=", ";", ado) }),
  python: (x, o) => ({ lib: "SQLAlchemy + PyMySQL", skipped: o.ssl ? ["ssl"] : [], text: `mysql+pymysql://${userinfo(x)}${x.h}:${x.p}/${x.d}${query([["charset", "utf8mb4"], ["connect_timeout", o.timeout || ""]])}` }),
  node: (x, o) => ({ lib: "mysql2", skipped: o.ssl ? ["ssl"] : [], text: `mysql://${userinfo(x)}${x.h}:${x.p}/${x.d}${query([["connectTimeout", o.timeout ? o.timeout * 1000 : ""]])}` }),
  java: (x, o) => ({ lib: "JDBC (Connector/J)", text: `jdbc:mysql://${x.h}:${x.p}/${x.d}${query([["user", x.u && uriPart(x.u)], ["password", x.u && (x.real ? uriPart(x.pw) : x.pw)], ["sslMode", o.ssl ? "REQUIRED" : ""], ["connectTimeout", o.timeout ? o.timeout * 1000 : ""]])}` }),
  go: (x, o) => ({ lib: "go-sql-driver/mysql", text: `${x.u ? `${x.u}:${x.pw}@` : ""}tcp(${x.h}:${x.p})/${x.d}${query([["tls", o.ssl ? "true" : ""], ["timeout", o.timeout ? `${o.timeout}s` : ""], ["parseTime", "true"]])}` }),
};

const mssqlAdo = (x, o) => pairs([["Server", `${x.h},${x.p}`], ["Database", x.d], ["User Id", x.u], ["Password", x.pw], ["Encrypt", o.ssl ? "True" : "False"], ["Connect Timeout", o.timeout || ""]], "=", ";", ado);
const mssql = {
  csharp: (x, o) => ({ lib: "Microsoft.Data.SqlClient", text: mssqlAdo(x, o) }),
  python: (x, o) => ({ lib: "SQLAlchemy + pyodbc (ODBC Driver 18)", skipped: o.timeout ? ["timeout"] : [], text: `mssql+pyodbc://${userinfo(x)}${x.h}:${x.p}/${x.d}${query([["driver", "ODBC+Driver+18+for+SQL+Server"], ["Encrypt", o.ssl ? "yes" : "no"]])}` }),
  node: (x, o) => ({ lib: "mssql (tedious)", text: mssqlAdo(x, o).replace("Connect Timeout", "Connection Timeout") }),
  java: (x, o) => ({ lib: "JDBC (mssql-jdbc)", text: `jdbc:sqlserver://${x.h}:${x.p};${pairs([["databaseName", x.d], ["user", x.u], ["password", x.u ? x.pw : ""], ["encrypt", o.ssl ? "true" : "false"], ["loginTimeout", o.timeout || ""]], "=", ";", brace)}` }),
  go: (x, o) => ({ lib: "go-mssqldb", text: `sqlserver://${userinfo(x)}${x.h}:${x.p}${query([["database", x.d && uriPart(x.d)], ["encrypt", o.ssl ? "true" : "disable"], ["dial+timeout", o.timeout || ""]])}` }),
};

const mongoUri = (x, o) => `mongodb://${userinfo(x)}${x.h}:${x.p}/${x.d}${query([["tls", o.ssl ? "true" : ""], ["connectTimeoutMS", o.timeout ? o.timeout * 1000 : ""]])}`;
const MONGO_LIB = { csharp: "MongoDB.Driver", python: "pymongo", node: "mongodb", java: "MongoDB Java Driver", go: "mongo-go-driver" };

const redisUri = (x, o, timeoutKey) => {
  const db = /^\d+$/.test(x.d) ? `/${x.d}` : "";
  const auth = x.u || x.real || x.pw ? `${x.u ? uriPart(x.u) : ""}:${x.real ? uriPart(x.pw) : x.pw}@` : "";
  return `${o.ssl ? "rediss" : "redis"}://${auth}${x.h}:${x.p}${db}${timeoutKey ? query([[timeoutKey[0], o.timeout ? timeoutKey[1](o.timeout) : ""]]) : ""}`;
};
const redis = {
  csharp: (x, o) => ({ lib: "StackExchange.Redis", text: [`${x.h}:${x.p}`, ...[["user", x.u], ["password", x.pw], ["ssl", o.ssl ? "True" : ""], ["connectTimeout", o.timeout ? o.timeout * 1000 : ""], ["defaultDatabase", /^\d+$/.test(x.d) ? x.d : ""]].filter(([, v]) => v).map(([k, v]) => `${k}=${v}`)].join(",") }),
  python: (x, o) => ({ lib: "redis-py", text: redisUri(x, o, ["socket_connect_timeout", (s) => s]) }),
  node: (x, o) => ({ lib: "node-redis / ioredis", skipped: o.timeout ? ["timeout"] : [], text: redisUri(x, o) }),
  java: (x, o) => ({ lib: "Lettuce", text: redisUri(x, o, ["timeout", (s) => `${s}s`]) }),
  go: (x, o) => ({ lib: "go-redis", text: redisUri(x, o, ["dial_timeout", (s) => `${s}s`]) }),
};

const BUILDERS = { postgres, mysql, mssql, redis };

/**
 * buildConnString(item, { lang, ssl, timeout }, password) -> { text, lib, skipped } or null when the engine has no known format.
 * skipped lists options ("ssl" / "timeout") this driver cannot take in the string itself (set them in code).
 */
export function buildConnString(item, { lang = "csharp", ssl = false, timeout = 0 } = {}, password = null) {
  if (!canBuild(item) || !LANGS.includes(lang)) return null;
  const x = parts(item, password), o = { ssl: !!ssl, timeout: Number(timeout) || 0 }, base = baseOf(item.engine);
  const out = base === "mongodb" ? { lib: MONGO_LIB[lang], text: mongoUri(x, o) } : BUILDERS[base][lang](x, o);
  return { skipped: [], ...out };
}
