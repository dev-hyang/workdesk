// Runs the real 001 migration in an in-process Postgres (PGlite) with Supabase's auth functions stubbed,
// then checks the row-level security: only the owner, only with MFA (aal2), no plaintext secrets, no anon access.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { PGlite } from "@electric-sql/pglite";

const DIR = join(import.meta.dirname, "..", "supabase", "migrations");
const MIGRATION20 = join(DIR, "020_link_login.sql");
const MIGRATION21 = join(DIR, "021_login_methods.sql");
const MIGRATION22 = join(DIR, "022_credential_login.sql");
const MIGRATION23 = join(DIR, "023_link_env.sql");
const MIGRATION24 = join(DIR, "024_expiry.sql");
const MIGRATION25 = join(DIR, "025_link_archive.sql");
const MIGRATION26 = join(DIR, "026_db_family.sql");
const MIGRATION27 = join(DIR, "027_vault_host.sql");
const MIGRATION28 = join(DIR, "028_remind_off.sql");
const MIGRATION = join(DIR, "001_workdesk_cloud.sql"), MIGRATION2 = join(DIR, "002_party_stage_platform.sql"), MIGRATION3 = join(DIR, "003_signin_log.sql"), MIGRATION4 = join(DIR, "004_link_groups.sql"), MIGRATION5 = join(DIR, "005_tenant_mapping.sql"), MIGRATION6 = join(DIR, "006_integrations.sql"), MIGRATION7 = join(DIR, "007_integration_items.sql"), MIGRATION8 = join(DIR, "008_link_note.sql"), MIGRATION9 = join(DIR, "009_link_subgroups.sql"), MIGRATION10 = join(DIR, "010_contact_address_notes.sql"), MIGRATION11 = join(DIR, "011_contact_map.sql"), MIGRATION15 = join(DIR, "015_tenant_type.sql"), MIGRATION16 = join(DIR, "016_credential_map.sql"), MIGRATION17 = join(DIR, "017_environment_map.sql"), MIGRATION18 = join(DIR, "018_workspaces.sql"), MIGRATION19 = join(DIR, "019_vault_item.sql");
const skip = !existsSync(MIGRATION) && "supabase/migrations/001_workdesk_cloud.sql not present (git-ignored, local only)";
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
  if (existsSync(MIGRATION2)) { await db.exec(readFileSync(MIGRATION2, "utf8")); await db.exec(readFileSync(MIGRATION2, "utf8")); }   // 002 must also be re-runnable
  if (existsSync(MIGRATION3)) { await db.exec(readFileSync(MIGRATION3, "utf8")); await db.exec(readFileSync(MIGRATION3, "utf8")); }
  if (existsSync(MIGRATION4)) { await db.exec(readFileSync(MIGRATION4, "utf8")); await db.exec(readFileSync(MIGRATION4, "utf8")); }   // 004 must be re-runnable too
  if (existsSync(MIGRATION5)) { await db.exec(readFileSync(MIGRATION5, "utf8")); await db.exec(readFileSync(MIGRATION5, "utf8")); }   // so must 005
  if (existsSync(MIGRATION6)) { await db.exec(readFileSync(MIGRATION6, "utf8")); await db.exec(readFileSync(MIGRATION6, "utf8")); }   // and 006
  if (existsSync(MIGRATION7)) { await db.exec(readFileSync(MIGRATION7, "utf8")); await db.exec(readFileSync(MIGRATION7, "utf8")); }   // and 007
  if (existsSync(MIGRATION8)) { await db.exec(readFileSync(MIGRATION8, "utf8")); await db.exec(readFileSync(MIGRATION8, "utf8")); }   // and 008
  if (existsSync(MIGRATION9)) { await db.exec(readFileSync(MIGRATION9, "utf8")); await db.exec(readFileSync(MIGRATION9, "utf8")); }   // and 009
  if (existsSync(MIGRATION10)) { await db.exec(readFileSync(MIGRATION10, "utf8")); await db.exec(readFileSync(MIGRATION10, "utf8")); }   // and 010 (contact address + notes)
  if (existsSync(MIGRATION11)) { await db.exec(readFileSync(MIGRATION11, "utf8")); await db.exec(readFileSync(MIGRATION11, "utf8")); }   // and 011 (contact.map_id)
  if (existsSync(MIGRATION15)) { await db.exec(readFileSync(MIGRATION15, "utf8")); await db.exec(readFileSync(MIGRATION15, "utf8")); }   // and 015 (tenant_type)
  if (existsSync(MIGRATION16)) { await db.exec(readFileSync(MIGRATION16, "utf8")); await db.exec(readFileSync(MIGRATION16, "utf8")); }   // and 016 (credential.map_id)
  if (existsSync(MIGRATION17)) { await db.exec(readFileSync(MIGRATION17, "utf8")); await db.exec(readFileSync(MIGRATION17, "utf8")); }   // and 017 (environment.map_id, one per scope and type)
  if (existsSync(MIGRATION18)) { await db.exec(readFileSync(MIGRATION18, "utf8")); await db.exec(readFileSync(MIGRATION18, "utf8")); }   // and 018 (employers)
  if (existsSync(MIGRATION19)) { await db.exec(readFileSync(MIGRATION19, "utf8")); await db.exec(readFileSync(MIGRATION19, "utf8")); }   // and 019 (personal accounts / DB connections)
  if (existsSync(MIGRATION20)) { await db.exec(readFileSync(MIGRATION20, "utf8")); await db.exec(readFileSync(MIGRATION20, "utf8")); }   // and 020 (a portal's saved login), re-runnable
  for (const m of [MIGRATION21, MIGRATION22, MIGRATION23, MIGRATION24, MIGRATION25, MIGRATION26, MIGRATION27, MIGRATION28]) if (existsSync(m)) { await db.exec(readFileSync(m, "utf8")); await db.exec(readFileSync(m, "utf8")); }   // and 021 / 022 (sign-in methods, credential kinds)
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
  if (existsSync(MIGRATION2)) { await db.exec(readFileSync(MIGRATION2, "utf8")); await db.exec(readFileSync(MIGRATION2, "utf8")); }   // 002 must also be re-runnable
});

