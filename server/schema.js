// SQLite schema + the per-table column whitelist used by the API.
// Secrets are never plain columns: `credential.secret_enc` holds browser-side AES-GCM ciphertext only.

/** When a portal / DB connection / credential stops working: the date, how often it is renewed (days: "Renewed" moves the date on by this much)
 *  and how early to warn (days; null = the employer's default, see workspace.remind_days). Plain metadata, never a secret. */
const EXPIRY = ["expires_on", "rotate_days", "remind_days", "remind_off"];
export const EXPIRY_ADD = {
  expires_on: "TEXT",
  rotate_days: "INTEGER CHECK (rotate_days IS NULL OR rotate_days BETWEEN 1 AND 3650)",
  remind_days: "INTEGER CHECK (remind_days IS NULL OR remind_days BETWEEN 0 AND 365)",
  remind_off: "TEXT",   // the expiry date the user chose to ignore on Today (reminders stay quiet while expires_on equals it; a new date reminds again)
};
const EXPIRY_DDL = Object.entries(EXPIRY_ADD).map(([c, d]) => `${c} ${d}`).join(", ");

export const TABLES = {
  workspace: ["name", "status", "features", "sort", "plan_url", "jira_base", "remind_days"],
  party: ["workspace_id", "kind", "name", "short_name", "code", "external_id", "onboarding_date", "live_date", "status", "stage", "platform_type", "direct_map", "integration_types", "notes"],
  contact: ["party_id", "map_id", "side", "role", "full_name", "email", "phone", "address", "notes"],
  environment: ["party_id", "map_id", "env", "login_url", "api_url", "notes"],
  link_group: ["workspace_id", "name_zh", "name_en", "parent_id", "enabled", "sort"],
  quick_link: ["workspace_id", "group_id", "group_name", "title", "url", "note", "username", "secret_enc", "login_method", "login_idp", "mfa", "mfa_note", "tags", "sort", "env", "family", ...EXPIRY, "archived_on"],
  trace: ["party_id", "jira_key", "title", "service", "repo_url", "owner", "developer", "doc_url", "status", "notes"],
  vault_item: ["workspace_id", "kind", "label", "env", "tenant", "url", "username", "engine", "host", "port", "db_name", "secret_enc", "notes", ...EXPIRY, "family"],
  enum_option: ["workspace_id", "domain", "base", "name_zh", "name_en", "enabled", "sort"],
  tenant_map: ["party_id", "src_name", "src_id", "contact_name", "contact_email", "contact_phone", "lessen_name", "lessen_code", "lessen_id", "tenant_type", "stage_id", "notes"],
  integration: ["party_id", "map_id", "name", "established", "history_note", "notes"],
  integration_step: ["integration_id", "step", "state", "started_on", "done_on", "summary"],
  integration_item: ["integration_id", "step", "kind", "title", "url", "body", "role", "email", "phone", "link_type", "happened_on"],
  credential: ["party_id", "environment_id", "map_id", "kind", "label", "username", "client_id", "secret_enc", "login_idp", "mfa", "mfa_note", "expires_on", "last_verified", "notes", "rotate_days", "remind_days", "remind_off"],
};

/** Tables that must NEVER be synced to a cloud copy (none today: personal accounts / DB connections sync as ciphertext since 019). The mechanism stays for any future table. */
export const LOCAL_ONLY_TABLES = [];

/** Tables mirrored to the cloud, parents before children (apply order). Never includes LOCAL_ONLY_TABLES. */
export const SYNC_TABLES = ["workspace", "vault_item", "party", "link_group", "quick_link", "trace", "enum_option", "tenant_map", "environment", "credential", "contact", "integration", "integration_step", "integration_item"];
/** Settings rows (meta) that are synced. The vault entry is write-once: see public/js/cloud/plan.js. */
export const SYNC_META_KEYS = ["vault", "plan_url", "jira_base", "vault_hint"];

/** usage.ref_type is validated in api.js (not a CHECK) so new kinds need no table rebuild. */
export const USAGE_COLS = "ref_type TEXT NOT NULL, ref_id TEXT NOT NULL, count INTEGER NOT NULL DEFAULT 0, last_at TEXT NOT NULL, PRIMARY KEY (ref_type, ref_id)";

/** Columns stored as JSON text but exposed as arrays. */
export const JSON_COLS = { party: ["integration_types"], quick_link: ["tags", "mfa"], credential: ["mfa"], workspace: ["features"] };

