import type { ReactNode } from "react";
import { QuickWorkspace } from "@/components/quick-workspace";
import { Related, SectionHeading } from "@/components/site";
import { featuredQuickToolSlugs, findTool, moreQuickToolSlugs } from "@/lib/registry";

const featuredTools = featuredQuickToolSlugs.map((slug) => findTool(slug)!);
const moreTools = moreQuickToolSlugs.map((slug) => findTool(slug)!);

export default function QuickToolsLayout({ children }: { children: ReactNode }) {
  return <>
    <QuickWorkspace featuredTools={featuredTools} moreTools={moreTools} />
    <section className="container section-space quick-tools-list">
      <SectionHeading>Popular tools</SectionHeading>
      <Related slugs={["crop-image", "rotate-image", "bulk-image-resizer", "bulk-image-compressor", "remove-image-metadata", "image-dimensions-checker"]} />
    </section>
    {children}
  </>;
}
