// Pure: the database types a DB connection can be, grouped for the form's dropdown (optgroups; the shared ui-select makes it searchable).
// `base` = the wire-compatible engine whose connection-string formats apply (core/connString.js); none = no known string format.
// `kw` = extra words the dropdown search matches (vendor, other names). The value stored in vault_item.engine is `k` (plain text, no CHECK).

export const ENGINE_GROUPS = ["relational", "cloud", "warehouse", "nosql", "other"];

export const ENGINE_LIST = [
  { k: "postgres", group: "relational", base: "postgres", port: 5432, kw: "postgresql pg" },
  { k: "mysql", group: "relational", base: "mysql", port: 3306 },
  { k: "mariadb", group: "relational", base: "mysql", port: 3306 },
  { k: "mssql", group: "relational", base: "mssql", port: 1433, kw: "sql server microsoft" },
  { k: "oracle", group: "relational", port: 1521 },
  { k: "sqlite", group: "relational" },
  { k: "aurora_pg", group: "cloud", base: "postgres", port: 5432, kw: "aws amazon rds aurora postgresql" },
  { k: "aurora_mysql", group: "cloud", base: "mysql", port: 3306, kw: "aws amazon rds aurora" },
  { k: "azure_sql", group: "cloud", base: "mssql", port: 1433, kw: "microsoft azure sql database managed instance" },
  { k: "alloydb", group: "cloud", base: "postgres", port: 5432, kw: "google gcp cloud sql postgresql" },
  { k: "cockroach", group: "cloud", base: "postgres", port: 26257, kw: "cockroachdb" },
  { k: "redshift", group: "warehouse", base: "postgres", port: 5439, kw: "aws amazon" },
  { k: "snowflake", group: "warehouse", port: 443 },
  { k: "bigquery", group: "warehouse", kw: "google gcp" },
  { k: "databricks", group: "warehouse", port: 443, kw: "spark lakehouse" },
  { k: "synapse", group: "warehouse", base: "mssql", port: 1433, kw: "azure microsoft fabric" },
  { k: "clickhouse", group: "warehouse", port: 8443 },
  { k: "mongodb", group: "nosql", base: "mongodb", port: 27017, kw: "atlas" },
  { k: "documentdb", group: "nosql", base: "mongodb", port: 27017, kw: "aws amazon mongodb" },
  { k: "cosmosdb", group: "nosql", port: 443, kw: "azure microsoft" },
  { k: "dynamodb", group: "nosql", kw: "aws amazon" },
  { k: "cassandra", group: "nosql", port: 9042, kw: "keyspaces scylla" },
  { k: "redis", group: "nosql", base: "redis", port: 6379, kw: "cache" },
  { k: "elasticache", group: "nosql", base: "redis", port: 6379, kw: "aws amazon redis valkey cache" },
  { k: "elasticsearch", group: "nosql", port: 9200, kw: "opensearch" },
  { k: "other", group: "other" },
];

const BY_KEY = new Map(ENGINE_LIST.map((e) => [e.k, e]));
/** The catalogue entry of an engine key, or undefined (a key from a newer version stays as-is and shows its raw name). */
export const engineOf = (k) => BY_KEY.get(k || "");
/** The wire-compatible base engine ("" = no known connection-string format). */
export const baseOf = (k) => engineOf(k)?.base || "";
/** The engine's usual port ("" when it has none worth suggesting). */
export const defaultPort = (k) => String(engineOf(k)?.port || "");
