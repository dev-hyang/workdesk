/** Link for a Jira ticket: a full URL is used as is; a bare key (ABC-123) needs the Jira base ("https://…/browse/"). "" when unknown. */
export function jiraHref(key, base) {
  const k = String(key ?? "").trim();
  if (!k) return "";
  const safe = (u) => { try { const x = new URL(u); return x.protocol === "http:" || x.protocol === "https:" ? x.href : ""; } catch { return ""; } };
  if (/^https?:\/\//i.test(k)) return safe(k);
  // Only things that look like a ticket key (ABC-123) are appended to the base; anything else gets no link.
  return base && /^[A-Za-z][A-Za-z0-9_]*-\d+$/.test(k) ? safe(base.replace(/\/?$/, "/") + encodeURIComponent(k)) : "";
}
