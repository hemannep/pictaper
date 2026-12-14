import { ArrowRight, ArrowUpRight, ChevronRight } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { findTool, type Tool } from "@/lib/registry";
import { Mark, ToolIcon } from "./icons";
import { ToolsMenu, ToolSearch } from "./navigation";
import { ThemeToggle } from "./theme-toggle";

function Logo() {
  return <Link className="logo" href="/" aria-label="PicTaper home"><Mark /><span>PicTaper</span></Link>;
}

export function Header() {
  return <header className="site-header">
    <div className="container header-inner">
      <Logo />
      <nav aria-label="Main navigation" className="main-nav">
        <ToolsMenu />
        <Link href="/guides">Guides</Link>
      </nav>
      <div className="header-actions">
        <ToolSearch />
        <ThemeToggle />
      </div>
    </div>
  </header>;
}

export function Footer() {
  return <footer className="site-footer">
    <div className="container footer-inner">
      <div><Logo /><p>Every image. The perfect size.</p></div>
      <nav aria-label="Footer navigation">
        <Link href="/tools">All tools</Link><Link href="/about">About</Link><Link href="/guides">Guides</Link>
        <Link href="/contact">Contact</Link><Link href="/privacy">Privacy</Link><Link href="/terms">Terms</Link><Link href="/accessibility">Accessibility</Link>
      </nav>
    </div>
  </footer>;
}

export function Trail({ items }: { items: { href: string; name: string }[] }) {
  return <nav aria-label="Breadcrumb" className="trail"><ol>
    <li><Link href="/">Home</Link></li>
    {items.map(({ href, name }, index) => <li key={href}><ChevronRight size={14} aria-hidden="true" />
      {index === items.length - 1 ? <span aria-current="page">{name}</span> : <Link href={href}>{name}</Link>}
    </li>)}
  </ol></nav>;
}

export function ToolCard({ tool }: { tool: Tool }) {
  return <Link href={`/${tool.slug}`} className="tool-card">
    <span className="tool-symbol"><ToolIcon name={tool.icon} size={19} /></span>
    <h3>{tool.name}</h3>
    <p>{tool.summary}</p>
    <ArrowUpRight className="card-arrow" size={15} aria-hidden="true" />
  </Link>;
}

export function Related({ slugs }: { slugs: readonly string[] }) {
  return <div className="tool-grid">
    {slugs.map((slug) => {
      const tool = findTool(slug);
      return tool && <ToolCard key={slug} tool={tool} />;
    })}
  </div>;
}

export function SectionHeading({ children, href, link }: { children: ReactNode; href?: string; link?: string }) {
  return <div className="section-heading"><h2>{children}</h2>
    {href && <Link className="text-link" href={href}>{link}<ArrowRight size={17} aria-hidden="true" /></Link>}
  </div>;
}

export function Schema({ data }: { data: unknown }) {
  if (!data) return null;
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replaceAll("<", "\\u003c") }} />;
}