/** One environment of a platform (map_id null: its shared links) or of one tenant mapping (its own links). Unique per scope + type (index in migrateEnvironments). */
export const envDdl = (name) => `CREATE TABLE IF NOT EXISTS ${name} (
  id TEXT PRIMARY KEY,
  party_id TEXT NOT NULL REFERENCES party(id) ON DELETE CASCADE,
  map_id TEXT REFERENCES tenant_map(id) ON DELETE CASCADE,
  env TEXT NOT NULL CHECK (env IN ('dev','sandbox','live')),
  login_url TEXT, api_url TEXT, notes TEXT,
  ${STAMPS}
)`;

/** A portal's environment (dev / sandbox / live = Dev / Stage / Prod) and the tool it belongs to: portals with the same family show as one card. */
export const LINK_ENV_COLS = "env TEXT CHECK (env IS NULL OR env IN ('dev','sandbox','live')), family TEXT";

const STAMPS = `created_at TEXT NOT NULL DEFAULT (datetime('now')), updated_at TEXT NOT NULL DEFAULT (datetime('now'))`;

/** Credential kinds: web logins (basic / sso), API secrets (oauth / apikey / token / webhook), files and servers (sftp / cert). Shared list with public/js/core/credModel.js (a test checks it). */
export const CRED_KINDS_SQL = ["basic", "oauth", "apikey", "token", "sso", "sftp", "webhook", "cert"].map((k) => `'${k}'`).join(",");
export const LOGIN_METHODS_SQL = ["password", "social", "sso", "email", "passkey", "token", "none"].map((k) => `'${k}'`).join(",");

export const credDdl = (name) => `CREATE TABLE IF NOT EXISTS ${name} (
  id TEXT PRIMARY KEY,
  party_id TEXT NOT NULL REFERENCES party(id) ON DELETE CASCADE,
  environment_id TEXT REFERENCES environment(id) ON DELETE SET NULL,
  map_id TEXT REFERENCES tenant_map(id) ON DELETE CASCADE,   -- null = the whole platform; set = one tenant mapping
  kind TEXT NOT NULL CHECK (kind IN (${CRED_KINDS_SQL})),
  label TEXT NOT NULL,
  username TEXT, client_id TEXT,
  secret_enc TEXT,
  login_idp TEXT, mfa TEXT NOT NULL DEFAULT '[]', mfa_note TEXT,   -- sign-in provider (sso kind) and extra verification kinds in use (never a secret)
  expires_on TEXT, last_verified TEXT, notes TEXT,
  rotate_days ${EXPIRY_ADD.rotate_days}, remind_days ${EXPIRY_ADD.remind_days}, remind_off ${EXPIRY_ADD.remind_off},
  ${STAMPS}
)`;

/** vault_item kinds: account (old website logins, being moved to the portals), db (database connections),
 *  host (a machine or system without a web address: this laptop, a jump server, VPN, Wi-Fi). Shared list with public/js/ui/itemForms.js (a test checks it). */
export const VAULT_KINDS = ["account", "db", "host"];
export const VAULT_KINDS_SQL = VAULT_KINDS.map((k) => `'${k}'`).join(",");

/** Personal entries of "My vault". Plain columns are searchable metadata; passwords / tokens / connection strings / keys live only in secret_enc (ciphertext). */
export const vaultDdl = (name) => `CREATE TABLE IF NOT EXISTS ${name} (
  id TEXT PRIMARY KEY,
  workspace_id TEXT REFERENCES workspace(id),
  kind TEXT NOT NULL CHECK (kind IN (${VAULT_KINDS_SQL})),
  label TEXT NOT NULL,
  env TEXT CHECK (env IS NULL OR env IN ('dev','sandbox','live')),
  tenant TEXT, url TEXT, username TEXT,
  engine TEXT, host TEXT, port TEXT, db_name TEXT,
  secret_enc TEXT, notes TEXT,
  ${EXPIRY_DDL},
  family TEXT,   -- the project its environments share (one card with Dev / Stage / Prod)
  ${STAMPS}
)`;

