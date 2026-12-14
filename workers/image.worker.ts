import { decodingBlob, readContainer, readExportDensity, stripMetadata } from "../lib/image/container";
import { orientedSize, planDraw, scaledSize, validateSize } from "../lib/image/geometry";
import { encodeToLimit } from "../lib/image/quality";
import { MAX_FILE_BYTES, type Format, type ImageInfo, type Job, type Rect, type Result, type WorkerResponse } from "../lib/image/types";
import { decodeHeic } from "./heic";

const send = (value: WorkerResponse) => self.postMessage(value);
const progress = (message: string) => send({ type: "progress", message });

function context(canvas: OffscreenCanvas) {
  const ctx = canvas.getContext("2d", { colorSpace: "srgb" });
  if (!ctx) throw new Error("This browser cannot create an image canvas.");
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  return ctx;
}

function drawScaled(ctx: OffscreenCanvasRenderingContext2D, bitmap: ImageBitmap, source: Rect, draw: Rect) {
  let image: ImageBitmap | OffscreenCanvas = bitmap;
  let { x, y, width, height } = source;
  try {
    while (width > draw.width * 2 || height > draw.height * 2) {
      const next = new OffscreenCanvas(
        width > draw.width * 2 ? Math.ceil(width / 2) : Math.ceil(width),
        height > draw.height * 2 ? Math.ceil(height / 2) : Math.ceil(height),
      );
      context(next).drawImage(image, x, y, width, height, 0, 0, next.width, next.height);
      if (image instanceof OffscreenCanvas) image.width = image.height = 1;
      image = next;
      x = y = 0;
      width = next.width;
      height = next.height;
    }
    ctx.drawImage(image, x, y, width, height, draw.x, draw.y, draw.width, draw.height);
  } finally {
    if (image instanceof OffscreenCanvas) image.width = image.height = 1;
  }
}

async function imageEncoder(canvas: OffscreenCanvas, ctx: OffscreenCanvasRenderingContext2D, format: Format) {
  const native = (quality: number) => canvas.convertToBlob({ type: format, quality });
  if (format !== "image/webp") return native;

  const probe = new OffscreenCanvas(1, 1);
  context(probe);
  const supported = await probe.convertToBlob({ type: format }).then((blob) => blob.type === format, () => false);
  if (supported) return native;

  const { default: encodeWebp } = await import("@jsquash/webp/encode.js");
  const rgba = ctx.getImageData(0, 0, canvas.width, canvas.height);
  return async (quality: number) => new Blob([
    await encodeWebp(rgba, { quality: Math.round(quality * 100) }),
  ], { type: format });
}

