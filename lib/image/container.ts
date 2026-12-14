import { createDensityTag } from "./density.ts";
import type { Format, Size } from "./types.ts";

type Part = { kind: string; start: number; end: number; payload: number };
type Container = Size & { format: Format; orientation: number; parts: Part[] };
const pngMagic = [137, 80, 78, 71, 13, 10, 26, 10];
const corrupt = () => new Error("This image is damaged, incomplete, or uses an unsupported encoding.");
const animated = () => new Error("Animated and multi-picture files are unsupported. Choose a still JPG, PNG, or WebP.");
const ascii = (bytes: Uint8Array, at: number, count: number) =>
  String.fromCharCode(...bytes.subarray(at, at + count));

function exifOrientation(bytes: Uint8Array) {
  if (ascii(bytes, 0, 6) === "Exif\0\0") bytes = bytes.subarray(6);
  if (bytes.length < 8) return undefined;
  const order = ascii(bytes, 0, 2);
  if (order !== "II" && order !== "MM") return undefined;
  const little = order === "II";
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (view.getUint16(2, little) !== 42) return undefined;
  const start = view.getUint32(4, little);
  if (start < 8 || start + 2 > bytes.length) return undefined;
  const entries = view.getUint16(start, little);
  for (let index = 0, at = start + 2; index < entries && at + 12 <= bytes.length; index++, at += 12) {
    if (view.getUint16(at, little) === 0x112 && view.getUint16(at + 2, little) === 3 &&
        view.getUint32(at + 4, little) === 1) {
      const orientation = view.getUint16(at + 8, little);
      return orientation >= 1 && orientation <= 8 ? orientation : undefined;
    }
  }
  return undefined;
}

function readPng(bytes: Uint8Array, view: DataView): Container {
  if (bytes.length < 45 || ascii(bytes, 12, 4) !== "IHDR" || view.getUint32(8) !== 13) throw corrupt();
  const width = view.getUint32(16);
  const height = view.getUint32(20);
  const parts: Part[] = [];
  let orientation: number | undefined;
  let hasPixels = false;
  for (let at = 8; at + 12 <= bytes.length;) {
    const length = view.getUint32(at);
    const kind = ascii(bytes, at + 4, 4);
    const end = at + length + 12;
    if (end > bytes.length || parts.length >= 16_384) throw corrupt();
    if (["acTL", "fcTL", "fdAT"].includes(kind)) throw animated();
    if (kind === "eXIf") orientation ??= exifOrientation(bytes.subarray(at + 8, end - 4));
    parts.push({ kind, start: at, end, payload: at + 8 });
    if (kind === "IDAT") hasPixels = true;
    if (kind === "IEND" && !length && hasPixels && end === bytes.length) {
      return { width, height, format: "image/png", orientation: orientation ?? 1, parts };
    }
    at = end;
  }
  throw corrupt();
}

