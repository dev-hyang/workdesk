import { test } from "node:test";
import assert from "node:assert/strict";
import { hostOf, mergePlan, mergeBody } from "../public/js/core/accountMerge.js";

const C = "v1.AAAAAAAAAAAAAAAA.AAAAAAAAAAAAAAAAAAAAAAAA", C2 = "v1.BBBBBBBBBBBBBBBB.BBBBBBBBBBBBBBBBBBBBBBBB";
const acc = (id, url, o = {}) => ({ id, kind: "account", label: id, url, username: "me", secret_enc: C, ...o });
const link = (id, url, o = {}) => ({ id, title: id, url, tags: [], ...o });

test("hostOf ignores case, www and path; junk gives empty", () => {
  assert.equal(hostOf("https://WWW.Jira.Example.com/x?y=1"), "jira.example.com");
  assert.equal(hostOf("not a url"), "");
});

test("mergePlan: attach to the portal of the same site, new when none, done when already there", () => {
  const { rows } = mergePlan(
    [acc("a1", "https://jira.example.com/login"), acc("a2", "https://new.example.com"), acc("a3", "https://wiki.example.com")],
    [link("l1", "https://www.jira.example.com"), link("l3", "https://wiki.example.com", { username: "me", secret_enc: C })]);
  assert.deepEqual(rows.map((r) => [r.item.id, r.status, r.link?.id ?? null]), [["a1", "attach", "l1"], ["a2", "new", null], ["a3", "done", "l3"]]);
});

test("mergePlan: one portal keeps one login: a portal that has another login, or a second account for the site, is a conflict", () => {
  const { rows } = mergePlan([acc("a1", "https://x.example.com", { secret_enc: C2 }), acc("a2", "https://y.example.com"), acc("a3", "https://y.example.com/other")],
    [link("lx", "https://x.example.com", { username: "other", secret_enc: C }), link("ly", "https://y.example.com")]);
  assert.deepEqual(rows.map((r) => r.status), ["conflict", "attach", "conflict"]);
});

test("mergePlan: with several portals on one site the one with the same path wins; accounts without a URL or a login are skipped and counted", () => {
  const { rows, noUrl } = mergePlan([acc("a1", "https://h.example.com/b"), acc("n1", ""), acc("e1", "https://z.example.com", { username: "", secret_enc: null }), { id: "d", kind: "db", url: "https://q.example.com", username: "u" }],
    [link("l1", "https://h.example.com/a"), link("l2", "https://h.example.com/b/")]);
  assert.equal(rows.length, 1); assert.equal(rows[0].link.id, "l2"); assert.equal(noUrl, 1); assert.equal(mergePlan([acc("n1", "")], []).noUrlItems[0].id, "n1");
});

test("mergeBody: copies the login (ciphertext as is) onto a full portal row, or builds a new portal", () => {
  const att = mergeBody({ item: acc("a1", "https://j.example.com"), link: link("l1", "https://j.example.com", { note: "n", group_id: "g" }) });
  assert.deepEqual([att.title, att.note, att.group_id, att.username, att.secret_enc], ["l1", "n", "g", "me", C]);
  const neo = mergeBody({ item: acc("a2", "https://n.example.com", { label: "Jira", notes: " hi " }), link: null }, "Stage");
  assert.deepEqual([neo.title, neo.note, neo.group_id, neo.secret_enc], ["Jira (Stage)", "hi", null, C]);
});
