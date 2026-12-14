// Hash routes. Pure (takes the hash string and the mode) so it can be unit-tested.
//   #/                      Today              #/links                 Quick links
//   #/int/clients|vendors   party lists        #/int/vaults[/<partyId>]  client / vendor credentials (Vaults menu)
//   #/int/settings[/names]  settings (status names)           #/p/<id>[/profile|integrations|tenants|envs|trace|contacts]  party hub + its sub-pages
//   #/me/profile|settings|releases|sites   "我的" pages
//   #/links/<id>            one quick link (detail)
//   #/links/groups          manage quick-link groups
//   #/links/merge           fold "My accounts" logins into the portals
//   #/i/<id>[/procedure|profile|links]   one integration (lifecycle)
//   #/form                  create / edit page (content set by ui/formKit.js openForm)
//   #/accounts (my DB connections), #/hosts (my machines & systems): this computer and the web;  local mode only: #/cloud (sync)
export const INT_TABS = ["clients", "vendors", "settings"];   // sub-tabs of Integrations; Vaults is a main menu of its own
const INT_PATHS = [...INT_TABS, "vaults"];
const NEEDS = { links: "links", link: "links", "link-groups": "links", "links-merge": "links", list: "integrations", party: "integrations", integration: "integrations", settings: "integrations", "enum-names": "integrations", accounts: "vault", hosts: "vault", vaults: "vault" };
const LOCAL_ONLY = { "/cloud": { name: "cloud", section: "integrations" } };
const SHARED = { "/accounts": { name: "accounts", section: "vault" }, "/hosts": { name: "hosts", section: "vault" } };   // my DB connections / machines: this computer and the web

/** features = the employer's modules (core/features.js); a page of a switched-off module opens Today instead. */
export function parseRoute(hash, mode = "local", features = ["links", "vault", "integrations"]) {
  const r = routeOf(hash, mode);
  const need = NEEDS[r.name];
  if (need && !features.includes(need)) return { name: "today", section: "today" };
  if (r.name === "vaults" && !features.includes("integrations")) return { name: "accounts", section: "vault" };   // no clients: only my accounts remain
  return r;
}

function routeOf(hash, mode) {
  const h = (hash || "").replace(/^#/, "") || "/";
  const party = h.match(/^\/p\/([^/]+)(?:\/(profile|integrations|tenants|envs|trace|contacts))?$/);
  if (party) return { name: "party", id: decodeURIComponent(party[1]), sub: party[2] || "", section: "integrations" };
  if (h === "/clients" || h === "/vendors") return { name: "list", kind: h.slice(1, -1), section: "integrations" };   // old links
  const int = h.match(/^\/int\/(\w+)(?:\/(.+))?$/);
  if (int && INT_PATHS.includes(int[1])) {
    const tab = int[1];
    if (tab === "vaults") return { name: "vaults", partyId: int[2] ? decodeURIComponent(int[2]) : "", section: "vault" };
    if (tab === "settings") return int[2] === "names" ? { name: "enum-names", section: "integrations" } : { name: "settings", section: "integrations" };
    return { name: "list", kind: tab === "clients" ? "client" : "vendor", section: "integrations" };
  }
  const itg = h.match(/^\/i\/([^/]+)(?:\/(procedure|profile|links))?$/);
  if (itg) return { name: "integration", id: decodeURIComponent(itg[1]), tab: itg[2] || "procedure", section: "integrations" };
  if (h === "/form") return { name: "form", section: "integrations" };   // create / edit page; the chrome follows the page it came from
  const me = h.match(/^\/me\/(profile|settings|releases|sites|employers)$/);
  if (me) return { name: `me-${me[1]}`, section: "me" };
  if (h === "/links/groups") return { name: "link-groups", section: "links" };
  if (h === "/links/merge") return { name: "links-merge", section: "links" };
  const link = h.match(/^\/links\/([^/]+)$/);
  if (link) return { name: "link", id: decodeURIComponent(link[1]), section: "links" };
  if (h === "/links") return { name: "links", section: "links" };
  if (SHARED[h]) return { ...SHARED[h] };
  if (mode === "local" && LOCAL_ONLY[h]) return { ...LOCAL_ONLY[h] };
  return { name: "today", section: "today" };
}

/** Which Integrations sub-tab is highlighted for a route. */
export function subTab(route, party) {
  if (route.name === "list") return route.kind === "vendor" ? "vendors" : "clients";
  if (route.name === "integration") return party?.kind === "vendor" ? "vendors" : "clients";
  if (route.name === "party") return party?.kind === "vendor" ? "vendors" : "clients";
  // Vaults is a main menu (section "vault"), not an Integrations tab
  if (["settings", "enum-names", "cloud"].includes(route.name)) return "settings";
  return "";
}
