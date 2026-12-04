// Dashboard card on the Clients / Vendors pages: counts by stage and platform type, with a time filter.
import { esc } from "../core/util.js";
import { t } from "../core/i18n.js";
import { periodOptions, integrationStats } from "../core/stats.js";
import { stageLabel } from "../core/enumLabels.js";
import { STAGES, STAGE_TONE, PLATFORMS } from "./enums.js";

const periodLabel = (p) => (p === "all" ? t("stats.all") : p.includes("Q") ? p.replace("-", " ") : p);

/** A number tile. With `attrs` it is a button: every tile of the card filters the list (Total clears the card filters). */
function tile(num, label, attrs = "", tone = "") {
  const tag = attrs ? 'button type="button"' : "div";
  return `<${tag} class="stat"${tone ? ` data-tone="${tone}"` : ""} ${attrs}><b>${num}</b><small>${esc(label)}</small></${attrs ? "button" : "div"}>`;
}

/** all = every party of the page (feeds the period list); parties = those inside the chosen period. */
export function statsHtml(all, parties, view) {
  const s = integrationStats(parties);
  const opts = periodOptions(all).map((p) => `<option value="${p}"${view.period === p ? " selected" : ""}>${esc(periodLabel(p))}</option>`).join("");
  const press = (on) => `aria-pressed="${on}"`;
  const stages = STAGES.map((k) => tile(s.byStage[k], stageLabel(k), `data-act="stat-stage" data-stage="${k}" ${press(view.stage === k)}`, STAGE_TONE[k])).join("");
  const plats = PLATFORMS.map((k) => tile(s.byPlatform[k], t(`platform.${k}`), `data-act="stat-platform" data-platform="${k}" ${press(view.platform === k)}`)).join("");
  const none = !view.stage && !view.status && !view.platform;
  return `<div class="card-head"><h3>${esc(t("stats.title"))}</h3>
      <select data-f="period" aria-label="${esc(t("stats.period"))}">${opts}</select></div>
    <div class="stats">${tile(s.total, t("stats.total"), `data-act="stat-reset" ${press(none)}`)}${tile(s.active, t("stats.active"), `data-act="stat-status" data-status="activated" ${press(view.status === "activated")}`)}${stages}${plats}</div>`;
}
