// Which tables each page reads. Used on the web (cloud mode) so opening a page loads only those tables instead of all of them.
// Pure, so a test can check every route has an entry. Be generous when unsure: a missing table shows up as an empty list.
const PARTY_SET = ["party", "contact", "environment", "credential", "trace", "tenant_map", "enum_option", "integration", "integration_step", "integration_item"];
const LINK_SET = ["link_group", "quick_link", "usage"];

export const PAGE_TABLES = {
  today: ["party", "credential", "vault_item", "enum_option", "integration", "integration_step", ...LINK_SET],
  links: LINK_SET,
  link: LINK_SET,
  "link-groups": LINK_SET,
  "links-merge": [...LINK_SET, "vault_item"],
  list: PARTY_SET,
  party: PARTY_SET,
  integration: PARTY_SET,
  vaults: ["party", "environment", "tenant_map", "credential", "usage"],
  settings: ["party", "enum_option", "tenant_map"],
  "enum-names": ["party", "enum_option", "tenant_map"],
  "me-profile": [], "me-settings": [], "me-releases": [], "me-employers": [],
  accounts: ["vault_item", "usage"], hosts: ["vault_item", "usage"], cloud: [],
  form: PARTY_SET,   // only when a form page is reloaded directly (no remembered origin); normally the page it was opened from decides
};

/** Tables to have in memory for a route name ("meta" is tiny and always loaded: URLs, vault setup). */
export const tablesFor = (routeName) => PAGE_TABLES[routeName] || [];
