// Today › Needs attention: ignore one expiry (⊘) and bring it back (↺). The record remembers the ignored date in remind_off,
// so the reminder stays quiet only for that date: editing the date or pressing Renewed reminds again. Nothing is deleted.
import { esc, toast } from "../core/util.js";
import { t } from "../core/i18n.js";
import { data, refresh } from "../core/state.js";
import { saveRow } from "../core/api.js";
import { remKey } from "../core/reminders.js";
import { leftText } from "./expiryParts.js";

/** The ⊘ button of one reminder row (icon; the accessible name says what is ignored). */
export const ignoreBtn = (table, rec, name) =>
  `<button type="button" class="ui-btn rem-off" data-size="sm" data-tone="ghost" data-act="rem-off" data-table="${table}" data-id="${esc(rec.id)}" title="${esc(t("rem.ignore"))}" aria-label="${esc(t("rem.ignoreName", { name }))}">⊘</button>`;

const ignoredRow = ({ table, rec, name, href, daysLeft }) => `<li><a href="${href}"><small class="muted">${esc(t(remKey(table, rec)))}</small> <span>${esc(name)}</span></a>
  <span class="rem-act"><small class="muted">${esc(leftText(daysLeft))}</small><button type="button" class="ui-btn" data-size="sm" data-tone="ghost" data-act="rem-on" data-table="${table}" data-id="${esc(rec.id)}" aria-label="${esc(t("rem.restoreName", { name }))}">↺ ${esc(t("rem.restore"))}</button></span></li>`;

/** "Ignored (n)" under the list: folded by default; open it to see and restore them. Empty string when nothing is ignored. */
export const ignoredHtml = (list) => (list.length
  ? `<details class="rem-ignored"><summary>${esc(t("rem.ignored", { n: list.length }))}</summary><ul class="rem">${list.map(ignoredRow).join("")}</ul></details>` : "");

async function setIgnored(table, rec, on) {
  const { id, created_at, updated_at, ...row } = rec;   // eslint-disable-line no-unused-vars
  await saveRow(table, id, { ...row, remind_off: on ? rec.expires_on : null });
  await refresh();
  window.dispatchEvent(new Event("data-changed"));
  toast(t(on ? "rem.ignoredToast" : "rem.restoredToast"));
}

/** Click handler piece: true when the click was ⊘ or ↺ (and it was handled). */
export function onRemIgnoreClick(e) {
  const b = e.target.closest("[data-act=rem-off],[data-act=rem-on]");
  if (!b) return false;
  const rec = (data[b.dataset.table] || []).find((r) => r.id === b.dataset.id);
  if (rec) setIgnored(b.dataset.table, rec, b.dataset.act === "rem-off").catch((err) => toast(t("err.generic", { msg: err.message })));
  return true;
}
