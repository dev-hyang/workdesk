// What is mirrored to the cloud. Must match server/schema.js (a test checks it). Personal accounts / DB connections sync too: their secrets are ciphertext only.
export const SYNC_TABLES = ["workspace", "vault_item", "party", "link_group", "quick_link", "trace", "enum_option", "tenant_map", "environment", "credential", "contact", "integration", "integration_step", "integration_item"];   // parents before children
export const SYNC_META_KEYS = ["vault", "plan_url", "jira_base", "vault_hint"];
export const DB_PREFIX = "ws_";
