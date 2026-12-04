// Integrations › Clients / Vendors: dashboard card, filter bar, row cards.
import { esc } from "../core/util.js";
import { t } from "../core/i18n.js";
import { data, partyById } from "../core/state.js";
import { searchParties } from "../core/search.js";
import { clientEntries } from "../core/tenantView.js";
import { tenantCardHtml } from "./tenantCard.js";
import { partyForm } from "./forms.js";
import { toggleActive } from "./partyActions.js";
import { statsHtml } from "./partyStats.js";
import { cardHtml } from "./partyCard.js";
import { filterBarHtml, syncFilterBar } from "./filterBar.js";
import { stageOpts } from "../core/enumLabels.js";
import { fabHtml } from "./fab.js";
import { STATUSES, STAGES, ENVS, PLATFORMS, opts } from "./enums.js";

const MODE_KEY = "workdesk.listView";
const fresh = () => ({ q: "", status: "", stage: "", env: "", platform: "", period: "all", mode: localStorage.getItem(MODE_KEY) === "client" ? "client" : "platform" });
// Module-level per kind so filters survive re-renders (e.g. after saving) and tab switches.
const views = { client: fresh(), vendor: fresh() };
const KINDS_OF = { client: ["client", "internal"], vendor: ["vendor"] };   // internal systems are listed with clients

/** The dropdowns that live in the filter panel (period belongs to the stats card, q to the search box). */
const fieldsFor = () => [
  { name: "stage", label: t("filter.stage"), options: stageOpts(STAGES) },
  { name: "env", label: t("filter.env"), options: opts("env", ENVS) },
  { name: "platform", label: t("filter.platform"), options: opts("platform", PLATFORMS) },
  { name: "status", label: t("filter.status"), options: opts("status", STATUSES) },
];

/** Platform view: one card per party with its tenants nested. Client view: one card per tenant mapping. */
function resultCards(view, kinds) {
  const found = searchParties(data, { ...view, kind: kinds });
  if (view.mode !== "client") return { cards: found.map((p) => cardHtml(p, true)), n: found.length };
  const matched = view.q.trim() ? new Set(found.map((p) => p.id)) : null;
  const entries = clientEntries(data, searchParties(data, { ...view, q: "", kind: kinds }), matched, view.q);
  return { cards: entries.map((e) => (e.map ? tenantCardHtml(e.map, e.party) : cardHtml(e.party))), n: entries.length };
}

const modeSwitch = (view) => `<button type="button" class="lang-switch sw-wide" role="switch" aria-checked="${view.mode === "client"}" data-act="mode" aria-label="${esc(t("view.title"))}"><span>${esc(t("view.platform"))}</span><span>${esc(t("view.client"))}</span></button>`;

function paint(root, kind) {
  const view = views[kind], kinds = KINDS_OF[kind];
  const all = data.party.filter((p) => kinds.includes(p.kind));
  root.querySelector("#stats").innerHTML = statsHtml(all, searchParties(data, { kind: kinds, period: view.period }), view);
  syncFilterBar(root, view, fieldsFor());
  const { cards, n } = resultCards(view, kinds);
  root.querySelector("#res").innerHTML = cards.join("")
    || `<li class="empty"><strong>${esc(t(all.length ? "list.empty" : "list.noData"))}</strong>${esc(t(all.length ? "list.emptyHint" : "list.noDataHint"))}</li>`;
  root.querySelector("#count").textContent = t("list.count", { n });
  root.querySelector("[data-act=mode]")?.setAttribute("aria-checked", String(view.mode === "client"));
}

export function renderPartyList(root, kind) {
  const view = views[kind];
  root.innerHTML = `<div class="page-head"><h1>${esc(t(kind === "client" ? "int.clients" : "int.vendors"))}</h1><button type="button" class="ui-btn hide-phone" data-tone="primary" data-act="new">+ ${esc(t("common.new"))}</button></div>
    <section class="card" id="stats"></section>
    ${filterBarHtml({ placeholder: t("list.search"), values: view, fields: fieldsFor(), extra: modeSwitch(view) })}
    <small id="count" aria-live="polite"></small><ul class="list pcards" id="res"></ul>${fabHtml("new")}`;
  paint(root, kind);
  root.oninput = root.onchange = (e) => {
    const f = e.target.dataset.f;
    if (!f) return;
    view[f] = e.target.value;
    paint(root, kind);
  };
  root.onclick = (e) => onClick(e, root, kind);
}

function onClick(e, root, kind) {
  const b = e.target.closest("[data-act]");
  if (!b) return;
  const view = views[kind], { act, id, stage, status, platform } = b.dataset, p = id && partyById(id);
  if (act === "new") return partyForm(null, { kind });
  if (act === "mode") { view.mode = view.mode === "client" ? "platform" : "client"; localStorage.setItem(MODE_KEY, view.mode); return paint(root, kind); }
  if (act === "stat-stage") { view.stage = view.stage === stage ? "" : stage; return paint(root, kind); }
  if (act === "stat-status") { view.status = view.status === status ? "" : status; return paint(root, kind); }
  if (act === "stat-platform") { view.platform = view.platform === platform ? "" : platform; return paint(root, kind); }
  if (act === "stat-reset") { Object.assign(view, { stage: "", status: "", platform: "" }); return paint(root, kind); }
  if (act === "open") location.hash = `#/p/${encodeURIComponent(id)}`;
  if (act === "edit") partyForm(p);
  if (act === "vaults") location.hash = `#/int/vaults/${encodeURIComponent(id)}`;
  if (act === "toggle") toggleActive(p);
}
