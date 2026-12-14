# Search and release

Site metadata and sitemap are generated from the registry, guide entries and selected informational pages. Production builds require `SITE_ENV=production` and a valid, owner-confirmed HTTPS `SITE_URL` origin. Preview builds send a noindex/nofollow response header and page metadata, allow crawlers to read the directive, and emit an empty sitemap. Use access controls on hosted previews that require privacy.

Brand is included once in unique titles. Indexable pages have self-canonicals, accurate descriptions, Open Graph and Twitter cards, and rendered HTML links. Homepage schema includes WebSite and Organization. Tools include BreadcrumbList and WebApplication with truthful fields. No FAQ rich-result claims or review markup. Legal/contact pages are noindex pending owner review. Sitemap entries omit `lastmod` until reliable per-page publication and modification dates are maintained.

The shared editor renders direct links for Resize, Compress, Smart Fit, JPG to PNG, and HEIC to JPG, with crawlable converter links inside the More disclosure. The active heading, metadata, structured data, instructions, and FAQs render for each existing tool URL. The instructions shortcut links to an in-page anchor.

The root layout resolves social images against `SITE_URL` when configured. Without it, the images use the local Next.js port, defaulting to 3000 at build time. Canonical URLs still require `SITE_URL`.

Keep query, competitor, and performance measurements in the private SEO workflow. Use [the research notes and commands](SEO_RESEARCH.md) to connect market evidence to existing pages. Report actual search performance from the verified Search Console property after launch. Record [local laboratory baselines](PERFORMANCE.md) separately from any future PageSpeed Insights field data.

File-size presets are actual settings on the compressor. They do not create additional URLs. `/resize-image-in-kb` permanently redirects to the compressor because the user intent overlaps. Unpublished children return 404. Query strings are excluded from canonicals. English is the only reviewed locale, so there are no alternate-language declarations.

Before launch, confirm the public host, document redirect and TLS behavior, run the browser and production SEO verification with that host, then verify possession of the domain in Google Search Console and Bing Webmaster Tools. Submit the XML sitemap, inspect representative canonical URLs, and monitor crawl errors and actual search queries. Do not duplicate the tools under keyword variants. Add localized pages only with reviewed translations and reciprocal hreflang. Measure Core Web Vitals and Lighthouse after representative mobile and network checks.

References

- [Google Search Essentials](https://developers.google.com/search/docs/essentials)
- [Google guidance on canonical URLs](https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls)
- [Google sitemap guidance](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap)
- [Google noindex documentation](https://developers.google.com/search/docs/crawling-indexing/block-indexing)
