import { Zip, ZipPassThrough } from "fflate";
import { MAX_BATCH_BYTES, MAX_BATCH_FILES } from "../lib/image/types";

type Entry = { name: string; blob: Blob };

self.onmessage = async ({ data }: MessageEvent<Entry[]>) => {
  if (!data.length || data.length > MAX_BATCH_FILES ||
      data.reduce((total, entry) => total + entry.blob.size, 0) > MAX_BATCH_BYTES) {
    self.postMessage(null);
    return;
  }
  const parts: BlobPart[] = [];
  const zip = new Zip((error, bytes, final) => {
    if (error) {
      self.postMessage(null);
      return;
    }
    parts.push(new Uint8Array(bytes));
    if (final) self.postMessage(new Blob(parts, { type: "application/zip" }));
  });
  try {
    for (const { name, blob } of data) {
      const file = new ZipPassThrough(name);
      zip.add(file);
      const reader = blob.stream().getReader();
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        file.push(value);
      }
      file.push(new Uint8Array(), true);
    }
    zip.end();
  } catch {
    self.postMessage(null);
  }
};
