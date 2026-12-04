import { t } from "../core/i18n.js";

export const KINDS = ["client", "vendor", "internal"];
export const TRACE_STATUSES = ["planned", "in_progress", "done"];
export const TRACE_TONE = { planned: "neutral", in_progress: "accent", done: "ok" };
export const STATUSES = ["activated", "deactivated", "suspended"];
export const ITYPES = ["api", "webhook", "portal"];
export const ENVS = ["live", "sandbox", "dev"];
export const CRED_KINDS = ["basic", "oauth", "apikey", "token"];
export const SECRET_FIELDS = ["password", "client_secret", "api_key", "token", "other"];
export const ROLES = {
  party: ["manager", "tech_support", "tech_owner"],
  lessen: ["stakeholder", "pm", "tech_owner", "developer"],
};

/** [{ v, l }] option list with translated labels: opts("status", STATUSES) uses keys status.<value>. */
export const opts = (prefix, values) => values.map((v) => ({ v, l: t(`${prefix}.${v}`) }));

export const STATUS_TONE = { activated: "ok", deactivated: "neutral", suspended: "warn" };
export const ENV_TONE = { live: "danger", sandbox: "accent", dev: "neutral" };

/** Integration lifecycle (party.stage): negotiation/contract → tech build → released/deployed → live & supported. */
export const STAGES = ["initiated", "building", "released", "live"];
export const STAGE_TONE = { initiated: "neutral", building: "caution", released: "accent", live: "ok" };
/** Platform type (party.platform_type): single-tenant = one client; multi-tenant = several clients map to it (e.g. ServiceChannel). */
export const PLATFORMS = ["single", "multi"];
/** Tenant type (tenant_map.tenant_type): who the tenant serves. */
export const TENANT_TYPES = ["residential", "commercial"];
