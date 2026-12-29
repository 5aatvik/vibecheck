"use client";

import { useEffect, useRef, useState } from "react";
import {
  ChevronDown,
  Flame,
  Languages,
  Moon,
  Settings,
  Sun,
  Trophy,
  Volume2,
  VolumeX,
} from "lucide-react";
import type { Track, ViewId } from "@/lib/types";
import { cn, formatXp } from "@/lib/utils";

const LENSES = [
  { id: "python", short: "py", label: "python" },
  { id: "javascript", short: "js", label: "javascript" },
  { id: "cpp", short: "cpp", label: "c++" },
  { id: "sql", short: "sql", label: "sql" },
] as const;

interface HudProps {
  view: ViewId;
  onViewChange: (view: ViewId) => void;
  track: Track;
  onTrackChange: (track: Track) => void;
  theme: "light" | "dark";
  onToggleTheme: () => void;
  xp: number;
  streak: number;
  hearts: number;
  level: number;
  language: string;
  onLanguageChange: (lang: string) => void;
  langPercents: Record<string, number>;
  soundOn: boolean;
  onToggleSound: () => void;
  rating: number;
  freezes: number;
  freezeNotice: string | null;
}

const SHORTCUTS: [string, string][] = [
  ["1–4", "pick an answer"],
  ["enter", "check · continue"],
  ["j / k", "move code line"],
  ["tab", "next panel"],
  ["f", "flip flashcard"],
  ["esc", "exit drill"],
];

