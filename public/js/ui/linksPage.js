// Quick Links page: every link, grouped, with add / import / edit.
import { track } from "../core/track.js";
import { linksCardHtml, bindLinksCard } from "./links.js";

const state = { edit: false };   // module-level so edit mode survives re-renders after saving

export function renderLinksPage(root) {
  root.innerHTML = `<section class="card" id="links"></section>`;
  const card = root.querySelector("#links");
  const repaint = () => { card.innerHTML = linksCardHtml(state.edit); };
  repaint();
  bindLinksCard(card, state, repaint);
  // Assign (not addEventListener): `root` is reused by every page, so listeners would pile up and over-count.
  const onLink = (e) => { const id = e.target.closest("[data-link]")?.dataset.link; if (id) track("link", id); };
  root.onclick = onLink;
  root.onauxclick = onLink;
}
