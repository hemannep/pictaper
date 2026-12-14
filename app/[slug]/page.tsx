import { notFound } from "next/navigation";
import { Schema, Trail } from "@/components/site";
import { ToolHelp, toolMetadata, ToolRelated, ToolTrail } from "@/components/tool-details";
import { Workspace } from "@/components/workspace";
import { ToolIcon } from "@/components/icons";
import { infoPages, isInfoSlug } from "@/lib/content";
import { availableTools, findTool, quickToolSlugs } from "@/lib/registry";
import { breadcrumbs, pageMetadata } from "@/lib/seo/metadata";

type Props = { params: Promise<{ slug: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => [
  ...availableTools.filter(({ slug }) => !quickToolSlugs.some((quickSlug) => quickSlug === slug)).map(({ slug }) => ({ slug })),
  ...Object.keys(infoPages).map((slug) => ({ slug })),
];

export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  const tool = findTool(slug);
  if (tool) return toolMetadata(tool);
  if (isInfoSlug(slug)) return pageMetadata(`/${slug}`, `${infoPages[slug].title} | PicTaper`, infoPages[slug].description, ["about", "accessibility"].includes(slug));
  notFound();
}

export default async function Page({ params }: Props) {
  const { slug } = await params;
  if (isInfoSlug(slug)) {
    const info = infoPages[slug];
    const trail = [{ href: `/${slug}`, name: info.title }];
    return <article className="container prose-page">
      <Schema data={breadcrumbs(trail)} /><Trail items={trail} />
      <h1>{info.title}</h1>
      <p className="lead">{info.description}</p>
      {info.paragraphs.map((text) => <p key={text}>{text}</p>)}
    </article>;
  }
  const tool = findTool(slug);
  if (!tool) notFound();
  return <div className="container tool-page">
    <ToolTrail tool={tool} />
    <header className="tool-intro">
      <div className="tool-intro-icon"><ToolIcon name={tool.icon} size={24} /></div>
      <div><h1>{tool.heading}</h1><p>{tool.description}</p></div>
    </header>
    <div className="workspace-frame"><Workspace tool={tool} /></div>
    <ToolHelp tool={tool} />
    <ToolRelated tool={tool} />
  </div>;
}
