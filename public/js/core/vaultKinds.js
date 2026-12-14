// Pure: the kinds of my own vault entries (vault_item.kind) and the secrets each form offers. The keys must equal server/schema.js VAULT_KINDS (a test checks it).
// account = old website logins (being moved to the portals), db = database connections, host = a machine or system without a web address.
export const VAULT_SECRETS = {
  account: ["password", "token", "other"],
  db: ["password", "other"],
  host: ["password", "private_key", "passphrase", "other"],
};
