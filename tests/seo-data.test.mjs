import assert from "node:assert/strict";
import { test } from "node:test";
import { availableTools } from "../lib/registry.ts";
import { importVendor, trendsReport } from "../scripts/seo/imports.mjs";
import { keywordTargets } from "../scripts/seo/keywords.mjs";
import { keywordPlanner, publishedSite, pageSpeed, searchConsole } from "../scripts/seo/sources.mjs";

test("tracked keyword groups point at actual tool routes", () => {
  assert.deepEqual(Object.keys(keywordTargets).sort(), availableTools.map(({ slug }) => `/${slug}`).sort());
});

test("Trends distinguishes recurring peaks from one-time jumps and missing history", () => {
  let csv = "Category: All categories\n\nMonth,Peak,Spike\n";
  for (let year = 2023; year <= 2025; year++) {
    for (let month = 1; month <= 12; month++) {
      csv += `${year}-${String(month).padStart(2, "0")},${month === 10 ? 88 : 40},${month === 10 && year === 2024 ? 100 : 40}\n`;
    }
  }
  const { results } = trendsReport(csv, "worldwide");
  assert.deepEqual(results[0].recurringPeakMonths, [10]);
  assert.deepEqual(results[1].recurringPeakMonths, []);
  assert.equal(trendsReport("Month,Peak\n2024-05,30", "IN").results[0].recurringPeakMonths, null);
});

test("vendor exports retain distinct metrics and preserve absent values", () => {
  const ads = importVendor("semrush", 'Keyword,Volume,Keyword Difficulty %,URL\n"photo, compressed","1,200",40,https://sample.com/path\nother,,,', "IN", "2026-10");
  assert.deepEqual(ads.rows[0], { keyword: "photo, compressed", volume: 1200, organicDifficulty: 40, position: null, landingPage: "https://sample.com/path" });
  assert.equal(ads.rows[1].volume, null);
  const traffic = importVendor("similarweb", "Website,Total Visits\niloveimg.com,30M", "worldwide", "2026-11");
  assert.equal(traffic.rows[0].visits, 30_000_000);
});

test("Keyword Planner reports market context, close variants and advertising competition", async () => {
  const env = { SEO_ADS_CUSTOMER_ID: "123-456-7890", SEO_ADS_GEO_ID: "2356", SEO_ADS_ACCESS_TOKEN: "test", SEO_ADS_DEVELOPER_TOKEN: "test" };
  const data = await keywordPlanner(env, async (url, options) => {
    assert.match(url, /googleads.googleapis.com\/v26\/customers\/1234567890:/);
    const request = JSON.parse(options.body);
    assert.ok(request.keywords.includes("compress image to 100kb"));
    assert.deepEqual(request.geoTargetConstants, ["geoTargetConstants/2356"]);
    assert.equal(request.keywordPlanNetwork, "GOOGLE_SEARCH");
    return Response.json({ results: [{ text: "compress image", closeVariants: ["image compressor"],
      keywordMetrics: { avgMonthlySearches: "20", competition: "MEDIUM", monthlySearchVolumes: [] } }] });
  });
  assert.equal(data.rows[0].monthlyAverage, 20);
  assert.equal(data.rows[0].adsCompetition, "MEDIUM");
  assert.deepEqual(data.rows[0].routes, ["/compress-image"]);
});

test("live measurements refuse preview origins and keep Search Console totals distinct", async () => {
  assert.throws(() => publishedSite({ SITE_URL: "https://sample.com" }), /SEO_SITE_LIVE/);
  assert.throws(() => publishedSite({ SEO_SITE_LIVE: "1", SITE_URL: "https://pictaper.example" }), /HTTPS origin/);
  const env = { SEO_SITE_LIVE: "1", SITE_URL: "https://sample.com", SEO_GSC_ACCESS_TOKEN: "test" };
  const data = await searchConsole(env, { start: "2026-11-01", end: "2026-11-30" }, async (url, options) => {
    assert.ok(url.endsWith("/sites/https%3A%2F%2Fsample.com%2F/searchAnalytics/query"));
    const request = JSON.parse(options.body);
    assert.equal(request.dataState, "final");
    const keys = ["https://sample.com/resize-image", "image resizer"].slice(0, request.dimensions?.length ?? 0);
    return Response.json({ rows: [{ keys, clicks: keys.length ? 10 : 20, impressions: 100 }] });
  });
  assert.equal(data.totals.clicks, 20);
  assert.equal(data.pageQueries[0].clicks, 10);
});

test("PageSpeed Insights distinguishes laboratory scores and field coverage", async () => {
  const env = { SEO_SITE_LIVE: "1", SITE_URL: "https://sample.com" };
  const data = await pageSpeed(env, ["/pdf-to-jpg"], async (url) => {
    assert.deepEqual(url.searchParams.getAll("category"), ["performance", "accessibility", "seo"]);
    assert.equal(url.searchParams.has("key"), false);
    return Response.json({ loadingExperience: { metrics: {} },
      originLoadingExperience: { id: "https://sample.com", metrics: { LARGEST_CONTENTFUL_PAINT_MS: { percentile: 2000 } } },
      lighthouseResult: { categories: { performance: { score: 0.97 } }, audits: {} },
    });
  });
  assert.deepEqual(data.results.map(({ strategy }) => strategy), ["mobile", "desktop"]);
  assert.equal(data.results[0].urlField, null);
  assert.equal(data.results[0].originField.metrics.LARGEST_CONTENTFUL_PAINT_MS.percentile, 2000);
  assert.equal(data.results[0].lab.scores.performance, 0.97);
});
