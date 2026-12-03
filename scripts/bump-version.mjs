// Usage: node scripts/bump-version.mjs          → writes the next YYYY-MM-DD.N into public/js/core/version.js
//        node scripts/bump-version.mjs --check  → verifies version + release notes (also run by `npm test`)
// After bumping, add an entry with the SAME version at the top of the current month's file in public/js/releases/ (YYYY-MM.js).
import { readFileSync, writeFileSync, readdirSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import { nextVersion, checkReleases, unregisteredMonths } from "./version-lib.mjs";

const FILE = fileURLToPath(new URL("../public/js/core/version.js", import.meta.url));
const DIR = fileURLToPath(new URL("../public/js/releases/", import.meta.url));
const INDEX = pathToFileURL(DIR + "index.js").href;
const current = () => /APP_VERSION = "([^"]+)"/.exec(readFileSync(FILE, "utf8"))?.[1];
const pad = (n) => String(n).padStart(2, "0");
const d = new Date();
const today = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

if (process.argv.includes("--check")) {
  const { loadAllReleases } = await import(INDEX);
  const releases = await loadAllReleases();
  const problems = [...checkReleases(current(), releases),
    ...unregisteredMonths(readdirSync(DIR), readFileSync(DIR + "index.js", "utf8")).map((f) => `js/releases/${f} is not listed in MONTHS in js/releases/index.js`)];
  if (problems.length) { console.error(problems.join("\n")); process.exit(1); }
  console.log(`version ${current()} and ${releases.length} release notes OK`);
} else {
  const next = nextVersion(current(), today);
  writeFileSync(FILE, readFileSync(FILE, "utf8").replace(/APP_VERSION = "[^"]+"/, `APP_VERSION = "${next}"`));
  console.log(`version → ${next}\nNow add a release note with this version at the top of the current month's file in public/js/releases/ (a new month: create YYYY-MM.js and list it in index.js)`);
}
