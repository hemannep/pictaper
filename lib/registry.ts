import type { Format, InputFormat } from "./image/types.ts";

export const categories = ["Resize & crop", "Compress", "Convert", "Edit & inspect"] as const;
export type Category = (typeof categories)[number];
export const featuredQuickToolSlugs = ["resize-image", "compress-image", "smart-fit", "jpg-to-png", "heic-to-jpg"] as const;
export const moreQuickToolSlugs = ["png-to-jpg", "webp-to-jpg", "jpg-to-webp", "pdf-to-jpg"] as const;
export const quickToolSlugs = [...featuredQuickToolSlugs, ...moreQuickToolSlugs] as const;
export type QuickToolSlug = (typeof quickToolSlugs)[number];
export type ToolKind = "resize" | "compress" | "smart" | "convert" | "pdf" | "crop" | "rotate" | "flip" | "metadata" | "inspect";
type Icon = "resize" | "compress" | "smart" | "convert" | "crop" | "rotate" | "flip" | "metadata" | "inspect" | "batch";

export type Tool = {
  slug: string;
  name: string;
  heading: string;
  title: string;
  description: string;
  summary: string;
  category: Category;
  kind: ToolKind;
  icon: Icon;
  batch?: boolean;
  from?: InputFormat;
  to?: Format;
  how: readonly [string, string, string];
  faq: readonly [string, string];
  related: readonly string[];
  guide: string;
  locale: "en";
  status: "available" | "planned";
  indexable: boolean;
};

type Definition = Omit<Tool, "locale" | "status" | "indexable">;
const available = (tool: Definition): Tool => ({ ...tool, locale: "en", status: "available", indexable: true });

const converter = (
  from: "JPG" | "PNG" | "WebP" | "HEIC", to: "JPG" | "PNG" | "WebP", faq: Tool["faq"], benefit: string,
): Tool => {
  const types = { JPG: "image/jpeg", PNG: "image/png", WebP: "image/webp", HEIC: "image/heic" } as const;
  return available({
    slug: `${from.toLowerCase()}-to-${to.toLowerCase()}`,
    name: `${from} to ${to}`, heading: `Convert ${from} to ${to}`,
    title: `${from} to ${to} Converter – Free Online Tool`,
    description: `Convert a ${from} image to ${to} in your browser. ${benefit}`,
    summary: benefit,
    category: "Convert", kind: "convert", icon: "convert", from: types[from], to: types[to],
    how: [`Choose a still ${from} image from your device.`,
      to === "PNG" ? "Convert the file at its original pixel dimensions." :
        to === "JPG" ? "Set the quality and choose a background for any transparent areas." : "Set the WebP quality for your intended file size and visual detail.",
      `Preview and download the new ${to}.`],
    faq, related: ["compress-image", "remove-image-metadata"], guide: from === "HEIC" ? "convert-iphone-heic-photos" : "jpg-png-webp",
  });
};

