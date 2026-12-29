"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Flame,
  Heart,
  Lightbulb,
  Sparkles,
  Zap,
} from "lucide-react";
import type { Exercise } from "@/lib/types";
import { FLASHCARD_MAP } from "@/data/flashcards";
import { estimateTokens } from "@/lib/evaluator";
import { playTone } from "@/lib/utils";
import { PredictDrill } from "@/components/drills/PredictDrill";
import { PredictOutputDrill } from "@/components/drills/PredictOutputDrill";
import { FillDrill } from "@/components/drills/FillDrill";
import { BugDrill } from "@/components/drills/BugDrill";
import { MultiFileDrill } from "@/components/drills/MultiFileDrill";
import { SpecDrill } from "@/components/drills/SpecDrill";
import { RosettaDrill } from "@/components/drills/RosettaDrill";
import { FlashcardReveal } from "@/components/FlashcardReveal";
import { isTypingTarget, Kbd, Telemetry, type DrillController } from "@/components/drills/shared";
import { MiniDocs } from "@/components/drills/MiniDocs";

export interface NextUnitInfo {
  tier: number;
  title: string;
  locked?: boolean;
}

interface LessonRunnerProps {
  exercise: Exercise;
  queue: Exercise[];
  index: number;
  hearts: number;
  streak: number;
  soundOn: boolean;
  strict: boolean;
  onToggleStrict: () => void;
  suspended?: boolean;
  unlockedCards: string[];
  completedIds: string[];
  /** XP this solve will actually grant from the central economy helper. */
  awardXp: number;
  nextUnit: NextUnitInfo | null;
  onNavigate: (index: number) => void;
  onStartNextUnit: () => void;
  onClose: () => void;
  onAttempt: (correct: boolean) => void;
  onComplete: (exercise: Exercise) => void;
}

function initialTokens(exercise: Exercise) {
  if (exercise.kind === "spec" || exercise.kind === "prompt_golf") {
    return estimateTokens(exercise.specBase ?? "");
  }
  return estimateTokens(
    [
      exercise.title,
      exercise.prompt,
      exercise.code ?? "",
      exercise.template ?? "",
      ...(exercise.options ?? []).map((o) => o.label),
      ...(exercise.causes ?? []).map((o) => o.label),
      ...(exercise.fixes ?? []).map((o) => o.label),
      ...(exercise.rosetta?.panels ?? []).map((p) => p.code),
      ...(exercise.files ?? []).map((f) => f.code),
    ]
      .filter(Boolean)
      .join("\n"),
  );
}

