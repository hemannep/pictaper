import { expect, test, type Page } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { unzipSync } from "fflate";
import { insertJpegExif, pngFixture } from "../fixtures";
import { readContainer, readExportDensity } from "../../lib/image/container";

type LocalFile = { name: string; mimeType: string; buffer: Buffer };

async function chooseFiles(page: Page, files: LocalFile | LocalFile[]) {
  const button = page.getByRole("button", { name: /^(Select (images?|PDF)|Replace (image|batch|PDF))$/ });
  const [picker] = await Promise.all([page.waitForEvent("filechooser"), button.click()]);
  await picker.setFiles(files);
}

const upload = (page: Page, buffer: Buffer, name = "source.png", mimeType = "image/png") =>
  chooseFiles(page, { name, mimeType, buffer });

const dropFile = (page: Page, selector: string, { name, mimeType, buffer }: LocalFile) =>
  page.locator(selector).evaluate((target, file) => {
    const dataTransfer = new DataTransfer();
    dataTransfer.items.add(new File([Uint8Array.from(file.bytes)], file.name, { type: file.mimeType }));
    target.dispatchEvent(new DragEvent("dragover", { dataTransfer, bubbles: true, cancelable: true }));
    return target.dispatchEvent(new DragEvent("drop", { dataTransfer, bubbles: true, cancelable: true }));
  }, { name, mimeType, bytes: [...buffer] });

async function download(page: Page, action = "Download image") {
  const link = page.getByRole("link", { name: action, exact: true });
  await expect(link).toBeVisible();
  const [file] = await Promise.all([page.waitForEvent("download", { timeout: 8000 }), link.click()]);
  expect(await file.failure()).toBeNull();
  return { name: file.suggestedFilename(), bytes: await readFile((await file.path())!) };
}

async function decode(page: Page, bytes: Buffer, mime: string, sample = [0, 0]) {
  return page.evaluate(async ({ data, mime, sample }) => {
    const image = await createImageBitmap(new Blob([Uint8Array.from(data)], { type: mime }));
    const canvas = new OffscreenCanvas(image.width, image.height);
    const ctx = canvas.getContext("2d")!;
    ctx.drawImage(image, 0, 0);
    const pixel = [...ctx.getImageData(sample[0], sample[1], 1, 1).data];
    image.close();
    return { width: canvas.width, height: canvas.height, pixel };
  }, { data: [...bytes], mime, sample });
}

async function makeJpeg(page: Page) {
  const base64 = await page.evaluate(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 96;
    canvas.height = 64;
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#f13030";
    ctx.fillRect(0, 0, 48, 64);
    ctx.fillStyle = "#3030f1";
    ctx.fillRect(48, 0, 48, 64);
    return canvas.toDataURL("image/jpeg", .95).split(",")[1];
  });
  return Buffer.from(base64, "base64");
}

test("resizes an EXIF-oriented JPEG exactly, strips its tags and keeps image traffic local", async ({ page, context, baseURL }) => {
  await page.goto("/resize-image", { waitUntil: "networkidle" });
  const filename = "private-test-image.jpg";
  const external: string[] = [];
  const bodyRequests: string[] = [];
  await context.route(/^https?:/, async (route) => {
    const request = route.request();
    if (!request.url().startsWith(baseURL!)) {
      external.push(request.url());
      await route.abort();
      return;
    }
    if (request.method() !== "GET" || request.postDataBuffer() || request.url().includes(filename)) bodyRequests.push(request.url());
    await route.continue();
  });
  const oriented = insertJpegExif(await makeJpeg(page), 6);
  expect(readContainer(oriented).orientation).toBe(6);
  await upload(page, oriented, filename, "image/jpeg");
  await expect(page.getByText("64 × 96 px")).toBeVisible();
  await page.getByLabel("Lock original aspect ratio").uncheck();
  await page.getByLabel("Width (px)").fill("40");
  await page.getByLabel("Height (px)").fill("42");
  await page.getByLabel("Resize mode").selectOption("fill");
  await page.getByRole("button", { name: "Resize image", exact: true }).click();
  const file = await download(page);
  expect(file.name).toBe("private-test-image-pictaper.jpg");
  const info = readContainer(file.bytes);
  expect(info.format).toBe("image/jpeg");
  expect(info.orientation).toBe(1);
  expect(info.parts.some(({ kind }) => kind === "metadata" || kind === "exif")).toBe(false);
  const top = await decode(page, file.bytes, info.format, [20, 4]);
  const bottom = await decode(page, file.bytes, info.format, [20, 38]);
  expect([top.width, top.height]).toEqual([40, 42]);
  expect(top.pixel[0]).toBeGreaterThan(top.pixel[2]);
  expect(bottom.pixel[2]).toBeGreaterThan(bottom.pixel[0]);
  expect(external).toEqual([]);
  expect(bodyRequests).toEqual([]);
});

