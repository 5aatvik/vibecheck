"use client";

import { useState } from "react";
import { CheckCircle2, Lightbulb, Sparkles, XCircle } from "lucide-react";
import { cn } from "@/lib/utils";

export type DrillStatus = "idle" | "correct" | "wrong";

/** State the lesson modal's persistent bottom bar reads from the active drill. */
export interface DrillController {
  canCheck: boolean;
  check: () => void;
  checkLabel?: string;
  wrongFeedback?: string;
  solved: boolean;
  solvedFeedback?: string;
}

export interface DrillProps {
  exercise: import("@/lib/types").Exercise;
  onAttempt: (correct: boolean) => void;
  onSolved: () => void;
  onTokens?: (tokens: number) => void;
  /** When present, the lesson modal renders the persistent bottom bar. */
  onController?: (controller: DrillController | null) => void;
  /** Hard mode: hide hints and line highlights. */
  strict?: boolean;
  /** Daily challenge mode: wrong checks lower accuracy but never cost hearts. */
  practice?: boolean;
}

export function Kbd({ children, className }: { children: React.ReactNode; className?: string }) {
  return <span className={cn("kbd", className)}>{children}</span>;
}

/** Quiet Monkeytype-style telemetry row. */
export function Telemetry({
  accuracy,
  time,
  tokens,
  streak,
  className,
}: {
  accuracy: number;
  time: number;
  tokens: number;
  streak: number;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-[11px] leading-5 text-muted sm:gap-x-5",
        className,
      )}
    >
      <span>
        acc <span className="text-fg">{accuracy}%</span>
      </span>
      <span>
        time <span className="text-fg">{time}s</span>
      </span>
      <span>
        tok <span className="text-fg">{tokens}</span>
      </span>
      <span>
        streak <span className={streak > 0 ? "text-accent" : "text-fg"}>{streak}</span>
      </span>
    </div>
  );
}

export function isTypingTarget(e: KeyboardEvent) {
  const t = e.target as HTMLElement | null;
  if (!t) return false;
  const tag = t.tagName;
  return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || t.isContentEditable;
}

export function FeedbackPanel({
  status,
  feedback,
  className,
}: {
  status: DrillStatus;
  feedback?: string;
  className?: string;
}) {
  if (status === "idle" || !feedback) return null;
  const correct = status === "correct";
  return (
    <div
      className={cn(
        "quiet-in rounded-lg border px-4 py-3",
        correct ? "border-success/40 bg-success/[0.07]" : "border-error/40 bg-error/[0.07]",
        className,
      )}
      aria-live="polite"
    >
      <div className="flex items-start gap-2.5">
        {correct ? (
          <CheckCircle2 size={16} className="mt-1 shrink-0 text-success" />
        ) : (
          <XCircle size={16} className="mt-1 shrink-0 text-error" />
        )}
        <div className="min-w-0">
          <p
            className={cn(
              "font-mono text-xs lowercase tracking-tight",
              correct ? "text-success" : "text-error",
            )}
          >
            {correct ? "correct." : "counter-example."}
          </p>
          <p className="mt-1 text-sm leading-relaxed text-fg/90">{feedback}</p>
        </div>
      </div>
    </div>
  );
}

/** Fallback action bar for standalone drills (daily challenge, practice runs). */
export function CheckBar({
  status,
  feedback,
  canCheck,
  onCheck,
  onContinue,
  checkLabel = "check",
  continueLabel = "continue",
  hint,
  strict = false,
}: {
  status: DrillStatus;
  feedback?: string;
  canCheck: boolean;
  onCheck: () => void;
  onContinue: () => void;
  checkLabel?: string;
  continueLabel?: string;
  hint?: string;
  strict?: boolean;
}) {
  const [showHint, setShowHint] = useState(false);
  const done = status === "correct";

  return (
    <div className="space-y-3">
      {showHint && hint && !strict && (
        <div className="quiet-in flex items-start gap-2.5 rounded-md border border-accent/25 bg-accent/[0.05] px-3.5 py-2.5 text-sm text-fg/90">
          <Sparkles size={14} className="mt-1 shrink-0 text-accent" />
          <span>{hint}</span>
        </div>
      )}

      <FeedbackPanel status={status} feedback={feedback} />

      <div className="flex items-center justify-between gap-3 pt-0.5">
        {!strict ? (
          <button
            type="button"
            onClick={() => setShowHint((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-md px-1.5 py-1.5 font-mono text-[11px] lowercase text-muted transition-colors hover:text-accent"
          >
            <Lightbulb size={13} />
            {showHint ? "hide hint" : "hint"}
          </button>
        ) : (
          <span className="font-mono text-[10px] lowercase text-accent">strict · 2x xp</span>
        )}

        {done ? (
          <button type="button" onClick={onContinue} className="btn-primary min-w-[9.5rem]">
            {continueLabel}
            <Kbd className="border-[#171717]/25 bg-transparent text-[#171717]/70">enter</Kbd>
          </button>
        ) : (
          <button
            type="button"
            onClick={onCheck}
            disabled={!canCheck}
            className="btn-primary min-w-[9.5rem]"
          >
            {checkLabel}
            <Kbd className="border-[#171717]/25 bg-transparent text-[#171717]/70">enter</Kbd>
          </button>
        )}
      </div>
    </div>
  );
}
