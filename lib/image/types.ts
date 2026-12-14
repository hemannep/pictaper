export const formats = ["image/jpeg", "image/png", "image/webp"] as const;
export type Format = (typeof formats)[number];
export type InputFormat = Format | "image/heic";
export type OutputFormat = Format | "original";
export type Size = { width: number; height: number };
export type Rect = Size & { x: number; y: number };
export type Mode = "fit" | "fill" | "pad" | "stretch";
export const extensions: Record<InputFormat, string> = {
  "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/heic": "heic",
};
export const MAX_FILE_BYTES = 40_000_000;
export const MAX_PIXELS = 24_000_000;
export const MAX_SIDE = 8192;
export const MAX_BATCH_FILES = 20;
export const MAX_BATCH_BYTES = 120_000_000;

export type ImageInfo = Size & { format: InputFormat; bytes: number };
export type InspectedImage = ImageInfo & { preview: Blob };
export type Settings = {
  format: OutputFormat;
  quality: number;
  maxBytes?: number;
  resize?: Size & { mode: Mode; upscale: boolean };
  crop?: Rect;
  rotation?: 90 | 180 | 270;
  flip?: "horizontal" | "vertical";
  background: string;
  transparentPadding: boolean;
  densityDpi?: number;
};
export type Result = ImageInfo & { format: Format; blob: Blob; densityDpi?: number };
export type Job =
  | { action: "inspect"; file: File; expected?: InputFormat }
  | { action: "process"; file: File; expected?: InputFormat; settings: Settings };
export type WorkerResponse =
  | { type: "info"; info: InspectedImage }
  | { type: "result"; result: Result }
  | { type: "progress"; message: string }
  | { type: "error"; message: string };
