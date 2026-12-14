import { MAX_PIXELS, MAX_SIDE, type Rect, type Settings, type Size } from "./types.ts";

export function validateSize({ width, height }: Size) {
  if (!Number.isSafeInteger(width) || !Number.isSafeInteger(height) || width < 1 || height < 1) {
    throw new Error("Enter positive, whole pixel dimensions.");
  }
  if (width > MAX_SIDE || height > MAX_SIDE || width * height > MAX_PIXELS) {
    throw new Error("Images can be up to 8,192 px per side and 24 megapixels.");
  }
}

export function scaledSize(size: Size, scale: number): Size {
  return {
    width: Math.max(1, Math.round(size.width * scale)),
    height: Math.max(1, Math.round(size.height * scale)),
  };
}

export function planDraw(input: Size, settings: Settings) {
  const source: Rect = settings.crop ?? { x: 0, y: 0, ...input };
  validateSize(source);
  if (!Number.isSafeInteger(source.x) || !Number.isSafeInteger(source.y) ||
      source.x < 0 || source.y < 0 ||
      source.x + source.width > input.width || source.y + source.height > input.height) {
    throw new Error("Keep the crop rectangle inside the original image.");
  }

  const resize = settings.resize;
  if (!resize) return { source, size: { width: source.width, height: source.height }, draw: { ...source, x: 0, y: 0 } };

  const { width, height, mode, upscale } = resize;
  validateSize(resize);
  const ratioX = width / source.width;
  const ratioY = height / source.height;
  if (mode === "stretch") {
    if (!upscale && (ratioX > 1 || ratioY > 1)) throw new Error("Enable enlargement to stretch to these dimensions.");
    return { source, size: { width, height }, draw: { x: 0, y: 0, width, height } };
  }

  if (mode === "fill") {
    const scale = Math.max(ratioX, ratioY);
    if (!upscale && scale > 1) throw new Error("Enable enlargement or choose Pad to reach these dimensions.");
    const cropWidth = width / scale;
    const cropHeight = height / scale;
    return {
      source: { x: source.x + (source.width - cropWidth) / 2, y: source.y + (source.height - cropHeight) / 2, width: cropWidth, height: cropHeight },
      size: { width, height },
      draw: { x: 0, y: 0, width, height },
    };
  }

  const fit = scaledSize(source, Math.min(ratioX, ratioY, upscale ? Infinity : 1));
  if (mode === "fit") return { source, size: fit, draw: { ...fit, x: 0, y: 0 } };
  return {
    source,
    size: { width, height },
    draw: { ...fit, x: Math.floor((width - fit.width) / 2), y: Math.floor((height - fit.height) / 2) },
  };
}

export function orientedSize(size: Size, orientation: number): Size {
  return orientation >= 5 && orientation <= 8 ? { width: size.height, height: size.width } : size;
}
