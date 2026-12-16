import test from "node:test";
import assert from "node:assert/strict";
import sharp from "sharp";
import { unlink } from "node:fs/promises";
import { storeImage, removeStoredImage, serveStoredImage } from "../lib/project-files.ts";
import { getConnectionOptions } from "../db/connection.mjs";

test("miniatura limitada, privada e removida junto da foto", async () => {
  const photo = await sharp({ create: { width: 1800, height: 900, channels: 3, background: "white" } }).webp().toBuffer();
  const key = await storeImage(photo);
  try {
    const small = await serveStoredImage(key, true);
    assert.match(small.headers.get("cache-control"), /no-store/);
    const info = await sharp(Buffer.from(await small.arrayBuffer())).metadata();
    assert.deepEqual([info.width, info.height], [800, 400]);
    assert.equal((await serveStoredImage(undefined, true)).status, 404);
    await unlink(".private-uploads/thumb-" + key);
    assert.deepEqual(Buffer.from(await (await serveStoredImage(key, true)).arrayBuffer()), photo);
  } finally {
    await removeStoredImage(key);
  }
  assert.equal((await serveStoredImage(key, true)).status, 404);
  assert.equal((await serveStoredImage(key)).status, 404);
});

test("MySQL externo exige verificação do servidor", () => {
  Object.assign(process.env, { MYSQL_HOST: "db.example.org", MYSQL_DATABASE: "teste", MYSQL_USER: "teste", MYSQL_PASSWORD: "teste" });
  const options = getConnectionOptions();
  assert.equal(options.ssl.rejectUnauthorized, true);
  assert.equal(options.ssl.verifyIdentity, true);
  assert.equal(options.connectTimeout, 5000);
});
