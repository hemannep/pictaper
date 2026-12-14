import { keywordTargets } from "./keywords.mjs";
import { parseSiteOrigin } from "../../lib/seo/config.mjs";

export function requireValue(env, name) {
  const value = env[name]?.trim();
  if (!value) throw new Error(`Set ${name} before requesting this source.`);
  return value;
}

export function publishedSite(env) {
  if (env.SEO_SITE_LIVE !== "1") throw new Error("Set SEO_SITE_LIVE=1 after confirming the site is publicly deployed.");
  const origin = parseSiteOrigin(requireValue(env, "SITE_URL"));
  if (!origin || new URL(origin).hostname.endsWith(".example")) {
    throw new Error("Set SITE_URL to the deployed HTTPS origin.");
  }
  return new URL(origin);
}

async function requestJson(source, fetcher, url, options = {}) {
  let response;
  try {
    response = await fetcher(url, { ...options, redirect: "error", signal: AbortSignal.timeout(90_000) });
  } catch {
    throw new Error(`${source} request could not reach the provider.`);
  }
  if (!response.ok) throw new Error(`${source} returned HTTP ${response.status}. Check account access, limits, and configuration.`);
  try {
    return await response.json();
  } catch {
    throw new Error(`${source} returned an unreadable response.`);
  }
}

const number = (value) => ((typeof value === "number" || (typeof value === "string" && value.trim())) &&
  Number.isFinite(Number(value)) ? Number(value) : null);
const day = (time) => new Date(time).toISOString().slice(0, 10);
const dateValid = (date) => /^\d{4}-\d{2}-\d{2}$/.test(date) &&
  Number.isFinite(Date.parse(date)) && day(Date.parse(date)) === date;

export async function keywordPlanner(env = process.env, fetcher = fetch) {
  const id = requireValue(env, "SEO_ADS_CUSTOMER_ID").replaceAll("-", "");
  if (!/^\d{10}$/.test(id)) throw new Error("SEO_ADS_CUSTOMER_ID must be a Google Ads customer ID.");
  const geo = requireValue(env, "SEO_ADS_GEO_ID");
  if (!/^\d+$/.test(geo)) throw new Error("Set SEO_ADS_GEO_ID to one official Google Ads location ID per run.");
  const login = env.SEO_ADS_LOGIN_CUSTOMER_ID?.replaceAll("-", "");
  if (login && !/^\d{10}$/.test(login)) throw new Error("SEO_ADS_LOGIN_CUSTOMER_ID must be a manager customer ID.");
  const headers = {
    "Content-Type": "application/json",
    Authorization: `Bearer ${requireValue(env, "SEO_ADS_ACCESS_TOKEN")}`,
    "developer-token": requireValue(env, "SEO_ADS_DEVELOPER_TOKEN"),
    ...(login && { "login-customer-id": login }),
  };
  const request = {
    keywords: [...new Set(Object.values(keywordTargets).flat())],
    language: "languageConstants/1000",
    geoTargetConstants: [`geoTargetConstants/${geo}`],
    keywordPlanNetwork: "GOOGLE_SEARCH",
  };
  const response = await requestJson("Google Keyword Planner", fetcher,
    `https://googleads.googleapis.com/v26/customers/${id}:generateKeywordHistoricalMetrics`, {
      method: "POST", headers, body: JSON.stringify(request),
    });
  return {
    source: "Google Keyword Planner", measurement: "estimated Google Search volume and advertising competition",
    geo, language: "en", network: "Google Search", seeds: request.keywords,
    rows: (response.results ?? []).map(({ text, closeVariants = [], keywordMetrics = {} }) => ({
      keyword: text, closeVariants,
      routes: Object.entries(keywordTargets).filter(([, terms]) =>
        terms.some((term) => [text, ...closeVariants].includes(term))).map(([route]) => route),
      monthlyAverage: number(keywordMetrics.avgMonthlySearches),
      adsCompetition: keywordMetrics.competition ?? null,
      adsCompetitionIndex: number(keywordMetrics.competitionIndex),
      monthly: (keywordMetrics.monthlySearchVolumes ?? []).map((month) => ({
        year: number(month.year), month: month.month, searches: number(month.monthlySearches),
      })),
    })),
  };
}

