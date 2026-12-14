"use client";

import { ArrowUpRight, ChevronDown, Search, X } from "lucide-react";
import Link from "next/link";
import { useRef, useState } from "react";
import { availableTools, categories } from "@/lib/registry";
import { ToolIcon } from "./icons";

export function ToolsMenu() {
  const details = useRef<HTMLDetailsElement>(null);
  return <details ref={details} className="tools-menu" onKeyDown={(event) => {
    if (event.key === "Escape" && details.current?.open) {
      details.current.open = false;
      details.current.querySelector("summary")?.focus();
    }
  }}>
    <summary>Tools <ChevronDown size={15} aria-hidden="true" /></summary>
    <div className="tools-panel">
      {categories.map((category) => <section key={category}>
        <h2>{category}</h2>
        {availableTools.filter((tool) => tool.category === category).map((tool) =>
          <Link key={tool.slug} href={`/${tool.slug}`} onClick={() => { if (details.current) details.current.open = false; }}>
            {tool.name}
          </Link>)}
      </section>)}
      <Link href="/tools" className="menu-all" onClick={() => { if (details.current) details.current.open = false; }}>
        All image tools <ArrowUpRight size={16} aria-hidden="true" />
      </Link>
    </div>
  </details>;
}

export function ToolSearch() {
  const dialog = useRef<HTMLDialogElement>(null);
  const [query, setQuery] = useState("");
  const terms = query.trim().toLowerCase().split(/\s+/);
  const results = availableTools.filter((tool) => terms.every((term) =>
    `${tool.name} ${tool.heading} ${tool.description} ${tool.category} ${tool.slug}`.toLowerCase().includes(term)));
  return <>
    <button className="search-button" type="button" onClick={() => { setQuery(""); dialog.current?.showModal(); }}>
      <Search size={18} aria-hidden="true" /><span>Search tools</span>
    </button>
    <dialog ref={dialog} className="search-dialog" aria-labelledby="search-title" onClick={(event) => {
      if (event.target === event.currentTarget) dialog.current?.close();
    }}>
      <div className="dialog-content">
        <div className="dialog-heading"><h2 id="search-title">Search tools</h2>
          <button className="icon-button" type="button" aria-label="Close search" onClick={() => dialog.current?.close()}><X size={21} aria-hidden="true" /></button>
        </div>
        <label className="search-field"><Search size={19} aria-hidden="true" /><span className="sr-only">Search tools</span>
          <input autoFocus type="search" placeholder="Resize, compress, JPG…" value={query} onChange={(event) => setQuery(event.target.value)} />
        </label>
        <p className="sr-only" role="status">{results.length} matching tools</p>
        <ul className="search-results">
          {results.map((tool) => <li key={tool.slug}>
            <Link href={`/${tool.slug}`} onClick={() => dialog.current?.close()}>
              <ToolIcon name={tool.icon} size={17} />{tool.name}<ArrowUpRight size={16} aria-hidden="true" />
            </Link>
          </li>)}
        </ul>
        {!results.length && <p className="field-note">No tools match that search.</p>}
      </div>
    </dialog>
  </>;
}
