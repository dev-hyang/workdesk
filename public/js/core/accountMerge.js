// Pure: plan how "My accounts" (vault_item, kind account) fold into portals (quick_link). The password stays ciphertext: nothing is decrypted, the value is just copied.
// One portal keeps one login: a second account for the same site is a conflict and is left alone. Nothing here deletes anything.

/** "https://www.Jira.example.com/path" -> "jira.example.com"; "" when it is not a URL. */
export function hostOf(url) {
  try { return new URL(url).hostname.toLowerCase().replace(/^www\./, ""); } catch { return ""; }
}

const pathKey = (url) => { try { const u = new URL(url); return hostOf(url) + u.pathname.replace(/\/+$/, ""); } catch { return ""; } };
const hasLogin = (x) => !!(x.username || x.secret_enc);

/** -> { rows: [{ item, status: "attach" | "new" | "done" | "conflict", link }], noUrl: n, noUrlItems: [item] }.
 *  attach = copy the login onto an existing portal of the same site; new = make a portal from the account;
 *  done = that portal already holds this very login; conflict = the portal (or another account) already claims the site. */
export function mergePlan(items, links) {
  const accounts = items.filter((i) => i.kind === "account" && hasLogin(i));
  const claimed = new Set(), rows = [];
  const noUrlItems = [];
  for (const item of accounts) {
    const host = hostOf(item.url);
    if (!host) { noUrlItems.push(item); continue; }
    const cands = links.filter((l) => hostOf(l.url) === host);
    const link = cands.find((l) => pathKey(l.url) === pathKey(item.url)) || cands[0] || null;
    if (!link) { rows.push({ item, status: "new", link: null }); continue; }
    if (link.secret_enc && link.secret_enc === item.secret_enc) { rows.push({ item, status: "done", link }); continue; }
    const taken = hasLogin(link) || claimed.has(link.id);
    if (!taken) claimed.add(link.id);
    rows.push({ item, status: taken ? "conflict" : "attach", link });
  }
  return { rows, noUrl: noUrlItems.length, noUrlItems };
}

/** The row to save for one plan row: the portal with the login copied in (a full row: the upsert needs title and url), or a new portal. */
export function mergeBody(row, envLabel = "") {
  const { item, link } = row, login = { username: item.username || null, secret_enc: item.secret_enc || null };
  if (link) return { title: link.title, url: link.url, note: link.note ?? null, group_id: link.group_id ?? null, group_name: link.group_name ?? null, tags: link.tags || [], sort: link.sort ?? 0, ...login };
  return { title: envLabel ? `${item.label} (${envLabel})` : item.label, url: item.url, note: (item.notes || "").trim() || null, group_id: null, group_name: null, tags: [], ...login };
}