test("sign-in log: owner (aal2) can append and read; nobody can edit or delete; others and anon see nothing", { skip }, async () => {
  await db.exec(`insert into public.ws_owner (user_id) values ('${OWNER}') on conflict do nothing`);
  await as("authenticated", OWNER, "aal2", async () => {
    await db.exec("insert into public.ws_signin_log (user_agent) values ('test browser')");
    assert.equal(await count("ws_signin_log"), 1);
    await db.exec("update public.ws_signin_log set user_agent = 'x'").catch(() => {});
    assert.equal((await db.query("select count(*)::int n from public.ws_signin_log where user_agent = 'x'")).rows[0].n, 0);
    await assert.rejects(db.exec("delete from public.ws_signin_log"));
  });
  await as("authenticated", OWNER, "aal1", async () => assert.equal(await count("ws_signin_log"), 0));
  await as("authenticated", OTHER, "aal2", async () => assert.equal(await count("ws_signin_log"), 0));
  await as("anon", null, null, async () => { await assert.rejects(db.query("select * from public.ws_signin_log")); });
  await db.exec(`delete from public.ws_owner where user_id = '${OWNER}'`);
  await db.exec("truncate public.ws_signin_log");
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
    await db.query("insert into public.ws_contact (id, party_id, side, full_name, address, notes) values ('c1','p1','party','Dana','1 Main St','prefers email')");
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

test("link groups: owner with MFA can use them, anon and other users cannot", { skip }, async () => {
  await as("authenticated", OWNER, "aal2", async () => {
    await db.query("insert into public.ws_link_group (id, name_zh, name_en) values ('grp-ai','AI','AI')");
    await db.query("insert into public.ws_link_group (id, name_zh, name_en, parent_id) values ('grp-ai-sub','小类','Sub','grp-ai')");   // sub-group
    await db.query("insert into public.ws_quick_link (id, title, url, group_id, note) values ('lg1','Claude','https://claude.ai','grp-ai','Assistant')");
    assert.equal(await count("ws_link_group"), 2);
  });
  await as("authenticated", OTHER, "aal2", async () => { assert.equal(await count("ws_link_group"), 0); });
  await as("authenticated", OWNER, "aal1", async () => { assert.equal(await count("ws_link_group"), 0); });   // no MFA: sees nothing
  await as("anon", null, null, async () => { await assert.rejects(() => db.query("select * from public.ws_link_group"), /permission denied/); });
  await as("authenticated", OWNER, "aal2", async () => { await db.query("delete from public.ws_quick_link where id = 'lg1'"); await db.query("delete from public.ws_link_group where id in ('grp-ai-sub','grp-ai')"); });
});

test("tenant mapping: owner with MFA can map tenants; status names are free text; others see nothing", { skip: skip || !existsSync(MIGRATION5) }, async () => {
  await as("authenticated", OWNER, "aal2", async () => {
    await db.query("insert into public.ws_party (id, kind, name, platform_type, direct_map) values ('plat','vendor','ServiceChannel','multi',0)");
    await db.query("insert into public.ws_enum_option (id, domain, base, name_zh, name_en) values ('ts-a','tenant_stage','building','开发中','Building'), ('ts-b','tenant_stage','building','开发中','Building')");   // same names are fine
    await db.query("insert into public.ws_tenant_map (id, party_id, src_name, src_id, lessen_code, stage_id) values ('m1','plat','Walgreens','SC-1','WAG/1302','ts-a')");
    await assert.rejects(() => db.query("insert into public.ws_party (id, kind, name, direct_map) values ('bad','client','x',2)"), /check constraint/);
    await assert.rejects(() => db.query("insert into public.ws_enum_option (id, domain, base, name_zh, name_en) values ('x','tenant_stage','nope','a','b')"), /check constraint/);
    assert.equal(await count("ws_tenant_map"), 1);
  });
  await as("authenticated", OTHER, "aal2", async () => { assert.equal(await count("ws_tenant_map"), 0); assert.equal(await count("ws_enum_option"), 0); });
  await as("authenticated", OWNER, "aal1", async () => assert.equal(await count("ws_tenant_map"), 0));
  await as("anon", null, null, async () => { await assert.rejects(() => db.query("select * from public.ws_tenant_map"), /permission denied/); });
  await as("authenticated", OWNER, "aal2", async () => {
    await db.query("delete from public.ws_enum_option where id = 'ts-a'");   // the mapping keeps existing, only loses its status
    assert.equal((await db.query("select stage_id from public.ws_tenant_map where id = 'm1'")).rows[0].stage_id, null);
    await db.query("insert into public.ws_environment (id, party_id, map_id, env) values ('ep','plat',null,'dev'), ('em','plat','m1','dev')");   // the platform and a tenant each get a dev
    await assert.rejects(() => db.query("insert into public.ws_environment (id, party_id, map_id, env) values ('ex','plat','m1','dev')"), /unique/);
    await assert.rejects(() => db.query("insert into public.ws_environment (id, party_id, map_id, env) values ('ey','plat',null,'dev')"), /unique/);
    await db.query("insert into public.ws_credential (id, party_id, map_id, kind, label) values ('c1','plat','m1','basic','tenant login'), ('c2','plat',null,'basic','platform login')");
    await db.query("delete from public.ws_tenant_map where id = 'm1'");
    assert.deepEqual((await db.query("select id from public.ws_credential")).rows.map((r) => r.id), ["c2"]);
    assert.deepEqual((await db.query("select id from public.ws_environment")).rows.map((r) => r.id), ["ep"]);   // and only its own environments   // a mapping takes only its own credentials with it
    await db.query("delete from public.ws_party where id = 'plat'");
    assert.equal(await count("ws_tenant_map"), 0);   // removing the platform removes its mappings
    await db.query("delete from public.ws_enum_option");
  });
});

test("integrations: owner with MFA only; steps cascade; one row per step; bad values rejected", { skip: skip || !existsSync(MIGRATION6) }, async () => {
  await as("authenticated", OWNER, "aal2", async () => {
    await db.query("insert into public.ws_party (id, kind, name) values ('ip','client','Acme')");
    await db.query("insert into public.ws_integration (id, party_id, name, established) values ('i1','ip','Acme integration',1)");
    await db.query("insert into public.ws_integration_step (id, integration_id, step, state) values ('i1-build','i1','build','doing')");
    await assert.rejects(() => db.query("insert into public.ws_integration_step (id, integration_id, step) values ('i1-b2','i1','build')"), /unique|duplicate/);
    await assert.rejects(() => db.query("insert into public.ws_integration_step (id, integration_id, step) values ('i1-x','i1','nope')"), /check constraint/);
    await assert.rejects(() => db.query("insert into public.ws_integration_step (id, integration_id, step, state) values ('i1-y','i1','test','nope')"), /check constraint/);
    assert.equal(await count("ws_integration_step"), 1);
  });
  await as("authenticated", OTHER, "aal2", async () => { assert.equal(await count("ws_integration"), 0); });
  await as("authenticated", OWNER, "aal1", async () => assert.equal(await count("ws_integration_step"), 0));
  await as("anon", null, null, async () => { await assert.rejects(() => db.query("select * from public.ws_integration"), /permission denied/); });
  await as("authenticated", OWNER, "aal2", async () => {
    await db.query("delete from public.ws_integration where id = 'i1'");
    assert.equal(await count("ws_integration_step"), 0);   // steps go with their integration
    await db.query("delete from public.ws_party where id = 'ip'");
  });
});

test("integration items: owner with MFA only; kinds, types and URLs are checked; they go with their integration", { skip: skip || !existsSync(MIGRATION7) }, async () => {
  await as("authenticated", OWNER, "aal2", async () => {
    await db.query("insert into public.ws_party (id, kind, name) values ('xp','client','Acme')");
    await db.query("insert into public.ws_integration (id, party_id, name) values ('xi','xp','Acme integration')");
    await db.query("insert into public.ws_integration_item (id, integration_id, step, kind, title, url, link_type) values ('x1','xi','design','doc','Spec','https://c.example/s','confluence')");
    await assert.rejects(() => db.query("insert into public.ws_integration_item (id, integration_id, kind, title, url) values ('x2','xi','link','Bad','javascript:alert(1)')"), /check constraint/);
    await assert.rejects(() => db.query("insert into public.ws_integration_item (id, integration_id, kind, title) values ('x3','xi','nope','x')"), /check constraint/);
    await assert.rejects(() => db.query("insert into public.ws_integration_item (id, integration_id, kind, title, step) values ('x4','xi','link','x','nope')"), /check constraint/);
    assert.equal(await count("ws_integration_item"), 1);
  });
  await as("authenticated", OTHER, "aal2", async () => { assert.equal(await count("ws_integration_item"), 0); });
  await as("authenticated", OWNER, "aal1", async () => assert.equal(await count("ws_integration_item"), 0));
  await as("anon", null, null, async () => { await assert.rejects(() => db.query("select * from public.ws_integration_item"), /permission denied/); });
  await as("authenticated", OWNER, "aal2", async () => {
    await db.query("delete from public.ws_integration where id = 'xi'");
    assert.equal(await count("ws_integration_item"), 0);
    await db.query("delete from public.ws_party where id = 'xp'");
  });
});

test("019: personal accounts / DB connections take ciphertext only, owner + aal2 only, no anon", { skip: skip || !existsSync(MIGRATION19) }, async () => {
  await db.exec(`insert into public.ws_owner (user_id) values ('${OWNER}') on conflict do nothing`);
  await as("authenticated", OWNER, "aal2", async () => {
    await assert.rejects(() => db.query("insert into public.ws_vault_item (id, kind, label, secret_enc) values ('v0','account','x','hunter2')"), /check constraint/);
    await assert.rejects(() => db.query("insert into public.ws_vault_item (id, kind, label) values ('v0','nope','x')"), /check constraint/);
    await db.query("insert into public.ws_vault_item (id, kind, label, url, username, secret_enc) values ('v1','account','Honeymoon hotel','https://hotel.example.test','me', $1)", [CIPHER]);
    assert.equal(await count("ws_vault_item"), 1);
  });
  await as("authenticated", OWNER, "aal1", async () => assert.equal(await count("ws_vault_item"), 0));
  await as("authenticated", OTHER, "aal2", async () => assert.equal(await count("ws_vault_item"), 0));
  await as("anon", null, null, async () => { await assert.rejects(() => db.query("select * from public.ws_vault_item"), /permission denied/); });
  await as("authenticated", OWNER, "aal2", async () => { await db.query("delete from public.ws_vault_item where id = 'v1'"); });   // later tests still need the owner row
});

test("014: party email / address move into notes, the columns go, and the migration can run twice", { skip: skip || !existsSync(join(DIR, "014_drop_party_email_address.sql")) }, async () => {
  const fresh = new PGlite();
  try {
    await fresh.exec(STUBS);
    await fresh.exec(readFileSync(MIGRATION, "utf8"));
    await fresh.exec("insert into public.ws_party (id, kind, name, email, address, notes) values ('a','client','Both','a@x.test','1 Main St','hello'), ('b','vendor','Email only','b@x.test',null,null), ('c','client','Nothing',null,'','keep me')");
    const sql = readFileSync(join(DIR, "014_drop_party_email_address.sql"), "utf8");
    await fresh.exec(sql); await fresh.exec(sql);
    const cols = (await fresh.query("select column_name from information_schema.columns where table_schema = 'public' and table_name = 'ws_party'")).rows.map((r) => r.column_name);
    assert.ok(!cols.includes("email") && !cols.includes("address"));
    const notes = Object.fromEntries((await fresh.query("select id, notes from public.ws_party")).rows.map((r) => [r.id, r.notes]));
    assert.equal(notes.a, "hello\n\nEmail: a@x.test\nAddress: 1 Main St");
    assert.equal(notes.b, "Email: b@x.test");
    assert.equal(notes.c, "keep me");
  } finally { await fresh.close(); }
});

test("018 employers: owner with MFA only; workspace_id on the root tables; status checked", { skip: skip || !existsSync(MIGRATION18) }, async () => {
  await as("authenticated", OWNER, "aal2", async () => {
    await db.query("insert into public.ws_workspace (id, name, features) values ('w-a','A','[\"links\"]'), ('w-b','B',default)");
    await db.query("insert into public.ws_party (id, kind, name, workspace_id) values ('pw1','client','Acme','w-a')");
    await db.query("insert into public.ws_quick_link (id, title, url, workspace_id) values ('lw1','Jira','https://j.example.test','w-b')");
    await assert.rejects(() => db.query("insert into public.ws_workspace (id, name, status) values ('w-c','C','bogus')"), /check/);
    assert.equal(await count("ws_workspace"), 2);
  });
  await as("authenticated", OTHER, "aal2", async () => { assert.equal(await count("ws_workspace"), 0); });
  await as("anon", null, null, async () => { await assert.rejects(() => db.query("select * from public.ws_workspace"), /permission denied/); });
  await db.exec("delete from public.ws_quick_link where id = 'lw1'; delete from public.ws_party where id = 'pw1'; delete from public.ws_workspace where id in ('w-a','w-b')");
});

test("020: a portal's saved login takes ciphertext only (never a plain password)", { skip: skip || !existsSync(MIGRATION20) }, async () => {
  await as("authenticated", OWNER, "aal2", async () => {
    await assert.rejects(() => db.query("insert into public.ws_quick_link (id, title, url, username, secret_enc) values ('q0','Jira','https://jira.example.test','me','hunter2')"), /check constraint/);
    await db.query("insert into public.ws_quick_link (id, title, url, username, secret_enc) values ('q1','Jira','https://jira.example.test','me', $1)", [CIPHER]);
    await db.query("insert into public.ws_quick_link (id, title, url) values ('q2','Wiki','https://wiki.example.test')");   // no login: still fine
    assert.equal(await count("ws_quick_link"), 2);
    await db.query("delete from public.ws_quick_link where id in ('q1','q2')");
  });
});

test("021 / 022: a portal's way of signing in and a credential's kind are checked lists; extra verification is a list", { skip: skip || !existsSync(MIGRATION22) }, async () => {
  await as("authenticated", OWNER, "aal2", async () => {
    await assert.rejects(() => db.query("insert into public.ws_quick_link (id, title, url, login_method) values ('q3','X','https://x.example.test','carrier-pigeon')"), /check constraint/);
    await db.query("insert into public.ws_quick_link (id, title, url, login_method, login_idp, mfa) values ('q4','X','https://x.example.test','sso','okta','[\"totp\"]')");
    assert.equal(await count("ws_quick_link"), 1);
    await db.query("delete from public.ws_quick_link where id = 'q4'");
    const kinds = (await db.query("select pg_get_constraintdef(oid) d from pg_constraint where conname = 'ws_credential_kind_check'")).rows[0].d;
    for (const k of ["sso", "sftp", "webhook", "cert"]) assert.match(kinds, new RegExp(k));
  });
});

test("023: a portal environment is Dev / Stage / Prod only; family is free text", { skip: skip || !existsSync(MIGRATION23) }, async () => {
  await as("authenticated", OWNER, "aal2", async () => {
    await assert.rejects(() => db.query("insert into public.ws_quick_link (id, title, url, env) values ('q5','X','https://x.example.test','qa')"), /check constraint/);
    await db.query("insert into public.ws_quick_link (id, title, url, env, family) values ('q6','Grafana','https://g.example.test','live','Grafana')");
    assert.equal(await count("ws_quick_link"), 1);
    await db.query("delete from public.ws_quick_link where id = 'q6'");
  });
});

test("024: expiry date, renew-every and warn-ahead on portals, DB connections and credentials; a default window on the employer", { skip: skip || !existsSync(MIGRATION24) }, async () => {
  await as("authenticated", OWNER, "aal2", async () => {
    await assert.rejects(() => db.query("insert into public.ws_quick_link (id, title, url, rotate_days) values ('q7','X','https://x.example.test',0)"), /check constraint/);
    await assert.rejects(() => db.query("insert into public.ws_quick_link (id, title, url, remind_days) values ('q7','X','https://x.example.test',400)"), /check constraint/);
    await db.query("insert into public.ws_quick_link (id, title, url, expires_on, rotate_days, remind_days) values ('q8','Jenkins','https://j.example.test','2027-03-01',90,14)");
    const r = (await db.query("select expires_on::text e, rotate_days, remind_days from public.ws_quick_link where id = 'q8'")).rows[0];
    assert.deepEqual(r, { e: "2027-03-01", rotate_days: 90, remind_days: 14 });
    await db.query("delete from public.ws_quick_link where id = 'q8'");
    for (const t of ["ws_vault_item", "ws_credential"]) {
      const cols = (await db.query(`select column_name from information_schema.columns where table_name = '${t}' and column_name in ('expires_on','rotate_days','remind_days')`)).rows.map((x) => x.column_name).sort();
      assert.deepEqual(cols, ["expires_on", "remind_days", "rotate_days"]);
    }
    const w = (await db.query("select 1 from information_schema.columns where table_name = 'ws_workspace' and column_name = 'remind_days'")).rows.length;
    assert.equal(w, 1);
  });
});

test("025: a portal can be archived (a date, null = in use)", { skip: skip || !existsSync(MIGRATION25) }, async () => {
  await as("authenticated", OWNER, "aal2", async () => {
    await db.query("insert into public.ws_quick_link (id, title, url) values ('q9','Old vendor','https://old.example.test')");
    assert.equal((await db.query("select archived_on from public.ws_quick_link where id = 'q9'")).rows[0].archived_on, null);
    await db.query("update public.ws_quick_link set archived_on = '2026-12-11' where id = 'q9'");
    assert.equal((await db.query("select archived_on::text a from public.ws_quick_link where id = 'q9'")).rows[0].a, "2026-12-11");
    await db.query("delete from public.ws_quick_link where id = 'q9'");
  });
});

test("026: DB connections carry a family (null by default)", { skip: skip || !existsSync(MIGRATION26) }, async () => {
  await as("authenticated", OWNER, "aal2", async () => {
    await db.query("insert into public.ws_vault_item (id, kind, label) values ('v26','db','Orders DB')");
    assert.equal((await db.query("select family from public.ws_vault_item where id = 'v26'")).rows[0].family, null);
    await db.query("update public.ws_vault_item set family = 'Orders' where id = 'v26'");
    assert.equal((await db.query("select family from public.ws_vault_item where id = 'v26'")).rows[0].family, "Orders");
    await db.query("delete from public.ws_vault_item where id = 'v26'");
  });
});

test("027: My vault accepts kind host (a machine without a web address); unknown kinds still fail", { skip: skip || !existsSync(MIGRATION27) }, async () => {
  await as("authenticated", OWNER, "aal2", async () => {
    await db.query("insert into public.ws_vault_item (id, kind, label, host, username, secret_enc) values ('v27','host','My laptop','LAPTOP-01','me', $1)", [CIPHER]);
    assert.equal((await db.query("select kind from public.ws_vault_item where id = 'v27'")).rows[0].kind, "host");
    await assert.rejects(() => db.query("insert into public.ws_vault_item (id, kind, label) values ('v27b','server','x')"), /check constraint/);
    await assert.rejects(() => db.query("insert into public.ws_vault_item (id, kind, label, secret_enc) values ('v27c','host','x','hunter2')"), /check constraint/);
    await db.query("delete from public.ws_vault_item where id = 'v27'");
  });
});
test("028: portals, vault entries and credentials can remember an ignored expiry date (null by default)", { skip: skip || !existsSync(MIGRATION28) }, async () => {
  await as("authenticated", OWNER, "aal2", async () => {
    await db.query("insert into public.ws_vault_item (id, kind, label, expires_on) values ('v28','host','Laptop','2026-12-20')");
    assert.equal((await db.query("select remind_off from public.ws_vault_item where id = 'v28'")).rows[0].remind_off, null);
    await db.query("update public.ws_vault_item set remind_off = '2026-12-20' where id = 'v28'");
    assert.equal((await db.query("select remind_off from public.ws_vault_item where id = 'v28'")).rows[0].remind_off, "2026-12-20");
    for (const t of ["ws_quick_link", "ws_credential"]) assert.equal((await db.query(`select count(*)::int n from information_schema.columns where table_name = '${t}' and column_name = 'remind_off'`)).rows[0].n, 1);
    await db.query("delete from public.ws_vault_item where id = 'v28'");
  });
});