export async function searchConsole(env = process.env, dates = {}, fetcher = fetch) {
  const site = publishedSite(env);
  const property = env.SEO_GSC_PROPERTY ?? site.href;
  if (property !== site.href && property !== `sc-domain:${site.hostname}` &&
      property !== `sc-domain:${site.hostname.replace(/^www\./, "")}`) throw new Error("Set the verified Search Console property for SITE_URL.");
  const endDate = dates.end ?? day(Date.now() - 3 * 86_400_000);
  if (!dateValid(endDate)) throw new Error("Provide an ordered YYYY-MM-DD date range.");
  const startDate = dates.start ?? day(Date.parse(endDate) - 27 * 86_400_000);
  if (!dateValid(startDate) || endDate < startDate) throw new Error("Provide an ordered YYYY-MM-DD date range.");
  const url = `https://www.googleapis.com/webmasters/v3/sites/${encodeURIComponent(property)}/searchAnalytics/query`;
  const headers = {
    "Content-Type": "application/json",
    Authorization: `Bearer ${requireValue(env, "SEO_GSC_ACCESS_TOKEN")}`,
  };
  const base = { startDate, endDate, type: "web", dataState: "final" };
  const query = (fields) => requestJson("Google Search Console", fetcher, url, {
    method: "POST", headers, body: JSON.stringify({ ...base, ...fields }),
  });
  const [totals, pages, queries] = await Promise.all([
    query({ rowLimit: 1 }), query({ dimensions: ["page"], rowLimit: 25000 }),
    query({ dimensions: ["page", "query"], rowLimit: 25000 }),
  ]);
  const metrics = (row) => ({
    clicks: number(row.clicks), impressions: number(row.impressions), ctr: number(row.ctr), averagePosition: number(row.position),
  });
  return {
    source: "Google Search Console", measurement: "property-reported web search performance",
    property, startDate, endDate, totals: totals.rows?.[0] ? metrics(totals.rows[0]) : null,
    pages: (pages.rows ?? []).map((row) => ({ page: row.keys[0], ...metrics(row) })),
    pageQueries: (queries.rows ?? []).map((row) => ({ page: row.keys[0], query: row.keys[1], ...metrics(row) })),
    note: "Grouped results are limited to top rows and can omit anonymized queries. Use the ungrouped row for property totals.",
  };
}

export async function pageSpeed(env = process.env, paths = ["/"], fetcher = fetch) {
  const site = publishedSite(env);
  if (paths.length > 10) throw new Error("Measure at most ten paths per run.");
  const key = env.SEO_PSI_KEY?.trim();
  const results = [];
  for (const path of paths) {
    const page = new URL(path, site);
    if (!path.startsWith("/") || page.origin !== site.origin || page.search || page.hash) {
      throw new Error("Provide normal page paths on SITE_URL.");
    }
    for (const strategy of ["mobile", "desktop"]) {
      const url = new URL("https://www.googleapis.com/pagespeedonline/v5/runPagespeed");
      for (const [name, value] of Object.entries({ url: page.href, strategy })) url.searchParams.set(name, value);
      if (key) url.searchParams.set("key", key);
      for (const category of ["performance", "accessibility", "seo"]) url.searchParams.append("category", category);
      const response = await requestJson("PageSpeed Insights", fetcher, url);
      const lighthouse = response.lighthouseResult ?? {};
      const field = (sample) => {
        if (!sample?.metrics) return null;
        const metrics = Object.fromEntries([
          "LARGEST_CONTENTFUL_PAINT_MS", "INTERACTION_TO_NEXT_PAINT", "CUMULATIVE_LAYOUT_SHIFT_SCORE",
        ].flatMap((name) => sample.metrics[name] ? [[name, {
          percentile: number(sample.metrics[name].percentile), category: sample.metrics[name].category,
        }]] : []));
        return Object.keys(metrics).length ? { id: sample.id, metrics } : null;
      };
      results.push({
        page: page.href, strategy, fetchedAt: lighthouse.fetchTime ?? null,
        lab: lighthouse.categories ? {
          scores: Object.fromEntries(["performance", "accessibility", "seo"].map((id) => [id, number(lighthouse.categories[id]?.score)])),
          lcpMs: number(lighthouse.audits?.["largest-contentful-paint"]?.numericValue),
          cls: number(lighthouse.audits?.["cumulative-layout-shift"]?.numericValue),
          tbtMs: number(lighthouse.audits?.["total-blocking-time"]?.numericValue),
        } : null,
        urlField: field(response.loadingExperience), originField: field(response.originLoadingExperience),
      });
    }
  }
  return { source: "PageSpeed Insights", measurement: "Lighthouse lab results and separate p75 CrUX field metrics", results };
}
