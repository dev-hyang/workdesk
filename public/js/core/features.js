// Which modules the current employer uses: links (Quick Links), vault (my accounts + client / vendor credentials), integrations (clients, vendors, lifecycle).
// Pure helpers: the page code asks `featuresOf(data)` and hides what is switched off. Data stays; switching a module back on shows it again.
export const FEATURES = ["links", "vault", "integrations"];

/** Modules of the current employer. The web (no employers) and an unknown value mean "all of them". */
export function featuresOf(data) {
  const w = (data.workspace || []).find((x) => x.id === data.current);
  return Array.isArray(w?.features) ? w.features.filter((f) => FEATURES.includes(f)) : FEATURES;
}

/** The Vaults menu needs the vault module, and something to show: my accounts live only on this computer, credentials belong to clients / vendors. */
export const vaultVisible = (features, mode) => features.includes("vault") && (mode === "local" || features.includes("integrations"));
