// One employer's slice of a full snapshot: its top-level rows plus everything under its clients / vendors. Employers themselves stay listed.
// Pure; used by the local server (GET /api/all?ws=) and by the web client.
export function scopeSnapshot(all, ws) {
  const mine = (rows = []) => rows.filter((r) => r.workspace_id === ws);
  const party = mine(all.party), ids = new Set(party.map((p) => p.id));
  const ofParty = (rows = []) => rows.filter((r) => ids.has(r.party_id));
  const integration = ofParty(all.integration), iids = new Set(integration.map((i) => i.id));
  const ofIntegration = (rows = []) => rows.filter((r) => iids.has(r.integration_id));
  return {
    ...all, party, link_group: mine(all.link_group), quick_link: mine(all.quick_link), enum_option: mine(all.enum_option), vault_item: mine(all.vault_item),
    contact: ofParty(all.contact), environment: ofParty(all.environment), credential: ofParty(all.credential), trace: ofParty(all.trace), tenant_map: ofParty(all.tenant_map),
    integration, integration_step: ofIntegration(all.integration_step), integration_item: ofIntegration(all.integration_item),
  };
}
