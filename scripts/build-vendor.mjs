// Bundles @supabase/supabase-js into public/vendor/supabase.js (committed), so the app never loads third-party code from a CDN.
// Run after changing the supabase-js version:  npm run build:vendor
import { build } from "esbuild";
import { mkdirSync, writeFileSync, rmSync } from "node:fs";
import { join } from "node:path";

const root = join(import.meta.dirname, "..");
const entry = join(root, "scripts", ".vendor-entry.mjs");
writeFileSync(entry, 'export { createClient } from "@supabase/supabase-js";\n');
mkdirSync(join(root, "public", "vendor"), { recursive: true });
try {
  await build({
    entryPoints: [entry], outfile: join(root, "public", "vendor", "supabase.js"), absWorkingDir: root,
    bundle: true, format: "esm", platform: "browser", target: "es2022", minify: true, legalComments: "none", logLevel: "warning",
  });
  console.log("public/vendor/supabase.js written");
} finally {
  rmSync(entry, { force: true });
}
