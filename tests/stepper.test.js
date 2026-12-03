import { test } from "node:test";
import assert from "node:assert/strict";
import { stepperHtml } from "../public/js/ui/stepper.js";

const items = [
  { label: "One", state: "done", hidden: "Done" },
  { label: "Two", state: "current", attrs: 'data-act="step" data-step="1"' },
  { label: "Three <b>", state: "todo" },
  { label: "Four", state: "skip" },
];

test("stepper: one li per step with its state, marks and numbers", () => {
  const html = stepperHtml(items, { label: "Steps" });
  assert.equal((html.match(/class="ui-step"/g) || []).length, 4);
  for (const s of ["done", "current", "todo", "skip"]) assert.ok(html.includes(`data-state="${s}"`), s);
  assert.ok(html.includes('aria-label="Steps"'));
  assert.ok(html.includes(">✓<") && html.includes(">–<") && html.includes(">2<") && html.includes(">3<"), "done = check, skip = dash, others = their number");
});

test("stepper: only the current step has aria-current, a step with attrs is a button, text is escaped", () => {
  const html = stepperHtml(items);
  assert.equal((html.match(/aria-current="step"/g) || []).length, 1);
  assert.equal((html.match(/<button class="ui-step-in" type="button"/g) || []).length, 1);
  assert.equal((html.match(/<div class="ui-step-in"/g) || []).length, 3);
  assert.ok(html.includes("Three &lt;b&gt;") && !html.includes("<b>"));
  assert.ok(html.includes('<span class="ui-sr">Done</span>'));
});
