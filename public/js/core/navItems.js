// Main menus and Integrations tabs, shared by the top bar, the phone tab bar and the wide-screen sidebar. The menus follow the employer's modules (core/features.js).
import { FEATURES, vaultVisible } from "./features.js";

export const ICONS = { today: "🏠", links: "🔗", vault: "🔐", integrations: "🧩" };
export const SUB_HREF = { clients: "#/int/clients", vendors: "#/int/vendors", settings: "#/int/settings" };

/** [[section, href, i18n key]] in menu order. Vaults opens on client / vendor credentials when integrations are on, otherwise on my accounts. */
export function mainItems(features = FEATURES, mode = "local") {
  const items = [["today", "#/", "nav.today"]];
  if (features.includes("links")) items.push(["links", "#/links", "nav.links"]);
  if (vaultVisible(features, mode)) items.push(["vault", features.includes("integrations") ? "#/int/vaults" : "#/accounts", "int.vaults"]);
  if (features.includes("integrations")) items.push(["integrations", "#/int/clients", "nav.integrations"]);
  return items;
}
