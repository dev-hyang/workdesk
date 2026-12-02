// Sign-in + two-step verification (TOTP) panel, shared by the cloud page (local mode) and the login gate (web mode).
import { esc } from "../core/util.js";
import { t } from "../core/i18n.js";
import { getCloud } from "../cloud/client.js";

const field = (name, label, attrs) => `<label class="fld"><span>${esc(label)}</span><input name="${name}" ${attrs} required></label>`;
const submit = (label) => `<button type="submit" class="ui-btn" data-tone="primary">${esc(label)}</button>`;
const signOutBtn = `<button type="button" class="ui-btn" data-tone="ghost" data-act="signout">${esc(t("auth.signOut"))}</button>`;
const codeField = () => field("code", t("auth.code"), 'inputmode="numeric" autocomplete="one-time-code" maxlength="8" pattern="[0-9 ]{6,8}"');

function stepHtml(step, enrol) {
  if (step === "signed-out") {
    return `<h3>${esc(t("auth.signInTitle"))}</h3><form class="auth-form">${field("email", t("auth.email"), 'type="email" autocomplete="username"')}${field("password", t("auth.password"), 'type="password" autocomplete="current-password"')}
      <p class="form-err" role="alert" hidden></p><div class="acts">${submit(t("auth.signIn"))}</div></form>`;
  }
  if (step === "need-enroll") {
    return `<h3>${esc(t("auth.enrollTitle"))}</h3><p class="muted">${esc(t("auth.enrollBody"))}</p>
      <div class="qr"><img alt="${esc(t("auth.qrAlt"))}" width="200" height="200"></div>
      <p class="muted">${esc(t("auth.secretLabel"))} <code>${esc(enrol.secret)}</code></p>
      <form class="auth-form">${codeField()}<p class="form-err" role="alert" hidden></p><div class="acts">${submit(t("auth.verify"))}${signOutBtn}</div></form>`;
  }
  return `<h3>${esc(t("auth.codeTitle"))}</h3><form class="auth-form">${codeField()}<p class="form-err" role="alert" hidden></p><div class="acts">${submit(t("auth.verify"))}${signOutBtn}</div></form>`;
}

/** Renders into `host`; calls onReady({ email }) once the session is signed in AND has passed MFA (aal2). */
export async function renderAuthPanel(host, { onReady }) {
  let cloud, st, enrol;
  try {
    cloud = await getCloud();
    st = await cloud.state();
    if (st.step === "ready") return onReady(st);
    if (st.step === "need-enroll") enrol = await cloud.enroll();
  } catch (e) {
    host.innerHTML = `<p class="form-err" role="alert">${esc(t("auth.failed", { msg: e.message }))}</p>`;
    return;
  }
  host.innerHTML = stepHtml(st.step, enrol);
  const qr = host.querySelector(".qr img");
  if (qr && /^data:image\/svg\+xml/.test(enrol.qr)) qr.src = enrol.qr;   // an <img> never runs scripts; anything else is not shown

  const form = host.querySelector("form"), err = host.querySelector(".form-err");
  const again = () => renderAuthPanel(host, { onReady });
  host.onclick = async (e) => { if (e.target.closest("[data-act=signout]")) { await cloud.signOut(); again(); } };
  form.onsubmit = async (e) => {
    e.preventDefault();
    err.hidden = true;
    const f = new FormData(form);
    try {
      if (st.step === "signed-out") await cloud.signIn(String(f.get("email")).trim(), String(f.get("password")));
      else await cloud.verify(f.get("code"), enrol?.factorId);
      again();
    } catch (ex) { err.textContent = t("auth.failed", { msg: ex.message }); err.hidden = false; }
  };
  form.querySelector("input")?.focus();
}
