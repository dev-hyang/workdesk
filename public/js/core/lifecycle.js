// Pure rules of the integration lifecycle (no DOM). One fixed template, the same for clients and vendors.
export const STEPS = ["discovery", "requirements", "design", "build", "test", "release", "go_live", "support"];
export const STATES = ["todo", "doing", "done", "skipped", "prior"];   // prior = finished before this tool existed
const FINISHED = ["done", "skipped", "prior"];

/** Rows for a new integration that starts at `startStep`: earlier steps are "prior", that step is "doing", later ones "todo". */
export function initialSteps(integrationId, startStep = STEPS[0]) {
  const at = Math.max(0, STEPS.indexOf(startStep));
  return STEPS.map((step, i) => ({ id: `${integrationId}-${step}`, integration_id: integrationId, step, state: i < at ? "prior" : i === at ? "doing" : "todo" }));
}

/** Steps of one integration in lifecycle order (missing rows are simply absent). */
export const stepsOf = (data, integrationId) => data.integration_step.filter((s) => s.integration_id === integrationId).sort((a, b) => STEPS.indexOf(a.step) - STEPS.indexOf(b.step));

/** The step the integration is at: the one in progress, else the first not started; null when every step is finished. */
export function currentStep(steps) {
  return steps.find((s) => s.state === "doing") || steps.find((s) => s.state === "todo") || null;
}

/** { done, total }: finished steps (done, skipped or prior) out of the whole template. */
export const progress = (steps) => ({ done: steps.filter((s) => FINISHED.includes(s.state)).length, total: STEPS.length });

export const integrationsOf = (data, partyId) => data.integration.filter((i) => i.party_id === partyId);
export const integrationForMap = (data, mapId) => data.integration.find((i) => i.map_id === mapId) || null;
/** The party's own integration (a platform's, or a plain client / vendor's): the one that is not tied to a tenant. */
export const ownIntegration = (data, partyId) => data.integration.find((i) => i.party_id === partyId && !i.map_id) || null;

/** Suggested name for a new integration. */
export const defaultName = (party, map) => (map ? `${map.lessen_name || map.src_name || party.name} — ${party.name}` : party.name);

/** Stage of an integration for display: "established" when it began past the first step. */
export const startStepOf = (steps) => steps.find((s) => s.state !== "prior")?.step || STEPS[0];

/** Fields to save when a step's state is changed quickly: starting stamps the start date, finishing stamps the end date (only if empty). */
export function stateChange(row, state, today) {
  const out = { state };
  if (state === "doing" && !row.started_on) out.started_on = today;
  if (state === "done" && !row.done_on) out.done_on = today;
  return out;
}