test("a width entered before selecting an image uses the original aspect ratio", async ({ page }) => {
  await page.goto("/resize-image");
  await page.getByLabel("Width (px)").fill("45");
  await expect(page.getByRole("button", { name: "Resize image", exact: true })).toHaveCount(0);
  await upload(page, pngFixture(96, 64));
  await expect(page.getByLabel("Width (px)")).toHaveValue("45");
  await expect(page.getByLabel("Height (px)")).toHaveAttribute("placeholder", "30");
  await page.getByRole("button", { name: "Resize image", exact: true }).click();
  const result = readContainer((await download(page)).bytes);
  expect([result.width, result.height]).toEqual([45, 30]);
});

test("compresses a noisy image to a feasible limit and fails clearly on an impossible PNG", async ({ page }) => {
  await page.goto("/compress-image");
  await page.getByRole("button", { name: "20 KB", exact: true }).click();
  await upload(page, pngFixture(300, 220, { noisy: true }));
  await expect(page.getByText("Image ready.")).toBeVisible();
  await page.getByLabel("Output format").selectOption("image/jpeg");
  await expect(page.getByLabel("Maximum file size (optional)")).toHaveValue("20");
  await page.getByRole("button", { name: "Compress image", exact: true }).click();
  const result = await download(page);
  expect(result.bytes.length).toBeLessThanOrEqual(20_000);
  const { width, height, format } = readContainer(result.bytes);
  expect([width, height, format]).toEqual([300, 220, "image/jpeg"]);
  await upload(page, Buffer.from("unreadable"), "broken.png");
  await expect(page.locator("#workspace").getByRole("alert")).toContainText("Choose a supported");
  await expect(page.getByText("source.png", { exact: true })).toBeVisible();
  expect((await download(page)).bytes).toEqual(result.bytes);
  await page.getByLabel("Output format").selectOption("image/png");
  await expect(page.locator("#workspace").getByRole("status")).toContainText("Settings changed.");
  await expect(page.getByRole("link", { name: "Download image", exact: true })).toHaveCount(0);
  await page.getByLabel("Output format").selectOption("image/jpeg");
  await expect(page.getByRole("link", { name: "Download image", exact: true })).toBeVisible();
  await page.getByLabel("Output format").selectOption("image/png");
  await expect(page.getByRole("slider")).toHaveCount(0);
  await page.getByLabel("Maximum file size (optional)").fill("0.001");
  await page.getByRole("button", { name: "Compress image", exact: true }).click();
  await expect(page.locator("#workspace").getByRole("alert")).toContainText("could not meet the file limit");
  await expect(page.getByRole("link", { name: "Download image", exact: true })).toHaveCount(0);
});

test("print sizing converts units and saves a verifiable DPI tag in PNG and JPG downloads", async ({ page }) => {
  await page.goto("/resize-image");
  await upload(page, pngFixture(320, 160, { metadata: true, alpha: true }));
  await page.getByLabel("Size unit").selectOption("physical");
  await page.getByLabel("Lock original aspect ratio").uncheck();
  await page.getByLabel("Width (in)").fill("1.33");
  await page.getByLabel("Height (in)").fill("0.925");
  await page.getByLabel("Physical unit").selectOption("cm");
  await expect(page.getByLabel("Width (cm)")).toHaveValue("3.3782");
  await expect(page.getByText("399 × 278 px requested")).toBeVisible();
  await page.getByLabel("Resize mode").selectOption("pad");
  await page.getByLabel("Save the DPI tag in JPG or PNG").check();
  await page.getByRole("button", { name: "Resize image", exact: true }).click();
  await expect(page.getByText("300 DPI saved")).toBeVisible();
  const png = await download(page);
  const pngInfo = readContainer(png.bytes);
  expect(readExportDensity(png.bytes, pngInfo)).toBe(300);
  expect(pngInfo.parts.some(({ kind }) => kind === "tEXt")).toBe(false);
  expect(await decode(page, png.bytes, "image/png")).toEqual({ width: 399, height: 278, pixel: [0, 0, 0, 0] });

  await page.getByLabel("Output format").selectOption("image/jpeg");
  await page.getByRole("button", { name: "Resize image", exact: true }).click();
  const jpg = await download(page);
  const jpegInfo = readContainer(jpg.bytes);
  expect(readExportDensity(jpg.bytes, jpegInfo)).toBe(300);
  expect((await decode(page, jpg.bytes, "image/jpeg")).pixel).toEqual([255, 255, 255, 255]);
  await page.getByLabel("Output format").selectOption("image/webp");
  await page.getByRole("button", { name: "Resize image", exact: true }).click();
  await expect(page.locator("#workspace").getByRole("alert")).toContainText("Choose a JPG or PNG output to save the DPI tag.");
});

