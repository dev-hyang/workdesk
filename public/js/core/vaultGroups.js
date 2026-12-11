// Pure: the Vaults › credentials list grouped by client / vendor (one section per party, in the order the search returned them),
// plus which sections the user folded on this device. Same "Show N more" rule as the portal groups (core/linkFold.js cutCards).

/** found = [{ cred, party }] (searchCreds order) -> [{ key: party id, party, rows: [{ cred, party }] }]. */
export function groupByParty(found) {
  const out = new Map();
  for (const row of found) {
    if (!out.has(row.party.id)) out.set(row.party.id, { key: row.party.id, party: row.party, rows: [] });
    out.get(row.party.id).rows.push(row);
  }
  return [...out.values()];
}

/** A section is folded only when the user folded it (prefs[key] === 1) and nothing narrows the list (`all` = searching / filtering). */
export const isVaultFolded = (key, prefs, all) => !all && prefs[key] === 1;
