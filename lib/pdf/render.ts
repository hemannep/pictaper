import type { PDFDocumentProxy } from "pdfjs-dist";
import { pdfEnginePath } from "../engine-assets.mjs";
import { readContainer, stripMetadata } from "../image/container";
import { validateSize } from "../image/geometry";
import { MAX_FILE_BYTES, MAX_PIXELS, type Result } from "../image/types";

export const MAX_PDF_PAGES = 200;
export type PdfDpi = 72 | 150 | 300;

export async function withPdf<T>(file: File, signal: AbortSignal, work: (document: PDFDocumentProxy) => Promise<T>) {
  if (!file.size || file.size > MAX_FILE_BYTES) throw new Error("Choose a non-empty PDF up to 40 MB.");
  const header = await file.slice(0, 8).text();
  if (!/^%PDF-[12]\.\d/.test(header)) throw new Error("Choose a valid PDF file.");
  signal.throwIfAborted();

  const [{ getDocument, GlobalWorkerOptions, VerbosityLevel }, data] = await Promise.all([
    import("pdfjs-dist"),
    file.arrayBuffer(),
  ]);
  signal.throwIfAborted();
  const assets = new URL(`${pdfEnginePath}/`, window.location.origin);
  const localAsset = (name: string) => new URL(name, assets).href;
  GlobalWorkerOptions.workerSrc = localAsset("pdf.worker.min.mjs");
  GlobalWorkerOptions.rendererSrc = localAsset("pdf.renderer.min.mjs");
  const loading = getDocument({
    data,
    cMapUrl: localAsset("cmaps/"),
    cMapPacked: true,
    standardFontDataUrl: localAsset("standard_fonts/"),
    wasmUrl: localAsset("wasm/"),
    iccUrl: localAsset("iccs/"),
    useWorkerFetch: true,
    enableXfa: false,
    stopAtErrors: true,
    maxImageSize: MAX_PIXELS,
    canvasMaxAreaInBytes: MAX_PIXELS * 4,
    verbosity: VerbosityLevel.ERRORS,
  });

  let closing: Promise<void> | undefined;
  const destroy = () => closing ??= loading.destroy();
  const abort = () => { void destroy().catch(() => {}); };
  signal.addEventListener("abort", abort, { once: true });
  try {
    const document = await loading.promise;
    signal.throwIfAborted();
    if (!document.numPages || document.numPages > MAX_PDF_PAGES) throw new Error("Choose a PDF with no more than 200 pages.");
    if (document.isPureXfa) throw new Error("This PDF contains a dynamic form. Save a flattened PDF locally and try again.");
    return await work(document);
  } catch (failure) {
    signal.throwIfAborted();
    if (failure instanceof Error && failure.name === "PasswordException") {
      throw new Error("This PDF is password-protected. Unlock it in your PDF reader and try again.");
    }
    throw failure;
  } finally {
    signal.removeEventListener("abort", abort);
    await destroy().catch(() => {});
  }
}

export async function renderPdfPage(pdf: PDFDocumentProxy, pageNumber: number, dpi: PdfDpi, signal: AbortSignal): Promise<Result> {
  signal.throwIfAborted();
  const page = await pdf.getPage(pageNumber);
  const viewport = page.getViewport({ scale: dpi / 72 });
  const width = Math.ceil(viewport.width);
  const height = Math.ceil(viewport.height);
  try {
    validateSize({ width, height });
  } catch {
    throw new Error("This page is too large at the selected resolution. Choose a lower DPI.");
  }
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d", { alpha: false });
  if (!context) throw new Error("This browser could not create a page canvas.");
  const render = page.render({ canvas, viewport, background: "#ffffff" });
  const cancel = () => render.cancel();
  signal.addEventListener("abort", cancel, { once: true });
  try {
    await render.promise;
    signal.throwIfAborted();
    const encoded = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob((blob) => {
        if (blob?.type === "image/jpeg") resolve(blob);
        else reject(new Error("The browser could not export this page as JPG."));
      }, "image/jpeg", 0.92);
    });
    const raw = new Uint8Array(await encoded.arrayBuffer());
    const info = readContainer(raw);
    if (info.format !== "image/jpeg") throw new Error("The exported page was not a JPG image.");
    const blob = stripMetadata(raw, info, dpi);
    const bitmap = await createImageBitmap(blob);
    try {
      if (bitmap.width !== width || bitmap.height !== height) throw new Error("The exported page dimensions could not be verified.");
    } finally {
      bitmap.close();
    }
    signal.throwIfAborted();
    return { blob, format: "image/jpeg", width, height, bytes: blob.size, densityDpi: dpi };
  } finally {
    signal.removeEventListener("abort", cancel);
    canvas.width = canvas.height = 1;
    page.cleanup();
  }
}