test("Smart Fit pads to exact dimensions, preserves alpha, meets bytes and strips metadata", async ({ page }) => {
  await page.goto("/smart-fit");
  await upload(page, pngFixture(96, 64, { alpha: true, metadata: true }));
  await expect(page.getByText("Image ready.")).toBeVisible();
  await page.getByLabel("Width (px)").fill("124");
  await page.getByLabel("Height (px)").fill("80");
  await page.getByLabel("Resize mode").selectOption("pad");
  await page.getByLabel("Output format").selectOption("image/png");
  await page.getByLabel("Maximum file size").fill("20");
  await page.getByRole("button", { name: "Run Smart Fit" }).click();
  const { bytes } = await download(page);
  const info = readContainer(bytes);
  expect(info.parts.some(({ kind }) => kind === "tEXt" || kind === "eXIf")).toBe(false);
  expect(bytes.length).toBeLessThanOrEqual(20_000);
  expect(await decode(page, bytes, "image/png")).toEqual({ width: 124, height: 80, pixel: [0, 0, 0, 0] });
  expect((await decode(page, bytes, "image/png", [28, 25])).pixel[3]).toBe(0);
});

test("PNG-to-JPG uses the selected background and rejects mismatched signatures", async ({ page }) => {
  await page.goto("/png-to-jpg");
  await upload(page, await makeJpeg(page), "fake.png");
  await expect(page.locator("#workspace").getByRole("alert")).toContainText("Choose a PNG");
  await upload(page, pngFixture(96, 64, { alpha: true }));
  const background = page.getByLabel("Background color");
  await expect(background).toBeVisible();
  await background.fill("#00ff00");
  await page.getByRole("button", { name: "Convert image" }).click();
  const { bytes } = await download(page);
  const { pixel } = await decode(page, bytes, "image/jpeg", [8, 8]);
  expect(pixel[1]).toBeGreaterThan(225);
  expect(pixel[0]).toBeLessThan(30);
});

test("batch keeps partial success and packages sanitized unique filenames", async ({ page }) => {
  await page.goto("/bulk-image-resizer");
  await chooseFiles(page, [
    { name: "A.png", mimeType: "image/png", buffer: pngFixture(96, 64) },
    { name: "a.png", mimeType: "image/png", buffer: pngFixture(48, 64) },
    { name: "animated.png", mimeType: "image/png", buffer: pngFixture(10, 10, { animated: true }) },
  ]);
  await expect(page.getByRole("status").filter({ hasText: "2 of 3 images ready" })).toBeVisible();
  await page.getByLabel("Size unit").selectOption("percent");
  await page.getByRole("button", { name: "Resize batch" }).click();
  await expect(page.getByRole("button", { name: "Prepare ZIP" })).toBeEnabled();
  await expect(page.getByText("Animated and multi-picture files are unsupported.", { exact: false })).toBeVisible();
  await page.getByRole("button", { name: "Prepare ZIP" }).click();
  const { name, bytes } = await download(page, "Download ZIP");
  expect(name).toBe("pictaper-images.zip");
  const entries = unzipSync(bytes);
  expect(Object.keys(entries)).toEqual(["A-pictaper.png", "a-pictaper-2.png"]);
  expect(Object.values(entries).map((data) => {
    const { width, height } = readContainer(data);
    return [width, height];
  })).toEqual([[48, 32], [24, 32]]);
});

