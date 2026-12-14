import { extensions, type Format } from "./types.ts";

export const targetPresets = [20, 50, 100, 200, 500, 1000];
export function byteLimit(value: string, unit: "KB" | "MB") {
  if (!value.trim()) return undefined;
  const raw = Number(value) * (unit === "MB" ? 1_000_000 : 1000);
  const limit = Math.floor(raw);
  if (!Number.isSafeInteger(limit) || limit < 1) throw new Error("Enter a file-size limit of at least one byte.");
  return limit;
}

export function displayBytes(bytes: number) {
  if (bytes >= 1_000_000) return `${(bytes / 1_000_000).toFixed(2)} MB`;
  if (bytes >= 1000) return `${(bytes / 1000).toFixed(2)} KB`;
  return `${bytes} bytes`;
}

export function safeFilename(name: string, format: Format, used?: Set<string>) {
  const stem = (name.replace(/\.[^.\/\\]*$/, "")
    .normalize("NFKC")
    .replace(/[^\p{L}\p{N}_-]+/gu, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64)) || "image";
  const extension = extensions[format];
  let result = `${stem}-pictaper.${extension}`;
  let count = 2;
  while (used?.has(result.toLowerCase())) result = `${stem}-pictaper-${count++}.${extension}`;
  used?.add(result.toLowerCase());
  return result;
}
