import http from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize, resolve, sep } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { openDb } from "./db.js";
import { route, HttpError } from "./api.js";
import { checkRequest } from "./guard.js";

const ROOT = resolve(fileURLToPath(new URL("..", import.meta.url)));
const PUBLIC = join(ROOT, "public");
const MIME = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".svg": "image/svg+xml", ".json": "application/json", ".webmanifest": "application/manifest+json" };
const MAX_BODY = 1_000_000;

function readBody(req) {
  return new Promise((ok, fail) => {
    let size = 0; const chunks = [];
    req.on("data", (c) => { size += c.length; if (size > MAX_BODY) { fail(new HttpError(413, "Body too large")); req.destroy(); } else chunks.push(c); });
    req.on("end", () => { try { ok(chunks.length ? JSON.parse(Buffer.concat(chunks).toString("utf8")) : null); } catch { fail(new HttpError(400, "Invalid JSON")); } });
    req.on("error", fail);
  });
}

const send = (res, status, body, type = "application/json") => {
  res.writeHead(status, { "content-type": type, "cache-control": "no-store", "x-content-type-options": "nosniff", "referrer-policy": "no-referrer" });
  res.end(type === "application/json" ? JSON.stringify(body) : body);
};

async function serveStatic(res, pathname) {
  const file = normalize(join(PUBLIC, pathname === "/" ? "index.html" : pathname));
  if (file !== PUBLIC && !file.startsWith(PUBLIC + sep)) throw new HttpError(404, "Not found");
  try { send(res, 200, await readFile(file), MIME[extname(file)] || "application/octet-stream"); }
  catch { throw new HttpError(404, "Not found"); }
}

/** Start the server on 127.0.0.1 only. port 0 = pick a free port (tests). */
export function startServer({ dbPath = join(ROOT, "data", "workdesk.db"), port = 4780 } = {}) {
  const db = openDb(dbPath);
  const server = http.createServer(async (req, res) => {
    try {
      const bad = checkRequest(req, server.address().port);
      if (bad) throw new HttpError(403, bad);
      const { pathname, searchParams } = new URL(req.url, "http://localhost");
      if (pathname.startsWith("/api/")) send(res, 200, route(db, req.method, pathname, req.method === "GET" ? null : await readBody(req), { ws: searchParams.get("ws") }));
      else if (req.method === "GET" || req.method === "HEAD") await serveStatic(res, pathname);
      else throw new HttpError(405, "Method not allowed");
    } catch (e) {
      const status = e instanceof HttpError ? e.status : 500;
      if (status === 500) console.error(e);
      send(res, status, { error: status === 500 ? "Server error" : e.message });
    }
  });
  return new Promise((ok) => server.listen(port, "127.0.0.1", () => {
    const p = server.address().port;
    ok({ server, db, port: p, url: `http://127.0.0.1:${p}`, close: () => new Promise((d) => { server.close(d); db.close(); }) });
  }));
}

if (import.meta.url === pathToFileURL(process.argv[1] || "").href) {
  const { url } = await startServer({ port: Number(process.env.PORT) || 4780, ...(process.env.WORKDESK_DB && { dbPath: process.env.WORKDESK_DB }) });
  console.log(`Workdesk running at ${url}  (localhost only; Ctrl+C to stop)`);
}