test("batch print sizing uses one exact canvas and density across different aspect ratios", async ({ page }) => {
  await page.goto("/bulk-image-resizer");
  await chooseFiles(page, [
    { name: "landscape.png", mimeType: "image/png", buffer: pngFixture(180, 160) },
    { name: "portrait.png", mimeType: "image/png", buffer: pngFixture(90, 120) },
  ]);
  await expect(page.getByText("2 of 2 images ready.")).toBeVisible();
  await page.getByLabel("Size unit").selectOption("physical");
  await page.getByLabel("Physical unit").selectOption("cm");
  await page.getByLabel("DPI", { exact: true }).fill("72");
  await page.getByLabel("Width (cm)").fill("2.54");
  await page.getByLabel("Height (cm)").fill("5.08");
  await page.getByLabel("Resize mode").selectOption("pad");
  await page.getByLabel("Save the DPI tag in JPG or PNG").check();
  await page.getByRole("button", { name: "Resize batch" }).click();
  await expect(page.getByText("2 of 2 images complete.")).toBeVisible();
  await page.getByRole("button", { name: "Prepare ZIP" }).click();
  const { bytes } = await download(page, "Download ZIP");
  const entries = Object.values(unzipSync(bytes));
  expect(entries).toHaveLength(2);
  for (const entry of entries) {
    const info = readContainer(entry);
    expect([info.width, info.height, readExportDensity(entry, info)]).toEqual([72, 144, 72]);
  }
});

test("processing can be cancelled and started again", async ({ page }) => {
  await page.addInitScript(() => {
    const WebWorker = window.Worker;
    window.Worker = class extends WebWorker {
      postMessage(message: { action?: string }) {
        if (message.action === "process") window.setTimeout(() => super.postMessage(message), 900);
        else super.postMessage(message);
      }
    };
  });
  await page.goto("/flip-image");
  await upload(page, pngFixture());
  await page.getByRole("button", { name: "Flip image", exact: true }).click();
  await page.getByRole("button", { name: "Cancel" }).click();
  await expect(page.getByText("Processing cancelled.", { exact: false })).toBeVisible();
  await expect(page.getByRole("link", { name: "Download image", exact: true })).toHaveCount(0);
  await page.getByRole("button", { name: "Flip image", exact: true }).click();
  const { bytes } = await download(page);
  expect((await decode(page, bytes, "image/png")).pixel.slice(0, 3)).toEqual([12, 16, 37]);
});

test("crop, rotate and inspection use decoded image dimensions", async ({ page }) => {
  const input = pngFixture();
  await page.goto("/crop-image");
  await upload(page, input);
  await page.getByLabel("Left (px)").fill("48");
  await page.getByLabel("Top (px)").fill("32");
  await page.getByLabel("Crop width (px)").fill("9");
  await page.getByLabel("Crop height (px)").fill("7");
  await page.getByRole("button", { name: "Crop image", exact: true }).click();
  const cropped = await download(page);
  expect(await decode(page, cropped.bytes, "image/png")).toEqual({ width: 9, height: 7, pixel: [12, 232, 37, 255] });
  await page.goto("/rotate-image");
  await upload(page, input);
  await page.getByRole("button", { name: "Rotate image", exact: true }).click();
  const rotated = await download(page);
  expect(await decode(page, rotated.bytes, "image/png")).toEqual({ width: 64, height: 96, pixel: [245, 232, 37, 255] });
  await page.goto("/image-dimensions-checker");
  await upload(page, rotated.bytes, "rotated.png");
  await expect(page.getByText("64 × 96 px")).toBeVisible();
  await expect(page.getByRole("link", { name: "Download image", exact: true })).toHaveCount(0);
});

const webpFixture = Buffer.from(
  "UklGRlQAAABXRUJQVlA4IEgAAABwBACdASpgAEAAPlEokkajoqGhIWgAcAoJaQB2APwAABZkSJEiRIkSJEiPoAD+7gpn//qDPkGfIM/P3//+LORiOy8AAAAAAAA=",
  "base64",
);

