import { data } from "./state.js";
import { bumpLocal } from "./rank.js";
import { recordUsage } from "./api.js";

/** Count one open of a quick link or client: reorders "most used" immediately, persisted on the server. */
export function track(type, id) {
  bumpLocal(data.usage, type, id);
  recordUsage(type, id);
}
