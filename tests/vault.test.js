import { test } from "node:test";
import assert from "node:assert/strict";
import { createVault, unlock, lock, isUnlocked, getKey, encryptJson, decryptJson } from "../public/js/core/vault.js";

test("create → encrypt → lock → unlock → decrypt", async () => {
  const meta = await createVault("correct horse battery", 1000);
  assert.ok(isUnlocked());
  const blob = await encryptJson(getKey(), { password: "s3cret", note: "测试" });
  assert.match(blob, /^v1\.[A-Za-z0-9+/=]{16}\.[A-Za-z0-9+/=]{16,}$/);
  assert.ok(!blob.includes("s3cret"));
  lock();
  assert.equal(isUnlocked(), false);
  await unlock("correct horse battery", meta);
  assert.deepEqual(await decryptJson(getKey(), blob), { password: "s3cret", note: "测试" });
  lock();
});

test("wrong passphrase is rejected and stays locked", async () => {
  const meta = await createVault("right passphrase!", 1000);
  lock();
  await assert.rejects(() => unlock("wrong passphrase!", meta), /bad-passphrase/);
  assert.equal(isUnlocked(), false);
});

test("same plaintext encrypts differently each time; tampering fails", async () => {
  await createVault("another passphrase", 1000);
  const a = await encryptJson(getKey(), { x: 1 }), b = await encryptJson(getKey(), { x: 1 });
  assert.notEqual(a, b);
  const parts = a.split(".");
  const tampered = `${parts[0]}.${parts[1]}.${parts[2].slice(0, -4)}AAAA`;
  await assert.rejects(() => decryptJson(getKey(), tampered));
  lock();
});
