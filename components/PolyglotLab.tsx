"use client";

import { useState } from "react";
import { ArrowRightLeft, Languages } from "lucide-react";
import { ROSETTA_EXAMPLES } from "@/data/curriculum";
import { CodeBlock } from "@/components/CodeBlock";
import { cn } from "@/lib/utils";

const LANG_META: Record<string, { label: string; short: string; badge: string }> = {
  python: { label: "python", short: "py", badge: "friendly" },
  javascript: { label: "javascript", short: "js", badge: "web" },
  cpp: { label: "c++", short: "cpp", badge: "strict" },
  sql: { label: "sql", short: "sql", badge: "data" },
};

export function PolyglotLab({ initialLang = "python" }: { initialLang?: string }) {
  const [exampleId, setExampleId] = useState(ROSETTA_EXAMPLES[0].id);
  const [activeLang, setActiveLang] = useState(
    LANG_META[initialLang] ? initialLang : "python",
  );
  const example = ROSETTA_EXAMPLES.find((e) => e.id === exampleId) ?? ROSETTA_EXAMPLES[0];

  return (
    <div className="space-y-6">
      <section>
        <div className="font-mono text-[11px] lowercase text-muted">
          <span className="text-accent">/</span> polyglot lab
        </div>
        <h1 className="mt-2 font-mono text-2xl lowercase tracking-tight text-fg sm:text-[28px]">
          same logic. four outfits.
        </h1>
        <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted">
          Every language below solves the same human problem. Look for the idea, not the
          punctuation.
        </p>
      </section>

      <div className="flex flex-wrap gap-1">
        {ROSETTA_EXAMPLES.map((ex) => (
          <button
            key={ex.id}
            type="button"
            onClick={() => setExampleId(ex.id)}
            className={cn(
              "rounded-md border px-2.5 py-1.5 font-mono text-[11px] lowercase transition-colors",
              exampleId === ex.id
                ? "border-accent/55 bg-accent/10 text-accent"
                : "border-line bg-surface text-muted hover:border-accent/40 hover:text-fg",
            )}
          >
            {ex.title.toLowerCase()}
          </button>
        ))}
      </div>

      <section className="card p-4">
        <div className="flex items-start gap-3">
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-md border border-line text-accent">
            <ArrowRightLeft size={15} />
          </span>
          <div className="min-w-0">
            <p className="font-mono text-[10px] lowercase tracking-wide text-muted">
              the human goal
            </p>
            <p className="mt-0.5 text-sm leading-relaxed text-fg/85">{example.plain}</p>
            <p className="mt-2 inline-flex rounded-md border border-line bg-surface-2/60 px-2 py-0.5 font-mono text-[10px] text-muted">
              input: {example.input}
            </p>
          </div>
        </div>
      </section>

      {/* Mobile language tabs */}
      <div className="no-scrollbar flex gap-1 overflow-x-auto sm:hidden">
        {example.panels.map((p) => (
          <button
            key={p.lang}
            type="button"
            onClick={() => setActiveLang(p.lang)}
            className={cn(
              "shrink-0 rounded-md border px-2.5 py-1 font-mono text-[11px] lowercase transition-colors",
              activeLang === p.lang
                ? "border-accent/55 bg-accent/10 text-accent"
                : "border-line bg-surface text-muted hover:text-fg",
            )}
          >
            {LANG_META[p.lang].short}
          </button>
        ))}
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        {example.panels.map((panel) => {
          const meta = LANG_META[panel.lang];
          return (
            <div
              key={`${example.id}-${panel.lang}`}
              className={cn("quiet-in space-y-2", activeLang !== panel.lang && "hidden sm:block")}
            >
              <div className="flex items-center justify-between px-0.5 font-mono text-[10px] lowercase text-muted">
                <span className="flex items-center gap-2">
                  <Languages size={11} className="text-accent" />
                  <span className="text-fg/80">{meta.label}</span>
                </span>
                <span>{meta.badge}</span>
              </div>
              <CodeBlock code={panel.code} lang={panel.lang} copyable />
            </div>
          );
        })}
      </div>

      <section className="card p-4">
        <p className="font-mono text-[10px] lowercase tracking-wide text-muted">
          beginner takeaway
        </p>
        <p className="mt-1.5 text-sm leading-relaxed text-fg/80">
          If you can read the plain-English goal, you can read the code in any of these languages.
          Python says it with indentation. JavaScript wraps it in braces. C++ demands a type. SQL
          asks the database instead of looping. The idea never changes.
        </p>
      </section>
    </div>
  );
}
