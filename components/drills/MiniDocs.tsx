"use client";

import { BookOpen, ChevronDown } from "lucide-react";
import type { DocsCard } from "@/lib/types";

/** Collapsible matte reference drawer for API and hallucination drills. */
export function MiniDocs({ docs }: { docs: DocsCard }) {
  return (
    <details className="group rounded-lg border border-line bg-surface">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-3.5 py-2.5 font-mono text-[11px] lowercase text-muted transition-colors hover:text-fg [&::-webkit-details-marker]:hidden">
        <span className="flex items-center gap-2">
          <BookOpen size={13} className="text-accent" />
          <span className="text-fg/80">docs reference</span>
          <span className="hidden text-muted sm:inline">· {docs.title}</span>
        </span>
        <span className="flex items-center gap-1.5 text-[10px]">
          open
          <ChevronDown size={12} className="transition-transform group-open:rotate-180" />
        </span>
      </summary>
      <div className="border-t border-line px-3.5 py-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <p className="font-mono text-xs lowercase text-fg">{docs.title}</p>
          {docs.source && (
            <p className="font-mono text-[10px] lowercase text-muted">{docs.source}</p>
          )}
        </div>
        <ul className="code-surface mt-2 space-y-1.5 rounded-md border border-line px-3 py-2.5 font-mono text-[11.5px] leading-relaxed text-fg/80">
          {docs.lines.map((line, i) => (
            <li key={i} className="flex gap-2">
              <span className="select-none text-muted/60">{String(i + 1).padStart(2, "0")}</span>
              <span>{line}</span>
            </li>
          ))}
        </ul>
        {docs.note && (
          <p className="mt-2 text-xs leading-relaxed text-muted">{docs.note}</p>
        )}
      </div>
    </details>
  );
}
