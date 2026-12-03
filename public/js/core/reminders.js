// Today-page reminders derived from the data (no extra tables): credentials that expire soon or already expired.
const DAY = 86_400_000;

/** [{ cred, party, daysLeft }] for credentials expiring within `days` (negative daysLeft = already expired), soonest first. */
export function expiringCreds(data, now = new Date(), days = 30) {
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const out = [];
  for (const cred of data.credential) {
    if (!/^\d{4}-\d\d-\d\d/.test(cred.expires_on || "")) continue;
    const party = data.party.find((p) => p.id === cred.party_id);
    const daysLeft = Math.round((Date.parse(cred.expires_on.slice(0, 10)) - today) / DAY);
    if (party && party.status === "activated" && daysLeft <= days) out.push({ cred, party, daysLeft });
  }
  return out.sort((a, b) => a.daysLeft - b.daysLeft);
}
