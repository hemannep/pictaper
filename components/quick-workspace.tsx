"use client";

import { ArrowUpRight, BookOpen } from "lucide-react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useSelectedLayoutSegment } from "next/navigation";
import { useState } from "react";
import type { Tool } from "@/lib/registry";
import { Workspace, type ImageSource } from "./workspace";
import { WorkspaceTabs } from "./workspace-tabs";

const PdfWorkspace = dynamic(() => import("./pdf-workspace").then((module) => module.PdfWorkspace));

export function QuickWorkspace({ featuredTools, moreTools }: { featuredTools: readonly Tool[]; moreTools: readonly Tool[] }) {
  const segment = useSelectedLayoutSegment();
  const tool = featuredTools.find(({ slug }) => slug === segment) ??
    moreTools.find(({ slug }) => slug === segment) ?? featuredTools[0];
  const [source, setSource] = useState<ImageSource>();
  const sourceFormat = source?.info.format;
  const compatible = tool.from ? sourceFormat === tool.from : sourceFormat !== "image/heic";

  return <section className="container quick-stage" aria-labelledby="quick-title">
    <header className="quick-intro">
      <div className="quick-heading">
        <h1 id="quick-title">{segment ? tool.heading : "Free Online Image Tools"}</h1>
        <p>{segment ? tool.summary : "Resize, compress, and convert images in your browser."}</p>
      </div>
      <nav className="workspace-links" aria-label="Workspace links">
        <Link href={segment ? "#tool-help" : `/${tool.slug}#tool-help`}><BookOpen size={16} aria-hidden="true" />How to use</Link>
        <Link href="/tools">All tools<ArrowUpRight size={15} aria-hidden="true" /></Link>
      </nav>
    </header>
    <WorkspaceTabs featuredTools={featuredTools} moreTools={moreTools} active={tool} />
    <div className="workspace-frame">
      {tool.kind === "pdf" ? <PdfWorkspace /> :
        <Workspace key={tool.slug} tool={tool} initialSource={compatible ? source : undefined} onSourceChange={setSource} />}
    </div>
  </section>;
}
