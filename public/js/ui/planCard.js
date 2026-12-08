// "Today's report" card: just a saved hyperlink (e.g. the Notion partner report). Nothing is fetched from Notion.
import { esc, safeHref, toast } from "../core/util.js";
import { t } from "../core/i18n.js";
import { data } from "../core/state.js";
import { savePlanUrl } from "../core/employerMeta.js";

/** Text label on a laptop, a small icon on a phone (CSS), so the report stays one flat row. */
const btn = (act, label, icon) => `<button type="button" class="ui-btn" data-size="sm" data-tone="ghost" data-act="${act}" aria-label="${esc(label)}" title="${esc(label)}"><span class="lbl">${esc(label)}</span><span class="ic" aria-hidden="true">${icon}</span></button>`;

const title = () => `<strong class="plan-t">📋 ${esc(t("plan.title"))}</strong>`;

function formHtml(current) {
  return `<form class="plan-row">${title()}<input name="url" type="url" value="${esc(current || "")}" placeholder="https://www.notion.so/…" title="${esc(t("plan.hint"))}" aria-label="${esc(t("plan.urlLabel"))}" required autocomplete="off">
    <button type="submit" class="ui-btn" data-tone="primary">${esc(t("plan.save"))}</button></form>`;
}

function linkHtml(url) {
  const href = safeHref(url);
  return `<div class="plan-row">${title()}<a class="ui-btn" data-tone="primary" href="${esc(href)}" target="_blank" rel="noopener noreferrer"><span class="lbl">${esc(t("plan.open"))} ↗</span><span class="ic">${esc(t("plan.openShort"))} ↗</span></a>
    <span class="acts">${btn("plan-change", t("plan.change"), "✎")}${btn("plan-remove", t("plan.remove"), "✕")}</span></div>`;
}

/** Fills `host`; re-renders itself after every change. */
export function renderPlanCard(host, editing = false) {
  const url = data.meta.plan_url;
  host.innerHTML = url && !editing ? linkHtml(url) : formHtml(url);
  host.onclick = (e) => {
    const act = e.target.closest("[data-act]")?.dataset.act;
    if (act === "plan-change") renderPlanCard(host, true);
    if (act === "plan-remove") save(host, "");
  };
  host.onsubmit = (e) => { e.preventDefault(); save(host, new FormData(e.target).get("url")); };
}

async function save(host, value) {
  try {
    await savePlanUrl(value);
    if (value) data.meta.plan_url = String(value).trim(); else delete data.meta.plan_url;
    renderPlanCard(host);
    toast(t("common.saved"));
  } catch (ex) { toast(t("plan.bad")); }
}
