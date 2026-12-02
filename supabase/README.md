# supabase/

Local-only folder for this project's Supabase SQL (`migrations/*.sql`). The `.sql` files are **git-ignored on purpose** (same convention as the other
apps): database schemas are not pushed to GitHub. They live on this computer; you run them yourself in the Supabase SQL Editor.

`schema.sql` is the holistic script (all migrations merged in order, re-runnable); `migrations/` holds the individual steps. Current: `001_workdesk_cloud.sql` (ws_* tables, owner + MFA row-level security), already applied to the "side-projects" project. Steps: `docs/CLOUD-SETUP.md`.
`tests/sql.test.js` runs the migration on an in-process Postgres when the file is present, and skips (with a note) when it is not (e.g. a fresh clone).
