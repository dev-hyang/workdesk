// Quick link detail page (#/links/<id>): what the portal is, where it lives, with Edit in the top-right corner.
import { esc, safeHref, copyText, toast } from "../core/util.js";
import { t, getLang } from "../core/i18n.js";
import { data } from "../core/state.js";
import { track } from "../core/track.js";
import { groupLabelOf } from "../core/linkGroups.js";
import { KNOWN_TAGS } from "../core/linkImport.js";
import { linkForm, envCopyForm } from "./linkForms.js";
import { envBadge, envSwitchHtml } from "./linkEnv.js";
import { siblingsOf } from "../core/linkFamily.js";
import { seqPair } from "./listNav.js";
import { kvLine } from "./detailParts.js";
import { methodOf } from "../core/loginModel.js";
import { signInRowsHtml } from "./loginView.js";
import { revealInto, hideBox, copySecret, secretBoxHtml } from "./credView.js";
import { expiryKv, onRenewClick } from "./expiryParts.js";
import { saveRow } from "../core/api.js";
import { archiveBody, isArchived } from "../core/linkArchive.js";
import { changed } from "./linkForms.js";

const lang = () => (getLang() === "zh" ? "zh" : "en");
const tagName = (k) => (KNOWN_TAGS.includes(k) ? t(`tag.${k}`) : k);

/** The address, then a compact Open button right behind it (replaces the big button under the card). */
function urlCell(l) {
  const href = safeHref(l.url);
  if (!href) return esc(l.url);
  const attrs = `href="${esc(href)}" target="_blank" rel="noopener noreferrer" data-link="${esc(l.id)}"`;
  return `<a ${attrs}>${esc(l.url)}</a><a class="ui-btn url-open" data-size="sm" data-tone="soft" ${attrs} aria-label="${esc(t("links.open"))}">↗ ${esc(t("links.open"))}</a>`;
}

/** The optional saved login: way, provider, extra verification, account (Copy) and the password row (Show / Copy, same as everywhere else). Nothing when the portal has no login. */
const login = (l) => {
  const m = methodOf(l);
  const way = m === "none" && !l.username && !l.secret_enc ? "" : t(`lm.${m}`);
  return signInRowsHtml(l, way) + kvLine(t("f.account"), l.username, "copy") + (l.secret_enc ? secretBoxHtml(l) : "");
};

function rows(l) {
  const group = groupLabelOf(l, data.link_group, lang());
  const tags = (l.tags || []).map((k) => `<span class="ui-badge" data-tone="warn" data-size="sm">${esc(tagName(k))}</span>`).join(" ");
  const note = l.note ? `<span class="pre">${esc(l.note)}</span>` : `<span class="muted">${esc(t("links.noNote"))}</span>`;
  return [[t("f.name"), esc(l.title)], [t("f.url"), urlCell(l), "url-cell"], [t("links.about"), note], [t("f.group"), esc(group || t("links.other"))], l.family ? [t("lenv.family"), esc(l.family)] : null, l.env ? [t("f.env"), envBadge(l.env)] : null, tags ? [t("f.tags"), tags] : null]
    .filter(Boolean).map(([k, v, cls]) => `<dt>${esc(k)}</dt><dd${cls ? ` class="${cls}"` : ""}>${v}</dd>`).join("") + login(l) + expiryKv("quick_link", l);
}

/** Archived: a note on top with Restore. In use: a quiet Archive row under the card (expired for good / vendor no longer used). */
const archTop = (l) => (isArchived(l) ? `<p class="arch-note" role="status"><span>${esc(t("links.archivedOn", { date: l.archived_on.slice(0, 10) }))}</span><button type="button" class="ui-btn" data-size="sm" data-tone="primary" data-act="restore">${esc(t("links.restore"))}</button></p>` : "");
const archFoot = (l) => (isArchived(l) ? "" : `<div class="arch-row"><button type="button" class="ui-btn" data-tone="ghost" data-act="archive">${esc(t("links.archive"))}</button><small class="muted">${esc(t("links.archiveHint"))}</small></div>`);

export function renderLinkPage(root, id) {
  const l = data.quick_link.find((x) => x.id === id);
  if (!l) { location.hash = "#/links"; return; }   // deleted (or a stale link): back to the list
  const back = `<a class="ui-btn" data-tone="ghost" href="#/links" aria-label="${esc(t("common.back"))}">‹ <span>${esc(t("common.back"))}</span></a>`;
  const seq = seqPair("link", id, (x) => data.quick_link.some((q) => q.id === x));
  root.innerHTML = `<div class="page-head"><div class="back-title">${back}<h1>${esc(l.title)}</h1></div></div>
    ${archTop(l)}${envSwitchHtml(l, siblingsOf(l, data.quick_link.filter((x) => x.id === l.id || !isArchived(x))))}${seq.bar}<section class="card"><div class="card-head"><h3>${esc(t("links.section"))}</h3>
      <span class="acts"><button type="button" class="ui-btn" data-tone="soft" data-act="copy-env">${esc(t("lenv.copy"))}</button><button type="button" class="ui-btn" data-tone="primary" data-act="edit-link">${esc(t("common.edit"))}</button></span></div><dl class="kv">${rows(l)}</dl>${archFoot(l)}</section>${seq.row}`;
  const onLink = (e) => { if (e.target.closest("[data-link]")) track("link", id); };
  root.onclick = (e) => { onLink(e); if (!onRenewClick(e)) onAct(e, l); };
  root.onauxclick = onLink;
}

async function onAct(e, l) {
  const b = e.target.closest("[data-act]");
  if (!b) return;
  const { act, val, k } = b.dataset, box = b.closest(".secret-box");
  if (act === "edit-link") return linkForm(l);
  if (act === "copy-env") return envCopyForm(l);
  if (act === "archive" || act === "restore") { await saveRow("quick_link", l.id, archiveBody(l, act === "archive")); return changed(act === "archive" ? "links.archivedDone" : "links.restoredDone"); }
  if (act === "copy") return toast((await copyText(val)) ? t("common.copied") : t("err.generic", { msg: "clipboard" }));
  if (act === "reveal") { track("link", l.id); return revealInto(box, l, { copy: true }); }
  if (act === "hide") return hideBox(box);
  if (act === "copy-secret") return copySecret(box, k);
}