async function processImage(bitmap: ImageBitmap, info: ImageInfo, settings: Extract<Job, { action: "process" }>["settings"]): Promise<Result> {
  const { source, size, draw } = planDraw(info, settings);
  const format = settings.format === "original" ? info.format : settings.format;
  if (format === "image/heic") throw new Error("Choose JPG, PNG, or WebP for this export.");
  const { rotation = 0, flip, densityDpi } = settings;
  if (densityDpi !== undefined && format === "image/webp") {
    throw new Error("Choose a JPG or PNG output to save the DPI tag.");
  }
  const width = rotation === 90 || rotation === 270 ? size.height : size.width;
  const height = rotation === 90 || rotation === 270 ? size.width : size.height;
  const canvas = new OffscreenCanvas(width, height);
  try {
    const ctx = context(canvas);
    if (format === "image/jpeg" || (settings.resize?.mode === "pad" && !settings.transparentPadding)) {
      if (!/^#[0-9a-f]{6}$/i.test(settings.background)) throw new Error("Choose a valid background color.");
      ctx.fillStyle = settings.background;
      ctx.fillRect(0, 0, width, height);
    }
    ctx.translate(width / 2, height / 2);
    ctx.rotate(rotation * Math.PI / 180);
    ctx.scale(flip === "horizontal" ? -1 : 1, flip === "vertical" ? -1 : 1);
    ctx.translate(-size.width / 2, -size.height / 2);
    progress("Rendering image…");
    drawScaled(ctx, bitmap, source, draw);
    bitmap.close();

    progress(settings.maxBytes ? "Encoding and checking the byte limit…" : "Encoding image…");
    const encode = await imageEncoder(canvas, ctx, format);
    const blob = await encodeToLimit(async (quality) => {
      const encoded = await encode(quality);
      if (encoded.type !== format) throw new Error("This browser cannot export that format. Choose another format where available.");
      const data = new Uint8Array(await encoded.arrayBuffer());
      const container = readContainer(data);
      if (container.format !== format) throw new Error("The browser returned a different image format.");
      return stripMetadata(data, container, densityDpi);
    }, format, settings.quality, settings.maxBytes);

    progress("Verifying the download…");
    const verification = await createImageBitmap(blob);
    try {
      if (verification.width !== width || verification.height !== height || blob.type !== format ||
          (settings.maxBytes !== undefined && blob.size > settings.maxBytes)) {
        throw new Error("The output did not match the requested settings.");
      }
      if (densityDpi !== undefined) {
        const bytes = new Uint8Array(await blob.arrayBuffer());
        if (readExportDensity(bytes, readContainer(bytes)) !== densityDpi) {
          throw new Error("The saved DPI tag could not be verified.");
        }
      }
      return { blob, width, height, format, bytes: blob.size, densityDpi };
    } finally {
      verification.close();
    }
  } finally {
    canvas.width = canvas.height = 1;
  }
}

function orient(bitmap: ImageBitmap, orientation: number) {
  if (orientation === 1) return bitmap;
  const { width, height } = bitmap;
  const size = orientedSize(bitmap, orientation);
  const canvas = new OffscreenCanvas(size.width, size.height);
  // EXIF orientations 2–8 use edge-coordinate transforms for the original raster.
  const transforms = [
    [-1, 0, 0, 1, width, 0],
    [-1, 0, 0, -1, width, height],
    [1, 0, 0, -1, 0, height],
    [0, 1, 1, 0, 0, 0],
    [0, 1, -1, 0, height, 0],
    [0, -1, -1, 0, height, width],
    [0, -1, 1, 0, 0, width],
  ] as const;
  try {
    const ctx = context(canvas);
    const [a, b, c, d, e, f] = transforms[orientation - 2];
    ctx.setTransform(a, b, c, d, e, f);
    ctx.drawImage(bitmap, 0, 0);
    return canvas.transferToImageBitmap();
  } finally {
    bitmap.close();
    canvas.width = canvas.height = 1;
  }
}

async function previewImage(bitmap: ImageBitmap) {
  const size = scaledSize(bitmap, Math.min(1, 900 / Math.max(bitmap.width, bitmap.height)));
  const canvas = new OffscreenCanvas(size.width, size.height);
  try {
    const source = { x: 0, y: 0, width: bitmap.width, height: bitmap.height };
    drawScaled(context(canvas), bitmap, source, { x: 0, y: 0, ...size });
    return await canvas.convertToBlob({ type: "image/png" });
  } finally {
    canvas.width = canvas.height = 1;
  }
}

async function decode(file: File, expected?: ImageInfo["format"]) {
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (expected === "image/heic") return decodeHeic(bytes);
  const container = readContainer(bytes);
  const { format, orientation, width, height } = container;
  if (expected && expected !== format) throw new Error(`Choose a ${expected.split("/")[1].toUpperCase().replace("JPEG", "JPG")} image for this converter.`);
  validateSize({ width, height });
  let raw: ImageBitmap;
  try {
    raw = await createImageBitmap(decodingBlob(file, bytes, container));
  } catch {
    throw new Error("Your browser could not decode this image. Try another JPG, PNG, or WebP file.");
  }
  if (raw.width !== width || raw.height !== height) {
    raw.close();
    throw new Error("The decoded image dimensions could not be verified.");
  }
  const bitmap = orient(raw, orientation);
  return { bitmap, info: { width: bitmap.width, height: bitmap.height, format, bytes: file.size } };
}

self.onmessage = async ({ data }: MessageEvent<Job>) => {
  let bitmap: ImageBitmap | undefined;
  try {
    if (typeof OffscreenCanvas === "undefined" || typeof createImageBitmap !== "function") {
      throw new Error("Image processing needs a browser with OffscreenCanvas and image decoding in workers.");
    }
    const { file, expected } = data;
    progress("Checking image…");
    if (!file.size || file.size > MAX_FILE_BYTES) throw new Error("Choose a non-empty image up to 40 MB.");
    const decoded = await decode(file, expected);
    bitmap = decoded.bitmap;
    const { info } = decoded;
    if (data.action === "inspect") send({ type: "info", info: { ...info, preview: await previewImage(bitmap) } });
    else send({ type: "result", result: await processImage(bitmap, info, data.settings) });
  } catch (error) {
    send({ type: "error", message: error instanceof Error ? error.message : "Unable to process this image." });
  } finally {
    bitmap?.close();
  }
};
