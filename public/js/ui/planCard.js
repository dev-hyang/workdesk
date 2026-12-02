// "Today's report" card: just a saved hyperlink (e.g. the Notion partner report). Nothing is fetched from Notion.
import { esc, safeHref, toast } from "../core/util.js";
import { t } from "../core/i18n.js";
import { data } from "../core/state.js";
import { savePlanUrl } from "../core/api.js";

const btn = (act, label, tone = "ghost") => `<button type="button" class="ui-btn" data-size="sm" data-tone="${tone}" data-act="${act}">${esc(label)}</button>`;

function formHtml(current) {
  return `<p class="muted">${esc(t("plan.hint"))}</p>
    <form class="inline-form"><input name="url" type="url" value="${esc(current || "")}" placeholder="https://www.notion.so/…" aria-label="${esc(t("plan.urlLabel"))}" required autocomplete="off">
    <button type="submit" class="ui-btn" data-tone="primary">${esc(t("plan.save"))}</button></form>`;
}

function linkHtml(url) {
  const href = safeHref(url);
  return `<a class="ui-btn report-link" data-tone="primary" href="${esc(href)}" target="_blank" rel="noopener noreferrer">${esc(t("plan.open"))} ↗</a>
    <div class="card-head report-acts"><span class="acts">${btn("plan-change", t("plan.change"))}${btn("plan-remove", t("plan.remove"))}</span></div>`;
}

/** Fills `host`; re-renders itself after every change. */
export function renderPlanCard(host, editing = false) {
  const url = data.meta.plan_url;
  host.innerHTML = `<div class="card-head"><h3>${esc(t("plan.title"))}</h3></div>${url && !editing ? linkHtml(url) : formHtml(url)}`;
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
