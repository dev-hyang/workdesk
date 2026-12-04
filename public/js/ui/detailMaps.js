// Detail page section: the platform's tenant mappings as row cards (click a card to edit it).
import { esc } from "../core/util.js";
import { t } from "../core/i18n.js";
import { childrenOf } from "../core/state.js";
import { showMapping } from "../core/wizardLogic.js";
import { mapCardHtml } from "./mapCard.js";
import { tenantContacts } from "../core/tenantView.js";
import { data } from "../core/state.js";
import { btn, personHtml } from "./detailParts.js";

/** The optional contacts of one tenant mapping (source tenant's contact, Lessen owner) under its card. */
function tenantPeopleHtml(p, m) {
  const list = tenantContacts(data, m.id), add = (side, key) => btn("add-contact", t(key), `data-side="${side}" data-map="${esc(m.id)}"`, "ghost");
  return `<li class="map-people"><div class="card-head"><small class="muted">${esc(t("wiz.tContacts"))}</small><span class="acts">${add("party", "wiz.addSrcContact")}${add("lessen", "wiz.addOwner")}${btn("add-cred", t("add.cred"), `data-env="" data-map="${esc(m.id)}"`, "ghost")}</span></div>
    ${list.length ? `<ul class="people">${list.map((c) => personHtml(c, t(c.side === "party" ? "wiz.srcShort" : "wiz.ownerShort"))).join("")}</ul>` : ""}</li>`;
}

export function mapsHtml(p) {
  const maps = childrenOf("tenant_map", p.id);
  if (!showMapping(p, maps)) return "";
  const empty = `<small>${esc(t("map.empty"))}</small>`;
  return `<section class="card"><div class="card-head"><div><h3>${esc(t("map.titleMany"))}</h3><small class="muted">${esc(t("map.hintMany"))}</small></div>${btn("add-map", t("map.add"))}</div>
    ${maps.length ? `<ul class="map-list">${maps.map((m) => mapCardHtml(m, p.name) + tenantPeopleHtml(p, m)).join("")}</ul>` : empty}</section>`;
}
