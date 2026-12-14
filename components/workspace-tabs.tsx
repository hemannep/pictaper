"use client";

import { ChevronDown } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef } from "react";
import type { Tool } from "@/lib/registry";
import { ToolIcon } from "./icons";

export function WorkspaceTabs({ featuredTools, moreTools, active }: {
  featuredTools: readonly Tool[];
  moreTools: readonly Tool[];
  active: Tool;
}) {
  const more = useRef<HTMLDetailsElement>(null);
  const summary = useRef<HTMLElement>(null);

  useEffect(() => {
    function closeOnOutsidePress(event: PointerEvent) {
      const menu = more.current;
      if (menu?.open && event.target instanceof Node && !menu.contains(event.target)) menu.open = false;
    }
    document.addEventListener("pointerdown", closeOnOutsidePress);
    return () => document.removeEventListener("pointerdown", closeOnOutsidePress);
  }, []);

  function closeMore() {
    if (!more.current?.open) return;
    more.current.open = false;
    summary.current?.focus();
  }

  return <nav className="workspace-tabs" aria-label="Quick tools">
    {featuredTools.map((entry) => <Link key={entry.slug} href={`/${entry.slug}`} scroll={false}
      aria-current={entry.slug === active.slug ? "page" : undefined}>
      <ToolIcon name={entry.icon} size={17} />{entry.name}
    </Link>)}
    <details ref={more} className="workspace-more" data-current={moreTools.includes(active) || undefined}
      onBlur={(event) => {
        const target = event.relatedTarget;
        // WebKit can focus the surrounding main element during a click on a menu link.
        if (target instanceof HTMLElement && target.tabIndex >= 0 && !event.currentTarget.contains(target)) {
          event.currentTarget.open = false;
        }
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape") closeMore();
      }}>
      <summary ref={summary} aria-label="More tools">More<ChevronDown size={15} aria-hidden="true" /></summary>
      <div className="workspace-more-panel">
        {moreTools.map((entry) => <Link key={entry.slug} href={`/${entry.slug}`} scroll={false} onNavigate={closeMore}
          aria-current={entry.slug === active.slug ? "page" : undefined}>{entry.name}</Link>)}
      </div>
    </details>
  </nav>;
}
