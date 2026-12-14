import { zlibSync } from "fflate";

function pngChunk(kind: string, data: Uint8Array) {
  const chunk = Buffer.alloc(data.length + 12);
  chunk.writeUInt32BE(data.length);
  chunk.write(kind, 4, "ascii");
  chunk.set(data, 8);
  let crc = 0xffffffff;
  for (const byte of chunk.subarray(4, -4)) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0);
  }
  chunk.writeUInt32BE((~crc) >>> 0, chunk.length - 4);
  return chunk;
}

export function pngFixture(width = 96, height = 64, options: { animated?: boolean; alpha?: boolean; metadata?: boolean; noisy?: boolean } = {}) {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width);
  header.writeUInt32BE(height, 4);
  header[8] = 8;
  header[9] = 6;
  const stride = width * 4 + 1;
  const rows = Buffer.alloc(stride * height);
  let seed = 2051;
  const random = () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed >>> 24;
  };
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const p = y * stride + x * 4 + 1;
      rows[p] = options.noisy ? random() : x < width / 2 ? 245 : 12;
      rows[p + 1] = options.noisy ? random() : y < height / 2 ? 16 : 232;
      rows[p + 2] = options.noisy ? random() : 37;
      rows[p + 3] = options.alpha && x < width / 2 ? 0 : 255;
    }
  }
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    pngChunk("IHDR", header),
    ...(options.animated ? [pngChunk("acTL", Buffer.from([0, 0, 0, 2, 0, 0, 0, 0]))] : []),
    ...(options.metadata ? [pngChunk("tEXt", Buffer.from("Comment\0private-fixture"))] : []),
    pngChunk("IDAT", zlibSync(rows)),
    pngChunk("IEND", Buffer.alloc(0)),
  ]);
}

export function insertJpegExif(jpeg: Buffer, orientation: number) {
  const payload = Buffer.from([
    0x45, 0x78, 0x69, 0x66, 0, 0, 0x49, 0x49, 42, 0, 8, 0, 0, 0, 1, 0,
    0x12, 1, 3, 0, 1, 0, 0, 0, orientation, 0, 0, 0, 0, 0, 0, 0,
  ]);
  const header = Buffer.from([0xff, 0xe1, 0, payload.length + 2]);
  return Buffer.concat([jpeg.subarray(0, 2), header, payload, jpeg.subarray(2)]);
}
