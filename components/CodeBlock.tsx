"use client";

import { useMemo, useState } from "react";
import { Check, Copy } from "lucide-react";
import type { Lang } from "@/lib/types";
import { cn } from "@/lib/utils";

const KEYWORDS: Record<string, string[]> = {
  plain: ["if", "else", "repeat", "times", "print", "return", "for", "each"],
  python: [
    "if", "else", "elif", "for", "in", "while", "def", "return", "import", "as",
    "from", "True", "False", "None", "and", "or", "not", "with", "try", "except",
    "class", "lambda", "sum", "range",
  ],
  javascript: [
    "const", "let", "var", "function", "return", "if", "else", "for", "of", "in",
    "while", "new", "await", "async", "true", "false", "null", "undefined", "class",
    "import", "export", "try", "catch",
  ],
  cpp: [
    "int", "float", "double", "char", "bool", "void", "return", "if", "else", "for",
    "while", "std", "string", "vector", "using", "namespace", "true", "false",
    "#include", "const", "auto",
  ],
  sql: [
    "select", "from", "where", "and", "or", "order", "by", "group", "sum", "count",
    "case", "when", "then", "else", "end", "as", "update", "set", "insert", "into",
    "values", "delete", "join", "on", "limit", "desc", "asc",
  ],
};

const FUNCS: Record<string, string[]> = {
  python: ["print", "len", "range", "sum", "read_csv", "drop_duplicates", "fillna"],
  javascript: ["console", "log", "fetch", "json", "query", "getElementById", "then", "send"],
  cpp: ["cout", "cin", "endl", "main"],
  sql: [],
};

type Piece = { text: string; cls: string };

function findCommentStart(line: string, marker: string) {
  let quote: string | null = null;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (quote) {
      if (ch === "\\") {
        i += 1;
      } else if (ch === quote) {
        quote = null;
      }
      continue;
    }
    if (ch === '"' || ch === "'" || ch === "`") {
      quote = ch;
      continue;
    }
    if (line.startsWith(marker, i)) return i;
  }
  return -1;
}

