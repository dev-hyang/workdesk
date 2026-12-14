// Older databases: expiry columns on portals and DB connections (date, renew-every, warn-ahead), the renew / warn columns on
// credentials (which already had expires_on) and the employer's default warning window. Plain metadata only. Safe on every start.
import { EXPIRY_ADD } from "./schema.js";

const PLAN = {
  quick_link: ["expires_on", "rotate_days", "remind_days", "remind_off"],
  vault_item: ["expires_on", "rotate_days", "remind_days", "remind_off"],
  credential: ["rotate_days", "remind_days", "remind_off"],
  workspace: ["remind_days"],
};

export function migrateExpiry(db) {
  for (const [table, cols] of Object.entries(PLAN)) {
    const have = db.prepare(`PRAGMA table_info(${table})`).all().map((c) => c.name);
    for (const col of cols) if (!have.includes(col)) db.exec(`ALTER TABLE ${table} ADD COLUMN ${col} ${EXPIRY_ADD[col]}`);
  }
  const vcols = db.prepare("PRAGMA table_info(vault_item)").all().map((c) => c.name);
  if (!vcols.includes("family")) db.exec("ALTER TABLE vault_item ADD COLUMN family TEXT");   // DB connections of one project: one card per family
}