test("JPG to PNG carries a compatible image from the quick tools and preserves its dimensions", async ({ page }) => {
  await page.goto("/");
  await upload(page, await makeJpeg(page), "photo.jpg", "image/jpeg");
  await expect(page.getByText("photo.jpg")).toBeVisible();
  const convert = page.getByRole("navigation", { name: "Quick tools" }).getByRole("link", { name: "JPG to PNG", exact: true });
  await convert.click();
  await expect(page).toHaveURL(/\/jpg-to-png$/);
  await expect(convert).toHaveAttribute("aria-current", "page");
  await expect(page.getByText("photo.jpg")).toBeVisible();
  await page.getByRole("button", { name: "Convert image" }).click();
  const png = await download(page);
  const info = readContainer(png.bytes);
  expect([info.format, info.width, info.height]).toEqual(["image/png", 96, 64]);
});

test("JPG to WebP exports the original dimensions and processes locally", async ({ page, context, baseURL }) => {
  const unexpected: string[] = [];
  context.on("request", (request) => {
    const url = new URL(request.url());
    if ((url.protocol === "http:" || url.protocol === "https:") &&
        (url.origin !== baseURL || request.method() !== "GET" || request.postDataBuffer())) {
      unexpected.push(request.url());
    }
  });
  await page.goto("/jpg-to-webp");
  await upload(page, await makeJpeg(page), "photo.jpg", "image/jpeg");
  await page.getByRole("button", { name: "Convert image" }).click();
  const webp = await download(page);
  const info = readContainer(webp.bytes);
  expect([info.format, info.width, info.height]).toEqual(["image/webp", 96, 64]);
  expect(unexpected).toEqual([]);
});

test("WebP to JPG preserves the original dimensions", async ({ page }) => {
  await page.goto("/webp-to-jpg");
  await upload(page, webpFixture, "photo.webp", "image/webp");
  await page.getByRole("button", { name: "Convert image" }).click();
  const jpg = await download(page);
  const info = readContainer(jpg.bytes);
  expect([info.format, info.width, info.height]).toEqual(["image/jpeg", 96, 64]);
});

test("HEIC to JPG validates the signature and exports the still image locally", async ({ page, context, baseURL }) => {
  const unexpected: string[] = [];
  context.on("request", (request) => {
    const url = new URL(request.url());
    if (["http:", "https:"].includes(url.protocol) &&
        (url.origin !== baseURL || request.method() !== "GET" || request.postDataBuffer())) unexpected.push(request.url());
  });
  await page.goto("/");
  const convert = page.getByRole("navigation", { name: "Quick tools" }).getByRole("link", { name: "HEIC to JPG", exact: true });
  await convert.click();
  await expect(page).toHaveURL(/\/heic-to-jpg$/);
  await expect(convert).toHaveAttribute("aria-current", "page");
  await upload(page, pngFixture(), "invalid.heic", "image/heic");
  await expect(page.locator("#workspace").getByRole("alert")).toBeVisible();
  const fixture = await readFile(new URL("../assets/color-blocks.heic", import.meta.url));
  await upload(page, fixture, "color-blocks.heic", "image/heic");
  await expect(page.getByText("64 × 32 px")).toBeVisible();
  await page.getByRole("button", { name: "Convert image", exact: true }).click();
  const { bytes } = await download(page);
  const result = await decode(page, bytes, "image/jpeg", [8, 8]);
  expect([result.width, result.height]).toEqual([64, 32]);
  expect(result.pixel[0]).toBeGreaterThan(180);
  expect(result.pixel[2]).toBeLessThan(80);
  expect(unexpected).toEqual([]);
});

