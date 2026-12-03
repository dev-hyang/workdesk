// Integrations › Clients / Vendors: dashboard card, filter bar, row cards.
import { esc } from "../core/util.js";
import { t } from "../core/i18n.js";
import { data, partyById } from "../core/state.js";
import { searchParties } from "../core/search.js";
import { partyForm } from "./forms.js";
import { toggleActive } from "./partyActions.js";
import { statsHtml } from "./partyStats.js";
import { cardHtml } from "./partyCard.js";
import { filterBarHtml, syncFilterBar } from "./filterBar.js";
import { stageOpts } from "../core/enumLabels.js";
import { fabHtml } from "./fab.js";
import { STATUSES, STAGES, ENVS, PLATFORMS, opts } from "./enums.js";

const fresh = () => ({ q: "", status: "", stage: "", env: "", platform: "", period: "all" });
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

function paint(root, kind) {
  const view = views[kind], kinds = KINDS_OF[kind];
  const all = data.party.filter((p) => kinds.includes(p.kind));
  root.querySelector("#stats").innerHTML = statsHtml(all, searchParties(data, { kind: kinds, period: view.period }), view);
  syncFilterBar(root, view, fieldsFor());
  const found = searchParties(data, { ...view, kind: kinds });
  root.querySelector("#res").innerHTML = found.map(cardHtml).join("")
    || `<li class="empty"><strong>${esc(t(all.length ? "list.empty" : "list.noData"))}</strong>${esc(t(all.length ? "list.emptyHint" : "list.noDataHint"))}</li>`;
  root.querySelector("#count").textContent = t("list.count", { n: found.length });
}

export function renderPartyList(root, kind) {
  const view = views[kind];
  root.innerHTML = `<div class="page-head"><h1>${esc(t(kind === "client" ? "int.clients" : "int.vendors"))}</h1><button type="button" class="ui-btn hide-phone" data-tone="primary" data-act="new">+ ${esc(t("common.new"))}</button></div>
    <section class="card" id="stats"></section>
    ${filterBarHtml({ placeholder: t("list.search"), values: view, fields: fieldsFor() })}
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
  const view = views[kind], { act, id, stage } = b.dataset, p = id && partyById(id);
  if (act === "new") return partyForm(null, { kind });
  if (act === "stat-stage") { view.stage = view.stage === stage ? "" : stage; return paint(root, kind); }
  if (act === "open") location.hash = `#/p/${encodeURIComponent(id)}`;
  if (act === "edit") partyForm(p);
  if (act === "vaults") location.hash = `#/int/vaults/${encodeURIComponent(id)}`;
  if (act === "toggle") toggleActive(p);
}
