# Tool registry

`lib/registry.ts` is the source of truth for tool routes. The directory, menu, search, dynamic route generation, quick-tool links, related cards, and sitemap use it. The quick-tool URLs have static App Router pages under a shared editor layout. Resize Image, Compress Image, Smart Fit, JPG to PNG, and HEIC to JPG are direct links. More contains PNG to JPG, WebP to JPG, JPG to WebP, and PDF to JPG. “Available” means implemented in this repository. See STATUS.md for test coverage and deployment status.

| Group | Routes | Behavior |
|---|---|---|
| Resize & crop | `/resize-image`, `/bulk-image-resizer`, `/smart-fit`, `/crop-image` | Bounds, percentage, print dimensions, exact canvas, or a pixel crop. The resizers can save print density in JPG or PNG. Smart Fit requires exact dimensions, an explicit output format and a byte ceiling. |
| Compress | `/compress-image`, `/bulk-image-compressor` | Encoder quality and optional per-output byte ceilings. |
| Convert | `/jpg-to-png`, `/png-to-jpg`, `/webp-to-jpg`, `/jpg-to-webp`, `/heic-to-jpg`, `/pdf-to-jpg` | Explicit source signatures and checked output MIME. HEIC converts a supported still image. PDF renders selected pages and allows separate downloads and ZIP. |
| Edit & inspect | `/rotate-image`, `/flip-image`, `/remove-image-metadata`, `/image-dimensions-checker` | Quarter-turn, mirroring, clean export, and local measurement. |

Presets of 20, 50, 100, 200 and 500 KB and 1 MB configure the maximum byte field on the compressor before or after choosing a file. The single-image resize form also accepts an initial width or height and calculates the missing side after the source is validated and aspect locking is enabled. Keep unverified or undifferentiated routes out of navigation, sitemap and the static URL list. For each added tool, define its intended outcome, source and target formats, how-to, meaningful FAQ, related tool and guide. Verify the real upload-to-download path and limitations before marking a new entry available.
