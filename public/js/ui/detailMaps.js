// Detail page section: the platform's tenant mappings as row cards (click a card to edit it).
import { esc } from "../core/util.js";
import { t } from "../core/i18n.js";
import { childrenOf } from "../core/state.js";
import { showMapping } from "../core/wizardLogic.js";
import { mapCardHtml } from "./mapCard.js";
import { btn } from "./detailParts.js";

export function mapsHtml(p) {
  const maps = childrenOf("tenant_map", p.id);
  if (!showMapping(p, maps)) return "";
  const empty = `<small>${esc(t("map.empty"))}</small>`;
  return `<section class="card"><div class="card-head"><div><h3>${esc(t("map.titleMany"))}</h3><small class="muted">${esc(t("map.hintMany"))}</small></div>${btn("add-map", t("map.add"))}</div>
    ${maps.length ? `<ul class="map-list">${maps.map((m) => mapCardHtml(m, p.name)).join("")}</ul>` : empty}</section>`;
}
