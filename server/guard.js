// Request guard for a localhost-only server: blocks DNS-rebinding and cross-site requests
// from other pages open in the same browser.

export function allowedHosts(port) {
  return [`127.0.0.1:${port}`, `localhost:${port}`];
}

/** Returns an error message, or null when the request may proceed. */
export function checkRequest(req, port) {
  const hosts = allowedHosts(port);
  if (!hosts.includes(req.headers.host || "")) return "Bad Host header";
  const origin = req.headers.origin;
  if (origin && !hosts.some((h) => origin === `http://${h}`)) return "Cross-origin request refused";
  const mutating = req.method !== "GET" && req.method !== "HEAD";
  if (mutating && req.headers["x-workdesk"] !== "1") return "Missing X-Workdesk header";
  return null;
}
