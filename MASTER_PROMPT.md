# PicTaper

Read root AGENTS.md completely and treat it as persistent project requirements. Build PicTaper as a real production-quality, SEO-first, browser-based image utility platform, not a mockup. Inspect the repository first; preserve existing work. If empty, initialize the stack specified in AGENTS.md. Use PicTaper exclusively as brand; pictaper.com is provisional, configurable. Do not purchase or deploy without approval.

## Execution sequence
1. Audit repo and available tools. Create docs/STATUS.md, ARCHITECTURE.md, SEO.md, TOOL_REGISTRY.md and a phased implementation plan. Define dependencies, risks, route registry and test strategy. Then proceed with implementation rather than stopping at planning.
2. Build shared design system, responsive navigation, tool search, homepage, directory, legal/contact templates with clearly marked owner-required details, error pages, accessible components, reusable tool layout. Implement real file input and preview, settings, worker progress, cancellation, result and download. No fake controls.
3. Build shared processing engine and test fixtures. First deliver a complete image resizer vertical slice with pixel/percentage, aspect lock, crop/pad/fit, format and quality, actual output validation and download. Then implement compressor and target byte algorithm, Smart Fit, batch queue and ZIP, JPG/PNG/WebP conversions, crop/rotate/flip, metadata removal and dimensions checker. Reuse engines. Handle unsupported codecs, alpha, orientation, animation and memory constraints per AGENTS.md.
4. Build SEO infrastructure and content concurrently: typed registry, per-page metadata, canonical, OG/Twitter, sitemap, robots, structured data, breadcrumbs, related links, HTML directory, original instructions and FAQs. Use the mapping below. Publish only completed, distinct pages. Presets must genuinely preconfigure the tool; no mass thin pages. Do not invent keyword volumes or official requirements.
5. Implement privacy/security and consent-aware analytics. No external image transmission. Keep third-party scripts isolated from image workspace. Ads disabled by default; optional compliant placements below content, never near download. Document consent and publisher setup. No paid services required for MVP.
6. Run tests, lint, typecheck, build, SEO audit, accessibility and network privacy checks. Fix failures. Document actual commands/results and remaining blockers. Deliver runnable project, README, .env.example, CI and deployment guide. Continue in small verified milestones if full scope exceeds session; update status and next steps. Never substitute mock functionality for completion.

## SEO initial mapping
| Route | H1 | Suggested title |
|---|---|---|
| / | Free Online Image Tools | PicTaper – Free Image Compressor, Resizer & Converter |
| /resize-image | Resize Images Online | Free Image Resizer – Resize Images Online |
| /compress-image | Compress Images Online | Free Image Compressor – Reduce Image File Size |
| /smart-fit | Fit Images to Your Requirements | Resize and Compress Images to Exact Requirements |
| /bulk-image-resizer | Bulk Image Resizer | Resize Multiple Images Online – Bulk Image Resizer |
| /bulk-image-compressor | Bulk Image Compressor | Compress Multiple Images Online – Batch Compressor |
| /compress-image/20kb | Compress Image to 20KB | Resize Image to 20KB Online – Free Compressor |
| /compress-image/50kb | Compress Image to 50KB | Resize Image to 50KB Online – Free Compressor |
| /compress-image/100kb | Compress Image to 100KB | Resize Image to 100KB Online – Free Compressor |
| /compress-image/200kb | Compress Image to 200KB | Resize Image to 200KB Online – Free Compressor |
| /jpg-to-png | Convert JPG to PNG | JPG to PNG Converter – Free Online Tool |
| /png-to-jpg | Convert PNG to JPG | PNG to JPG Converter – Free Online Tool |
| /webp-to-jpg | Convert WebP to JPG | WebP to JPG Converter – Free Online Tool |
| /jpg-to-webp | Convert JPG to WebP | JPG to WebP Converter – Free Online Tool |
| /crop-image | Crop Images Online | Free Online Image Cropper |
| /rotate-image | Rotate Images Online | Rotate Image Online – Free Photo Rotator |
| /flip-image | Flip Images Online | Flip Image Online – Horizontal and Vertical |
| /remove-image-metadata | Remove Image Metadata | Remove EXIF Metadata from Images Online |
| /image-dimensions-checker | Check Image Dimensions | Image Dimensions Checker – Width and Height |

Append brand once where appropriate. Write distinct descriptions reflecting actual capabilities, e.g. resize: Change image width and height, preserve proportions or crop to exact dimensions. Preview and download your resized image directly in your browser. Compression: Reduce image file size with adjustable quality and target KB settings. Preview the result and download your optimized image. Presets: Compress a photo to the specified maximum file size, verify the result and download it. Do not promise exact bytes or unsupported formats. Use natural keyword variants (photo resizer, resize image in pixels, reduce photo size, compress JPG, batch resize, private image tools). Guides: dimensions vs bytes, target KB, aspect ratios, transparent PNG, format comparisons, mobile resizing, metadata privacy. Link guides to tools and tools to related guides. Social tags for promotion only: #PicTaper #ImageResizer #ImageCompressor #ImageTools #PhotoResizer #ImageOptimization #FreeOnlineTools.

## Visual direction
Modern utility-first interface, restrained navy/blue palette, clean typography, generous spacing, fast mobile interactions. Main tool above fold, clear primary action, accessible settings, side-by-side or stacked previews, comparison slider later, actual result metrics, download and next action. No stock-image-heavy hero, excessive animation or intrusive ads. Use SVG icons and original UI assets; no copyrighted competitor assets. Keep design tokens centralized.

## Acceptance gates
- A real uploaded JPEG can be resized to exact requested dimensions and downloaded; decoded output matches.
- A feasible target-size request returns a file at or below requested bytes; impossible requests fail clearly without silently changing constraints.
- Transparent PNG remains transparent when appropriate; JPEG conversion explains background; EXIF orientation correct.
- Batch handles mixed success and cancellation; ZIP names safe.
- Network tests demonstrate local image bytes never transmitted; analytics contain no private file data.
- All published pages render meaningful HTML, unique metadata, correct canonical and sitemap membership; unpublished pages excluded.
- Keyboard and mobile workflows work; errors accessible; no misleading controls.
- Actual test results and limitations recorded; production build succeeds or blocker explicitly documented.

## Roadmap after MVP
Days 1–30: core verified tools and SEO foundation. Days 31–60: validated long-tail presets, HEIC, signature and application workflows, useful guides and Search Console analysis. Days 61–90: social presets, PWA, localization based on demand, monetization readiness and performance improvements. Later: advanced formats, developer/ecommerce tools, OCR/AI/API/admin only after traction and cost/privacy review. These are planning targets, not deadlines or guarantees.

Start now. At each milestone report implemented functionality, files changed, tests actually run, blockers, decisions and next steps. Do not ask for routine approvals; ask before destructive changes, external deployment, paid services or irreversible actions.
