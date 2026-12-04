// Wizard step 3: contacts of the party side and of the Lessen side (one list each, one shared form, inline editor).
import { esc } from "../core/util.js";
import { t } from "../core/i18n.js";
import { contactsOf, tenantContactsOf, CONTACT_SIDES, blankContact } from "../core/wizardLogic.js";
import { field } from "./formFields.js";
import { contactFields, contactLine } from "./contactFields.js";
import { pickHtml } from "./contactPick.js";

const TITLE = { party: "wiz.cParty", lessen: "wiz.cLessen" };

export function editorHtml(w) {
  const { draft, isNew, side } = w.cedit;
  const pick = isNew ? pickHtml(w) : "";
  const grid = `<div class="grid">${pick}${contactFields(side).map((f) => field(f, draft)).join("")}</div>`;
  const remove = isNew ? "" : `<button type="button" class="ui-btn" data-tone="danger" data-act="contact-remove">${esc(t("map.remove"))}</button>`;
  return `<li class="map-editor-li"><form class="map-editor contact-editor" autocomplete="off" aria-label="${esc(t(isNew ? "contact.new" : "contact.edit"))}">${grid}
    <div class="map-editor-acts">${remove}<span class="grow"></span><button type="button" class="ui-btn" data-tone="ghost" data-act="contact-cancel">${esc(t("common.cancel"))}</button><button type="submit" class="ui-btn" data-tone="primary">${esc(t("map.done"))}</button></div></form></li>`;
}

function rowHtml(c, open) {
  const sub = [c.address, c.notes].filter(Boolean).map(esc).join(" · ");
  return `<li class="ui-row" data-variant="card"><button type="button" class="contact-open" data-act="open-contact" data-id="${esc(c.id)}" aria-expanded="${open}"><strong>${esc(contactLine(c))}</strong>${sub ? `<small>${sub}</small>` : ""}</button></li>`;
}

function sectionHtml(w, side) {
  const list = contactsOf(w.contacts, side), editing = w.cedit && !w.cedit.mapId && w.cedit.side === side ? w.cedit : null;
  const rows = list.map((c) => (editing?.id === c.id ? editorHtml(w) : rowHtml(c, false))).join("");
  const adding = editing?.isNew ? editorHtml(w) : "";
  const empty = !list.length && !adding ? `<li class="empty"><small>${esc(t("wiz.cEmpty"))}</small></li>` : "";
  const add = w.cedit ? "" : `<button type="button" class="ui-btn" data-size="sm" data-act="add-contact" data-side="${side}">${esc(t("contact.add"))}</button>`;
  return `<section class="card"><div class="card-head"><h3>${esc(t(TITLE[side]))}</h3>${add}</div><ul class="map-list">${rows}${adding}${empty}</ul></section>`;
}

export const contactsStepHtml = (w) => CONTACT_SIDES.map((s) => sectionHtml(w, s)).join("");

/** The optional contacts of one tenant mapping, shown under its editor: the source tenant's contact and the Lessen owner. */
export function tenantContactsHtml(w, mapId) {
  const list = tenantContactsOf(w.contacts, mapId), here = w.cedit?.mapId === mapId;
  const rows = list.map((c) => (here && w.cedit.id === c.id ? editorHtml(w) : rowHtml(c, false))).join("");
  const adding = here && w.cedit.isNew ? editorHtml(w) : "";
  const add = (side, key) => `<button type="button" class="ui-btn" data-size="sm" data-act="add-contact" data-side="${side}" data-map="${esc(mapId)}">${esc(t(key))}</button>`;
  const btns = w.cedit ? "" : `<span class="acts">${add("party", "wiz.addSrcContact")}${add("lessen", "wiz.addOwner")}</span>`;
  return `<li class="map-editor-li"><div class="tcontacts"><div class="card-head"><div><h4 class="fsec">${esc(t("wiz.tContacts"))}</h4><small class="muted">${esc(t("wiz.tContactsHint"))}</small></div>${btns}</div>
    <ul class="map-list">${rows}${adding}${!list.length && !adding ? `<li class="empty"><small>${esc(t("wiz.cEmpty"))}</small></li>` : ""}</ul></div></li>`;
}

/** Start (or toggle) the inline editor: add = new contact of `side` (mapId = of that tenant mapping), else the contact with `id`. */
export function openContactEditor(w, { id, side, uuid, mapId = null }) {
  if (id) { const c = w.contacts.find((x) => x.id === id); w.cedit = w.cedit?.id === id ? null : { id, side: c.side, mapId: c.map_id || null, isNew: false, draft: { ...c } }; return; }
  w.cedit = { id: uuid, side, mapId, isNew: true, draft: blankContact(uuid, side, mapId) };
}

/** Put the editor's draft into the list. */
export function commitContact(w) {
  const d = { ...w.cedit.draft }, i = w.contacts.findIndex((c) => c.id === d.id);
  if (i >= 0) w.contacts[i] = d; else w.contacts.push(d);
  w.cedit = null;
}

export const removeContact = (w) => { w.contacts = w.contacts.filter((c) => c.id !== w.cedit.id); w.cedit = null; };
