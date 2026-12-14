import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { availableTools } from "../../lib/registry";
import { guides } from "../../lib/content";
import { pngFixture } from "../fixtures";

test("published pages render unique crawlable metadata and correct statuses", async ({ request, browserName }) => {
  test.skip(browserName !== "chromium", "HTTP output is shared by all browser projects.");
  const origin = "https://pictaper.example";
  const paths = ["/", "/tools", "/guides", "/about", "/accessibility", ...availableTools.map(({ slug }) =>
    `/${slug}`), ...guides.map(({ slug }) => `/guides/${slug}`)];
  const titles = new Set<string>();
  const descriptions = new Set<string>();
  const sitemap = await request.get("/sitemap.xml");
  expect(sitemap.ok()).toBeTruthy();
  const xml = await sitemap.text();
  expect([...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map((match) => match[1]).sort())
    .toEqual(paths.map((path) => origin + path).sort());
  expect(await (await request.get("/robots.txt")).text()).toContain(`Sitemap: ${origin}/sitemap.xml`);
  const internal = new Set<string>();
  for (const path of paths) {
    const response = await request.get(path);
    expect(response.status(), path).toBe(200);
    expect(response.headers()["content-security-policy"]).toContain("connect-src 'self'");
    const html = await response.text();
    expect(html.match(/<h1[ >]/g), path).toHaveLength(1);
    const title = html.match(/<title>(.*?)<\/title>/)?.[1];
    const desc = html.match(/<meta name="description" content="([^"]+)"/)?.[1];
    expect(title).toBeTruthy();
    expect(desc).toBeTruthy();
    expect(titles.has(title!), path).toBe(false);
    expect(descriptions.has(desc!), path).toBe(false);
    titles.add(title!);
    descriptions.add(desc!);
    const canonical = html.match(/rel="canonical" href="([^"]+)"/)?.[1];
    expect(new URL(canonical!).href, path).toBe(new URL(path, origin).href);
    expect(html, path).toContain('name="twitter:card" content="summary_large_image"');
    expect(html, path).toContain('property="og:title"');
    for (const [, image] of html.matchAll(/<meta (?:property="og:image"|name="twitter:image") content="([^"]+)"/g)) {
      expect(new URL(image).origin, path).toBe(origin);
    }
    expect(html, path).toContain('property="og:image" content=');
    expect(html, path).toContain('name="twitter:image" content=');
    expect(html, path).toContain('name="robots" content="index, follow"');
    expect(html, path).toContain('type="application/ld+json"');
    for (const [, href] of html.matchAll(/<a[^>]* href="(\/(?!\/)[^"#?]*)"/g)) internal.add(href);
  }
  for (const href of internal) expect((await request.get(href)).status(), href).toBe(200);
  const preset = await request.get("/compress-image/20kb");
  expect(preset.status()).toBe(404);
  expect((await request.get("/no-such-tool")).status()).toBe(404);
  const legacy = await request.get("/resize-image-in-kb", { maxRedirects: 0 });
  expect(legacy.status()).toBe(301);
  expect(legacy.headers().location).toBe("/compress-image");
  const privacy = await request.get("/privacy");
  expect(await privacy.text()).toContain('name="robots" content="noindex, follow"');
  expect((await request.get("/opengraph-image")).headers()["content-type"]).toContain("image/png");
});

