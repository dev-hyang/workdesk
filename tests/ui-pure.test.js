// Pure parts of the UI helpers (no DOM): filter bar markup + counting.
import { test } from "node:test";
import assert from "node:assert/strict";
import { activeCount, filterBarHtml } from "../public/js/ui/filterBar.js";

const fields = [
  { name: "stage", label: "Stage", options: [{ v: "live", l: "Live" }, { v: "building", l: "Building" }] },
  { name: "env", label: "Env <b>", options: [{ v: "dev", l: "Dev" }] },
];

test("activeCount counts dropdowns that are not 'All'", () => {
  assert.equal(activeCount({ q: "x", stage: "", env: "" }, fields), 0);
  assert.equal(activeCount({ q: "", stage: "live", env: "dev" }, fields), 2);
});

test("filterBarHtml: search + button + panel; selected option, badge and escaping", () => {
  const html = filterBarHtml({ placeholder: 'Search "x"', values: { q: "a<b", stage: "live", env: "" }, fields, extra: "<i>extra</i>" });
  assert.match(html, /class="fbar"/);
  assert.match(html, /value="a&lt;b"/);                        // search text escaped
  assert.match(html, /placeholder="Search &quot;x&quot;"/);
  assert.match(html, /<option value="live" selected>/);
  assert.match(html, /fbar-count[^>]*>1</);                       // one active filter
  assert.match(html, /Env &lt;b&gt;: /);                          // label escaped in the "All" option
  assert.match(html, /<i>extra<\/i><\/div><\/div>$/);            // extra controls live inside the panel
  assert.match(filterBarHtml({ placeholder: "s", values: { q: "" }, fields }), /fbar-count[^>]*hidden>0</);   // badge hidden at 0
});
