# Performance measurement

The local Lighthouse baseline runs against a production-mode PicTaper build served on loopback. PageSpeed Insights and CrUX require a deployed public origin and sufficient traffic to report field metrics. Use the opt-in measurement workflow in [SEO research](SEO_RESEARCH.md) after launch.

Keep Lighthouse lab results separate from field p75 LCP, INP, and CLS. A missing URL field record means public coverage is unavailable. It does not imply a zero or passing measurement. The HEIC decoder, PDF parser, PDF renderer, PDF fonts, and WASM assets are loaded only when the corresponding file is opened.

## Local mobile Lighthouse baseline

December 11, 2026. Lighthouse 13.8.0, simulated mobile, one run per route with the production build on loopback. Loaded pages contain the empty tool workspace. Public hosting, real devices, and processing latency are separate measurements.

| Route | Performance | Accessibility | SEO | LCP | TBT | CLS |
|---|---:|---:|---:|---:|---:|---:|
| `/` | 100 | 100 | 100 | 757 ms | 0 ms | 0 |
| `/compress-image` | 100 | 100 | 100 | 753 ms | 0 ms | 0 |
| `/resize-image` | 100 | 100 | 100 | 758 ms | 0 ms | 0 |
| `/heic-to-jpg` | 100 | 100 | 100 | 754 ms | 0 ms | 0 |
| `/pdf-to-jpg` | 100 | 100 | 100 | 753 ms | 0 ms | 0 |

Browser tests verified that conversion uses only local file bytes and same-origin GET requests for code and assets. Field INP, production CrUX coverage, and performance on representative low-memory phones remain pending. [Google’s lab and field measurement guidance](https://developers.google.com/codelabs/chrome-web-vitals-psi-crux)

## Simplified UI follow-up

December 12, 2026. The same local mobile Lighthouse configuration returned 100 for performance, accessibility, and SEO on all five routes after the UI refresh. LCP was 753 ms on the homepage, compressor, HEIC converter, and PDF converter, and 754 ms on the resizer. CLS was zero on all five. Homepage TBT was 1 ms, and the other routes measured 0 ms.

## Shared workspace action bar

December 12, 2026. Lighthouse 13.8.0 simulated mobile on the production-mode loopback build. All five pages scored 100 for performance, accessibility, and SEO. The measurements cover the initial page with no file selected.

| Route | LCP | TBT | CLS |
|---|---:|---:|---:|
| `/` | 756 ms | 3 ms | 0 |
| `/compress-image` | 754 ms | 0 ms | 0 |
| `/resize-image` | 754 ms | 0 ms | 0 |
| `/heic-to-jpg` | 753 ms | 0 ms | 0 |
| `/pdf-to-jpg` | 753 ms | 0 ms | 0 |

## Brand and layout refresh

December 12, 2026. Five Lighthouse 13.8.0 mobile simulations on the production-mode loopback build again scored 100 for performance, accessibility, and SEO. LCP was 757 ms on the homepage, 754 ms on the compressor, resizer, and HEIC converter, and 753 ms on the PDF converter. CLS was zero on all five routes. TBT was 4 ms on the homepage and zero on the four tool routes.

## Settings beside the file area

December 12, 2026. Five Lighthouse 13.8.0 mobile simulations of the new editor on the production-mode loopback build scored 100 for performance, accessibility, and SEO. LCP was 754 ms on the homepage and resizer and 753 ms on the compressor, HEIC converter, and PDF converter. CLS was zero for all five runs. TBT was 3 ms on the homepage and zero on the other four routes.
