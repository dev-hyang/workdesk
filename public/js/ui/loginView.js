// Read-only rows for "how you sign in": way, provider and extra verification. Shared by the portal page and the vault cards.
import { esc } from "../core/util.js";
import { t } from "../core/i18n.js";
import { mfaOf } from "../core/loginModel.js";
import { idpLabel } from "./loginFields.js";
import { kvLine } from "./detailParts.js";

const chips = (kinds) => kinds.map((k) => `<span class="ui-badge" data-tone="accent" data-size="sm">${esc(t(`mfa.${k}`))}</span>`).join(" ");

/** The way (text), the provider and the extra-verification chips (+ the plain note). `wayLabel` "" hides the way row (a credential already shows its kind as a badge). */
export function signInRowsHtml(rec, wayLabel = "") {
  const kinds = mfaOf(rec);
  const mfa = kinds.length ? `<dt>${esc(t("mfa.title"))}</dt><dd>${chips(kinds)}${rec.mfa_note ? ` <span class="muted">${esc(rec.mfa_note)}</span>` : ""}</dd>` : "";
  return kvLine(t("login.method"), wayLabel) + kvLine(t("login.idp"), rec.login_idp ? idpLabel(rec.login_idp) : "") + mfa;
}
