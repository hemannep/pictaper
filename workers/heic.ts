import { heicEnginePath } from "../lib/engine-assets.mjs";
import { validateSize } from "../lib/image/geometry";
import { validateHeic } from "../lib/image/heic";
import type { ImageInfo } from "../lib/image/types";

type HeifImage = {
  get_width(): number;
  get_height(): number;
  display(target: ImageData, callback: (decoded: ImageData | null) => void): void;
  free(): void;
};

type HeifModule = { HeifDecoder: new () => { decode(bytes: Uint8Array): HeifImage[] } };

export async function decodeHeic(bytes: Uint8Array): Promise<{ bitmap: ImageBitmap; info: ImageInfo }> {
  validateHeic(bytes);
  const url = new URL(`${heicEnginePath}/heif.mjs`, self.location.origin).href;
  const { default: initialize }: { default: () => Promise<HeifModule> | HeifModule } =
    await import(/* webpackIgnore: true */ url);
  const { HeifDecoder } = await initialize();
  const images = new HeifDecoder().decode(bytes);
  try {
    if (!images.length) throw new Error("This HEIC image could not be decoded.");
    if (images.length !== 1) throw new Error("Choose a HEIC file containing one still image.");
    const [image] = images;
    const width = image.get_width();
    const height = image.get_height();
    validateSize({ width, height });
    const pixels = await new Promise<ImageData>((resolve, reject) => {
      image.display(new ImageData(width, height), (decoded) => {
        if (decoded) resolve(decoded);
        else reject(new Error("This HEIC image could not be decoded."));
      });
    });
    const bitmap = await createImageBitmap(pixels);
    if (bitmap.width !== width || bitmap.height !== height) {
      bitmap.close();
      throw new Error("The decoded HEIC dimensions could not be verified.");
    }
    return { bitmap, info: { format: "image/heic", width, height, bytes: bytes.byteLength } };
  } finally {
    for (const image of images) image.free();
  }
}
