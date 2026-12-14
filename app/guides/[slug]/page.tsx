import { notFound } from "next/navigation";
import { Related, Schema, SectionHeading, Trail } from "@/components/site";
import { guides } from "@/lib/content";
import { breadcrumbs, pageMetadata } from "@/lib/seo/metadata";

type Props = { params: Promise<{ slug: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => guides.map(({ slug }) => ({ slug }));

export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  const guide = guides.find((entry) => entry.slug === slug);
  if (!guide) notFound();
  return pageMetadata(`/guides/${slug}`, `${guide.title} | PicTaper`, guide.description);
}

export default async function GuidePage({ params }: Props) {
  const { slug } = await params;
  const guide = guides.find((entry) => entry.slug === slug);
  if (!guide) notFound();
  const trail = [{ href: "/guides", name: "Guides" }, { href: `/guides/${slug}`, name: guide.title }];
  return <div className="container last-section">
    <article className="prose-page">
      <Schema data={breadcrumbs(trail)} /><Trail items={trail} />
      <h1>{guide.title}</h1><p className="lead">{guide.description}</p>
      {guide.sections.map((section) => <section key={section.heading}><h2>{section.heading}</h2><p>{section.body}</p></section>)}
      <p className="guide-source"><a href={guide.source.href}>{guide.source.title}</a> · Reviewed <time dateTime="2026-12-11">December 11, 2026</time></p>
    </article>
    <section className="section-space"><SectionHeading>Try it in PicTaper</SectionHeading><Related slugs={guide.tools} /></section>
  </div>;
}
