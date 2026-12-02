import { esc, toast, copyText } from "../core/util.js";
import { t } from "../core/i18n.js";
import { data, partyById } from "../core/state.js";
import { formMenu } from "../../shared/ui-form.js";
import { openConfirm } from "./formKit.js";
import { deleteRow } from "../core/api.js";
import { refresh } from "../core/state.js";
import { partyForm, contactForm, envForm, credForm } from "./forms.js";
import { profileHtml, contactsHtml, envsHtml, badge } from "./detailParts.js";
import { traceHtml } from "./traceParts.js";
import { traceForm, jiraBaseForm } from "./traceForms.js";
import { revealInto, hideBox, copySecret } from "./credView.js";
import { STATUS_TONE } from "./enums.js";

const byId = (table, id) => data[table].find((r) => r.id === id);

export function renderDetail(root, id) {
  const p = partyById(id);
  if (!p) { root.innerHTML = `<a class="back" href="#/clients">‹ ${esc(t("common.back"))}</a><div class="empty"><strong>${esc(t("err.notFound"))}</strong></div>`; return; }
  const menu = formMenu([{ label: t("common.delete"), attrs: 'data-act="del-party"', tone: "danger" }], { label: t("common.more") });
  root.innerHTML = `<a class="back" href="#/clients">‹ ${esc(t("common.back"))}</a>
    <div class="page-head"><div><h1>${esc(p.name)}</h1><div class="badges">${badge("neutral", t(`kind.${p.kind}`))}${p.short_name ? badge("neutral", p.short_name, "data-outline") : ""}</div></div>
    <span class="acts"><button type="button" class="ui-btn" data-tone="primary" data-act="edit-party">${esc(t("common.edit"))}</button>${menu}</span></div>
    ${profileHtml(p)}${envsHtml(p)}${traceHtml(p)}${contactsHtml(p)}`;
  root.onclick = (e) => onClick(e, p);
}

async function onClick(e, p) {
  const b = e.target.closest("[data-act]");
  if (!b) return;
  const { act, id, side, env, val, k } = b.dataset;
  const box = b.closest(".secret-box");
  switch (act) {
    case "edit-party": return partyForm(p);
    case "del-party": return openConfirm({
      title: t("common.confirmDelete", { name: p.name }), message: t("common.confirmDeleteMsg"), okLabel: t("common.delete"),
      onOk: async () => { await deleteRow("party", p.id); await refresh(); location.hash = "#/clients"; toast(t("common.deleted")); },
    });
    case "add-trace": return traceForm(p.id);
    case "edit-trace": return traceForm(p.id, byId("trace", id));
    case "jira-base": return jiraBaseForm();
    case "add-contact": return contactForm(p.id, side);
    case "edit-contact": return contactForm(p.id, side, byId("contact", id));
    case "add-env": return envForm(p.id);
    case "edit-env": return envForm(p.id, byId("environment", id));
    case "add-cred": return credForm(p.id, env);
    case "edit-cred": return credForm(p.id, null, byId("credential", id));
    case "copy": return toast((await copyText(val)) ? t("common.copied") : t("err.generic", { msg: "clipboard" }));
    case "reveal": return revealInto(box, byId("credential", id));
    case "hide": return hideBox(box);
    case "copy-secret": return copySecret(box, k);
  }
}