export function Hud({
  view,
  onViewChange,
  track,
  onTrackChange,
  theme,
  onToggleTheme,
  xp,
  streak,
  hearts,
  level,
  language,
  onLanguageChange,
  langPercents,
  soundOn,
  onToggleSound,
  rating,
  freezes,
  freezeNotice,
}: HudProps) {
  const [open, setOpen] = useState<"lang" | "settings" | null>(null);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent | TouchEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(null);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(null);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("touchstart", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("touchstart", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const currentLens = LENSES.find((l) => l.id === language) ?? LENSES[0];
  const iconBtn =
    "grid h-8 w-8 place-items-center rounded-md text-muted transition-colors hover:bg-surface hover:text-fg";

  const navItems: { key: string; label: string; active: boolean; go: () => void }[] = [
    {
      key: "prompt",
      label: "prompt engineering",
      active: view === "learn" && track === "prompt",
      go: () => {
        onTrackChange("prompt");
        onViewChange("learn");
      },
    },
    {
      key: "coding",
      label: "coding literacy",
      active: view === "learn" && track === "coding",
      go: () => {
        onTrackChange("coding");
        onViewChange("learn");
      },
    },
    {
      key: "daily",
      label: "daily",
      active: view === "daily",
      go: () => onViewChange("daily"),
    },
    {
      key: "deck",
      label: "flashcards",
      active: view === "deck",
      go: () => onViewChange("deck"),
    },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-canvas/95 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-5xl items-center gap-5 px-4 sm:px-6">
        <button
          type="button"
          onClick={() => onViewChange("learn")}
          className="shrink-0 font-mono text-[15px] font-semibold lowercase tracking-tight text-fg"
          aria-label="vibecheck home"
        >
          vibecheck<span className="animate-blink text-accent">_</span>
        </button>

        <nav className="hidden h-full items-center gap-0.5 font-mono text-xs lowercase md:flex" aria-label="Main">
          {navItems.map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={item.go}
              aria-current={item.active ? "page" : undefined}
              className={cn(
                "relative rounded-md px-3 py-1.5 transition-colors duration-150",
                item.active ? "bg-accent/10 text-accent" : "text-muted hover:text-fg",
              )}
            >
              {item.label}
              {item.active && (
                <span className="absolute inset-x-3 -bottom-[15px] h-0.5 rounded-full bg-accent" aria-hidden="true" />
              )}
            </button>
          ))}
        </nav>

        <div ref={wrapRef} className="relative ml-auto flex items-center gap-0.5">
          <div
            className="flex items-center gap-1 px-1.5 font-mono text-xs"
            title={`${streak} day streak`}
          >
            <Flame size={13} className={streak > 0 ? "text-accent" : "text-muted"} />
            <span className={streak > 0 ? "text-fg" : "text-muted"}>{streak}</span>
          </div>

          <button
            type="button"
            onClick={() => setOpen((v) => (v === "lang" ? null : "lang"))}
            className="flex h-8 items-center gap-1 rounded-md border border-line px-2 font-mono text-[11px] lowercase text-muted transition-colors hover:border-accent/50 hover:text-fg"
            aria-expanded={open === "lang"}
            aria-haspopup="true"
            title="Language lens"
          >
            <Languages size={12} />
            {currentLens.short} · {langPercents[currentLens.id] ?? 0}%
            <ChevronDown size={11} className="opacity-60" />
          </button>

          <button
            type="button"
            onClick={onToggleSound}
            className={cn(iconBtn, "max-[380px]:hidden")}
            aria-label={soundOn ? "Turn sound off" : "Turn sound on"}
            aria-pressed={soundOn}
            title={soundOn ? "sound on" : "sound off"}
          >
            {soundOn ? <Volume2 size={15} /> : <VolumeX size={15} />}
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            className={iconBtn}
            aria-label={theme === "dark" ? "Switch to matte paper theme" : "Switch to matte carbon theme"}
            title={theme === "dark" ? "matte paper" : "matte carbon"}
          >
            {theme === "dark" ? <Sun size={15} /> : <Moon size={15} />}
          </button>

          <button
            type="button"
            onClick={() => setOpen((v) => (v === "settings" ? null : "settings"))}
            className={cn(iconBtn, open === "settings" && "bg-surface text-accent")}
            aria-label="Settings and more"
            aria-expanded={open === "settings"}
            aria-haspopup="true"
            title="Settings"
          >
            <Settings size={15} />
          </button>

          {open === "lang" && (
            <div className="quiet-in absolute right-0 top-full z-50 mt-2 w-56 rounded-lg border border-line bg-surface p-1.5">
              <p className="px-2 pb-1 pt-1 font-mono text-[10px] lowercase text-muted">
                language lens
              </p>
              {LENSES.map((lens) => (
                <button
                  key={lens.id}
                  type="button"
                  onClick={() => {
                    onLanguageChange(lens.id);
                    setOpen(null);
                  }}
                  className={cn(
                    "flex w-full items-center justify-between rounded-md px-2 py-1.5 font-mono text-xs lowercase transition-colors",
                    language === lens.id
                      ? "bg-accent/10 text-accent"
                      : "text-fg/80 hover:bg-surface-2",
                  )}
                >
                  <span>
                    <span className="inline-block w-7 text-muted">{lens.short}</span>
                    {lens.label}
                    <span className="ml-1.5 text-muted">· {langPercents[lens.id] ?? 0}%</span>
                  </span>
                  {language === lens.id && <span aria-hidden="true">●</span>}
                </button>
              ))}
              <p className="border-t border-line px-2 pb-1 pt-2 text-[11px] leading-snug text-muted">
                Each language keeps its own tiers, drills, cards and progress. The percentage
                shows that language&apos;s completion.
              </p>
            </div>
          )}

          {open === "settings" && (
            <div className="quiet-in absolute right-0 top-full z-50 mt-2 w-72 rounded-lg border border-line bg-surface p-1.5">
              <div className="flex items-center justify-between px-2 py-1.5 font-mono text-[11px] text-muted">
                <span>
                  total xp <span className="text-fg">{formatXp(xp)}</span> · lvl{" "}
                  <span className="text-fg">{level}</span>
                </span>
                <span>
                  hearts <span className={hearts > 1 ? "text-fg" : "text-error"}>{hearts}/5</span>
                </span>
              </div>
              <div className="flex items-center justify-between px-2 pb-1.5 font-mono text-[10px] lowercase text-muted">
                <span>
                  audit rating <span className="text-fg">{rating}</span>
                </span>
                <span title="A streak freeze covers exactly one missed day">
                  freezes <span className={freezes > 0 ? "text-fg" : "text-error"}>{freezes}/2</span>
                </span>
              </div>
              {freezeNotice && (
                <p className="mx-1 mb-1 rounded-md border border-accent/25 bg-accent/[0.05] px-2 py-1.5 font-mono text-[10px] lowercase text-accent">
                  {freezeNotice}
                </p>
              )}
              <div className="my-1 border-t border-line" />
              <button
                type="button"
                onClick={() => {
                  onViewChange("lab");
                  setOpen(null);
                }}
                className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left font-mono text-xs lowercase text-fg/80 transition-colors hover:bg-surface-2 hover:text-fg"
              >
                <Languages size={13} className="text-muted" /> polyglot lab
                <span className="ml-auto text-[10px] text-muted">4 languages</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onViewChange("league");
                  setOpen(null);
                }}
                className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left font-mono text-xs lowercase text-fg/80 transition-colors hover:bg-surface-2 hover:text-fg"
              >
                <Trophy size={13} className="text-muted" /> league
                <span className="ml-auto text-[10px] text-muted">weekly</span>
              </button>
              <div className="my-1 border-t border-line" />
              <p className="px-2 pb-1 pt-1 font-mono text-[10px] lowercase text-muted">shortcuts</p>
              <div className="grid grid-cols-2 gap-x-3 gap-y-1 px-2 pb-2">
                {SHORTCUTS.map(([key, label]) => (
                  <div key={key} className="flex items-center gap-1.5 text-[11px] text-muted">
                    <span className="kbd shrink-0">{key}</span>
                    <span className="truncate">{label}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Mobile primary nav */}
      <nav
        className="no-scrollbar mx-auto flex max-w-5xl items-center gap-1 overflow-x-auto border-t border-line/70 px-3 py-2 font-mono text-[11px] lowercase md:hidden"
        aria-label="Main mobile"
      >
        {navItems.map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={item.go}
            aria-current={item.active ? "page" : undefined}
            className={cn(
              "shrink-0 rounded-md px-2.5 py-1.5 transition-colors duration-150",
              item.active ? "bg-accent/10 text-accent" : "text-muted hover:text-fg",
            )}
          >
            {item.label}
          </button>
        ))}
      </nav>
    </header>
  );
}
