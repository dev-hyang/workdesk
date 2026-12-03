// 我的 › Release notes: what changed in each version, in the current language.
import { esc } from "../core/util.js";
import { t, getLang } from "../core/i18n.js";
import { APP_VERSION } from "../core/version.js";
import { RELEASES } from "./releasesData.js";

const TONE = { new: "ok", better: "accent", fix: "warn" };

export function renderReleases(root) {
  const lang = getLang() === "zh" ? "zh" : "en";
  const card = (r) => `<section class="card"><div class="card-head"><h3>${esc(r.title[lang])}</h3><span class="ui-badge" data-tone="neutral" data-size="sm">v${esc(r.v)}${r.v === APP_VERSION ? ` · ${esc(t("rel.current"))}` : ""}</span></div>
    <ul class="rel">${r.items.map((i) => `<li><span class="ui-badge" data-tone="${TONE[i.k] || "neutral"}" data-size="sm">${esc(t(`rel.${i.k}`))}</span> ${esc(i[lang])}</li>`).join("")}</ul></section>`;
  root.innerHTML = `<div class="page-head"><h1>${esc(t("me.releases"))}</h1></div>${RELEASES.map(card).join("")}`;
}
