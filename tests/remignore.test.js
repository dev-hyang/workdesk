// Today › Needs attention: an ignored expiry (remind_off = that date) leaves the list, the calendar and notifications; a new date reminds again.
import { test } from "node:test";
import assert from "node:assert/strict";
import { dueItems, isMuted } from "../public/js/core/reminders.js";
import { upcoming } from "../public/js/core/calendar.js";

const NOW = new Date("2026-12-14T12:00:00");
const data = () => ({
  vault_item: [
    { id: "h1", kind: "host", label: "Laptop", expires_on: "2026-12-20", remind_off: "2026-12-20" },
    { id: "d1", kind: "db", label: "Orders", expires_on: "2026-12-20" },
    { id: "d2", kind: "db", label: "Moved on", expires_on: "2027-01-01", remind_off: "2026-12-20" },   // ignored an older date: reminds again
  ],
});
const ids = (list) => list.map((x) => x.rec.id).sort();

test("isMuted only while the expiry date is the ignored one", () => {
  assert.equal(isMuted({ expires_on: "2026-12-20", remind_off: "2026-12-20" }), true);
  assert.equal(isMuted({ expires_on: "2027-01-01", remind_off: "2026-12-20" }), false);
  assert.equal(isMuted({ expires_on: "2026-12-20" }), false);
  assert.equal(isMuted({ expires_on: "", remind_off: "" }), false);
});

test("ignored items leave Needs attention and show in the ignored list instead", () => {
  assert.deepEqual(ids(dueItems(data(), NOW)), ["d1", "d2"]);
  assert.deepEqual(ids(dueItems(data(), NOW, { muted: true })), ["h1"]);
});

test("ignored items are left out of the calendar file", () => {
  assert.deepEqual(upcoming(data(), NOW).map((x) => x.rec.id).sort(), ["d1", "d2"]);
});
