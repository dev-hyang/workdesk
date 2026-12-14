// Cards of the Machines & systems page (vault_item kind host): a name, where it is (host name / IP, optional), who signs in, the encrypted secret, the expiry.
import { esc } from "../core/util.js";
import { t } from "../core/i18n.js";
import { secretBoxHtml } from "./credView.js";
import { badge, btn, kvLine, urlLine } from "./detailParts.js";
import { ENV_TONE } from "./enums.js";
import { expiryKv } from "./expiryParts.js";

const envBadge = (it) => (it.env ? badge(ENV_TONE[it.env], t(`env.${it.env}`), 'data-size="sm"') : "");

function hostCard(it) {
  const hostPort = [it.host, it.port].filter(Boolean).join(":");
  const meta = [kvLine(t("f.hostname"), hostPort, "copy"), kvLine(t("f.username"), it.username, "copy"), kvLine(t("f.notes"), it.notes), expiryKv("vault_item", it)].join("");
  return `<li class="card item" data-item="${it.id}"><div class="cred-head"><span class="item-title"><strong>${esc(it.label)}</strong> ${envBadge(it)}</span>${btn("edit-item", t("common.edit"), `data-id="${it.id}"`, "ghost")}</div>
    ${urlLine(t("f.login_url"), it.url)}<dl class="kv">${meta}${secretBoxHtml(it)}</dl></li>`;
}

/** One card per entry (searchItems order). */
export const hostCardsHtml = (list) => list.map(hostCard).join("");
