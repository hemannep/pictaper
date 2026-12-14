import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Related, Schema, SectionHeading, Trail } from "@/components/site";
import { guides } from "@/lib/content";
import { findTool, type QuickToolSlug, type Tool } from "@/lib/registry";
import { breadcrumbs, pageMetadata, publicOrigin } from "@/lib/seo/metadata";

export function toolMetadata(tool: Tool) {
  return pageMetadata(`/${tool.slug}`, `${tool.title} | PicTaper`, tool.description, tool.indexable);
}

export function ToolTrail({ tool }: { tool: Tool }) {
  const href = `/${tool.slug}`;
  const trail = [{ href: "/tools", name: "Tools" }, { href, name: tool.name }];
  return <>
    <Schema data={breadcrumbs(trail)} />
    <Schema data={publicOrigin && {
      "@context": "https://schema.org", "@type": "WebApplication", name: tool.name,
      description: tool.description, url: new URL(href, publicOrigin).href, applicationCategory: "MultimediaApplication",
      operatingSystem: "Any with a compatible web browser", offers: { "@type": "Offer", price: 0, priceCurrency: "USD" },
    }} />
    <Trail items={trail} />
  </>;
}

export function ToolHelp({ tool }: { tool: Tool }) {
  const guide = guides.find((candidate) => candidate.slug === tool.guide);
  return <div className="tool-content section-space">
    <section id="tool-help"><h2>How to use {tool.name}</h2>
      <ol className="steps">{tool.how.map((step) => <li key={step}>{step}</li>)}</ol>
    </section>
    <section className="faq"><h2>Frequently asked questions</h2>
      <details><summary>{tool.faq[0]}</summary><p>{tool.faq[1]}</p></details>
      <details><summary>Where are my files processed?</summary><p>Your browser reads, processes, and exports the file on your device.</p></details>
      {guide && <Link href={`/guides/${guide.slug}`} className="text-link">{guide.title}<ArrowRight size={16} aria-hidden="true" /></Link>}
    </section>
  </div>;
}

export function ToolRelated({ tool }: { tool: Tool }) {
  return <section className="section-space last-section">
    <SectionHeading>Related tools</SectionHeading><Related slugs={tool.related} />
  </section>;
}

export function quickToolPage(slug: QuickToolSlug) {
  const tool = findTool(slug)!;
  return {
    metadata: toolMetadata(tool),
    Page: function QuickToolPage() {
      return <div className="container last-section quick-tool-help">
        <ToolTrail tool={tool} />
        <ToolHelp tool={tool} />
      </div>;
    },
  };
}
