"use client";

import {
  Activity,
  BookOpen,
  Box,
  Braces,
  CheckCheck,
  ChefHat,
  Copy,
  Database,
  Fence,
  Filter,
  Flag,
  Ghost,
  GitBranch,
  Goal,
  Hash,
  KeyRound,
  Layers,
  LayoutGrid,
  ListChecks,
  Lock,
  PackageOpen,
  Rabbit,
  Repeat,
  ShieldAlert,
  SlidersHorizontal,
  Sparkles,
  Table2,
  ToggleLeft,
  Type,
  Undo2,
  UserCheck,
  Users,
  Webhook,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { Accent, Flashcard } from "@/lib/types";
import { cn } from "@/lib/utils";

const ICONS: Record<string, LucideIcon> = {
  box: Box,
  "git-branch": GitBranch,
  sliders: SlidersHorizontal,
  layers: Layers,
  users: Users,
  toggle: ToggleLeft,
  repeat: Repeat,
  list: ListChecks,
  type: Type,
  hash: Hash,
  chef: ChefHat,
  layout: LayoutGrid,
  webhook: Webhook,
  braces: Braces,
  table: Table2,
  funnel: Filter,
  ghost: Ghost,
  fence: Fence,
  lock: Lock,
  coins: Sparkles,
  blueprint: Flag,
  copy: Copy,
  golf: Goal,
  "shield-alert": ShieldAlert,
  package: PackageOpen,
  key: KeyRound,
  rabbit: Rabbit,
  database: Database,
  "check-check": CheckCheck,
  "user-check": UserCheck,
  book: BookOpen,
  undo: Undo2,
  activity: Activity,
};

/** One signature accent across the whole deck. */
export const ACCENT_STYLES: Record<
  Accent,
  { bg: string; text: string; border: string; soft: string; solid: string }
> = {
  green: {
    bg: "bg-accent",
    text: "text-accent",
    border: "border-accent/50",
    soft: "bg-accent/10",
    solid: "var(--accent)",
  },
  violet: {
    bg: "bg-accent",
    text: "text-accent",
    border: "border-accent/50",
    soft: "bg-accent/10",
    solid: "var(--accent)",
  },
  amber: {
    bg: "bg-accent",
    text: "text-accent",
    border: "border-accent/50",
    soft: "bg-accent/10",
    solid: "var(--accent)",
  },
  coral: {
    bg: "bg-accent",
    text: "text-accent",
    border: "border-accent/50",
    soft: "bg-accent/10",
    solid: "var(--accent)",
  },
};

export function CardIcon({
  name,
  size = 28,
  className,
}: {
  name: string;
  size?: number;
  className?: string;
}) {
  const Icon = ICONS[name] ?? Sparkles;
  return <Icon size={size} className={className} strokeWidth={1.6} />;
}

export function FlashcardFace({ card, side }: { card: Flashcard; side: "front" | "back" }) {
  if (side === "front") {
    return (
      <div className="flex h-full flex-col justify-between bg-surface p-5">
        <div className="flex items-center justify-between font-mono text-[10px] lowercase tracking-wide text-muted">
          <span>tier {String(card.tier).padStart(2, "0")} · jargon</span>
          <span>{card.track ?? "core"}</span>
        </div>
        <div className="flex flex-col items-center gap-3 text-center">
          <span className="grid h-10 w-10 place-items-center rounded-md border border-line text-accent">
            <CardIcon name={card.icon} size={20} />
          </span>
          <h3 className="font-mono text-xl lowercase leading-tight tracking-tight text-fg">
            {card.term}
          </h3>
          <p className="font-mono text-[10px] lowercase text-muted">
            <span className="kbd">f</span> flip
          </p>
        </div>
        <div className="flex items-center justify-between font-mono text-[10px] lowercase text-muted">
          <span>plain-english meaning inside</span>
          <span className="text-accent">→</span>
        </div>
      </div>
    );
  }
  return (
    <div className="flex h-full flex-col gap-2 overflow-y-auto bg-surface p-5">
      <div className="flex items-center gap-2">
        <span className="grid h-6 w-6 shrink-0 place-items-center rounded border border-line text-accent">
          <CardIcon name={card.icon} size={13} />
        </span>
        <span className="font-mono text-sm lowercase text-fg">{card.term}</span>
      </div>
      <p className="text-[13px] leading-relaxed text-fg/85">{card.plain}</p>
      {card.contrast && (
        <div className="rounded-md border border-accent/25 bg-accent/[0.05] px-3 py-2">
          <p className="font-mono text-[10px] lowercase tracking-wide text-accent">
            contrast pair
          </p>
          <p className="mt-1 text-xs leading-relaxed text-fg/85">
            Looks like <span className="text-muted">{card.contrast.looks}</span>, actually{" "}
            <span className="text-fg">{card.contrast.actually}</span>.
          </p>
        </div>
      )}
      <div className="mt-auto space-y-2.5 border-t border-line pt-3">
        <div>
          <p className="font-mono text-[10px] lowercase tracking-wide text-muted">
            how you used it
          </p>
          <p className="mt-0.5 text-xs leading-relaxed text-fg/75">{card.usedHow}</p>
        </div>
        <div>
          <p className="font-mono text-[10px] lowercase tracking-wide text-muted">
            think of it like
          </p>
          <p className="mt-0.5 text-xs italic leading-relaxed text-muted">{card.analogy}</p>
        </div>
      </div>
    </div>
  );
}

export function Flashcard({
  card,
  flipped,
  onFlip,
  height = "h-80",
  className,
}: {
  card: Flashcard;
  flipped?: boolean;
  onFlip?: () => void;
  height?: string;
  className?: string;
}) {
  return (
    <div className={cn("flip-scene w-full", height, className)}>
      <div className={cn("flip-card", flipped && "is-flipped")}>
        <div className="flip-face border border-line bg-surface">
          <button
            type="button"
            onClick={onFlip}
            className="h-full w-full text-left focus:outline-none"
            aria-label={`Flashcard ${card.term}. Activate to flip.`}
          >
            <FlashcardFace card={card} side="front" />
          </button>
        </div>
        <div className="flip-face flip-back border border-line bg-surface">
          <button
            type="button"
            onClick={onFlip}
            className="h-full w-full text-left focus:outline-none"
            aria-label="Flip back to term"
          >
            <FlashcardFace card={card} side="back" />
          </button>
        </div>
      </div>
    </div>
  );
}
