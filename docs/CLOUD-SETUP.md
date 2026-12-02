# Cloud setup (Supabase + GitHub Pages)

Nothing here has been run for you. The code, SQL and workflow are written and tested (RLS against a real Postgres engine in `tests/sql.test.js`),
but **you** run the SQL and decide when to publish.

## What is mirrored, and what never is

| In the cloud (ws_ tables) | Never in the cloud |
|---|---|
| clients/vendors/internal parties, contacts, environments | personal test accounts and DB connections (`vault_item`) |
| credentials, **only as ciphertext** (encrypted in your browser) | production credentials: keep them in the local-only Accounts & DBs page |
| quick links, development trace, report link, Jira base | your vault passphrase (never stored anywhere) |

Access = your user **and** a login that passed MFA (`aal2`) **and** row-level security. Without all three the tables return nothing.

## Steps

1. **Run the migration.** Supabase → SQL Editor → paste `homeworks/baby-log/supabase/migrations/031_sideworks_workdesk.sql` → Run. Safe to re-run.
   Until step 3, nobody (including you) can read these tables. That is intentional.
2. **MFA.** Authentication settings: make sure TOTP multi-factor is enabled (normally on by default).
3. **Make yourself the owner.** Authentication → Users: use (or add, with a password) the account for Workdesk and copy its **User UID**
   (a UUID, not a secret). In the SQL Editor run, with your UUID:
   `insert into public.ws_owner (user_id) values ('<your-uuid>') on conflict do nothing;`
   A dedicated account is cleaner than the one the family apps use. Do **not** turn off sign-ups: that setting is project-wide and affects the family apps.
4. **First sign-in (on this computer).** `npm start` → open `http://localhost:4780/#/cloud` → sign in → scan the QR code with an authenticator app → enter the code → **Sync now**.
   If you already have a vault here, its salt/check value is uploaded, so the same passphrase works on your phone. If the cloud and this computer ever hold *different* vaults, sync refuses and changes nothing.
5. **Publish the web app (optional, for your phone).** Push this repo to GitHub, Settings → Pages → Source: **GitHub Actions**.
   The workflow publishes only `public/` (no data). The free GitHub plan needs a public repository for Pages: that exposes the code and the public project URL/anon key, not your data.
   Open the Pages address on your phone, sign in, complete MFA, and enter your vault passphrase when you reveal a secret.

## Day to day
- Edit on the computer or the phone, then press **Sync now** on the computer: newest change wins per row, deletions are carried over.
- Phone edits go straight to the cloud; the computer picks them up at the next sync.

## Limits to know
- **Lost vault passphrase = lost secrets.** There is no recovery key yet.
- Sync is manual (a button), not automatic.
- The web version only shows what has been synced; personal accounts / DB connections only exist on the computer.
- Rotate the DB password and `sb_secret` key in `homeworks/supabase.config.md` if that file was ever synced or shared. Workdesk never uses them.
