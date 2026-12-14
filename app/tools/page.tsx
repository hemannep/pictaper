import { SectionHeading, Schema, ToolCard, Trail } from "@/components/site";
import { availableTools, categories } from "@/lib/registry";
import { breadcrumbs, pageMetadata } from "@/lib/seo/metadata";

const trail = [{ href: "/tools", name: "Tools" }];
const description = "Resize, compress, convert, and inspect images with free tools that run in your browser.";
const categoryId = (category: (typeof categories)[number]) => category.toLowerCase().replace(" & ", "-");
export const metadata = pageMetadata("/tools", "All Image Tools | PicTaper", description);
export default function DirectoryPage() {
  return <div className="container directory last-section">
    <Schema data={breadcrumbs(trail)} /><Trail items={trail} />
    <header className="directory-intro"><h1>All Image Tools</h1><p>{description}</p></header>
    <div className="directory-layout">
      <nav className="directory-nav" aria-label="Tool categories">
        {categories.map((category) => <a key={category} href={`#${categoryId(category)}`}>{category}</a>)}
      </nav>
      <div className="directory-groups">
        {categories.map((category) => <section id={categoryId(category)} key={category}>
          <SectionHeading>{category}</SectionHeading>
          <div className="tool-grid">{availableTools.filter((tool) => tool.category === category).map((tool) =>
            <ToolCard key={tool.slug} tool={tool} />)}</div>
        </section>)}
      </div>
    </div>
  </div>;
}
