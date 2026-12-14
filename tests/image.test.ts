import assert from "node:assert/strict";
import { test } from "node:test";
import { crc32 } from "node:zlib";
import { readContainer, readExportDensity, stripMetadata } from "../lib/image/container.ts";
import { createDensityTag, physicalSizeToPixels } from "../lib/image/density.ts";
import { byteLimit, safeFilename } from "../lib/image/files.ts";
import { orientedSize, planDraw, scaledSize, validateSize } from "../lib/image/geometry.ts";
import { encodeToLimit } from "../lib/image/quality.ts";
import type { Settings } from "../lib/image/types.ts";
import { pngFixture } from "./fixtures.ts";

const settings: Settings = { format: "original", quality: 0.85, background: "#ffffff", transparentPadding: true };

test("geometry distinguishes fit, fill, pad, and stretch", () => {
  const input = { width: 1200, height: 800 };
  const bounds = { width: 600, height: 600, upscale: false };
  assert.deepEqual(planDraw(input, { ...settings, resize: { ...bounds, mode: "fit" } }).size, { width: 600, height: 400 });
  assert.deepEqual(planDraw(input, { ...settings, resize: { ...bounds, mode: "fill" } }).source, { x: 200, y: 0, width: 800, height: 800 });
  assert.deepEqual(planDraw(input, { ...settings, resize: { ...bounds, mode: "pad" } }).draw, { x: 0, y: 100, width: 600, height: 400 });
  assert.deepEqual(planDraw(input, { ...settings, resize: { ...bounds, mode: "stretch" } }).size, { width: 600, height: 600 });
  assert.throws(() => planDraw(input, { ...settings, resize: { ...bounds, mode: "fill", height: 1000 } }), /enlargement/);
  assert.throws(() => planDraw(input, { ...settings, crop: { x: 1200, y: 0, width: 10, height: 10 } }), /crop rectangle/);
  assert.throws(() => validateSize({ width: 8000, height: 4000 }), /megapixels/);
  assert.throws(() => validateSize({ width: 9000, height: 1 }), /per side/);
  assert.deepEqual(scaledSize({ width: 1, height: 8000 }, .01), { width: 1, height: 80 });
  assert.deepEqual(orientedSize(input, 6), { width: 800, height: 1200 });
});

test("physical size converts to whole pixels and respects the existing image limits", () => {
  const expected = { width: 1200, height: 1800 };
  assert.deepEqual(physicalSizeToPixels({ width: 4, height: 6 }, "in", 300), expected);
  assert.deepEqual(physicalSizeToPixels({ width: 10.16, height: 15.24 }, "cm", 300), expected);
  assert.deepEqual(physicalSizeToPixels({ width: 1.33, height: .925 }, "in", 300), { width: 399, height: 278 });
  assert.throws(() => physicalSizeToPixels({ width: .001, height: 7 }, "in", 300), /zero pixels/);
  assert.throws(() => physicalSizeToPixels({ width: 6, height: 7 }, "in", 300.5), /whole DPI/);
  assert.throws(() => physicalSizeToPixels({ width: 50, height: 80 }, "in", 300), /megapixels/);
  assert.throws(() => physicalSizeToPixels({ width: -4, height: 7 }, "in", 300), /positive physical/);
});

test("decimal limits and filenames are bounded and unambiguous", () => {
  assert.equal(byteLimit("0.02", "MB"), 20_000);
  assert.equal(byteLimit("1.0199", "KB"), 1019);
  assert.equal(byteLimit("", "KB"), undefined);
  assert.throws(() => byteLimit("0.00001", "KB"), /one byte/);
  const used = new Set<string>();
  assert.equal(safeFilename("../../A.PNG", "image/png", used), "A-pictaper.png");
  assert.equal(safeFilename("..\\a.PNG", "image/png", used), "a-pictaper-2.png");
  assert.equal(safeFilename("..", "image/png"), "image-pictaper.png");
});

test("target encoding measures bytes, bounds retries and keeps the highest fitted sample", async () => {
  const encode = async (q: number) => new Blob([new Uint8Array(Math.round(q * 1000))]);
  const best = await encodeToLimit(encode, "image/jpeg", .95, 375);
  assert.equal(best.size, 370);
  const used = new Set<number>();
  const uneven = await encodeToLimit(async (q) => {
    used.add(q);
    return new Blob([new Uint8Array(q === .65 ? 50 : 100)]);
  }, "image/webp", 1, 50);
  assert.equal(uneven.size, 50);
  assert.ok(used.size < 15);
  await assert.rejects(() => encodeToLimit(encode, "image/png", .95, 10), /could not meet/);
  await assert.rejects(() => encodeToLimit(encode, "image/jpeg", .95, 1), /could not meet/);
});

test("signature validation rejects unsupported, animated and truncated containers", () => {
  assert.equal(readContainer(pngFixture(1, 1)).format, "image/png");
  assert.throws(() => readContainer(pngFixture(8, 8, { animated: true })), /animated/i);
  assert.throws(() => readContainer(pngFixture().subarray(0, -1)), /damaged/);
  assert.throws(() => readContainer(Buffer.from("<svg/>")), /supported JPG/);
  assert.throws(() => readContainer(Buffer.from("GIF89a")), /GIF is unsupported/i);
  assert.throws(() => readContainer(Buffer.from("524946461000000057454250414e494d0400000000000000", "hex")), /animated/i);
});

test("PNG metadata is removed while image and alpha chunks are retained", async () => {
  const bytes = new Uint8Array(pngFixture(3, 9, { alpha: true, metadata: true }));
  const raw = readContainer(bytes);
  assert.ok(raw.parts.some(({ kind }) => kind === "tEXt"));
  const stripped = await stripMetadata(bytes, raw).arrayBuffer();
  assert.equal(Buffer.from(stripped).includes("private-fixture"), false);
  const verified = readContainer(new Uint8Array(stripped));
  assert.deepEqual([verified.width, verified.height, verified.format], [3, 9, "image/png"]);
});

test("exports standard print density fields separately from personal metadata", async () => {
  const bytes = new Uint8Array(pngFixture(3, 9, { alpha: true, metadata: true }));
  const original = readContainer(bytes);
  const tagged = new Uint8Array(await stripMetadata(bytes, original, 300).arrayBuffer());
  const verified = readContainer(tagged);
  assert.equal(readExportDensity(tagged, verified), 300);
  assert.deepEqual(verified.parts.map(({ kind }) => kind), ["IHDR", "pHYs", "IDAT", "IEND"]);
  const density = verified.parts[1];
  const png = new DataView(tagged.buffer);
  assert.equal(png.getUint32(density.payload), 11_811);
  assert.equal(png.getUint32(density.end - 4), crc32(tagged.subarray(density.start + 4, density.end - 4)));
  const cleared = new Uint8Array(await stripMetadata(tagged, verified).arrayBuffer());
  assert.equal(readExportDensity(cleared, readContainer(cleared)), undefined);

  const jfif = Buffer.from(createDensityTag("image/jpeg", 600));
  assert.equal(jfif.toString("ascii", 4, 9), "JFIF\0");
  assert.equal(jfif[11], 1);
  assert.deepEqual([jfif.readUInt16BE(12), jfif.readUInt16BE(14)], [600, 600]);
  assert.throws(() => createDensityTag("image/webp", 300), /Choose a JPG or PNG/);
});
