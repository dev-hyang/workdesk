// Environment marks for portals: a badge (Dev / Stage / Prod, Prod in the danger tone with a warning title) and the Open buttons of a family card.
import { esc, safeHref } from "../core/util.js";
import { t } from "../core/i18n.js";
import { ENV_TONE } from "./enums.js";

/** Small badge for one environment; the text always names it, colour is only a second cue. */
export const envBadge = (env, size = "sm") => (env
  ? `<span class="ui-badge lenv-b" data-env="${esc(env)}" data-tone="${ENV_TONE[env] || "neutral"}" data-size="${size}" data-outline${env === "live" ? ` title="${esc(t("lenv.prodWarn"))}"` : ""}>${esc(t(`lenv.${env}`))}</span>`
  : "");

/** One Open button of a family card: env label (or the portal's own title when it has no environment), opens in a new tab and counts as a use. */
export function envButton(l, name) {
  const label = l.env ? t(`lenv.${l.env}`) : l.title, href = safeHref(l.url);
  const aria = t("lenv.open", { name, env: label }), tip = [l.url, l.username].filter(Boolean).join(" · ");
  const inner = `${l.env === "live" ? '<span aria-hidden="true">⚠ </span>' : ""}${esc(label)} <span aria-hidden="true">↗</span>`;
  const attrs = `class="ui-btn lenv-btn" data-size="sm" data-env="${esc(l.env || "")}" data-link="${esc(l.id)}" title="${esc(tip)}" aria-label="${esc(aria)}"`;
  return href ? `<a ${attrs} href="${esc(href)}" target="_blank" rel="noopener noreferrer">${inner}</a>` : `<span ${attrs}>${inner}</span>`;
}

/** The row of Open buttons; a divider sits before Prod so it is never next to Stage by accident. */
export const envButtons = (links, name) => `<div class="lenv-row">${links.map((l) => `${l.env === "live" && links.length > 1 ? '<span class="lenv-sep" aria-hidden="true"></span>' : ""}${envButton(l, name)}`).join("")}</div>`;
