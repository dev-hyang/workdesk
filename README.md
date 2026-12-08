# Workdesk

Personal work desk: a **Today** homepage (a link to today's report + quick links ranked by use) and a **clients/vendors** vault
(profiles, environments, credentials with client-side encryption). Local-first: Node + SQLite on 127.0.0.1, English / 中文.

## Run

```
npm start            # http://localhost:4780  (localhost only; override with PORT=…)
npm test
npm run backup       # snapshot of data/workdesk.db into data/backups/
```
Needs Node ≥ 22.5 (uses the built-in `node:sqlite`). No dependencies to install. Data lives in `data/` (git-ignored).
Use `localhost` rather than `127.0.0.1` in the browser if your Chrome policy blocks loopback IPs.

## Security model

- Secrets (passwords, API keys, client secrets, tokens) are encrypted **in the browser** (AES-GCM, key from PBKDF2 of your vault passphrase).
  The server and database only ever hold ciphertext; the server rejects plaintext in `secret_enc`. The passphrase is never stored or recoverable.
- The server binds to 127.0.0.1 and checks Host, Origin and a custom header, so other web pages cannot call it.

## Today page

- **Today's report**: one saved hyperlink (e.g. your Notion partner report) that opens in a new tab. Nothing is fetched from Notion, so there is no token to manage. Set or change it on the card.
- **Quick links**: add one by one, or **Import** a list: `Title | URL | Group | tags` per line (tag `vpn` shows a "VPN needed" badge).
- **Ranking**: every link click and every client opened counts. Score = uses, halving every 30 days (`public/js/core/rank.js`), so recent habits win. Drives "Most used", "Frequently opened" and search tie-breaks.

## Accounts & DBs

Personal test accounts (login URL, tenant, username, password/token) and DB connections (engine, host, port, database, username, password / full connection string).
Secrets are encrypted like client credentials (in the browser, ciphertext only). These records sync to the cloud like client credentials (`ws_vault_item`, migration 019).
Search is fuzzy over label, tenant, host, database, username; opening, copying or revealing an item counts toward ranking.

## Development trace

On each client, vendor or **internal** system (e.g. the admin portal) record the Jira ticket, service, repository, service owner, developer, document link and status.
Set a **Jira link base** once (e.g. `https://your-company.atlassian.net/browse/`) and bare keys like `ABC-123` become links; full URLs also work. Searching a ticket key, service or developer finds the client. Documents are stored as links, not files.

## Cloud mode (Supabase + GitHub Pages)

Optional. The same app also runs from the web: when it is not served from `localhost` it talks to Supabase instead of the local server, behind login + MFA (TOTP) + row-level security.
The **Cloud** page (local mode) signs in, enrolls the authenticator and runs **Sync now** (two-way, newest change wins, deletions carried over via tombstones).
Personal accounts / DB connections never sync. Secrets are only ever uploaded as ciphertext. The SQL (`supabase/migrations/`, `schema.sql`) is git-ignored and never pushed; `public/js/cloud/config.js` is committed and holds only the public project URL + public anon key. Setup steps, and what you run yourself: **docs/CLOUD-SETUP.md**.
`npm run build:vendor` rebuilds `public/vendor/supabase.js` (supabase-js bundled locally; no CDN at runtime).

## Layout

`server/` API, SQLite schema · `public/` UI (plain ES modules, no build; `cloud/` = Supabase client, sync planner, MFA) · `tests/` (incl. RLS tests on an in-process Postgres) · `scripts/`
`public/shared/ui.css`, `ui-form.*` are copies of the homeworks shared controls (mother copy: `homeworks/home-pantry/shared/`).

## Roadmap

HR / project tasks (on hold: may be fed by the /partner report) · recovery key for the vault passphrase · automatic sync ·
local file storage for documents.
