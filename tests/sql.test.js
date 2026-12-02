// Runs the real 031 migration in an in-process Postgres (PGlite) with Supabase's auth functions stubbed,
// then checks the row-level security: only the owner, only with MFA (aal2), no plaintext secrets, no anon access.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { PGlite } from "@electric-sql/pglite";

const MIGRATION = join(import.meta.dirname, "..", "..", "..", "homeworks", "baby-log", "supabase", "migrations", "031_sideworks_workdesk.sql");
const skip = !existsSync(MIGRATION) && "031 migration not found next to this repo";
const OWNER = "11111111-1111-1111-1111-111111111111", OTHER = "22222222-2222-2222-2222-222222222222";
const CIPHER = "v1.AAAAAAAAAAAAAAAA.AAAAAAAAAAAAAAAAAAAAAAAA";

const STUBS = `
  create schema auth;
  create role anon nologin; create role authenticated nologin;
  create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
  create function auth.jwt() returns jsonb language sql stable as $$ select coalesce(nullif(current_setting('request.jwt.claims', true), ''), '{}')::jsonb $$;
  grant usage on schema auth, public to anon, authenticated;
`;

let db;
before(async () => {
  if (skip) return;
  db = new PGlite();
  await db.exec(STUBS);
  await db.exec(readFileSync(MIGRATION, "utf8"));
});
after(async () => { await db?.close(); });

/** Run `fn` as the given API role / user / assurance level, always returning to the superuser. */
async function as(role, uid, aal, fn) {
  const claims = JSON.stringify(uid ? { sub: uid, aal } : {});
  await db.exec(`set role ${role}; select set_config('request.jwt.claims', '${claims}', false); select set_config('request.jwt.claim.sub', '${uid || ""}', false);`);
  try { return await fn(); } finally { await db.exec("reset role"); }
}
const count = async (t) => (await db.query(`select count(*)::int n from public.${t}`)).rows[0].n;

test("migration is idempotent", { skip }, async () => {
  await db.exec(readFileSync(MIGRATION, "utf8"));
});

test("nobody has access until a user is added to ws_owner", { skip }, async () => {
  await as("authenticated", OWNER, "aal2", async () => {
    assert.equal(await count("ws_party"), 0);
    await assert.rejects(() => db.query("insert into public.ws_party (id, kind, name) values ('p0','client','x')"), /row-level security/);
  });
  await db.exec(`insert into public.ws_owner (user_id) values ('${OWNER}')`);
});

test("owner with aal2 can write and read; secrets must be ciphertext", { skip }, async () => {
  await as("authenticated", OWNER, "aal2", async () => {
    await db.query("insert into public.ws_party (id, kind, name, integration_types) values ('p1','client','Acme','[\"api\"]')");
    await db.query("insert into public.ws_contact (id, party_id, side, full_name) values ('c1','p1','party','Dana')");
    await assert.rejects(() => db.query("insert into public.ws_credential (id, party_id, kind, label, secret_enc) values ('k0','p1','basic','x','hunter2')"), /check constraint/);
    await db.query("insert into public.ws_credential (id, party_id, kind, label, secret_enc) values ('k1','p1','basic','x', $1)", [CIPHER]);
    assert.equal(await count("ws_party"), 1);
    assert.equal(await count("ws_credential"), 1);
    await assert.rejects(() => db.query("insert into public.ws_quick_link (id, title, url) values ('l0','x','javascript:alert(1)')"), /check constraint/);
  });
});

test("owner WITHOUT mfa (aal1) sees and writes nothing", { skip }, async () => {
  await as("authenticated", OWNER, "aal1", async () => {
    assert.equal(await count("ws_party"), 0);
    await assert.rejects(() => db.query("insert into public.ws_party (id, kind, name) values ('p9','client','x')"), /row-level security/);
  });
});

test("another user, even with aal2, sees nothing", { skip }, async () => {
  await as("authenticated", OTHER, "aal2", async () => {
    assert.equal(await count("ws_party"), 0);
    await assert.rejects(() => db.query("insert into public.ws_party (id, kind, name) values ('p8','client','x')"), /row-level security/);
  });
});

test("anon cannot touch the tables; ws_owner is not readable through the API", { skip }, async () => {
  await as("anon", null, null, async () => {
    await assert.rejects(() => db.query("select * from public.ws_party"), /permission denied/);
  });
  await as("authenticated", OWNER, "aal2", async () => {
    await assert.rejects(() => db.query("select * from public.ws_owner"), /permission denied/);
  });
});

test("updated_at: bumped on plain updates, preserved when the client sets it (sync)", { skip }, async () => {
  await as("authenticated", OWNER, "aal2", async () => {
    await db.query("update public.ws_party set updated_at = '2020-01-01T00:00:00Z' where id = 'p1'");
    const kept = (await db.query("select updated_at from public.ws_party where id = 'p1'")).rows[0].updated_at;
    assert.equal(new Date(kept).toISOString(), "2020-01-01T00:00:00.000Z");
    await db.query("update public.ws_party set name = 'Acme 2' where id = 'p1'");
    const bumped = (await db.query("select updated_at from public.ws_party where id = 'p1'")).rows[0].updated_at;
    assert.ok(new Date(bumped).getFullYear() >= 2026);
  });
});

test("deleting a party cascades to its children", { skip }, async () => {
  await as("authenticated", OWNER, "aal2", async () => {
    await db.query("delete from public.ws_party where id = 'p1'");
    assert.equal(await count("ws_contact"), 0);
    assert.equal(await count("ws_credential"), 0);
  });
});

test("no table exists for local-only data", { skip }, async () => {
  const r = await db.query("select table_name from information_schema.tables where table_schema = 'public' and (table_name like 'ws\_%vault%' or table_name like 'ws\_%account%' or table_name like 'ws\_%db%')");
  assert.equal(r.rows.length, 0);
});
