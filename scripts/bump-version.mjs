// Usage: node scripts/bump-version.mjs          → writes the next YYYY-MM-DD.N into public/js/core/version.js
//        node scripts/bump-version.mjs --check  → verifies version + release notes (also run by `npm test`)
// After bumping, add an entry with the SAME version at the top of public/js/ui/releasesData.js.
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import { nextVersion, checkReleases } from "./version-lib.mjs";

const FILE = fileURLToPath(new URL("../public/js/core/version.js", import.meta.url));
const DATA = pathToFileURL(fileURLToPath(new URL("../public/js/ui/releasesData.js", import.meta.url))).href;
const current = () => /APP_VERSION = "([^"]+)"/.exec(readFileSync(FILE, "utf8"))?.[1];
const pad = (n) => String(n).padStart(2, "0");
const d = new Date();
const today = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

if (process.argv.includes("--check")) {
  const { RELEASES } = await import(DATA);
  const problems = checkReleases(current(), RELEASES);
  if (problems.length) { console.error(problems.join("\n")); process.exit(1); }
  console.log(`version ${current()} and ${RELEASES.length} release notes OK`);
} else {
  const next = nextVersion(current(), today);
  writeFileSync(FILE, readFileSync(FILE, "utf8").replace(/APP_VERSION = "[^"]+"/, `APP_VERSION = "${next}"`));
  console.log(`version → ${next}\nNow add a release note with this version at the top of public/js/ui/releasesData.js`);
}
