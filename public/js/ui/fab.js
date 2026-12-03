// Round "+" button, bottom-right above the tab bar. Phone only (CSS hides it ≥900px, where the page header has a "+ New" button instead).
import { esc } from "../core/util.js";
import { t } from "../core/i18n.js";

/** act = the data-act the page's click handler listens for (usually "new"). */
export const fabHtml = (act, label = t("common.new")) =>
  `<button type="button" class="fab" data-act="${esc(act)}" aria-label="${esc(label)}" title="${esc(label)}"><span aria-hidden="true">＋</span></button>`;
