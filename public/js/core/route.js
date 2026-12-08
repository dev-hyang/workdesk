// Hash routes. Pure (takes the hash string and the mode) so it can be unit-tested.
//   #/                      Today              #/links                 Quick links
//   #/int/clients|vendors   party lists        #/int/vaults[/<partyId>]  credentials vault
//   #/int/settings[/names]  settings (status names)           #/p/<id>[/profile|integrations|tenants|envs|trace|contacts]  party hub + its sub-pages
//   #/me/profile|settings|releases|sites   "我的" pages
//   #/links/<id>            one quick link (detail)
//   #/links/groups          manage quick-link groups
//   #/i/<id>[/procedure|profile|links]   one integration (lifecycle)
//   #/form                  create / edit page (content set by ui/formKit.js openForm)
//   local mode only: #/accounts (personal accounts & DBs), #/cloud (sync)
export const INT_TABS = ["clients", "vendors", "vaults", "settings"];
const LOCAL_ONLY = { "/accounts": "accounts", "/cloud": "cloud" };

export function parseRoute(hash, mode = "local") {
  const h = (hash || "").replace(/^#/, "") || "/";
  const party = h.match(/^\/p\/([^/]+)(?:\/(profile|integrations|tenants|envs|trace|contacts))?$/);
  if (party) return { name: "party", id: decodeURIComponent(party[1]), sub: party[2] || "", section: "integrations" };
  if (h === "/clients" || h === "/vendors") return { name: "list", kind: h.slice(1, -1), section: "integrations" };   // old links
  const int = h.match(/^\/int\/(\w+)(?:\/(.+))?$/);
  if (int && INT_TABS.includes(int[1])) {
    const tab = int[1];
    if (tab === "vaults") return { name: "vaults", partyId: int[2] ? decodeURIComponent(int[2]) : "", section: "integrations" };
    if (tab === "settings") return int[2] === "names" ? { name: "enum-names", section: "integrations" } : { name: "settings", section: "integrations" };
    return { name: "list", kind: tab === "clients" ? "client" : "vendor", section: "integrations" };
  }
  const itg = h.match(/^\/i\/([^/]+)(?:\/(procedure|profile|links))?$/);
  if (itg) return { name: "integration", id: decodeURIComponent(itg[1]), tab: itg[2] || "procedure", section: "integrations" };
  if (h === "/form") return { name: "form", section: "integrations" };   // create / edit page; the chrome follows the page it came from
  const me = h.match(/^\/me\/(profile|settings|releases|sites)$/);
  if (me) return { name: `me-${me[1]}`, section: "me" };
  if (h === "/links/groups") return { name: "link-groups", section: "links" };
  const link = h.match(/^\/links\/([^/]+)$/);
  if (link) return { name: "link", id: decodeURIComponent(link[1]), section: "links" };
  if (h === "/links") return { name: "links", section: "links" };
  if (mode === "local" && h === "/me/employers") return { name: "me-employers", section: "me" };
  if (mode === "local" && LOCAL_ONLY[h]) return { name: LOCAL_ONLY[h], section: "integrations" };
  return { name: "today", section: "today" };
}

/** Which Integrations sub-tab is highlighted for a route. */
export function subTab(route, party) {
  if (route.name === "list") return route.kind === "vendor" ? "vendors" : "clients";
  if (route.name === "integration") return party?.kind === "vendor" ? "vendors" : "clients";
  if (route.name === "party") return party?.kind === "vendor" ? "vendors" : "clients";
  if (route.name === "vaults" || route.name === "accounts") return "vaults";   // my accounts live under Vaults
  if (["settings", "enum-names", "cloud"].includes(route.name)) return "settings";
  return "";
}
