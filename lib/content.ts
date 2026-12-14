export const guides = [
  {
    slug: "image-dimensions-and-file-size", title: "Image Dimensions vs. File Size",
    description: "Use pixels for width and height, bytes for storage, and aspect ratio to choose between fit, fill, and pad.",
    sections: [
      { heading: "Pixels describe the image grid", body: "A 1,200 × 800 image contains 960,000 pixels. Halving both sides to 600 × 400 leaves 240,000 pixels, one quarter of the original. The file size may change by a different factor because the encoder also responds to texture and color." },
      { heading: "Choose what happens outside the requested ratio", body: "Put that 1,200 × 800 photo in a 600 × 600 box. Fit preserves the whole photo at 600 × 400. Fill crops the sides to cover 600 × 600. Pad keeps the whole photo and adds 100 pixels above and below. Stretch changes the proportions to occupy every pixel." },
      { heading: "Convert print size to pixels", body: "A 4 × 6 inch print at 300 DPI needs 1,200 × 1,800 pixels. For centimeters, divide each length by 2.54 before multiplying by DPI. PicTaper rounds to the nearest whole pixel. Choose Pad or Fill when the output must match the requested canvas exactly." },
      { heading: "Check pixels, bytes, and density separately", body: "A DPI tag records print density in a JPG or PNG. Its presence alone does not add pixels. If a form supplies width, height, and a byte limit, enter those requirements in Smart Fit and check each value in the result." },
    ],
    source: { title: "MDN image format guide", href: "https://developer.mozilla.org/en-US/docs/Web/Media/Guides/Formats/Image_types" },
    tools: ["resize-image", "image-dimensions-checker", "smart-fit"],
  },
  {
    slug: "compress-to-a-file-size", title: "How to Compress an Image to a KB Limit",
    description: "Set an upper limit in KB or MB and check the final bytes before sending or uploading.",
    sections: [
      { heading: "Interpret the limit in bytes", body: "PicTaper uses decimal units: 100 KB is 100,000 bytes and 1 MB is 1,000,000 bytes. When a destination gives an exact byte count, use that figure to choose the corresponding decimal value." },
      { heading: "Choose a format the destination accepts", body: "JPEG works for many photographs. WebP can preserve transparency and supports adjustable quality. A PNG export uses a lossless pixel encoder, so lowering JPEG or WebP quality settings has no effect on a PNG." },
      { heading: "Check the downloaded file", body: "A maximum of 100 KB means any output at or below 100,000 bytes meets the byte constraint. Check the output dimensions and visual detail too. If a fixed format and canvas cannot reach the target, change the requirements only when your destination allows it." },
    ],
    source: { title: "HTML Standard canvas encoding", href: "https://html.spec.whatwg.org/multipage/canvas.html#dom-offscreencanvas-converttoblob" },
    tools: ["compress-image", "smart-fit"],
  },
  {
    slug: "jpg-png-webp", title: "Choosing Between JPG, PNG, and WebP",
    description: "Compare transparency, typical uses, and the tradeoffs involved in converting each format.",
    sections: [
      { heading: "JPG for photographs", body: "JPEG trades some pixel detail for a smaller file. It has no alpha channel, so converting a transparent logo to JPEG requires a background. Look closely at edges when choosing the background and quality." },
      { heading: "PNG for sharp edges and transparency", body: "PNG is suited to graphics such as screenshots and transparent marks. Converting a photograph to PNG keeps the decoded pixels but may increase storage. Artifacts from the earlier JPG remain." },
      { heading: "WebP when your destination accepts it", body: "WebP can combine adjustable visual quality with transparency. Export a sample, inspect text and edges in the preview, and compare file size. Some submission forms accept only specific formats, so check the destination before converting." },
    ],
    source: { title: "MDN image format guide", href: "https://developer.mozilla.org/en-US/docs/Web/Media/Guides/Formats/Image_types" },
    tools: ["jpg-to-webp", "png-to-jpg", "jpg-to-png"],
  },
  {
    slug: "convert-iphone-heic-photos", title: "How to Convert iPhone HEIC Photos to JPG",
    description: "Convert one still HEIC photo to a compatible JPG, and decide how to handle orientation, colors, and file size.",
    sections: [
      { heading: "Open the original still photo", body: "Some iPhone camera settings save photos with an HEIC extension. Choose the original still photo in the HEIC converter. A separate Live Photo video or a file containing an image sequence needs its own export workflow." },
      { heading: "Check the JPG before sharing", body: "Inspect the upright preview, particularly if you cropped or rotated the original on another device. The JPG re-encodes the pixels, drops embedded tags, and can show different colors from an HDR or wide-gamut original. Compare both file sizes before choosing which copy to keep." },
      { heading: "Prepare a photo for a specific byte limit", body: "Convert a still HEIC to JPG first if the destination requires that format. Then open the JPG in the compressor and set the destination’s maximum file size. Keep the original HEIC as your editable source." },
    ],
    source: { title: "Apple Support on HEIF and HEVC", href: "https://support.apple.com/en-us/116944" },
    tools: ["heic-to-jpg", "compress-image", "image-dimensions-checker"],
  },
  {
    slug: "pdf-pages-to-jpg-resolution", title: "Choose a Resolution for PDF to JPG",
    description: "Convert PDF pages to JPEG, choose a useful DPI, and check text and diagrams before sharing.",
    sections: [
      { heading: "Select the pages you need", body: "Set the first and last page numbers. Using the same number in both fields exports one page. PicTaper creates a separate JPG per page and can place the completed pages in a ZIP." },
      { heading: "Match the resolution to what readers need", body: "A US Letter page is 612 × 792 PDF points. It renders at 1,275 × 1,650 pixels at 150 DPI and 2,550 × 3,300 pixels at 300 DPI. Double DPI uses four times the pixels. Open the export and zoom in on the smallest labels before sharing." },
      { heading: "Keep the original document", body: "The JPEG is a picture of the page. Keep the PDF for selectable text, links, form editing, or signatures. For text that is hard to read, raise DPI and compare the result. For oversized pages, choose a lower DPI or export a smaller page range." },
    ],
    source: { title: "Mozilla PDF.js documentation", href: "https://mozilla.github.io/pdf.js/" },
    tools: ["pdf-to-jpg", "compress-image", "image-dimensions-checker"],
  },
  {
    slug: "image-metadata-and-privacy", title: "What Image Metadata Can Reveal",
    description: "Understand hidden EXIF information, orientation, and what to review when sharing exported photos.",
    sections: [
      { heading: "Tags travel with the file", body: "A camera can embed capture time, camera details, and location coordinates. Editor exports can add comments or other descriptive fields. A fresh PicTaper export removes these tags from supported output containers." },
      { heading: "Orientation can be a tag", body: "A portrait photo may store its pixel grid sideways and rely on an orientation tag. PicTaper decodes the upright view and renders that view into the output before stripping metadata." },
      { heading: "Review the pixels too", body: "Read the exported preview for street signs, name badges, and addresses. Removing file tags leaves visible content intact. Crop or edit the image before sharing if the composition itself reveals sensitive information." },
    ],
    source: { title: "Exif specification overview from CIPA", href: "https://www.cipa.jp/e/std/std-sec.html" },
    tools: ["remove-image-metadata", "crop-image"],
  },
] as const;