export function LessonRunner({
  exercise,
  queue,
  index,
  hearts,
  streak,
  soundOn,
  strict,
  onToggleStrict,
  suspended = false,
  unlockedCards,
  completedIds,
  awardXp,
  nextUnit,
  onNavigate,
  onStartNextUnit,
  onClose,
  onAttempt,
  onComplete,
}: LessonRunnerProps) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const [solved, setSolved] = useState(false);
  const [summary, setSummary] = useState(false);
  const [revealOpen, setRevealOpen] = useState(false);
  const [earnedXp, setEarnedXp] = useState<number | null>(null);
  const completedRef = useRef(false);
  const [attempts, setAttempts] = useState(0);
  const [correctAttempts, setCorrectAttempts] = useState(0);
  const [runStreak, setRunStreak] = useState(0);
  const [seconds, setSeconds] = useState(0);
  const [tokens, setTokens] = useState(() => initialTokens(exercise));
  const [controller, setController] = useState<DrillController | null>(null);
  const [showHint, setShowHint] = useState(false);

  const total = Math.max(1, queue.length);
  const card = exercise.flashcardId ? FLASHCARD_MAP[exercise.flashcardId] : undefined;
  const isNewCard = !!card && !unlockedCards.includes(card.id);
  const progress = Math.min(100, ((index + 1) / total) * 100);
  const accuracy = attempts > 0 ? Math.round((correctAttempts / attempts) * 100) : 100;

  useEffect(() => {
    dialogRef.current?.focus();
    const id = window.setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, []);

  const handleAttempt = (correct: boolean) => {
    setAttempts((a) => a + 1);
    if (correct) {
      setCorrectAttempts((c) => c + 1);
      setRunStreak((s) => s + 1);
      if (soundOn) playTone("ok");
    } else {
      setRunStreak(0);
      if (soundOn) playTone("err");
    }
    onAttempt(correct);
  };

  const handleSolved = useCallback(() => {
    if (completedRef.current) return;
    completedRef.current = true;
    setEarnedXp(awardXp);
    onComplete(exercise);
    setSolved(true);
    if (isNewCard) setRevealOpen(true);
  }, [exercise, isNewCard, onComplete, awardXp]);

  // A drill reports "solved" through its controller. The modal records the win once.
  useEffect(() => {
    if (controller?.solved) handleSolved();
  }, [controller?.solved, handleSolved]);

  const registerController = useCallback((next: DrillController | null) => {
    setController(next);
  }, []);

  const goNext = useCallback(() => {
    if (index + 1 < total) {
      onNavigate(index + 1);
    } else {
      setSummary(true);
    }
  }, [index, total, onNavigate]);

  const goPrev = useCallback(() => {
    if (index > 0) onNavigate(index - 1);
  }, [index, onNavigate]);

  const goSkip = useCallback(() => {
    if (index + 1 < total) onNavigate(index + 1);
    else setSummary(true);
  }, [index, total, onNavigate]);

  const startNextUnit = useCallback(() => {
    if (nextUnit && !nextUnit.locked) onStartNextUnit();
  }, [nextUnit, onStartNextUnit]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (suspended || revealOpen) return;
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        onClose();
        return;
      }
      if (isTypingTarget(e)) return;
      // Let focused chrome buttons (header/footer controls) keep native Enter/Space.
      const onChrome =
        e.target instanceof HTMLElement && !!e.target.closest("[data-lesson-chrome]");

      if (e.key === "Enter") {
        if (onChrome) return;
        e.preventDefault();
        e.stopPropagation();
        if (summary) {
          startNextUnit();
          return;
        }
        if (solved || controller?.solved) {
          goNext();
          return;
        }
        if (controller?.canCheck) controller.check();
        return;
      }
      if (e.key === " ") {
        if (onChrome || summary) return;
        if (solved || controller?.solved) {
          e.preventDefault();
          e.stopPropagation();
          goNext();
        }
        return;
      }
      if ((e.key === "f" || e.key === "F") && (solved || controller?.solved) && card) {
        e.preventDefault();
        e.stopPropagation();
        setRevealOpen(true);
      }
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [
    solved,
    summary,
    controller,
    revealOpen,
    suspended,
    card,
    onClose,
    goNext,
    startNextUnit,
  ]);

  const drillProps = {
    exercise,
    onAttempt: handleAttempt,
    onSolved: handleSolved,
    onTokens: setTokens,
    onController: registerController,
    strict,
  };

  const trackLabel =
    exercise.track === "coding"
      ? `coding literacy · ${exercise.lang === "javascript" ? "javascript / typescript" : exercise.lang === "cpp" ? "c++" : exercise.lang}`
      : "prompt engineering";
  const isBoss = exercise.mode === "boss";
  const doneInUnit = queue.filter((e) => completedIds.includes(e.id)).length;
  const lastDrill = index + 1 >= total;
  const wrongFeedback = controller && !controller.solved ? controller.wrongFeedback : undefined;
  const solvedFeedback = controller?.solved ? controller.solvedFeedback ?? exercise.explanation : "";

  return (
    <div className="fixed inset-0 z-50 flex items-stretch justify-center bg-black/60 backdrop-blur-sm sm:items-center sm:p-4">
      <motion.div
        ref={dialogRef}
        tabIndex={-1}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 6 }}
        transition={{ duration: 0.16 }}
        className="flex h-full w-full max-w-4xl flex-col overflow-hidden bg-canvas outline-none sm:h-auto sm:max-h-[92vh] sm:rounded-xl sm:border sm:border-line"
        role="dialog"
        aria-modal="true"
        aria-label={`Lesson: ${exercise.title}`}
      >
        {/* Header */}
        <div data-lesson-chrome className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 sm:flex-nowrap sm:px-8">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex shrink-0 items-center gap-2 font-mono text-xs lowercase text-muted transition-colors hover:text-fg"
            aria-label="Exit lesson"
          >
            <Kbd>esc</Kbd> exit
          </button>

          <div className="flex min-w-0 flex-1 flex-col items-center gap-0.5">
            <div className="truncate font-mono text-xs lowercase text-muted">
              {trackLabel} <span className="text-muted/50">/</span> tier{" "}
              {String(exercise.tier).padStart(2, "0")}
            </div>
            <div className="font-mono text-[11px] lowercase text-fg/80">
              {summary ? "unit summary" : `${index + 1} / ${total}`} drills in this unit
            </div>
          </div>

          <div className="flex shrink-0 flex-wrap items-center justify-end gap-1.5">
            <button
              type="button"
              onClick={goPrev}
              disabled={index === 0 || summary}
              className="grid h-8 w-8 place-items-center rounded-md border border-line text-muted transition-colors hover:border-accent/50 hover:text-fg disabled:cursor-not-allowed disabled:opacity-30"
              aria-label="Previous drill"
              title="Previous drill"
            >
              <ChevronLeft size={15} />
            </button>
            <button
              type="button"
              onClick={goSkip}
              disabled={summary}
              className="grid h-8 w-8 place-items-center rounded-md border border-line text-muted transition-colors hover:border-accent/50 hover:text-fg disabled:cursor-not-allowed disabled:opacity-30"
              aria-label="Skip drill"
              title="Skip drill"
            >
              <ChevronRight size={15} />
            </button>
            <button
              type="button"
              onClick={onToggleStrict}
              aria-pressed={strict}
              title="Hard mode: hide hints and line highlights for 2x xp"
              className={
                "inline-flex h-8 items-center gap-1.5 rounded-md border px-2.5 font-mono text-[11px] lowercase transition-colors duration-150 " +
                (strict
                  ? "border-accent/60 bg-accent/10 text-accent"
                  : "border-line text-muted hover:border-accent/50 hover:text-fg")
              }
            >
              <Zap size={12} />
              strict
            </button>
            <div
              className="ml-1 flex items-center gap-1 font-mono text-xs text-error"
              title={`${hearts} hearts left`}
            >
              <Heart size={12} fill="currentColor" /> {hearts}
            </div>
          </div>
        </div>

        {/* Sleek horizontal progress bar for the unit */}
        <div className="relative h-1.5 w-full bg-surface-2">
          <div
            className="h-full bg-accent transition-[width] duration-500 ease-out"
            style={{ width: `${summary ? 100 : progress}%` }}
          />
        </div>

        {/* Live telemetry */}
        <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-2.5 sm:px-8">
          <Telemetry accuracy={accuracy} time={seconds} tokens={tokens} streak={runStreak} />
          <div className="flex items-center gap-3 font-mono text-[10px] lowercase text-muted">
            {strict && <span className="text-accent">strict · 2x xp</span>}
            <span className="hidden items-center gap-1 sm:flex" title="Daily streak">
              <Flame size={11} className={streak > 0 ? "text-accent" : ""} /> {streak}d
            </span>
          </div>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 overflow-y-auto px-5 py-6 sm:px-8 sm:py-8">
          {summary ? (
            <div className="quiet-in mx-auto flex min-h-[360px] max-w-xl flex-col items-center justify-center py-4 text-center">
              <div className="mb-3 flex items-center gap-1.5 font-mono text-xs lowercase text-success">
                <CheckCircle2 size={15} /> unit complete
              </div>
              <h2 className="font-mono text-2xl lowercase leading-tight tracking-tight text-fg">
                tier {String(exercise.tier).padStart(2, "0")} summary.
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-muted">
                You cleared {doneInUnit} of {total} drills in this unit. Every concept you solved
                added a term to your jargon deck.
              </p>

              <div className="mt-5 flex flex-wrap items-center justify-center gap-2 font-mono text-[11px] lowercase">
                <span className="pill border border-accent/35 bg-accent/[0.06] text-accent">
                  {doneInUnit}/{total} drills done
                </span>
                <span className="pill border border-line text-muted">{trackLabel}</span>
                <span className="pill border border-line text-muted">
                  {strict ? "strict mode · 2x xp" : "normal xp"}
                </span>
              </div>

              {nextUnit ? (
                <div className="mt-6 w-full rounded-xl border border-line bg-surface p-5 text-left">
                  <p className="font-mono text-[11px] lowercase text-muted">up next</p>
                  <p className="mt-1 text-sm font-medium text-fg">
                    tier {String(nextUnit.tier).padStart(2, "0")} · {nextUnit.title}
                  </p>
                  {nextUnit.locked ? (
                    <p className="mt-1 text-xs leading-relaxed text-muted">
                      Clear 60% of this tier to unlock the next unit. Keep going on the ladder to
                      open it.
                    </p>
                  ) : (
                    <p className="mt-1 text-xs leading-relaxed text-muted">
                      Start the next unit right here — the modal stays open.
                    </p>
                  )}
                </div>
              ) : (
                <p className="mt-6 text-sm leading-relaxed text-muted">
                  That was the last unit in this track. Go back to the ladder to review, or open
                  your flashcard deck.
                </p>
              )}
            </div>
          ) : (
            <div key={exercise.id} className="quiet-in space-y-5">
              <div>
                <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] lowercase text-muted">
                  <span className={exercise.track === "coding" ? "text-code" : "text-accent"}>
                    {trackLabel}
                  </span>
                  <span className="text-muted/50">/</span>
                  <span>tier {String(exercise.tier).padStart(2, "0")}</span>
                  <span className="text-muted/50">/</span>
                  <span>{exercise.kind.replace(/_/g, " ")}</span>
                  {isBoss && (
                    <span className="pill border border-accent/40 bg-accent/[0.05] text-accent">
                      {exercise.capstone ? "capstone" : "boss"}
                    </span>
                  )}
                  {exercise.capstone && (
                    <span className="pill border border-code/40 bg-code/[0.05] text-code">
                      {exercise.auditLens?.toLowerCase() ?? "cross-boundary"}
                    </span>
                  )}
                </div>
                <h2 className="mt-2.5 font-mono text-xl lowercase leading-snug tracking-tight text-fg sm:text-2xl">
                  {exercise.title}
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-muted sm:text-[15px]">
                  {exercise.prompt}
                </p>
                {exercise.capstone && exercise.auditLens && (
                  <p className="mt-2 font-mono text-[11px] lowercase text-muted">
                    primary audit lens:{" "}
                    <span className="text-code">{exercise.auditLens.toLowerCase()}</span> — trace the upstream
                    payload through the active language before you judge the fix.
                  </p>
                )}
              </div>

              {exercise.docs && <MiniDocs docs={exercise.docs} />}

              {exercise.kind === "predict" && <PredictDrill {...drillProps} />}
              {exercise.kind === "predict_output" && <PredictOutputDrill {...drillProps} />}
              {exercise.kind === "fill" && <FillDrill {...drillProps} />}
              {exercise.kind === "bug" && <BugDrill {...drillProps} />}
              {exercise.kind === "line_and_label" && <BugDrill {...drillProps} />}
              {exercise.kind === "multi_file_bug" && <MultiFileDrill {...drillProps} />}
              {exercise.kind === "spec" && <SpecDrill {...drillProps} />}
              {exercise.kind === "prompt_golf" && <SpecDrill {...drillProps} />}
              {exercise.kind === "rosetta" && <RosettaDrill {...drillProps} />}
            </div>
          )}
        </div>

        {/* Persistent bottom action bar */}
        <div data-lesson-chrome className="border-t border-line bg-surface px-5 py-4 sm:px-8">
          {summary ? (
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <button type="button" onClick={onClose} className="btn-quiet order-2 sm:order-1">
                <ArrowLeft size={14} /> back to ladder
                <Kbd>esc</Kbd>
              </button>
              {nextUnit ? (
                <button
                  type="button"
                  onClick={startNextUnit}
                  disabled={nextUnit.locked}
                  className="btn-primary order-1 sm:order-2"
                >
                  start next unit <ArrowRight size={14} />
                  <Kbd className="border-[#171717]/25 bg-transparent text-[#171717]/70">enter</Kbd>
                </button>
              ) : (
                <button type="button" onClick={onClose} className="btn-primary order-1 sm:order-2">
                  back to ladder
                  <Kbd className="border-[#171717]/25 bg-transparent text-[#171717]/70">enter</Kbd>
                </button>
              )}
            </div>
          ) : solved || controller?.solved ? (
            <div className="space-y-3">
              <div className="quiet-in flex items-start gap-2.5 rounded-lg border border-success/40 bg-success/[0.07] px-4 py-3">
                <CheckCircle2 size={16} className="mt-1 shrink-0 text-success" />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 font-mono text-xs lowercase">
                    <span className="text-success">correct.</span>
                    <span className="pill border border-accent/35 bg-accent/[0.06] text-accent">
                      +{earnedXp ?? awardXp} xp
                    </span>
                    {(earnedXp ?? awardXp) === 0 && (
                      <span className="pill border border-line text-muted">practice · xp cap</span>
                    )}
                    {card && (
                      <span className="inline-flex items-center gap-1 text-muted">
                        <Sparkles size={11} className="text-accent" /> {card.term.toLowerCase()}
                      </span>
                    )}
                  </div>
                  <p className="mt-1.5 text-sm leading-relaxed text-fg/90">
                    {solvedFeedback || exercise.explanation}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-3">
                  {card && (
                    <button
                      type="button"
                      onClick={() => setRevealOpen(true)}
                      className="inline-flex items-center gap-1.5 rounded-md px-1.5 py-1.5 font-mono text-xs lowercase text-muted transition-colors hover:text-accent"
                    >
                      review card <Kbd>f</Kbd>
                    </button>
                  )}
                  {!strict && (
                    <button
                      type="button"
                      onClick={() => setShowHint((v) => !v)}
                      className="inline-flex items-center gap-1.5 rounded-md px-1.5 py-1.5 font-mono text-xs lowercase text-muted transition-colors hover:text-accent"
                    >
                      <Lightbulb size={13} /> {showHint ? "hide hint" : "hint"}
                    </button>
                  )}
                </div>
                <button type="button" onClick={goNext} className="btn-primary min-w-[11rem]">
                  {lastDrill ? "finish unit" : "next drill"} <ArrowRight size={14} />
                  <span className="flex items-center gap-1">
                    <Kbd className="border-[#171717]/25 bg-transparent text-[#171717]/70">
                      enter
                    </Kbd>
                    <Kbd className="border-[#171717]/25 bg-transparent text-[#171717]/70">
                      space
                    </Kbd>
                  </span>
                </button>
              </div>
              {showHint && !strict && (
                <p className="text-sm leading-relaxed text-muted">{exercise.hint}</p>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              {wrongFeedback && (
                <div
                  className="quiet-in rounded-lg border border-error/40 bg-error/[0.07] px-4 py-3"
                  aria-live="polite"
                >
                  <div className="flex items-start gap-2.5">
                    <span className="mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded-full bg-error/20 font-mono text-[9px] text-error">
                      ✕
                    </span>
                    <div className="min-w-0">
                      <p className="font-mono text-xs lowercase tracking-tight text-error">
                        counter-example.
                      </p>
                      <p className="mt-1 text-sm leading-relaxed text-fg/90">{wrongFeedback}</p>
                    </div>
                  </div>
                </div>
              )}
              <div className="flex flex-wrap items-center justify-between gap-3">
                {!strict ? (
                  <button
                    type="button"
                    onClick={() => setShowHint((v) => !v)}
                    className="inline-flex items-center gap-1.5 rounded-md px-1.5 py-1.5 font-mono text-xs lowercase text-muted transition-colors hover:text-accent"
                  >
                    <Lightbulb size={13} /> {showHint ? "hide hint" : "hint"}
                  </button>
                ) : (
                  <span className="font-mono text-[11px] lowercase text-accent">
                    strict mode · hints hidden · 2x xp
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => controller?.check()}
                  disabled={!controller?.canCheck}
                  className="btn-primary min-w-[11rem]"
                >
                  {controller?.checkLabel ?? "check answer"}
                  <Kbd className="border-[#171717]/25 bg-transparent text-[#171717]/70">enter</Kbd>
                </button>
              </div>
              {showHint && !strict && (
                <p className="quiet-in text-sm leading-relaxed text-muted">{exercise.hint}</p>
              )}
            </div>
          )}
        </div>
      </motion.div>

      {revealOpen && card && (
        <FlashcardReveal card={card} onDone={() => setRevealOpen(false)} />
      )}
    </div>
  );
}
