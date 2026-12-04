// Screenshots at a TRUE CSS width (a headless-Edge --window-size is not: 780 gives ~756px, 390 is clamped to ~484px).
// usage: node scripts/cdpshot.mjs <msedge.exe> <profileDir> <outDir> <width> <height> <dpr> <name=url> ...   (a url ending in |click:<css selector> clicks that element after loading; OPEN in a name clicks the first ⋯ menu first; SEQ seeds the party list order so the Previous / Next bar shows)
// Prints the viewport width, the page's scroll width and the first elements that stick out to the right. Use a throwaway DB and a fresh profileDir.
import { spawn } from "node:child_process";
import { writeFileSync } from "node:fs";

const [exe, profile, outDir, W, H, DPR, ...jobs] = process.argv.slice(2);
const port = 9333 + Math.floor(Math.random() * 500);
const edge = spawn(exe, ["--headless=new", "--disable-gpu", `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, "about:blank"], { stdio: "ignore" });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function targets() { for (let i = 0; i < 40; i++) { try { return await (await fetch(`http://127.0.0.1:${port}/json`)).json(); } catch { await sleep(250); } } throw new Error("edge did not start"); }
try {
  const page = (await targets()).find((t) => t.type === "page");
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((r) => (ws.onopen = r));
  let id = 0; const waiting = new Map();
  ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id && waiting.has(d.id)) { waiting.get(d.id)(d); waiting.delete(d.id); } };
  const send = (method, params = {}) => new Promise((res) => { const n = ++id; waiting.set(n, res); ws.send(JSON.stringify({ id: n, method, params })); });
  await send("Page.enable");
  await send("Emulation.setDeviceMetricsOverride", { width: +W, height: +H, deviceScaleFactor: +DPR, mobile: +W < 700 });
  for (const job of jobs) {
    const [name, ...u] = job.split("="); const [url, click] = u.join("=").split("|click:");
    await send("Page.navigate", { url: "about:blank" }); await sleep(200);
    await send("Page.navigate", { url }); await sleep(2500);
    if (name.includes("SEQ")) { await send("Runtime.evaluate", { expression: "sessionStorage.setItem('hmh-seq:wd-party', JSON.stringify(['p2','p1','p3'])); location.reload()" }); await sleep(2500); }
    if (click) { await send("Runtime.evaluate", { expression: `document.querySelector(${JSON.stringify(click)}).click()` }); await sleep(500); }
    if (name.includes("OPEN")) { await send("Runtime.evaluate", { expression: "document.querySelector('.ui-more summary').click()" }); await sleep(400); }
    const m = await send("Runtime.evaluate", { returnByValue: true, expression: "JSON.stringify({w: innerWidth, scrollW: document.documentElement.scrollWidth, over: [...document.querySelectorAll('#main *')].filter(e => e.getBoundingClientRect().right > innerWidth + 1).slice(0, 3).map(e => e.className || e.tagName)})" });
    const shot = await send("Page.captureScreenshot", { format: "png", captureBeyondViewport: false });
    writeFileSync(`${outDir}/${name}.png`, Buffer.from(shot.result.data, "base64"));
    console.log(name, m.result.result.value);
  }
  ws.close();
} finally { edge.kill(); }

