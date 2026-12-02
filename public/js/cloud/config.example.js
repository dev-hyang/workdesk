/* Placeholder cloud connection. The real public/js/cloud/config.js is git-ignored: it is created by
     node scripts/write-cloud-config.mjs   (reads SUPABASE_URL and SUPABASE_ANON_KEY from the environment)
   or by the Pages workflow from repository settings. Only the project URL and the public anon / publishable key belong there:
   NEVER the service_role / secret key or the database password. With these placeholders the cloud stays switched off. */
export const SUPABASE_URL = "https://YOUR-PROJECT.supabase.co";
export const SUPABASE_ANON_KEY = "YOUR-ANON-OR-PUBLISHABLE-KEY";
export const DB_PREFIX = "ws_";
export const AUTH_STORAGE_KEY = "workdesk.auth";
export const CLOUD_CONFIGURED = false;
