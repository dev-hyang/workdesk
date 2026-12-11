// The credentials list of Vaults, grouped by client / vendor: a heading per party (fold / open, remembered on this device),
// at most LIMIT cards until "Show N more". Searching or filtering shows every group open and in full.
import { esc } from "../core/util.js";
import { t } from "../core/i18n.js";
import { data } from "../core/state.js";
import { credEnv } from "../core/credSearch.js";
import { groupByParty, isVaultFolded } from "../core/vaultGroups.js";
import { cutCards } from "../core/linkFold.js";
import { badge, btn, kvLine, scopeBadge } from "./detailParts.js";
import { secretBoxHtml } from "./credView.js";
import { signInRowsHtml } from "./loginView.js";
import { ENV_TONE } from "./enums.js";
import { expiryKv } from "./expiryParts.js";
import { countBadge } from "./linksStats.js";

const KEY = "wd-vault-fold";
const prefs = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
const opened = new Set();   // parties whose "Show more" was used on this visit

export function setVaultFolded(key, folded) {
  const p = prefs();
  p[key] = folded ? 1 : 0;
  try { localStorage.setItem(KEY, JSON.stringify(p)); } catch { /* private mode: not remembered */ }
}
export const showAllCreds = (key) => opened.add(key);

/** One credential card; `partyLine` = show its client / vendor (only when the list is not grouped). */
export function credCardHtml({ cred, party }, partyLine = false) {
  const env = credEnv(data, cred);
  const meta = [signInRowsHtml(cred), kvLine(t("f.account"), cred.username, "copy"), kvLine(t("f.client_id"), cred.client_id, "copy"), kvLine(t("f.notes"), cred.notes), expiryKv("credential", cred)].join("");
  return `<li class="card item" data-cred="${cred.id}"><div class="cred-head"><span class="item-title"><strong>${esc(cred.label)}</strong>
    ${badge("neutral", t(`ckind.${cred.kind}`), 'data-size="sm"')}${env ? badge(ENV_TONE[env], t(`env.${env}`), 'data-size="sm"') : ""}${scopeBadge(cred)}</span>${btn("edit-cred", t("common.edit"), `data-id="${cred.id}"`, "ghost")}</div>
    ${partyLine ? `<a class="vault-party" href="#/p/${encodeURIComponent(party.id)}">${esc(party.name)} · ${esc(t(`kind.${party.kind}`))}</a>` : ""}
    <dl class="kv">${meta}${secretBoxHtml(cred)}</dl></li>`;
}

function headHtml(g, folded) {
  const name = `<span class="vgrp-name">${esc(g.party.name)}</span> ${badge("neutral", t(`kind.${g.party.kind}`), 'data-size="sm" data-outline')} ${countBadge(g.rows.length)}`;
  const open = `<a class="vgrp-open" href="#/p/${encodeURIComponent(g.key)}" aria-label="${esc(g.party.name)}">${esc(t("vaults.openParty"))} ›</a>`;
  return `<h3 class="vgrp-h"><button type="button" class="grp-tog" data-act="vgrp-fold" data-key="${esc(g.key)}" aria-expanded="${!folded}"><span class="grp-chev" aria-hidden="true"></span>${name}</button>${open}</h3>`;
}

function sectionHtml(g, p, all) {
  const folded = isVaultFolded(g.key, p, all);
  if (folded) return `<section class="vgrp" data-folded="1">${headHtml(g, true)}</section>`;
  const cut = all || opened.has(g.key) ? { parts: [{ cards: g.rows }], hidden: 0 } : cutCards([{ cards: g.rows }]);
  const more = cut.hidden ? `<button type="button" class="ui-btn grp-more" data-tone="ghost" data-act="vgrp-more" data-key="${esc(g.key)}">${esc(t("links.showMore", { n: cut.hidden }))}</button>` : "";
  return `<section class="vgrp">${headHtml(g, false)}<ul class="items vgrid">${cut.parts[0].cards.map((r) => credCardHtml(r)).join("")}</ul>${more}</section>`;
}

/** found = searchCreds() rows; all = a search or filter is on (everything open). One party in view: no grouping needed. */
export function credSectionsHtml(found, all) {
  const groups = groupByParty(found), p = prefs();
  return groups.map((g) => sectionHtml(g, p, all)).join("");
}
