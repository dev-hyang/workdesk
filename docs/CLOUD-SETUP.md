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

1. **Run the migration.** Supabase → SQL Editor → paste `supabase/migrations/001_workdesk_cloud.sql` (in this project, git-ignored: it is never pushed) → Run. Safe to re-run.
   Until step 3, nobody (including you) can read these tables. That is intentional.
2. **MFA.** Authentication settings: make sure TOTP multi-factor is enabled (normally on by default).
3. **Make yourself the owner.** Authentication → Users: use (or add, with a password) the account for Workdesk and copy its **User UID**
   (a UUID, not a secret). In the SQL Editor run, with your UUID:
   `insert into public.ws_owner (user_id) values ('<your-uuid>') on conflict do nothing;`
   A dedicated account is cleaner than the one the family apps use. Do **not** turn off sign-ups: that setting is project-wide and affects the family apps.
4. **Local connection.** Create the git-ignored `public/js/cloud/config.js` with your project URL and the **anon/publishable** key:
   `SUPABASE_URL=https://<project>.supabase.co SUPABASE_ANON_KEY=<anon-key> node scripts/write-cloud-config.mjs`
   (it refuses a service_role / secret key). Neither the URL nor the key is committed.
5. **First sign-in (on this computer).** `npm start` → open `http://localhost:4780/#/cloud` → sign in → scan the QR code with an authenticator app → enter the code → **Sync now**.
   If you already have a vault here, its salt/check value is uploaded, so the same passphrase works on your phone. If the cloud and this computer ever hold *different* vaults, sync refuses and changes nothing.
6. **Publish the web app (optional, for your phone).** Settings → Pages → Source: **GitHub Actions**. Add the repository **variable** `SUPABASE_URL` and the repository **secret** `SUPABASE_ANON_KEY`
   (Settings → Secrets and variables → Actions). Then run the workflow manually (Actions → Deploy to GitHub Pages → Run workflow); it never runs by itself.
   The workflow writes the connection at deploy time and publishes only `public/` (no data). The free GitHub plan needs a public repository for Pages: that exposes the code only: the connection and the SQL are not in the repository.
   Open the Pages address on your phone, sign in, complete MFA, and enter your vault passphrase when you reveal a secret.

## Day to day
- Edit on the computer or the phone, then press **Sync now** on the computer: newest change wins per row, deletions are carried over.
- Phone edits go straight to the cloud; the computer picks them up at the next sync.

## Limits to know
- **Lost vault passphrase = lost secrets.** There is no recovery key yet.
- Sync is manual (a button), not automatic.
- The web version only shows what has been synced; personal accounts / DB connections only exist on the computer.
- Rotate the DB password and `sb_secret` key in `homeworks/supabase.config.md` if that file was ever synced or shared. Workdesk never uses them.
