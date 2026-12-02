# Workdesk · project rules

Personal work desk (Today page, clients/vendors vault, personal accounts & DBs). Local-first: Node + SQLite on 127.0.0.1, plain ES modules, no build step.

## Rules
- Keep it modular: files under 300 lines, functions 30–50 lines, nesting ≤ 3. Split into components / utils when over.
- **Secrets are encrypted in the browser** (`public/js/core/vault.js`). Never add a plaintext secret column, never log or return decrypted values from the server; the API rejects non-ciphertext in `secret_enc`.
- **Local-only tier**: tables in `LOCAL_ONLY_TABLES` (`server/schema.js`, currently `vault_item`) must never be synced to a cloud copy. Production credentials stay local too.
- The server binds to 127.0.0.1 only and checks Host / Origin / `x-workdesk`; keep it that way.
- Shared controls: `public/shared/ui.css`, `ui-form.css`, `ui-form.js` are copies of `homeworks/home-pantry/shared/` (mother copy). Change the mother, sync here, then run `node check-shared.mjs` in `homeworks/`.
- Use only `ui-` shared controls for badges/buttons/rows; UI must be checked at ~390px and ~1280px (390px via a 390px-wide iframe), tap targets ≥ 44px.
- Tests: `npm test`. Verify UI against a throwaway DB (`WORKDESK_DB=… PORT=…`), never the real `data/`. Use `localhost`, not `127.0.0.1`, in Chrome.
- Cloud mode (later): migration SQL goes to `homeworks/baby-log/supabase/migrations/NNN_sideworks_*.sql`; the user runs SQL themselves.