test("PDF to JPG renders two distinct pages, retains text and offers a local ZIP", async ({ page, context, baseURL }) => {
  const unexpected: string[] = [];
  await context.route(/^https?:/, async (route) => {
    const request = route.request();
    if (new URL(request.url()).origin !== baseURL || request.method() !== "GET" || request.postDataBuffer()) {
      unexpected.push(request.url());
      await route.abort();
      return;
    }
    await route.continue();
  });
  await page.goto("/pdf-to-jpg");
  await page.getByLabel("Resolution").selectOption("72");
  await upload(page, Buffer.from("not a document"), "bad.pdf", "application/pdf");
  await expect(page.locator("#workspace").getByRole("alert")).toContainText("valid PDF");
  const pdf = await readFile(new URL("../assets/color-pages.pdf", import.meta.url));
  await upload(page, pdf, "color-pages.pdf", "application/pdf");
  await expect(page.getByText("2 pages ready.")).toBeVisible();
  await page.getByLabel("Last page").fill("2");
  await expect(page.getByLabel("Resolution")).toHaveValue("72");
  await page.getByRole("button", { name: "Convert PDF", exact: true }).click();
  await expect(page.getByText("2 of 2 pages converted.")).toBeVisible();
  const { bytes } = await download(page, "Download page 1");
  const first = await decode(page, bytes, "image/jpeg", [20, 55]);
  expect([first.width, first.height]).toEqual([260, 120]);
  expect(first.pixel[0]).toBeGreaterThan(180);
  expect(first.pixel[2]).toBeLessThan(80);
  const darkText = await page.evaluate(async (data) => {
    const bitmap = await createImageBitmap(new Blob([Uint8Array.from(data)], { type: "image/jpeg" }));
    const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
    const ctx = canvas.getContext("2d")!;
    ctx.drawImage(bitmap, 0, 0);
    const { data: pixels } = ctx.getImageData(130, 45, 125, 30);
    bitmap.close();
    return pixels.filter((value, index) => index % 4 === 0 && value < 100).length;
  }, [...bytes]);
  expect(darkText).toBeGreaterThan(25);
  await page.getByRole("button", { name: "Prepare ZIP" }).click();
  const archive = await download(page, "Download ZIP");
  const zip = unzipSync(archive.bytes);
  expect(Object.keys(zip)).toEqual(["color-pages-page-1.jpg", "color-pages-page-2.jpg"]);
  const second = await decode(page, Buffer.from(zip["color-pages-page-2.jpg"]), "image/jpeg", [20, 55]);
  expect([second.width, second.height]).toEqual([230, 100]);
  expect(second.pixel[2]).toBeGreaterThan(180);
  expect(second.pixel[0]).toBeLessThan(80);
  expect(unexpected).toEqual([]);
  await upload(page, Buffer.from("not a document"), "broken.pdf", "application/pdf");
  await expect(page.locator("#workspace").getByRole("alert")).toContainText("valid PDF");
  await expect(page.getByText("color-pages.pdf · 2 pages")).toBeVisible();
  expect((await download(page, "Download ZIP")).bytes).toEqual(archive.bytes);
  await page.getByLabel("Resolution").selectOption("150");
  await expect(page.locator("#workspace").getByRole("status")).toContainText("Settings changed.");
  await expect(page.getByRole("link", { name: "Download page 1", exact: true })).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Download ZIP", exact: true })).toHaveCount(0);
  expect(await dropFile(page, ".workspace-bar", { name: "replacement.pdf", mimeType: "application/pdf", buffer: pdf })).toBe(false);
  await expect(page.getByText("replacement.pdf · 2 pages")).toBeVisible();
  await expect(page.getByLabel("Last page")).toHaveValue("1");
});

test("batch compressor validates each output and metadata cleaner exports a fresh image", async ({ page }) => {
  await page.goto("/bulk-image-compressor");
  const input = pngFixture(180, 140, { noisy: true, metadata: true });
  await chooseFiles(page, [
    { name: "one.png", mimeType: "image/png", buffer: input },
    { name: "two.png", mimeType: "image/png", buffer: input },
  ]);
  await expect(page.getByText("2 of 2 images ready.")).toBeVisible();
  await page.getByLabel("Output format").selectOption("image/jpeg");
  await page.getByRole("button", { name: "20 KB", exact: true }).click();
  await page.getByRole("button", { name: "Compress batch" }).click();
  await expect(page.getByText("2 of 2 images complete.")).toBeVisible();
  const exported = await download(page);
  expect(exported.bytes.length).toBeLessThanOrEqual(20_000);
  await page.goto("/remove-image-metadata");
  await upload(page, input);
  await page.getByRole("button", { name: "Remove metadata", exact: true }).click();
  const { bytes } = await download(page);
  expect(readContainer(bytes).parts.some(({ kind }) => kind === "tEXt")).toBe(false);
});