function readWebp(bytes: Uint8Array, view: DataView): Container {
  if (bytes.length < 20 || view.getUint32(4, true) + 8 !== bytes.length) throw corrupt();
  let size: Size | undefined;
  let frame: Size | undefined;
  let orientation: number | undefined;
  const parts: Part[] = [];
  const uint24 = (at: number) => bytes[at] + bytes[at + 1] * 256 + bytes[at + 2] * 65536;
  let at = 12;
  for (; at + 8 <= bytes.length;) {
    const kind = ascii(bytes, at, 4);
    const length = view.getUint32(at + 4, true);
    const payload = at + 8;
    const end = payload + length + (length % 2);
    if (end > bytes.length || parts.length >= 16_384) throw corrupt();
    if (kind === "ANIM" || kind === "ANMF") throw animated();
    if (kind === "VP8X" && length === 10) {
      if (bytes[payload] & 0x02) throw animated();
      if (size) throw corrupt();
      size = { width: uint24(payload + 4) + 1, height: uint24(payload + 7) + 1 };
    }
    if (kind === "VP8 " || kind === "VP8L") {
      if (frame) throw corrupt();
      if (kind === "VP8 " && length >= 10 && bytes[payload + 3] === 0x9d &&
          bytes[payload + 4] === 1 && bytes[payload + 5] === 0x2a) {
        frame = { width: view.getUint16(payload + 6, true) & 0x3fff, height: view.getUint16(payload + 8, true) & 0x3fff };
      } else if (kind === "VP8L" && length >= 5 && bytes[payload] === 0x2f) {
        const packed = view.getUint32(payload + 1, true);
        frame = { width: (packed & 0x3fff) + 1, height: ((packed >>> 14) & 0x3fff) + 1 };
      } else {
        throw corrupt();
      }
    }
    if (kind === "EXIF") orientation ??= exifOrientation(bytes.subarray(payload, payload + length));
    parts.push({ kind, start: at, end, payload });
    at = end;
  }
  if (at !== bytes.length || !frame || (size && (size.width !== frame.width || size.height !== frame.height))) throw corrupt();
  return { ...frame, format: "image/webp", orientation: orientation ?? 1, parts };
}

function readJpeg(bytes: Uint8Array, view: DataView): Container {
  let size: Size | undefined;
  let orientation: number | undefined;
  let hasScan = false;
  const parts: Part[] = [];
  const frameMarkers = [0xc0, 0xc1, 0xc2, 0xc3, 0xc5, 0xc6, 0xc7, 0xc9, 0xca, 0xcb, 0xcd, 0xce, 0xcf];
  for (let at = 2; at + 1 < bytes.length;) {
    const start = at;
    if (bytes[at++] !== 0xff || parts.length >= 16_384) throw corrupt();
    while (bytes[at] === 0xff) at++;
    const marker = bytes[at++];
    if (marker === 0xd9 && hasScan && size) {
      if (at !== bytes.length) {
        if (bytes[at] === 0xff && bytes[at + 1] === 0xd8) throw animated();
        if (bytes.subarray(at).some((byte) => byte !== 0 && byte !== 0xff)) throw corrupt();
      }
      parts.push({ kind: "eoi", start, end: at, payload: at });
      return { ...size, format: "image/jpeg", orientation: orientation ?? 1, parts };
    }
    if (!marker || marker === 0xd8 || at + 2 > bytes.length) throw corrupt();
    const length = view.getUint16(at);
    const payload = at + 2;
    let end = at + length;
    if (length < 2 || end > bytes.length) throw corrupt();
    if (frameMarkers.includes(marker)) {
      if (size || length < 8) throw corrupt();
      size = { width: view.getUint16(payload + 3), height: view.getUint16(payload + 1) };
    }
    const isExif = marker === 0xe1 && ascii(bytes, payload, 6) === "Exif\0\0";
    if (isExif) {
      orientation ??= exifOrientation(bytes.subarray(payload, end));
    }
    if (marker === 0xe2 && ascii(bytes, payload, 4) === "MPF\0") throw animated();
    if (marker === 0xda) {
      hasScan = true;
      while (end < bytes.length - 1) {
        if (bytes[end++] !== 0xff) continue;
        const markerAt = end - 1;
        while (bytes[end] === 0xff) end++;
        if (bytes[end] === 0 || (bytes[end] >= 0xd0 && bytes[end] <= 0xd7)) {
          end++;
          continue;
        }
        end = markerAt;
        break;
      }
    }
    const metadata = (marker >= 0xe0 && marker <= 0xef) || marker === 0xfe;
    parts.push({ kind: isExif ? "exif" : metadata ? "metadata" : "image", start, end, payload });
    at = end;
  }
  throw corrupt();
}

