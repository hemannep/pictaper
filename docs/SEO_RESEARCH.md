# Search demand and competitor research

Research snapshot from December 11, 2026. The market and reporting period apply to each individual observation. PicTaper has no measured organic performance until its domain is launched and verified.

## Keyword discovery

| Source and market | Observations | Implementation decision |
|---|---|---|
| Ahrefs public ImageResizer.com report, US | Estimated monthly searches of 126,000 for “image resizer,” 69,000 for “resize image,” 33,000 for “image compressor,” and 25,000 for “image cropper.” The report showed ImageResizer.com at positions 1, 1, 2, and 2 respectively. [Ahrefs report](https://ahrefstop.com/websites/imageresizer.com) | Group resize synonyms on the resizer. Keep compression and cropping on their own task pages. |
| Ahrefs public iLoveIMG report, India | Estimated monthly searches of 233,000 for “webp to jpg,” 313,000 for “compress image,” and 719,000 for “resize image.” [Ahrefs report](https://ahrefstop.com/websites/iloveimg.com) | Keep the direction-specific converter page and maintain accurate conversion requirements. |
| Semrush public iLoveIMG report, India, October 2026 | Estimated monthly searches of 823,000 for “photo compressor,” 368,000 for “compress image,” 1,220,000 for “resize image,” and 201,000 for “webp to jpg.” iLoveIMG appeared in positions 1, 1, 3, and 1 in that report. [Semrush organic keywords](https://www.semrush.com/website/iloveimg.com/overview/) | Prioritize these existing task pages and test India and US separately. Use plain-language variants on the matching pages. |

The Ahrefs and Semrush observations support the same task families. Their volume estimates differ because they use their own datasets and reporting methods. Keep both estimates with their vendor, market, and date. The public reports establish incumbent visibility. Per-keyword organic difficulty scores require a Keywords Explorer or Keyword Overview export. Ahrefs KD emphasizes linking domains in the top results. Semrush KD uses its own model. Google Ads competition measures advertiser activity. [Ahrefs KD methodology](https://help.ahrefs.com/en/articles/72265-what-does-kd-stand-for-in-keywords-explorer), [Semrush organic difficulty](https://developer.semrush.com/api/v4/seo/domain-analytics/), [Google historical metrics](https://developers.google.com/google-ads/api/docs/keyword-planning/generate-historical-metrics)

## Directional competitor traffic

Similarweb estimates for worldwide website visits in November 2026. These are site-wide estimates across channels, with no attribution to a specific converter or keyword.

| Domain | Estimated visits | Product comparison |
|---|---:|---|
| iLoveIMG | 30 million | Core compressor and image conversion workflows. [Similarweb](https://www.similarweb.com/website/iloveimg.com/) |
| ImageResizer.com | 4.6 million | Resize intent, cropper and related utility navigation. [Similarweb](https://www.similarweb.com/website/imageresizer.com/) |
| iLovePDF | 270.8 million | Document conversion suite. Its domain total cannot be applied to PDF to JPG. [Similarweb](https://www.similarweb.com/website/ilovepdf.com/) |

## Trends and publication decisions

The first Google Trends comparison used Web Search, worldwide, five years, with “image compressor,” “resize image,” “heic to jpg,” “pdf to jpg,” and “compress image to 100kb.” The chart data request was rate-limited, leaving no verified seasonality or recent growth observations for these terms. Download the [Google Trends comparison](https://trends.google.com/trends/explore?date=today%205-y&q=image%20compressor,resize%20image,heic%20to%20jpg,pdf%20to%20jpg,compress%20image%20to%20100kb) as CSV when available. Repeat for India and the US, using one common term and the same window when comparing groups. Trends’ UI indexes represent relative interest within a comparison; Google’s official programmatic API is still limited-access alpha. [Google Trends normalization](https://support.google.com/trends/answer/4365533), [CSV exports](https://support.google.com/trends/answer/4365538), [Trends API](https://developers.google.com/search/apis/trends)

- Retain the single compressor URL and expose target presets before file selection. The compressor verifies results at or below the byte ceiling. Leave separate target-KB pages unpublished until search evidence and distinct utility content justify them.
- Give HEIC and PDF conversion separate routes because users supply different formats and need different controls. Use the iPhone conversion and DPI guides to answer practical questions. Public keyword reports above provide context for existing core tools. Confirm HEIC and PDF query volumes and difficulty through the target market exports before using them to prioritize promotion.
- Keep the PDF page-rasterization promise specific. iLovePDF also offers embedded-image extraction, which is a separate job. Some HEIC competitors already offer client-side batch processing, so compare usability and output correctness before treating local processing as a differentiator. [iLovePDF feature page](https://www.ilovepdf.com/pdf_to_jpg), [HEIC.dev feature page](https://heic.dev/)
- Use the seed list in [scripts/seo/keywords.mjs](../scripts/seo/keywords.mjs) to track live demand. Publish seasonal content when a peak recurs in the target market and there is a working tool or a verified regional requirement to support it.

## Private measurement workflow

The CLI writes snapshots to ignored, non-public `.seo-data/`. Keep credentials in an ignored `.env.seo` file or set them in the command environment. The website does not load or embed these records.

| Source | Command | Inputs and output |
|---|---|---|
| Google Trends | `pnpm seo:data trends interest.csv IN` | English Interest over time CSV. Reports per-term annual changes in relative interest and repeated peaks. Requires at least three sufficiently populated calendar years. A flagged month has median interest at least 15% above its year’s monthly mean, with at least 75% of eligible years at least 10% above that mean. A blank result means insufficient evidence. |
| Google Keyword Planner | `pnpm seo:data planner` | Set `SEO_ADS_CUSTOMER_ID`, `SEO_ADS_GEO_ID`, `SEO_ADS_ACCESS_TOKEN`, and `SEO_ADS_DEVELOPER_TOKEN`. Set `SEO_ADS_LOGIN_CUSTOMER_ID` when using a manager. Uses English and Google Search for one country per run. Stores estimates, monthly values, advertising competition, and Google’s close variants. [Historical metrics reference](https://developers.google.com/google-ads/api/docs/keyword-planning/generate-historical-metrics) |
| Ahrefs / Semrush | `pnpm seo:data import ahrefs keywords.csv US 2026-11` or substitute `semrush` | Export a keyword or organic-keyword report for one country. Records available volume, difficulty, position, and landing page. |
| Similarweb | `pnpm seo:data import similarweb visits.csv worldwide 2026-11` | Export a website or competitor visits report with Website/Domain and Total Visits columns. Records estimated visits. |
| Search Console | `pnpm seo:data search-console 2026-12-01 2026-12-28` | After launch set the confirmed `SITE_URL`, `SEO_SITE_LIVE=1`, `SEO_GSC_ACCESS_TOKEN` with read-only scope, and optionally `SEO_GSC_PROPERTY`. Dates are optional and default to a 28-day window ending three days before the run. Retrieves finalized property totals, top pages, and page/query rows. A missing total is no data. [Search Analytics API](https://developers.google.com/webmaster-tools/v1/searchanalytics/query) |
| PageSpeed Insights | `pnpm seo:data pagespeed / /compress-image /resize-image /heic-to-jpg /pdf-to-jpg` | Use the deployed `SITE_URL`, `SEO_SITE_LIVE=1`, and optionally `SEO_PSI_KEY`. Runs mobile and desktop. Keeps Lighthouse scores, URL-level field data, and origin-level field data separate. Field percentiles use the provider’s units, and a null record indicates no field coverage. [PageSpeed Insights API](https://developers.google.com/speed/docs/insights/v5/get-started/) |

The API adapters have mock coverage. Live Google Ads and Search Console API results require authorized credentials. Search Console and PageSpeed Insights measurements require the public PicTaper origin. No campaigns, paid usage, subscriptions, or production integrations were enabled. Ahrefs, Semrush, and Similarweb use private export imports rather than scheduled API calls. Monitor Search Console by page, investigate high-impression low-CTR queries, and compare equivalent windows before changing page wording or publishing a separate route.