test("keyboard search navigates to a working tool at 320px", async ({ page, browserName }) => {
  const tab = browserName === "webkit" && process.platform === "darwin" ? "Alt+Tab" : "Tab";
  await page.setViewportSize({ width: 320, height: 700 });
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Free Online Image Tools" })).toBeVisible();
  await page.keyboard.press(tab);
  await expect(page.getByRole("link", { name: "Skip to content" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.locator("main")).toBeFocused();
  const search = page.getByRole("button", { name: "Search tools" });
  await search.focus();
  await page.keyboard.press("Enter");
  const input = page.getByRole("searchbox", { name: "Search tools" });
  await expect(input).toBeFocused();
  await input.fill("dimensions checker");
  await page.keyboard.press(tab);
  await expect(page.getByRole("link", { name: "Check Dimensions", exact: true })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { name: "Check Image Dimensions" })).toBeVisible();
  await page.locator("input[type=file]").setInputFiles({ name: "test.png", mimeType: "image/png", buffer: pngFixture() });
  await expect(page.getByText("96 × 64 px")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});

test("white is the default and the dark mode switch remembers a manual choice", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/");
  await page.evaluate(() => localStorage.setItem("pictaper-theme", "dark"));
  await page.reload();
  const toggle = page.getByRole("button", { name: "Dark mode" });
  const body = page.locator("body");
  const picker = page.getByRole("button", { name: "Select image", exact: true });
  await expect(toggle).toHaveAttribute("aria-pressed", "false");
  await expect(body).toHaveCSS("background-color", "rgb(255, 255, 255)");
  await expect(picker).toHaveCSS("background-color", "rgb(32, 32, 32)");
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-pressed", "true");
  await expect(body).toHaveCSS("background-color", "rgb(23, 23, 23)");
  await expect(picker).toHaveCSS("background-color", "rgb(237, 237, 237)");
  await page.reload();
  await expect(toggle).toHaveAttribute("aria-pressed", "true");
  await expect(body).toHaveCSS("background-color", "rgb(23, 23, 23)");
  await page.getByRole("navigation", { name: "Quick tools" }).getByRole("link", { name: "Compress Image" }).click();
  await expect(page.getByRole("heading", { name: "Compress Images Online" })).toBeVisible();
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-pressed", "false");
  await expect(body).toHaveCSS("background-color", "rgb(255, 255, 255)");
});

test("the workspace shortcuts open instructions and the tool directory", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await page.goto("/");
  const links = page.getByRole("navigation", { name: "Workspace links" });
  await expect(page.getByRole("button", { name: "Select image", exact: true })).toBeInViewport();
  await links.getByRole("link", { name: "How to use" }).click();
  await expect(page).toHaveURL(/\/resize-image#tool-help$/);
  await expect(page.getByRole("heading", { name: "How to use Resize Image" })).toBeInViewport();
  await links.getByRole("link", { name: "All tools" }).click();
  await expect(page).toHaveURL(/\/tools$/);
});

test("homepage and active workspace pass an automated accessibility scan in light and dark", async ({ page, browserName }) => {
  test.skip(browserName !== "chromium", "axe coverage is sampled in Chromium.");
  await page.goto("/");
  const check = async () => {
    const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze();
    expect(results.violations.map(({ id, nodes }) => ({ id, nodes: nodes.map(({ target }) => target) }))).toEqual([]);
  };
  await check();
  await page.setViewportSize({ width: 390, height: 780 });
  await page.goto("/smart-fit");
  await page.getByRole("button", { name: "Dark mode" }).click();
  await page.locator("input[type=file]").setInputFiles({ name: "test.png", mimeType: "image/png", buffer: pngFixture() });
  await expect(page.getByText("Image ready.")).toBeVisible();
  await check();
});

test("touch can select, resize, and reach the download from the mobile workspace", async ({ browser, browserName }) => {
  test.skip(browserName !== "chromium", "The mobile touch viewport is sampled in Chromium.");
  const page = await browser.newPage({ hasTouch: true, viewport: { width: 390, height: 780 } });
  try {
    await page.goto("/");
    await page.getByRole("button", { name: "Dark mode" }).tap();
    const select = page.getByRole("button", { name: "Select image", exact: true });
    await expect(select).toBeInViewport();
    const [picker] = await Promise.all([page.waitForEvent("filechooser"), select.tap()]);
    await picker.setFiles({ name: "touch.png", mimeType: "image/png", buffer: pngFixture() });
    const width = page.getByLabel("Width (px)");
    await width.fill("48");
    const resize = page.getByRole("button", { name: "Resize image", exact: true });
    await expect(resize).toBeInViewport();
    await resize.tap();
    await expect(page.getByRole("link", { name: "Download image" })).toBeInViewport();
    await expect(page.getByText("48 × 32 px", { exact: true })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  } finally {
    await page.close();
  }
});