export function readContainer(bytes: Uint8Array): Container {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (pngMagic.every((value, index) => bytes[index] === value)) return readPng(bytes, view);
  if (bytes[0] === 0xff && bytes[1] === 0xd8) return readJpeg(bytes, view);
  if (ascii(bytes, 0, 4) === "RIFF" && ascii(bytes, 8, 4) === "WEBP") return readWebp(bytes, view);
  const gif = ascii(bytes, 0, 6);
  if (gif === "GIF87a" || gif === "GIF89a") throw new Error("GIF is unsupported. Choose a still JPG, PNG, or WebP.");
  throw new Error("Choose a supported JPG, PNG, or WebP image.");
}

const publicChunks = {
  "image/png": new Set(["IHDR", "PLTE", "IDAT", "IEND", "tRNS", "sRGB", "gAMA", "cHRM", "cICP", "sBIT"]),
  "image/webp": new Set(["VP8X", "ALPH", "VP8 ", "VP8L"]),
};

function rebuildContainer(
  bytes: Uint8Array<ArrayBuffer>, format: Format, kept: Part[], webpFlags: number, density?: Uint8Array,
) {
  const headerSize = format === "image/jpeg" ? 2 : format === "image/png" ? 8 : 12;
  const length = kept.reduce((sum, part) => sum + part.end - part.start, headerSize + (density?.length ?? 0));
  // A contiguous blob also works in worker decoders that reject multipart image blobs.
  const rebuilt = new Uint8Array(length);
  rebuilt.set(bytes.subarray(0, headerSize));
  if (format === "image/webp") new DataView(rebuilt.buffer).setUint32(4, length - 8, true);

  let at = headerSize;
  if (density && format === "image/jpeg") {
    rebuilt.set(density, at);
    at += density.length;
  }
  for (const { kind, start, end, payload } of kept) {
    rebuilt.set(bytes.subarray(start, end), at);
    if (kind === "VP8X") rebuilt[at + payload - start] &= ~webpFlags;
    at += end - start;
    if (density && kind === "IHDR") {
      rebuilt.set(density, at);
      at += density.length;
    }
  }
  return new Blob([rebuilt], { type: format });
}

export function stripMetadata(bytes: Uint8Array<ArrayBuffer>, container: Container, densityDpi?: number): Blob {
  const { format, parts } = container;
  const kept = parts.filter(({ kind }) => format === "image/jpeg"
    ? kind !== "metadata" && kind !== "exif"
    : publicChunks[format].has(kind));
  const density = densityDpi === undefined ? undefined : createDensityTag(format, densityDpi);
  if (!density && kept.length === parts.length && kept.at(-1)?.end === bytes.length) {
    return new Blob([bytes], { type: format });
  }
  return rebuildContainer(bytes, format, kept, 0x2c, density);
}

export function readExportDensity(bytes: Uint8Array, container: Container) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (container.format === "image/png") {
    const density = container.parts.find(({ kind, payload, end }) => kind === "pHYs" && end - payload === 13);
    if (!density || bytes[density.payload + 8] !== 1) return undefined;
    const x = view.getUint32(density.payload);
    const y = view.getUint32(density.payload + 4);
    return x === y ? Math.round(x * 0.0254) : undefined;
  }
  if (container.format === "image/jpeg") {
    const density = container.parts.find(({ kind, payload, end }) =>
      kind === "metadata" && end - payload >= 14 && ascii(bytes, payload, 5) === "JFIF\0");
    if (!density || bytes[density.payload + 7] !== 1) return undefined;
    const x = view.getUint16(density.payload + 8);
    const y = view.getUint16(density.payload + 10);
    return x === y ? x : undefined;
  }
  return undefined;
}

export function decodingBlob(file: Blob, bytes: Uint8Array<ArrayBuffer>, container: Container): Blob {
  const { format, parts } = container;
  const orientationKind = format === "image/jpeg" ? "exif" : format === "image/png" ? "eXIf" : "EXIF";
  const kept = parts.filter(({ kind }) => kind !== orientationKind);
  return kept.length === parts.length
    ? new Blob([file], { type: format })
    : rebuildContainer(bytes, format, kept, 0x08);
}