function tokenizeLine(line: string, lang: Lang): Piece[] {
  const commentMarker = lang === "python" || lang === "plain" ? "#" : lang === "sql" ? "--" : "//";
  const hashIndex = findCommentStart(line, commentMarker);
  let code = line;
  let comment = "";
  if (hashIndex >= 0) {
    code = line.slice(0, hashIndex);
    comment = line.slice(hashIndex);
  }

  const re = /("[^"]*"|'[^']*'|\b\d+(?:\.\d+)?\b|#include\b|\b[A-Za-z_]\w*\b)/g;
  const pieces: Piece[] = [];
  let last = 0;
  let match: RegExpExecArray | null;
  const lower = (s: string) => (lang === "sql" ? s.toLowerCase() : s);
  const keywords = new Set((KEYWORDS[lang] ?? []).map((k) => (lang === "sql" ? k.toLowerCase() : k)));
  const funcs = new Set((FUNCS[lang] ?? []).map((k) => k.toLowerCase()));

  while ((match = re.exec(code)) !== null) {
    if (match.index > last) {
      pieces.push({ text: code.slice(last, match.index), cls: "tok-punct" });
    }
    const token = match[0];
    let cls = "tok-plain";
    if (token.startsWith('"') || token.startsWith("'")) cls = "tok-string";
    else if (/^\d/.test(token)) cls = "tok-number";
    else if (token.startsWith("#")) cls = "tok-key";
    else if (keywords.has(lower(token))) cls = "tok-key";
    else if (funcs.has(lower(token)) || /^[A-Za-z_]\w*(?=\()/.test(code.slice(match.index))) cls = "tok-func";
    pieces.push({ text: token, cls });
    last = match.index + token.length;
  }
  if (last < code.length) pieces.push({ text: code.slice(last), cls: "tok-punct" });
  if (comment) pieces.push({ text: comment, cls: "tok-comment" });
  return pieces;
}

export function HighlightedLine({ line, lang }: { line: string; lang: Lang }) {
  const pieces = useMemo(() => tokenizeLine(line, lang), [line, lang]);
  return (
    <>
      {pieces.map((p, i) => (
        <span key={i} className={p.cls}>
          {p.text}
        </span>
      ))}
    </>
  );
}

const LANG_LABEL: Record<string, string> = {
  plain: "plain english",
  python: "python",
  javascript: "javascript",
  cpp: "c++",
  sql: "sql",
};

interface CodeBlockProps {
  code: string;
  lang?: Lang;
  startLine?: number;
  title?: string;
  className?: string;
  highlightLine?: number;
  selectedLine?: number;
  wrongLine?: number;
  selectedLines?: number[];
  wrongLines?: number[];
  onLineClick?: (index: number) => void;
  copyable?: boolean;
}

export function CodeBlock({
  code,
  lang = "plain",
  startLine = 1,
  title,
  className,
  highlightLine,
  selectedLine,
  wrongLine,
  selectedLines,
  wrongLines,
  onLineClick,
  copyable,
}: CodeBlockProps) {
  const [copied, setCopied] = useState(false);
  const lines = code.split("\n");
  const selectedSet = new Set(selectedLines ?? []);
  const wrongSet = new Set(wrongLines ?? []);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      /* clipboard blocked: ignore */
    }
  };

  return (
    <div className={cn("overflow-hidden rounded-xl border border-line bg-surface", className)}>
      <div className="flex items-center justify-between gap-2 border-b border-line px-4 py-2.5">
        <div className="flex min-w-0 items-center gap-2 font-mono text-xs lowercase text-muted">
          <span className="text-accent">/</span>
          <span className="truncate text-fg/80">{title ?? LANG_LABEL[lang] ?? lang}</span>
          <span className="hidden text-muted sm:inline">· {lines.length} lines</span>
        </div>
        {copyable && (
          <button
            type="button"
            onClick={copy}
            className="flex items-center gap-1 rounded px-1.5 py-0.5 font-mono text-[10px] lowercase text-muted transition-colors hover:text-accent"
            aria-label="Copy code"
          >
            {copied ? <Check size={11} /> : <Copy size={11} />}
            {copied ? "copied" : "copy"}
          </button>
        )}
      </div>
      <div className="code-surface overflow-x-auto py-3.5">
        <pre className="min-w-full font-mono text-sm leading-7">
          <code>
            {lines.map((line, i) => {
              const isHighlight = highlightLine === i;
              const isSelected = selectedLine === i || selectedSet.has(i);
              const isWrong = wrongLine === i || wrongSet.has(i);
              const interactive = !!onLineClick;
              return (
                <div
                  key={i}
                  onClick={interactive ? () => onLineClick?.(i) : undefined}
                  role={interactive ? "button" : undefined}
                  tabIndex={interactive ? 0 : undefined}
                  onKeyDown={
                    interactive
                      ? (e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            onLineClick?.(i);
                          }
                        }
                      : undefined
                  }
                  className={cn(
                    "group relative flex items-start px-4 transition-colors duration-150",
                    isHighlight && "bg-accent/[0.08]",
                    isSelected && "bg-accent/[0.12]",
                    isWrong && "bg-error/[0.14]",
                    interactive &&
                      "cursor-pointer hover:bg-accent/[0.07] focus:outline-none focus-visible:bg-accent/[0.1]",
                  )}
                >
                  {(isHighlight || isSelected) && (
                    <span className="absolute inset-y-0 left-0 w-[2px] bg-accent" aria-hidden="true" />
                  )}
                  {isWrong && (
                    <span className="absolute inset-y-0 left-0 w-[2px] bg-error" aria-hidden="true" />
                  )}
                  <span
                    className={cn(
                      "mr-4 w-7 shrink-0 select-none border-r border-line/60 pr-2 text-right font-mono text-xs leading-7",
                      isWrong
                        ? "text-error"
                        : isSelected || isHighlight
                          ? "text-accent"
                          : "text-muted/60",
                    )}
                  >
                    {startLine + i}
                  </span>
                  <span className="whitespace-pre-wrap break-words">
                    {line ? <HighlightedLine line={line} lang={lang} /> : " "}
                  </span>
                </div>
              );
            })}
          </code>
        </pre>
      </div>
    </div>
  );
}

export function DatasetTable({
  columns,
  rows,
  highlightRow,
}: {
  columns: string[];
  rows: (string | number | null)[][];
  highlightRow?: number;
}) {
  return (
    <div className="overflow-hidden rounded-lg border border-line bg-surface">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[280px] border-collapse text-sm">
          <thead>
            <tr className="bg-surface-2/60 text-left">
              {columns.map((c) => (
                <th
                  key={c}
                  className="px-3 py-1.5 font-mono text-[10px] font-medium lowercase tracking-wide text-muted"
                >
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, i) => (
              <tr
                key={i}
                className={cn(
                  "border-t border-line font-mono text-xs",
                  highlightRow === i && "bg-accent/10",
                )}
              >
                {row.map((cell, j) => (
                  <td
                    key={j}
                    className={cn(
                      "px-3 py-1.5",
                      cell === null
                        ? "italic text-muted"
                        : typeof cell === "number"
                          ? "text-[color:var(--syn-number)]"
                          : "text-[color:var(--syn-string)]",
                    )}
                  >
                    {cell === null ? "NULL" : cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
