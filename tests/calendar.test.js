// The calendar file: one all-day event per future expiry, an alarm at the warning window, escaping, folding, no secrets.
import { test } from "node:test";
import assert from "node:assert/strict";
import { buildIcs, upcoming, fold, icsText } from "../public/js/core/calendar.js";

const NOW = new Date(2026, 11, 10, 9, 0);
const labels = { kind: (t) => ({ credential: "Credential", quick_link: "Portal", vault_item: "DB connection" })[t], summary: (n, k) => `Expires: ${n} (${k})`, alarm: (n) => `${n} expires soon` };
const data = {
  workspace: [{ id: "w", remind_days: 14 }], current: "w",
  party: [{ id: "a", status: "activated" }, { id: "x", status: "deactivated" }],
  credential: [{ id: "c1", party_id: "a", label: "API key, prod; v2", username: "svc-user", secret_enc: "v1.AAAA.BBBB", expires_on: "2027-01-05", remind_days: 7 },
    { id: "c2", party_id: "x", label: "Old", expires_on: "2027-01-05" }],
  quick_link: [{ id: "l1", title: "Jenkins", url: "https://j.example.test", expires_on: "2026-12-10" }, { id: "l2", title: "Past", expires_on: "2026-12-01" }],
  vault_item: [{ id: "v1", label: "Reporting replica", expires_on: "2027-02-28" }, { id: "v2", label: "No date" }],
};

test("only future (or today's) dates of active records, soonest first", () => {
  assert.deepEqual(upcoming(data, NOW).map((x) => x.rec.id), ["l1", "c1", "v1"]);
  assert.deepEqual(upcoming(data, NOW, (t) => t !== "credential").map((x) => x.rec.id), ["l1", "v1"]);
});

test("events: all-day, stable ids, alarm at the record's own window else the employer's", () => {
  const ics = buildIcs(data, labels, NOW);
  const unfolded = ics.replace(/\r\n /g, "");
  assert.match(ics, /^BEGIN:VCALENDAR\r\n/);
  assert.match(ics, /END:VCALENDAR\r\n$/);
  assert.equal((ics.match(/BEGIN:VEVENT/g) || []).length, 3);
  assert.match(unfolded, /UID:credential-c1@workdesk\r\nDTSTAMP:\d{8}T\d{6}Z\r\nDTSTART;VALUE=DATE:20270105\r\nDTEND;VALUE=DATE:20270106/);
  assert.match(unfolded, /SUMMARY:Expires: API key\\, prod\\; v2 \(Credential\)/);
  assert.match(unfolded, /UID:credential-c1@workdesk[\s\S]*?TRIGGER:-P7D/);
  assert.match(unfolded, /UID:vault_item-v1@workdesk[\s\S]*?DTEND;VALUE=DATE:20270301[\s\S]*?TRIGGER:-P14D/);
  for (const secret of ["svc-user", "v1.AAAA", "j.example.test"]) assert.ok(!unfolded.includes(secret), secret);
});

test("long and multi-byte lines are folded under 75 bytes without splitting a character", () => {
  const line = `SUMMARY:${"到期：生产环境数据库只读账号".repeat(4)}`;
  const parts = fold(line).split("\r\n");
  assert.ok(parts.length > 1);
  for (const p of parts) assert.ok(new TextEncoder().encode(p).length <= 75, p);
  assert.equal(parts.map((p, i) => (i ? p.slice(1) : p)).join(""), line);
  assert.equal(icsText("a\\b\nc"), "a\\\\b\\nc");
});