export const infoPages = {
  about: {
    title: "About PicTaper", description: "Free image utilities that process files directly on your device.",
    paragraphs: ["PicTaper helps people resize, compress, inspect, and convert still images. Every image. The perfect size.",
      "The tools work with local JPG, PNG, and WebP files on compatible browsers. You can inspect the result before deciding what to download."],
  },
  privacy: {
    title: "Privacy", description: "How PicTaper handles image files and website requests.",
    paragraphs: ["When you open an image or PDF in a PicTaper tool, your browser reads and processes it on your device. Downloads are created from your browser's local output.",
      "Image files and output previews are held in browser memory while you use a workspace. You can switch between compatible tools in the same workspace with the same selected image.",
      "If you change the color theme, your browser stores that preference locally. The site serves its own pages and scripts. The current build contains no advertising or analytics scripts.",
      "Owner review required before public launch. Identify the website operator, contact address, hosting request logs, and retention practices here."],
  },
  terms: {
    title: "Terms", description: "Usage details for PicTaper’s image utilities.",
    paragraphs: ["Review your downloaded image before submitting it to another site. The destination determines which formats, dimensions, and file sizes it accepts.",
      "Owner review required before public launch. Add the operator identity, contact information, and applicable terms here."],
  },
  contact: {
    title: "Contact", description: "Contact details for PicTaper.",
    paragraphs: ["The PicTaper support address is pending owner confirmation."],
  },
  accessibility: {
    title: "Accessibility", description: "How to use PicTaper with a keyboard or assistive technology.",
    paragraphs: ["Use the Skip to content link to bypass navigation. Choose an image with the file picker, and use labeled settings to set up your result. Progress and errors appear as text and are announced to assistive technology.",
      "PicTaper opens in light mode by default. Use the Dark mode button in the header to switch between light and dark. The interface also respects reduced motion."],
  },
} as const;

export type InfoSlug = keyof typeof infoPages;
export const isInfoSlug = (slug: string): slug is InfoSlug => Object.hasOwn(infoPages, slug);
