"use client";

import { useEffect, useRef, useState } from "react";
import { Play, RotateCcw, Timer, Zap } from "lucide-react";
import type { Exercise, Track } from "@/lib/types";
import { CodeBlock, DatasetTable } from "@/components/CodeBlock";
import { isTypingTarget, Kbd, Telemetry } from "@/components/drills/shared";
import { estimateTokens } from "@/lib/evaluator";
import { cn, shuffle } from "@/lib/utils";

const DURATION = 60;

type Phase = "intro" | "playing" | "result";

export function SpeedSprint({
  track,
  tierId,
  pool,
  onAwardXp,
  bonusCapRemaining = 0,
  onExit,
}: {
  track: Track;
  tierId: number;
  pool: Exercise[];
  onAwardXp: (amount: number) => number;
  /** Bonus XP still available today, from the central economy cap. */
  bonusCapRemaining?: number;
  onExit: () => void;
}) {
  const [phase, setPhase] = useState<Phase>("intro");
  const [queue, setQueue] = useState<Exercise[]>([]);
  const [index, setIndex] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(DURATION);
  const [answers, setAnswers] = useState<boolean[]>([]);
  const [picked, setPicked] = useState<string | null>(null);
  const advanceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const capAtStartRef = useRef(0);
  const earnedXpRef = useRef(0);
  const [earnedXp, setEarnedXp] = useState(0);

  const question = queue.length ? queue[index % queue.length] : undefined;
  const options = question?.options ?? [];
  const correctCount = answers.filter(Boolean).length;

  useEffect(() => {
    return () => {
      if (advanceRef.current) clearTimeout(advanceRef.current);
    };
  }, []);

  useEffect(() => {
    if (phase !== "playing") {
      if (advanceRef.current) {
        clearTimeout(advanceRef.current);
        advanceRef.current = null;
      }
      return;
    }
    if (secondsLeft <= 0) {
      setPhase("result");
      setPicked(null);
      return;
    }
    const t = setTimeout(() => setSecondsLeft((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [phase, secondsLeft]);

  const start = () => {
    if (!pool.length) return;
    if (advanceRef.current) clearTimeout(advanceRef.current);
    setQueue(shuffle(pool, Date.now()));
    setIndex(0);
    setSecondsLeft(DURATION);
    setAnswers([]);
    setPicked(null);
    capAtStartRef.current = Math.max(0, bonusCapRemaining);
    earnedXpRef.current = 0;
    setEarnedXp(0);
    setPhase("playing");
  };

  const pick = (optionId: string) => {
    if (phase !== "playing" || picked || !question) return;
    const correct = optionId === question.answer;
    setPicked(optionId);
    setAnswers((a) => [...a, correct]);
    if (correct && earnedXpRef.current < capAtStartRef.current) {
      const request = Math.min(2, capAtStartRef.current - earnedXpRef.current);
      const granted = onAwardXp(request);
      const actual = Math.max(0, Math.min(request, granted));
      if (actual > 0) {
        earnedXpRef.current += actual;
        setEarnedXp(earnedXpRef.current);
      }
    }
    if (advanceRef.current) clearTimeout(advanceRef.current);
    advanceRef.current = setTimeout(
      () => {
        setPicked(null);
        setIndex((i) => i + 1);
      },
      correct ? 360 : 850,
    );
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || isTypingTarget(e) || e.metaKey || e.ctrlKey || e.altKey) return;

      if (phase === "intro" || phase === "result") {
        if (e.key === "Enter" && pool.length > 0) {
          e.preventDefault();
          e.stopPropagation();
          start();
        } else if (e.key === "Escape") {
          e.preventDefault();
          e.stopPropagation();
          onExit();
        }
        return;
      }
      if (phase !== "playing" || !question) return;

      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        onExit();
        return;
      }

      const n = Number(e.key);
      if (Number.isInteger(n) && n >= 1 && n <= options.length) {
        e.preventDefault();
        e.stopPropagation();
        const option = options[n - 1];
        if (option) pick(option.id);
      }
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, question, picked, pool, onExit]);

  if (!pool.length) {
    return (
      <div className="px-4 py-10 text-center">
        <p className="font-mono text-xs lowercase text-muted">
          no quick-fire questions for this tier yet.
        </p>
        <button type="button" onClick={onExit} className="btn-quiet mt-4 px-3 py-1.5 text-xs">
          back to drills
        </button>
      </div>
    );
  }

  if (phase === "intro") {
    return (
      <div className="quiet-in space-y-4 p-4 sm:p-5">
        <div>
          <p className="font-mono text-[10px] lowercase text-muted">
            <span className="text-accent">/</span> speed run · 60 seconds
          </p>
          <h3 className="mt-1.5 font-mono text-lg lowercase tracking-tight text-fg">
            quick-fire drill.
          </h3>
          <p className="mt-1 max-w-lg text-sm leading-relaxed text-muted">
            Read the snippet, predict the output, press a number. +2 xp for every correct answer,
            up to the daily bonus cap. Wrong answers never end the run.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1 font-mono text-[11px] lowercase text-muted">
          <span>
            tier <span className="text-fg">{String(tierId).padStart(2, "0")}</span>
          </span>
          <span>
            track <span className="text-fg">{track === "coding" ? "coding literacy" : "prompt engineering"}</span>
          </span>
          <span>
            pool <span className="text-fg">{pool.length}</span> questions
          </span>
          <span>
            bonus xp left today <span className="text-fg">{bonusCapRemaining}</span>
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button type="button" onClick={start} className="btn-primary">
            <Play size={13} fill="currentColor" /> start sprint
          </button>
          <button type="button" onClick={onExit} className="btn-quiet px-3 py-1.5 text-xs">
            back to drills
          </button>
          <span className="font-mono text-[10px] lowercase text-muted">
            <Kbd>1–4</Kbd> answer · <Kbd>esc</Kbd> exit
          </span>
        </div>
      </div>
    );
  }

  if (phase === "playing" && question) {
    const accuracy = answers.length
      ? Math.round((answers.filter(Boolean).length / answers.length) * 100)
      : 100;
    let runStreak = 0;
    for (let i = answers.length - 1; i >= 0; i -= 1) {
      if (answers[i]) runStreak += 1;
      else break;
    }
    const tokens = estimateTokens(
      [question.title, question.prompt, question.code ?? "", ...options.map((o) => o.label)].join(
        "\n",
      ),
    );

    return (
      <div className="quiet-in">
        <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-2.5">
          <div className="flex items-center gap-1.5 font-mono text-[11px] lowercase text-muted">
            <Timer size={13} className={secondsLeft <= 10 ? "text-error" : "text-accent"} />
            time left{" "}
            <span className={cn(secondsLeft <= 10 ? "text-error" : "text-fg")}>{secondsLeft}s</span>
          </div>
          <div className="h-1 flex-1 overflow-hidden rounded-full bg-surface-2">
            <div
              className={cn(
                "h-full rounded-full transition-[width] duration-1000",
                secondsLeft <= 10 ? "bg-error" : "bg-accent",
              )}
              style={{ width: `${(secondsLeft / DURATION) * 100}%` }}
            />
          </div>
          <div className="font-mono text-[11px] lowercase text-muted">
            correct <span className="text-success">{correctCount}</span>
          </div>
        </div>
        <div className="border-b border-line px-4 py-2">
          <Telemetry accuracy={accuracy} time={DURATION - secondsLeft} tokens={tokens} streak={runStreak} />
        </div>

        <div className="space-y-3 p-4 sm:p-5">
          <div className="font-mono text-[10px] lowercase text-muted">
            <span className="text-accent">{track === "coding" ? "coding literacy" : "prompt engineering"}</span>{" "}
            / tier {String(tierId).padStart(2, "0")} / predict
          </div>
          <p className="font-mono text-base lowercase leading-snug tracking-tight text-fg">
            {question.title}
          </p>
          <p className="text-sm leading-relaxed text-muted">{question.prompt}</p>

          {question.table && (
            <DatasetTable columns={question.table.columns} rows={question.table.rows} />
          )}
          {question.code && (
            <CodeBlock code={question.code} lang={question.lang ?? "plain"} title={question.concept} />
          )}

          <div className="grid gap-2 sm:grid-cols-2">
            {options.map((option, i) => {
              const isPicked = picked === option.id;
              const showRight = !!picked && option.id === question.answer;
              const showWrong = isPicked && option.id !== question.answer;
              return (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => pick(option.id)}
                  disabled={!!picked}
                  className={cn(
                    "flex items-center gap-2.5 rounded-md border px-3 py-2.5 text-left text-[13.5px] leading-snug transition-colors",
                    "border-line bg-surface text-fg/85 hover:border-accent/45 hover:text-fg disabled:opacity-70",
                    showRight && "border-success/60 bg-success/[0.08] text-fg opacity-100",
                    showWrong && "border-error/60 bg-error/[0.08] text-fg opacity-100",
                  )}
                >
                  <span
                    className={cn(
                      "grid h-6 w-6 shrink-0 place-items-center rounded border font-mono text-[10px]",
                      showRight
                        ? "border-success/60 text-success"
                        : showWrong
                          ? "border-error/60 text-error"
                          : "border-line text-muted",
                    )}
                  >
                    {i + 1}
                  </span>
                  {option.label}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2 font-mono text-[10px] lowercase text-muted">
            <Kbd>1–4</Kbd> answer <span>·</span> <Kbd>esc</Kbd> exit
          </div>
        </div>
      </div>
    );
  }

  const accuracy = answers.length
    ? Math.round((correctCount / answers.length) * 100)
    : 100;

  return (
    <div className="quiet-in space-y-4 p-5 text-center sm:p-6">
      <p className="font-mono text-[10px] lowercase text-accent">/ buzzer</p>
      <h3 className="font-mono text-2xl lowercase tracking-tight text-fg">time.</h3>
      <p className="text-sm text-muted">
        {correctCount} correct out of {answers.length} in 60 seconds.
      </p>
      <div className="flex flex-wrap items-center justify-center gap-2 font-mono text-[11px] lowercase">
        <span className="pill border border-accent/35 bg-accent/[0.06] text-accent">
          <Zap size={11} /> +{earnedXp} xp
        </span>
        <span className="pill border border-line text-muted">accuracy {accuracy}%</span>
        <span className="pill border border-line text-muted">answered {answers.length}</span>
      </div>
      <div className="flex flex-col justify-center gap-2 pt-2 sm:flex-row">
        <button type="button" onClick={start} className="btn-primary">
          <RotateCcw size={13} /> run again
        </button>
        <button type="button" onClick={onExit} className="btn-quiet">
          back to drills
        </button>
      </div>
      <p className="font-mono text-[10px] lowercase text-muted">
        <Kbd>enter</Kbd> run again · <Kbd>esc</Kbd> back to drills
      </p>
    </div>
  );
}
