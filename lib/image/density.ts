import { validateSize } from "./geometry.ts";
import type { Format, Size } from "./types.ts";

export type PhysicalUnit = "in" | "cm";
export const MAX_DPI = 65_535;

export function validateDpi(dpi: number) {
  if (!Number.isInteger(dpi) || dpi < 1 || dpi > MAX_DPI) {
    throw new Error("Enter a whole DPI value from 1 to 65,535.");
  }
}

export function physicalSizeToPixels(dimensions: Size, unit: PhysicalUnit, dpi: number): Size {
  validateDpi(dpi);
  const { width, height } = dimensions;
  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) {
    throw new Error("Enter a positive physical width and height.");
  }
  const unitsPerInch = unit === "cm" ? 2.54 : 1;
  const size = {
    width: Math.round(width / unitsPerInch * dpi),
    height: Math.round(height / unitsPerInch * dpi),
  };
  if (!size.width || !size.height) throw new Error("These dimensions round to zero pixels. Increase the dimensions or DPI.");
  validateSize(size);
  return size;
}

export function createDensityTag(format: Format, dpi: number): Uint8Array<ArrayBuffer> {
  validateDpi(dpi);
  if (format === "image/jpeg") {
    // A fresh JFIF APP0 segment with symmetric density and no thumbnail.
    const marker = new Uint8Array([0xff, 0xe0, 0, 16, 74, 70, 73, 70, 0, 1, 2, 1, 0, 0, 0, 0, 0, 0]);
    const view = new DataView(marker.buffer);
    view.setUint16(12, dpi);
    view.setUint16(14, dpi);
    return marker;
  }
  if (format !== "image/png") throw new Error("Choose a JPG or PNG output to save the DPI tag.");

  const chunk = new Uint8Array(21);
  const view = new DataView(chunk.buffer);
  const pixelsPerMetre = Math.round(dpi / 0.0254);
  view.setUint32(0, 9);
  chunk.set([112, 72, 89, 115], 4); // pHYs
  view.setUint32(8, pixelsPerMetre);
  view.setUint32(12, pixelsPerMetre);
  view.setUint8(16, 1); // Metres
  let crc = 0xffffffff;
  for (const byte of chunk.subarray(4, 17)) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0);
  }
  view.setUint32(17, crc ^ 0xffffffff);
  return chunk;
}
