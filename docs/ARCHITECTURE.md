# Architecture

## Rendering and boundaries

Next.js App Router prerenders utility, directory, guide, and informational routes. Pages keep headings, how-to content, FAQs, breadcrumb links, and metadata in server-generated HTML. The tool workspace and searchable navigation are client components. Browser image and ZIP code are separate worker entry points, requested when a user starts a job. There is no file upload API, authentication, database, file storage, or remote image import.

The tool registry defines naming, metadata, category, engine capabilities, release status, locale and related content. One image workspace and settings component handle the released image modes. Common preferences live in React memory across client navigation. The reset control clears them. The homepage, Resize Image, Compress Image, Smart Fit, and the six converters share a persistent editor frame and popular tools. The links above the editor switch tools, jump to instructions, and open the directory. The shared layout keeps one validated source image in React memory and initializes each image tool only with a compatible source format. The PDF editor is loaded when selected and manages its own document. Each mode starts with fresh output state, and leaving a mode cancels its pending work. Clearing the image editor drops the shared source.

Image and PDF workspaces use the same file-drop handlers. Dropping files over either workspace uses the same local validation as the file picker, whether the workspace is empty or already contains a file. Format-specific pickers include both the MIME types and file extensions supported by that tool.

The current source and downloads remain available after a failed or cancelled replacement. The image workspace checks the replacement batch sequentially and commits it if at least one image is valid. The PDF workspace resets its page range and outputs only after opening the replacement. Both editors use a shared action bar for progress, single-file errors, cancellation, submission, and downloads. Native form constraints still apply when the submit button is in the action bar.

The homepage opens the full-width workspace in Resize mode. Wide screens place the file picker and previews beside the settings. Narrow screens show the file area first. Image settings and PDF resolution can be edited before selecting a file. PDF page bounds and source-dependent output controls appear after validation. With aspect locking enabled for a single image, the resize form calculates a missing dimension from the decoded source and passes the same value to the processing engine.

The tool directory uses anchor links for its category index. The default design uses white surfaces, black text, and gray borders. The header offers optional grayscale dark mode and saves the selection in local browser storage. The white refresh uses a new storage key so earlier theme selections start in white once. Interaction transitions respect reduced-motion preferences. The SVG mark is shared by the page wordmarks and generated social image, with matching artwork in the static favicon.

## Processing flow

1. Bound each input to 40 MB and validate its binary container. Read declared dimensions before allocating a bitmap. Reject animation and unsupported inputs. Bound the canvas to 8,192 px per axis and 24 million pixels.
2. Decode after removing orientation metadata and verify the raster dimensions against the binary header. Apply the EXIF transform exactly once in the worker. Render a bounded upright thumbnail for the original preview. Use the browser's sRGB canvas conversion. Output may differ from a wide-gamut original.
3. Plan crops and exact or bounded output sizes in pure TypeScript. Use high-quality canvas interpolation and staged downsampling for large reductions. JPEG fills transparency with a configurable color. PNG and supported WebP preserve alpha.
4. Use the browser's native encoder where available. A local jSquash WebAssembly encoder loads only for WebP on browsers without native WebP export. For byte limits, measure scrubbed candidate blobs using a bounded quality search. PNG uses its native lossless encoder. Re-decode the final output and compare dimensions, detected format, and byte limit before the download link appears.
5. Strip JPEG APP and COM markers from the new encoding, keep explicitly allowlisted PNG chunks, and remove optional WebP metadata chunks. A fresh encode can change pixel values when using JPG or lossy WebP.
6. Terminate the current worker on cancellation, errors, or navigation. Revoke preview and download object URLs when they are replaced or removed. The batch queue processes sequentially and caps the number and aggregate bytes of inputs and outputs. A separate worker writes a ZIP from successful outputs with sanitized unique names.

The browser determines available decoders and encoders. Missing codec support produces an error. No file name, contents, EXIF, or image hash is logged by the application.

## Print dimensions

Single-image and batch resizing can convert inches or centimeters to target pixels. The geometry uses `round(inches × DPI)` or `round(centimeters ÷ 2.54 × DPI)` on each axis, then applies the existing geometry and memory limits. Fit uses those pixels as bounds. Fill, Pad, and Stretch use an exact canvas when feasible.

The separate DPI tag option writes fresh JFIF density for JPG or a `pHYs` chunk for PNG. The worker verifies the written density and re-decodes the pixel dimensions. The tag carries only the selected density. Smart Fit and metadata removal keep their default metadata-stripping behavior. [JFIF specification](https://www.w3.org/Graphics/JPEG/jfif.pdf), [PNG specification](https://www.w3.org/TR/png-3/#11pHYs)

## Additional formats

- HEIC is accepted only on its dedicated converter. Validate the file type and reject image sequences, tracks, and collections of separate images. Read the still-image dimensions before allocating the destination raster. The libheif module applies container transforms and decodes on the image worker. The shared JPEG exporter verifies the converted output. HDR and wide-gamut input can look different after exporting to sRGB.
- PDF to JPG supplies local bytes directly to PDF.js. The parser and renderer load same-origin worker assets on demand, with browser-dependent worker rendering. The tool rasterizes selected pages and does not run PDF scripts or expose interactive PDF forms. Limits are 40 MB, 200 source pages, 20 pages per conversion, and 120 MB of total output. An encrypted document needs an unlocked PDF. Output JPEGs are verified and available as separate downloads or ZIP, with per-page failure and cancellation.
- `scripts/copy-engine-assets.mjs` copies the versioned decoder, PDF workers, font assets, and license notices before dev/build. The generated tree is ignored. Review the [libheif-js build source](https://github.com/catdad-experiments/libheif-js) and [PDF.js source](https://github.com/mozilla/pdf.js) and their license notices before public distribution. HEIC decoding is separately loaded from its own versioned, replaceable module.

## Search measurement

`scripts/seo-data.mjs` is an owner-only CLI with private local output. It is outside the public app bundles. Trends and commercial vendor reports are imported from exports. Keyword Planner, Search Console and PageSpeed Insights use official read endpoints when supplied with the appropriate account credentials. Live-site checks are explicitly enabled after confirming the production origin. See [SEO research](SEO_RESEARCH.md) and [performance](PERFORMANCE.md).

## Security and monetization

The current workspace origin serves first-party code only. Connection, worker, frame and image sources are restricted by CSP. Inline scripts remain enabled for Next.js static hydration and structured data. The policy also allows compilation of the same-origin WebP WebAssembly module. A future CSP hardening pass can evaluate a deployment-specific hash strategy against static output. Hosting logs may contain ordinary website requests and require an owner-reviewed retention statement.

The production app currently ships without ad slots, publisher identifiers, tracking, telemetry or consent storage. Future placements belong below informational content on an isolated ad-enabled document or origin. Keep the image workspace on its own first-party origin, preserve the current restrictive CSP there, and exchange only validated navigation or allowlisted coarse consented events if the integration requires it. Do not send filenames, hashes, file contents, EXIF, or exact image attributes to an ad or analytics context. Validate actual publisher configuration and consent behavior before enabling any integration.

## Dependencies

Next.js and React use MIT licenses. Tailwind CSS and fflate also use MIT. Lucide uses ISC. The WebP fallback package uses Apache-2.0 and ships its notice under `/licenses/jsquash-webp.txt`. See the installed package metadata and lockfile for exact versions and transitive dependencies.
