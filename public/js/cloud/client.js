// Supabase client + login with MFA (TOTP). The supabase-js bundle (public/vendor/supabase.js) is loaded only when the cloud is used.
import { createCloudDb } from "./db.js";

const FRIENDLY = "Workdesk";
const fail = (error) => { if (error) throw new Error(error.message || String(error)); };

/** Auth state machine: signed-out → (need-enroll | need-code) → ready (session at assurance level aal2). */
export function createCloud(sb) {
  const auth = sb.auth;
  return {
    sb,
    db: createCloudDb(sb),

    async state() {
      const { data: s } = await auth.getSession();
      if (!s?.session) return { step: "signed-out" };
      const { data, error } = await auth.mfa.getAuthenticatorAssuranceLevel();
      fail(error);
      const email = s.session.user?.email || "";
      if (data.currentLevel === "aal2") return { step: "ready", email };
      return { step: data.nextLevel === "aal2" ? "need-code" : "need-enroll", email };
    },

    async signIn(email, password) {
      const { error } = await auth.signInWithPassword({ email, password });
      fail(error);
    },
    async signOut() { await auth.signOut(); },

    /** Starts TOTP enrolment: returns { factorId, qr (svg data URI), secret }. Removes any half-finished earlier attempt first. */
    async enroll() {
      const { data: list, error: e1 } = await auth.mfa.listFactors();
      fail(e1);
      for (const f of list?.all || []) if (f.status === "unverified") fail((await auth.mfa.unenroll({ factorId: f.id })).error);
      const { data, error } = await auth.mfa.enroll({ factorType: "totp", friendlyName: FRIENDLY });
      fail(error);
      return { factorId: data.id, qr: data.totp.qr_code, secret: data.totp.secret };
    },

    /** Verifies a 6-digit code. For a returning login the factor id is looked up; for enrolment pass it in. */
    async verify(code, factorId) {
      let id = factorId;
      if (!id) {
        const { data, error } = await auth.mfa.listFactors();
        fail(error);
        id = data?.totp?.[0]?.id;
        if (!id) throw new Error("No authenticator is set up for this account");
      }
      fail((await auth.mfa.challengeAndVerify({ factorId: id, code: String(code).replace(/\s/g, "") })).error);
      await this.recordSignIn();
    },

    /** Who is signed in: { email, name, createdAt, lastSignIn }. */
    async profile() {
      const { data, error } = await auth.getUser();
      fail(error);
      const u = data.user, meta = u.user_metadata || {};
      return { email: u.email || "", name: meta.user_name || meta.name || meta.full_name || (u.email || "").split("@")[0], createdAt: u.created_at, lastSignIn: u.last_sign_in_at };
    },

    /** Append one row to the sign-in log (after MFA passed). Never blocks login: the table may not exist yet. */
    async recordSignIn() {
      try { await sb.from("ws_signin_log").insert({ event: "sign_in", user_agent: String(globalThis.navigator?.userAgent || "").slice(0, 300) }); } catch { /* ignore */ }
    },

    /** Newest first; { rows, available }. available=false when the log table has not been created. */
    async signInLog(limit = 20) {
      try {
        const { data, error } = await sb.from("ws_signin_log").select("*").order("at", { ascending: false }).limit(limit);
        return error ? { rows: [], available: false } : { rows: data || [], available: true };
      } catch { return { rows: [], available: false }; }
    },
  };
}

let current = null;

/** config.js is git-ignored (written locally, or by the Pages workflow from repository settings). Without it the app falls back to the placeholder file and the cloud stays off. */
const loadConfig = () => import("./config.js").catch(() => import("./config.example.js"));

export async function getCloud() {
  if (current) return current;
  const cfg = await loadConfig();
  if (!cfg.CLOUD_CONFIGURED) throw new Error("Cloud is not configured: create public/js/cloud/config.js (see docs/CLOUD-SETUP.md)");
  const { createClient } = await import("../../vendor/supabase.js");
  current = createCloud(createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY, { auth: { persistSession: true, autoRefreshToken: true, storageKey: cfg.AUTH_STORAGE_KEY } }));
  return current;
}

/** Test hook: inject a fake cloud (or null to reset). */
export const setCloudForTests = (c) => { current = c; };
