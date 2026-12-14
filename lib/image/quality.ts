import type { Format } from "./types.ts";

export async function encodeToLimit(
  encode: (quality: number) => Promise<Blob>,
  format: Format,
  quality: number,
  maxBytes?: number,
): Promise<Blob> {
  const top = Math.round(quality * 100);
  if (!Number.isFinite(quality) || top < 1 || top > 100) throw new Error("Choose a quality from 1 to 100.");
  if (maxBytes !== undefined && (!Number.isSafeInteger(maxBytes) || maxBytes < 1)) {
    throw new Error("Enter a file-size limit of at least one byte.");
  }
  const preferred = await encode(top / 100);
  if (maxBytes === undefined || preferred.size <= maxBytes) return preferred;

  const impossible = () => new Error("This format and size could not meet the file limit. Raise the limit, choose another format where available, or resize explicitly.");
  if (format === "image/png") throw impossible();

  // Sample the range before refining because browser encoders can produce non-monotonic sizes.
  let best: Blob | undefined;
  let floor = 0;
  let ceiling = top;
  for (const candidate of [...new Set([0.8, 0.65, 0.5, 0.35, 0.2, 0.08, 0].map((fraction) => Math.max(1, Math.round(top * fraction))))]) {
    if (candidate >= top) continue;
    const blob = await encode(candidate / 100);
    if (blob.size <= maxBytes) {
      best = blob;
      floor = candidate;
      break;
    }
    ceiling = candidate;
  }
  if (!best) throw impossible();
  while (ceiling - floor > 1) {
    const middle = Math.floor((floor + ceiling) / 2);
    const blob = await encode(middle / 100);
    if (blob.size <= maxBytes) {
      best = blob;
      floor = middle;
    } else {
      ceiling = middle;
    }
  }
  return best;
}
