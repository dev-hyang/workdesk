import { test } from "node:test";
import assert from "node:assert/strict";
import { APP_VERSION } from "../public/js/core/version.js";
import { RELEASES } from "../public/js/ui/releasesData.js";
import { nextVersion, checkReleases } from "../scripts/version-lib.mjs";

test("nextVersion: same day +1, new day restarts at 1", () => {
  assert.equal(nextVersion("2026-12-03.2", "2026-12-03"), "2026-12-03.3");
  assert.equal(nextVersion("2026-12-03.9", "2026-12-04"), "2026-12-04.1");
  assert.equal(nextVersion("junk", "2026-12-04"), "2026-12-04.1");
});

test("the real release notes follow the rules (top note = APP_VERSION, consecutive per day, zh + en, 1–4 bullets)", () => {
  assert.deepEqual(checkReleases(APP_VERSION, RELEASES), []);
});

test("checkReleases catches the usual mistakes", () => {
  const ok = (v) => ({ v, title: { zh: "a", en: "a" }, items: [{ k: "new", zh: "a", en: "a" }] });
  assert.ok(checkReleases("2026-12-03.2", [ok("2026-12-03.1")]).length, "top note missing for the current version");
  assert.ok(checkReleases("2026-12-03.3", [ok("2026-12-03.3"), ok("2026-12-03.1")]).length, "gap in same-day numbers");
  assert.ok(checkReleases("2026-12-04.2", [ok("2026-12-04.2"), ok("2026-12-03.1")]).length, "new day must start at 1");
  assert.ok(checkReleases("2026-12-03.1", [{ ...ok("2026-12-03.1"), items: [] }]).length, "needs at least one bullet");
  assert.ok(checkReleases("2026-12-03.1", [{ ...ok("2026-12-03.1"), title: { zh: "a" } }]).length, "needs both languages");
});