export const SCHEMA = `
CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY, value TEXT NOT NULL);

-- Employers. Everything top-level (clients / vendors, link groups and links, status names, personal accounts) belongs to one; ended = a past employer, kept for reference.
-- features = which modules this employer uses (links, vault, integrations).
CREATE TABLE IF NOT EXISTS workspace (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','ended')),
  features TEXT NOT NULL DEFAULT '["links","vault","integrations"]',
  sort INTEGER NOT NULL DEFAULT 0,
  plan_url TEXT, jira_base TEXT,   -- this employer's report link (Today) and Jira base URL
  remind_days ${EXPIRY_ADD.remind_days},   -- how many days ahead expiry dates are flagged (null = 30)
  ${STAMPS}
);

CREATE TABLE IF NOT EXISTS party (
  id TEXT PRIMARY KEY,
  workspace_id TEXT REFERENCES workspace(id),
  kind TEXT NOT NULL CHECK (kind IN ('client','vendor','internal')),
  name TEXT NOT NULL,
  short_name TEXT, code TEXT, external_id TEXT,
  onboarding_date TEXT, live_date TEXT,
  status TEXT NOT NULL DEFAULT 'activated' CHECK (status IN ('activated','deactivated','suspended')),
  stage TEXT NOT NULL DEFAULT 'initiated' CHECK (stage IN ('initiated','building','released','live')),
  platform_type TEXT CHECK (platform_type IS NULL OR platform_type IN ('single','multi')),
  direct_map INTEGER CHECK (direct_map IS NULL OR direct_map IN (0,1)),   -- platform maps straight to ONE Lessen client / vendor (1) or to several (0)
  integration_types TEXT NOT NULL DEFAULT '[]',
  notes TEXT,
  ${STAMPS}
);

CREATE TABLE IF NOT EXISTS contact (
  id TEXT PRIMARY KEY,
  party_id TEXT NOT NULL REFERENCES party(id) ON DELETE CASCADE,
  side TEXT NOT NULL CHECK (side IN ('party','lessen')),
  role TEXT, full_name TEXT NOT NULL, email TEXT, phone TEXT, address TEXT, notes TEXT,
  map_id TEXT REFERENCES tenant_map(id) ON DELETE CASCADE,   -- set = a contact of one tenant mapping (source side or Lessen owner), not of the whole party
  ${STAMPS}
);

${envDdl("environment")};

${credDdl("credential")};

-- Quick-link groups: never deleted, only disabled (a disabled group is hidden from the link form but still filterable while links use it).
CREATE TABLE IF NOT EXISTS link_group (
  id TEXT PRIMARY KEY,
  workspace_id TEXT REFERENCES workspace(id),
  name_zh TEXT NOT NULL, name_en TEXT NOT NULL,
  parent_id TEXT,   -- a top-level group's id when this is a sub-group (one level only; no FK so sync order does not matter)
  enabled INTEGER NOT NULL DEFAULT 1 CHECK (enabled IN (0,1)), sort INTEGER NOT NULL DEFAULT 0,
  ${STAMPS}
);

CREATE TABLE IF NOT EXISTS quick_link (
  id TEXT PRIMARY KEY,
  workspace_id TEXT REFERENCES workspace(id),
  group_id TEXT REFERENCES link_group(id) ON DELETE SET NULL,
  group_name TEXT, title TEXT NOT NULL, url TEXT NOT NULL, note TEXT,
  username TEXT, secret_enc TEXT,   -- optional saved login: every secret exists only as browser-side ciphertext
  login_method TEXT CHECK (login_method IS NULL OR login_method IN (${LOGIN_METHODS_SQL})), login_idp TEXT,   -- how you sign in (null = legacy: username + password) and with which provider
  mfa TEXT NOT NULL DEFAULT '[]', mfa_note TEXT,   -- extra verification kinds in use + which app / email / key (never a secret)
  tags TEXT NOT NULL DEFAULT '[]', sort INTEGER NOT NULL DEFAULT 0,
  ${LINK_ENV_COLS},
  ${EXPIRY_DDL},
  archived_on TEXT,   -- retired (expired for good / vendor no longer used): hidden from lists, reminders and Today; null = in use
  ${STAMPS}
);

-- Editable status names (zh + en). domain 'stage' = the platform / party integration stage (the 4 fixed stages can be renamed);
-- domain 'tenant_stage' = the status of one tenant mapping (custom ones can be added). "base" is the fixed stage a name stands for (colour, stats).
-- Never deleted, only disabled (like link groups). Names may repeat on purpose: rows are told apart by id.
CREATE TABLE IF NOT EXISTS enum_option (
  id TEXT PRIMARY KEY,
  workspace_id TEXT REFERENCES workspace(id),
  domain TEXT NOT NULL CHECK (domain IN ('stage','tenant_stage')),
  base TEXT NOT NULL CHECK (base IN ('initiated','building','released','live')),
  name_zh TEXT NOT NULL, name_en TEXT NOT NULL,
  enabled INTEGER NOT NULL DEFAULT 1 CHECK (enabled IN (0,1)), sort INTEGER NOT NULL DEFAULT 0,
  ${STAMPS}
);

-- One tenant of a platform party mapped to a Lessen client / vendor: the source (3rd-party) side, the Lessen side and its own status.
CREATE TABLE IF NOT EXISTS tenant_map (
  id TEXT PRIMARY KEY,
  party_id TEXT NOT NULL REFERENCES party(id) ON DELETE CASCADE,
  src_name TEXT, src_id TEXT, contact_name TEXT, contact_email TEXT, contact_phone TEXT,
  lessen_name TEXT, lessen_code TEXT, lessen_id TEXT,
  tenant_type TEXT CHECK (tenant_type IS NULL OR tenant_type IN ('residential','commercial')),
  stage_id TEXT REFERENCES enum_option(id) ON DELETE SET NULL,
  notes TEXT,
  ${STAMPS}
);

-- One integration = one run through the lifecycle: a platform's own, one tenant's (map_id), or a plain client / vendor's.
-- established = it was already past the first step when it was entered here (earlier steps are marked "prior").
CREATE TABLE IF NOT EXISTS integration (
  id TEXT PRIMARY KEY,
  party_id TEXT NOT NULL REFERENCES party(id) ON DELETE CASCADE,
  map_id TEXT REFERENCES tenant_map(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  established INTEGER NOT NULL DEFAULT 0 CHECK (established IN (0,1)),
  history_note TEXT, notes TEXT,
  ${STAMPS}
);

-- The fixed lifecycle template (same for clients and vendors): one row per step of an integration, ids are "<integration id>-<step>".
CREATE TABLE IF NOT EXISTS integration_step (
  id TEXT PRIMARY KEY,
  integration_id TEXT NOT NULL REFERENCES integration(id) ON DELETE CASCADE,
  step TEXT NOT NULL CHECK (step IN ('discovery','requirements','design','build','test','release','go_live','support')),
  state TEXT NOT NULL DEFAULT 'todo' CHECK (state IN ('todo','doing','done','skipped','prior')),
  started_on TEXT, done_on TEXT, summary TEXT,
  ${STAMPS},
  UNIQUE (integration_id, step)
);
-- What belongs to a step: stakeholders, requirements, tech support notes, docs, meeting wrap-ups and links. step NULL = not tied to one step.
CREATE TABLE IF NOT EXISTS integration_item (
  id TEXT PRIMARY KEY,
  integration_id TEXT NOT NULL REFERENCES integration(id) ON DELETE CASCADE,
  step TEXT CHECK (step IS NULL OR step IN ('discovery','requirements','design','build','test','release','go_live','support')),
  kind TEXT NOT NULL CHECK (kind IN ('stakeholder','requirement','support','doc','meeting','link')),
  title TEXT NOT NULL, url TEXT, body TEXT,
  role TEXT, email TEXT, phone TEXT,
  link_type TEXT CHECK (link_type IS NULL OR link_type IN ('jira','confluence','api','repo','other')),
  happened_on TEXT,
  ${STAMPS}
);
CREATE INDEX IF NOT EXISTS idx_iitem_integration ON integration_item(integration_id);
CREATE INDEX IF NOT EXISTS idx_integration_party ON integration(party_id);
CREATE INDEX IF NOT EXISTS idx_istep_integration ON integration_step(integration_id);

-- Click / open counters used to rank frequently used links and clients (see public/js/core/rank.js).
CREATE TABLE IF NOT EXISTS usage (${USAGE_COLS});

${vaultDdl("vault_item")};

-- Development trace: which Jira ticket / service / repo / owner / developer / doc belongs to a client, vendor or internal system.
CREATE TABLE IF NOT EXISTS trace (
  id TEXT PRIMARY KEY,
  party_id TEXT NOT NULL REFERENCES party(id) ON DELETE CASCADE,
  jira_key TEXT, title TEXT NOT NULL, service TEXT, repo_url TEXT, owner TEXT, developer TEXT, doc_url TEXT,
  status TEXT NOT NULL DEFAULT 'planned' CHECK (status IN ('planned','in_progress','done')),
  notes TEXT,
  ${STAMPS}
);

-- Deletion log ("tombstones") for syncing: tells the sync that a row was deleted rather than simply missing on the other side.
CREATE TABLE IF NOT EXISTS tombstone (
  tbl TEXT NOT NULL, id TEXT NOT NULL, deleted_at TEXT NOT NULL,
  PRIMARY KEY (tbl, id)
);

CREATE INDEX IF NOT EXISTS idx_tmap_party ON tenant_map(party_id);
CREATE INDEX IF NOT EXISTS idx_trace_party ON trace(party_id);
CREATE INDEX IF NOT EXISTS idx_contact_party ON contact(party_id);
CREATE INDEX IF NOT EXISTS idx_env_party ON environment(party_id);
CREATE INDEX IF NOT EXISTS idx_cred_party ON credential(party_id);
`;