test("quick tools keep the same editor, validated image, and compatible settings", async ({ page }) => {
  const bytes = [...pngFixture()];
  await page.goto("/", { waitUntil: "networkidle" });
  await page.evaluate((data) => {
    const clipboardData = new DataTransfer();
    clipboardData.items.add(new File([Uint8Array.from(data)], "pasted.png", { type: "image/png" }));
    const paste = new ClipboardEvent("paste", { bubbles: true, cancelable: true });
    // Browser constructors differ on whether synthetic clipboard files are kept.
    Object.defineProperty(paste, "clipboardData", { value: clipboardData });
    document.body.dispatchEvent(paste);
  }, bytes);
  await expect(page.getByText("pasted.png")).toBeVisible();
  await page.getByLabel("Output format").selectOption("image/jpeg");
  await page.getByRole("button", { name: "Resize image", exact: true }).click();
  await expect(page.getByRole("link", { name: "Download image" })).toBeVisible();

  const quickTools = page.getByRole("navigation", { name: "Quick tools" });
  const frame = await page.locator(".workspace-frame").elementHandle();
  const compress = quickTools.getByRole("link", { name: "Compress Image" });
  await compress.click();
  await page.waitForURL("**/compress-image");
  await expect(compress).toHaveAttribute("aria-current", "page");
  await expect(page.getByRole("heading", { name: "Compress Images Online" })).toBeVisible();
  await expect(page.getByText("pasted.png")).toBeVisible();
  await expect(page.getByRole("link", { name: "Download image" })).toHaveCount(0);
  await expect(page.getByLabel("Output format")).toHaveValue("image/jpeg");
  expect(await frame?.evaluate((element) => element === document.querySelector(".workspace-frame"))).toBe(true);

  expect(await dropFile(page, ".workspace-bar", { name: "dropped.png", mimeType: "image/png", buffer: pngFixture() })).toBe(false);
  await expect(page.getByText("dropped.png")).toBeVisible();
  expect(await dropFile(page, ".workspace-bar", { name: "replacement.png", mimeType: "image/png", buffer: pngFixture(80, 48) })).toBe(false);
  await expect(page.getByText("replacement.png")).toBeVisible();
  await expect(page.getByText("80 × 48 px")).toBeVisible();
  await page.getByRole("button", { name: "100 KB", exact: true }).click();

  await quickTools.getByRole("link", { name: "Smart Fit" }).click();
  await page.waitForURL("**/smart-fit");
  await expect(page.getByText("replacement.png")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Popular tools" })).toBeVisible();
  await expect(page.getByLabel("Maximum file size")).toHaveValue("100");
  await expect(page.getByLabel("Size unit")).toHaveValue("KB");
  await page.getByRole("button", { name: "Reset settings" }).click();
  await expect(page.getByLabel("Maximum file size")).toHaveValue("");

  await page.getByRole("button", { name: "Clear workspace" }).click();
  await quickTools.getByRole("link", { name: "Resize Image" }).click();
  await page.waitForURL("**/resize-image");
  await expect(page.getByRole("button", { name: "Select image", exact: true })).toBeVisible();
  await upload(page, pngFixture());
  await expect(page.getByLabel("Output format")).toHaveValue("original");
});

test("mobile quick tools keep other converters in More and recover a compatible source", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await page.goto("/");
  const tools = page.getByRole("navigation", { name: "Quick tools" });
  const jpgToPng = tools.getByRole("link", { name: "JPG to PNG", exact: true });
  const picker = page.getByRole("button", { name: "Select image", exact: true });
  await expect(jpgToPng).toBeInViewport();
  await expect(tools.getByRole("link", { name: "HEIC to JPG", exact: true })).toBeInViewport();
  await expect(picker).toBeInViewport();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  await upload(page, pngFixture());
  await expect(page.getByText("source.png")).toBeVisible();
  await jpgToPng.click();
  await expect(picker).toBeVisible();
  await expect(page.getByText("source.png")).toHaveCount(0);

  const more = tools.getByText("More", { exact: true });
  const pngToJpg = tools.getByRole("link", { name: "PNG to JPG", exact: true });
  await expect(pngToJpg).toBeHidden();
  await more.press("Enter");
  await expect(pngToJpg).toBeVisible();
  await pngToJpg.press("Escape");
  await expect(pngToJpg).toBeHidden();
  await expect(more).toBeFocused();
  await more.click();
  await pngToJpg.click();
  await expect(page).toHaveURL(/\/png-to-jpg$/);
  await expect(pngToJpg).toBeHidden();
  await expect(page.getByText("source.png")).toBeVisible();

  await more.click();
  await expect(pngToJpg).toHaveAttribute("aria-current", "page");
  await tools.getByRole("link", { name: "PDF to JPG", exact: true }).click();
  await expect(page.getByRole("button", { name: "Select PDF", exact: true })).toBeVisible();
  await tools.getByRole("link", { name: "Resize Image", exact: true }).click();
  await expect(page.getByText("source.png")).toBeVisible();
});
