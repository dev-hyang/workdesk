/** "local" = served by this computer's own server (full data incl. personal accounts); "cloud" = served from the web (Supabase). */
const LOCAL_HOSTS = ["localhost", "127.0.0.1", "[::1]"];
export const MODE = typeof location !== "undefined" && !LOCAL_HOSTS.includes(location.hostname) ? "cloud" : "local";
