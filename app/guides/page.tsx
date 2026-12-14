import Link from "next/link";
import { ArrowUpRight, BookOpen } from "lucide-react";
import { Schema, Trail } from "@/components/site";
import { guides } from "@/lib/content";
import { breadcrumbs, pageMetadata } from "@/lib/seo/metadata";

const trail = [{ href: "/guides", name: "Guides" }];
const description = "Practical examples for choosing dimensions, setting byte limits, converting formats, and sharing images.";
export const metadata = pageMetadata("/guides", "Image Guides | PicTaper", description);

export default function GuideDirectory() {
  return <div className="container directory last-section">
    <Schema data={breadcrumbs(trail)} /><Trail items={trail} />
    <header className="directory-intro"><h1>Image Guides</h1><p>{description}</p></header>
    <div className="tool-grid section-space">{guides.map((guide) =>
      <Link className="tool-card" href={`/guides/${guide.slug}`} key={guide.slug}>
        <span className="tool-symbol"><BookOpen size={20} aria-hidden="true" /></span>
        <h2>{guide.title}</h2><p>{guide.description}</p><ArrowUpRight size={19} className="card-arrow" aria-hidden="true" />
      </Link>)}</div>
  </div>;
}
