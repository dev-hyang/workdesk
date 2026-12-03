// The one contact form: used by the onboarding wizard (platform side, Lessen side) and by the detail page.
import { t } from "../core/i18n.js";
import { opts, ROLES } from "./enums.js";

export const CONTACT_COLS = ["role", "full_name", "email", "phone", "address", "notes"];

/** side = "party" (the client / vendor / platform) or "lessen" (our own people); decides which roles are offered. */
export const contactFields = (side) => [
  { name: "full_name", label: t("f.full_name"), required: true },
  { name: "role", label: t("f.role"), type: "select", options: [{ v: "", l: "—" }, ...opts("role", ROLES[side])] },
  { name: "email", label: t("f.email"), type: "email" }, { name: "phone", label: t("f.phone"), type: "tel" },
  { name: "address", label: t("f.address"), full: true }, { name: "notes", label: t("f.notes"), type: "textarea", full: true },
];

/** Row sent to the API for one contact. */
export const contactRow = (c, partyId, side) => ({ party_id: partyId, map_id: c.map_id || null, side, ...Object.fromEntries(CONTACT_COLS.map((k) => [k, c[k] === "" ? null : c[k] ?? null])) });

/** One line for lists and the review page: name (role) · email · phone. */
export function contactLine(c) {
  const role = c.role ? ` (${t(`role.${c.role}`)})` : "";
  return [`${c.full_name || "—"}${role}`, c.email, c.phone].filter(Boolean).join(" · ");
}
