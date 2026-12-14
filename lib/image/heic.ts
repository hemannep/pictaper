const stillBrands = ["heic", "heix", "heim", "heis"];
const sequenceBrands = ["hevc", "hevx", "hevm", "hevs", "msf1"];

export function validateHeic(bytes: Uint8Array) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const fourcc = (at: number) => String.fromCharCode(...bytes.subarray(at, at + 4));
  let still = false;
  for (let at = 0, boxes = 0; at < bytes.length; boxes++) {
    if (at + 8 > bytes.length || boxes >= 1024) throw new Error("This HEIC file is damaged or unsupported.");
    const size = view.getUint32(at);
    const type = fourcc(at + 4);
    const headerLength = size === 1 ? 16 : 8;
    if (at + headerLength > bytes.length) throw new Error("This HEIC file is damaged or unsupported.");
    const length = size === 1 ? Number(view.getBigUint64(at + 8)) : size || bytes.length - at;
    if (length < headerLength || length > bytes.length - at) throw new Error("This HEIC file is damaged or unsupported.");
    if (type === "moov") throw new Error("Choose a still HEIC image. HEIC sequences and video tracks are unsupported.");
    if (type === "ftyp") {
      if (length < headerLength + 8 || length > headerLength + 128 || length % 4) {
        throw new Error("This HEIC file has an invalid format header.");
      }
      const brands = [fourcc(at + headerLength)];
      for (let brand = at + headerLength + 8; brand < at + length; brand += 4) brands.push(fourcc(brand));
      if (brands.some((brand) => sequenceBrands.includes(brand))) {
        throw new Error("Choose a still HEIC image. HEIC sequences are unsupported.");
      }
      still = brands.some((brand) => stillBrands.includes(brand));
    }
    at += length;
  }
  if (!still) throw new Error("Choose a supported HEIC image for this converter.");
}