export const tools = [
  available({
    slug: "resize-image", name: "Resize Image", heading: "Resize Images Online",
    title: "Free Image Resizer – Resize Images Online",
    description: "Resize by pixels, percentage, or print dimensions in inches or centimeters. Keep proportions, crop to fill, or pad to exact size.",
    summary: "Set a pixel size, percentage, or print size.",
    category: "Resize & crop", kind: "resize", icon: "resize",
    how: ["Choose a JPG, PNG, or WebP image.", "Enter a pixel size, percentage, or print size at a specified DPI. Choose Fit for bounds, or Fill, Pad, or Stretch for an exact canvas.", "Check the output pixels before downloading. If you need a print density tag, select that option and export a JPG or PNG."],
    faq: ["How do I resize a 1,200 × 800 image to 600 × 600?", "Fit gives 600 × 400. Fill crops the sides to reach 600 × 600. Pad adds space above and below the 600 × 400 image."],
    related: ["crop-image", "smart-fit", "bulk-image-resizer"], guide: "image-dimensions-and-file-size",
  }),
  available({
    slug: "compress-image", name: "Compress Image", heading: "Compress Images Online",
    title: "Free Image Compressor – Reduce Image File Size",
    description: "Reduce image file size with adjustable quality or a maximum KB or MB limit. Check the before-and-after bytes and download the result.",
    summary: "Reduce file size or set a KB limit.",
    category: "Compress", kind: "compress", icon: "compress",
    how: ["Choose the image you want to compress.", "Select a format and set the quality, or enter a maximum file size.", "Compare the byte counts and preview the output before downloading."],
    faq: ["How do I compress an image to 100 KB?", "Select 100 KB, add the image, and choose an output format your destination accepts. PicTaper verifies a result at or below 100,000 bytes. If that format and pixel size cannot meet the ceiling, try another accepted format or resize the image before compressing."],
    related: ["smart-fit", "bulk-image-compressor", "jpg-to-webp"], guide: "compress-to-a-file-size",
  }),
  available({
    slug: "smart-fit", name: "Smart Fit", heading: "Fit Images to Your Requirements",
    title: "Resize and Compress Images to Exact Requirements",
    description: "Set exact pixel dimensions, choose an output format, and verify a maximum file size in one private browser workflow.",
    summary: "Set exact dimensions, format, and file size.",
    category: "Resize & crop", kind: "smart", icon: "smart",
    how: ["Choose a supported image and enter the required width and height.", "Choose Fill or Pad, set the output format, and enter the maximum file size.", "Check the verified format, dimensions, and bytes before downloading."],
    faq: ["What happens if my settings exceed the byte limit?", "You get a clear error. You can raise the limit, choose a different format, or revise the dimensions if your requirements allow it."],
    related: ["resize-image", "compress-image", "image-dimensions-checker"], guide: "compress-to-a-file-size",
  }),
  available({
    slug: "bulk-image-resizer", name: "Bulk Image Resizer", heading: "Bulk Image Resizer",
    title: "Resize Multiple Images Online – Bulk Image Resizer",
    description: "Apply the same pixel bounds or percentage scale to up to 20 images. Download successful results individually or in a ZIP.",
    summary: "Resize up to 20 images at once.",
    category: "Resize & crop", kind: "resize", icon: "batch", batch: true,
    how: ["Select up to 20 images in one batch.", "Set common pixel or print dimensions, or apply a percentage to each source image.", "Run the batch and download successful images individually or together."],
    faq: ["Will a batch produce images of different dimensions?", "Percentage mode scales each source independently. Fit uses the same bounding box, while Pad and Fill produce an exact common canvas when feasible."],
    related: ["resize-image", "bulk-image-compressor"], guide: "image-dimensions-and-file-size",
  }),
  available({
    slug: "bulk-image-compressor", name: "Bulk Image Compressor", heading: "Bulk Image Compressor",
    title: "Compress Multiple Images Online – Batch Compressor",
    description: "Compress up to 20 JPG, PNG, or WebP files with shared settings and check each resulting file size before downloading.",
    summary: "Compress multiple images with shared settings.",
    category: "Compress", kind: "compress", icon: "batch", batch: true,
    how: ["Select the files for your batch.", "Set one quality ceiling or byte limit to apply independently to each file.", "Review each result and save the successful outputs."],
    faq: ["Does the size limit apply to the ZIP?", "The limit applies to every encoded image. The ZIP contains the successful outputs and adds a small amount of packaging overhead."],
    related: ["compress-image", "bulk-image-resizer"], guide: "compress-to-a-file-size",
  }),
  converter("JPG", "PNG", ["Will PNG restore detail lost in a JPG?", "PNG preserves the pixels delivered by the JPG decoder. Earlier compression artifacts remain visible."], "Save it as PNG at the original dimensions."),
  converter("PNG", "JPG", ["What happens to transparent pixels?", "JPEG uses a solid background. Choose its color before converting so partially transparent edges blend into that background."], "Choose a solid background and set JPEG quality."),
  converter("WebP", "JPG", ["Can I convert an animated WebP?", "This converter accepts still WebP files. An animated file is rejected to preserve its frames."], "Export a still image for workflows that require JPEG."),
  converter("JPG", "WebP", ["Will the WebP always be smaller?", "File size depends on the image and chosen quality. Compare the actual byte counts after converting."], "Adjust quality and compare the resulting download size."),
  converter("HEIC", "JPG", ["Can I convert an iPhone HEIC photo?", "Choose a still HEIC file containing one image. PicTaper uses the container’s image transforms and re-encodes the pixels as JPEG. Sequences and collections of separate images are unsupported."], "Export a still iPhone photo as JPEG with adjustable quality."),
  available({
    slug: "pdf-to-jpg", name: "PDF to JPG", heading: "Convert PDF to JPG",
    title: "PDF to JPG Converter – Export PDF Pages as Images",
    description: "Convert one or more PDF pages to JPG in your browser. Choose the pages and resolution, then download separate images or a ZIP.",
    summary: "Save selected PDF pages as JPG images.",
    category: "Convert", kind: "pdf", icon: "convert",
    how: ["Choose a PDF up to 40 MB and 200 pages.", "Select a page or a range of up to 20 pages, then choose the output resolution.", "Preview the rendered pages and download a JPG or ZIP."],
    faq: ["Does this extract the original photos and text from a PDF?", "This tool renders each selected page as a JPEG image. Text, photographs, and shapes become pixels together."],
    related: ["resize-image", "compress-image", "jpg-to-png"], guide: "pdf-pages-to-jpg-resolution",
  }),
  available({
    slug: "crop-image", name: "Crop Image", heading: "Crop Images Online",
    title: "Free Online Image Cropper",
    description: "Crop a precise pixel rectangle from a JPG, PNG, or WebP. Compare the original with your cropped image and download it.",
    summary: "Trim an image to a precise rectangle.",
    category: "Resize & crop", kind: "crop", icon: "crop",
    how: ["Open an image and check its dimensions.", "Set the crop's left and top offsets, then its width and height.", "Check the new composition and download the crop."],
    faq: ["Where is the crop origin?", "The top-left pixel of the upright preview is the origin. Left increases to the right, and top increases downward."],
    related: ["resize-image", "rotate-image"], guide: "image-dimensions-and-file-size",
  }),
  available({
    slug: "rotate-image", name: "Rotate Image", heading: "Rotate Images Online",
    title: "Rotate Image Online – Free Photo Rotator",
    description: "Turn a JPG, PNG, or WebP 90°, 180°, or 270° clockwise and download the result with the rotation applied.",
    summary: "Turn an image in 90° increments.",
    category: "Edit & inspect", kind: "rotate", icon: "rotate",
    how: ["Open the image and check the upright original.", "Choose a clockwise turn in 90° increments.", "Preview the direction and download the rotated image."],
    faq: ["Does a quarter turn change image dimensions?", "Yes. A 1,200 × 800 image becomes 800 × 1,200 after a 90° or 270° turn. A half turn keeps the same dimensions."],
    related: ["flip-image", "crop-image"], guide: "image-dimensions-and-file-size",
  }),
  available({
    slug: "flip-image", name: "Flip Image", heading: "Flip Images Online",
    title: "Flip Image Online – Horizontal and Vertical",
    description: "Mirror an image from left to right or reverse it from top to bottom. Preview and download your flipped JPG, PNG, or WebP.",
    summary: "Mirror an image horizontally or vertically.",
    category: "Edit & inspect", kind: "flip", icon: "flip",
    how: ["Choose a still image.", "Select Horizontal to mirror left and right, or Vertical to swap top and bottom.", "Preview the direction and download the output."],
    faq: ["What happens to text in the image?", "A horizontal flip mirrors letters along with the rest of the pixels. Check the preview if the image contains labels or text."],
    related: ["rotate-image", "crop-image"], guide: "image-dimensions-and-file-size",
  }),
  available({
    slug: "remove-image-metadata", name: "Remove Metadata", heading: "Remove Image Metadata",
    title: "Remove EXIF Metadata from Images Online",
    description: "Export a fresh copy without EXIF, GPS tags, XMP, or embedded comments. Process your image privately in your browser.",
    summary: "Remove EXIF, GPS, and other embedded tags.",
    category: "Edit & inspect", kind: "metadata", icon: "metadata",
    how: ["Select the image you want to share.", "Export a fresh copy. PicTaper keeps the upright view and strips metadata from the new container.", "Use the downloaded copy when sharing."],
    faq: ["Can metadata removal hide information visible in the image?", "The tool removes embedded tags. Crop or edit any visible names, addresses, or faces separately before sharing."],
    related: ["image-dimensions-checker", "compress-image"], guide: "image-metadata-and-privacy",
  }),
  available({
    slug: "image-dimensions-checker", name: "Check Dimensions", heading: "Check Image Dimensions",
    title: "Image Dimensions Checker – Width and Height",
    description: "Check the displayed width, height, file format, and exact byte count of a local JPG, PNG, or WebP.",
    summary: "Check width, height, format, and bytes.",
    category: "Edit & inspect", kind: "inspect", icon: "inspect",
    how: ["Choose a still JPG, PNG, or WebP.", "Read the decoded dimensions, detected format, and exact byte count.", "If you need different dimensions, open the resize tool."],
    faq: ["Which dimensions appear for a portrait photo with EXIF rotation?", "The tool reports the upright dimensions you see in the preview. Camera sensor dimensions may be stored in the opposite order."],
    related: ["resize-image", "remove-image-metadata"], guide: "image-dimensions-and-file-size",
  }),
] as const satisfies readonly Tool[];

export const availableTools = tools.filter((tool) => tool.status === "available");
export const findTool = (slug: string) => availableTools.find((tool) => tool.slug === slug);
