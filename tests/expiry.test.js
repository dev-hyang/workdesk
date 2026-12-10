// Expiry logic: days left, warning windows (own / employer / 30), Renewed, form values, and the Today reminders across the three kinds.
import { test } from "node:test";
import assert from "node:assert/strict";
import { addDays, daysLeft, windowOf, toneOf, renewPatch, expiryValues, localDate } from "../public/js/core/expiry.js";
import { dueItems } from "../public/js/core/reminders.js";
import { enExpiry } from "../public/js/i18n/en.expiry.js";
import { zhExpiry } from "../public/js/i18n/zh.expiry.js";

const NOW = new Date(2026, 11, 10, 15, 30);   // 10 Dec 2026, afternoon local time
const ws = (remind_days = null) => ({ workspace: [{ id: "w", remind_days }], current: "w" });

test("dates: add days across months and years, days left in the local calendar", () => {
  assert.equal(addDays("2026-12-10", 90), "2027-03-10");
  assert.equal(addDays("2026-02-27", 2), "2026-03-01");
  assert.equal(localDate(NOW), "2026-12-10");
  assert.equal(daysLeft("2026-12-10", NOW), 0);
  assert.equal(daysLeft("2026-12-03", NOW), -7);
  assert.equal(daysLeft("2027-01-09", NOW), 30);
  assert.equal(daysLeft(null, NOW), null);
  assert.equal(daysLeft("soon", NOW), null);
});

test("warning window: the record's own, else the employer's, else 30", () => {
  assert.equal(windowOf({}, ws()), 30);
  assert.equal(windowOf({}, ws(14)), 14);
  assert.equal(windowOf({ remind_days: 0 }, ws(14)), 0);
  assert.equal(windowOf({ remind_days: "60" }, {}), 60);
  assert.equal(toneOf({ expires_on: "2026-12-09" }, ws(), NOW), "danger");
  assert.equal(toneOf({ expires_on: "2026-12-20" }, ws(), NOW), "warn");
  assert.equal(toneOf({ expires_on: "2026-12-20" }, ws(7), NOW), "");
  assert.equal(toneOf({ expires_on: "2026-12-20", remind_days: 14 }, ws(7), NOW), "warn");
  assert.equal(toneOf({}, ws(), NOW), "");
});

test("Renewed: today + renew-every; a credential also records today as verified; nothing without a renew-every", () => {
  assert.deepEqual(renewPatch({ rotate_days: 90 }, "quick_link", NOW), { expires_on: "2027-03-10" });
  assert.deepEqual(renewPatch({ rotate_days: 30 }, "credential", NOW), { expires_on: "2027-01-09", last_verified: "2026-12-10" });
  assert.equal(renewPatch({ expires_on: "2026-12-01" }, "vault_item", NOW), null);
});

test("form values: numbers or null; a renew-every without a date starts today", () => {
  assert.deepEqual(expiryValues({ expires_on: null, rotate_days: "90", remind_days: null }, NOW), { expires_on: "2027-03-10", rotate_days: 90, remind_days: null });
  assert.deepEqual(expiryValues({ expires_on: "2027-01-31", rotate_days: null, remind_days: "0" }, NOW), { expires_on: "2027-01-31", rotate_days: null, remind_days: 0 });
  assert.deepEqual(expiryValues({}, NOW), { expires_on: null, rotate_days: null, remind_days: null });
});

test("reminders cover portals, DB connections and credentials, soonest first, each in its own window", () => {
  const data = {
    ...ws(),
    party: [{ id: "a", name: "Acme", status: "activated" }, { id: "old", name: "Old", status: "deactivated" }],
    credential: [{ id: "c1", party_id: "a", label: "API key", expires_on: "2026-12-15" }, { id: "c2", party_id: "old", label: "Gone", expires_on: "2026-12-11" }],
    quick_link: [{ id: "l1", title: "Jenkins", expires_on: "2026-12-08" }, { id: "l2", title: "Far", expires_on: "2027-06-01" }, { id: "l3", title: "Quiet", expires_on: "2026-12-20", remind_days: 3 }],
    vault_item: [{ id: "v1", label: "Prod DB", expires_on: "2027-01-05", rotate_days: 90 }],
  };
  const due = dueItems(data, NOW);
  assert.deepEqual(due.map((x) => [x.table, x.rec.id, x.daysLeft]), [["quick_link", "l1", -2], ["credential", "c1", 5], ["vault_item", "v1", 26]]);
  assert.equal(due[1].where, "Acme");
  assert.equal(due[1].href, "#/p/a/envs");
  assert.equal(due[0].href, "#/links/l1");
});

test("expiry texts exist in both languages", () => {
  assert.deepEqual(Object.keys(zhExpiry).sort(), Object.keys(enExpiry).sort());
});
