// Consistent snapshot of the SQLite file into data/backups/workdesk-YYYY-MM-DD-HHMM.db (secrets inside are ciphertext).
import { DatabaseSync } from "node:sqlite";
import { mkdirSync, existsSync } from "node:fs";
import { join } from "node:path";

const src = join(import.meta.dirname, "..", "data", "workdesk.db");
if (!existsSync(src)) { console.error("No database yet: start the app once first."); process.exit(1); }
const dir = join(import.meta.dirname, "..", "data", "backups");
mkdirSync(dir, { recursive: true });
const stamp = new Date().toISOString().slice(0, 16).replace(/[-:]/g, "").replace("T", "-");
const dest = join(dir, `workdesk-${stamp}.db`);
const db = new DatabaseSync(src);
db.exec(`VACUUM INTO '${dest.replace(/'/g, "''")}'`);
db.close();
console.log(`Backup written: ${dest}`);
