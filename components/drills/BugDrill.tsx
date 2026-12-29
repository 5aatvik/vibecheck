"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowRight, Bug, Check, Wrench } from "lucide-react";
import type { DrillController, DrillProps } from "./shared";
import { CheckBar, isTypingTarget, Kbd, type DrillStatus } from "./shared";
import { CodeBlock } from "@/components/CodeBlock";
import { counterExample, gradeExercise } from "@/lib/evaluator";
import { cn } from "@/lib/utils";

type Stage = "line" | "cause" | "fix";

export function BugDrill({
  exercise,
  onAttempt,
  onSolved,
  onController,
  strict,
  practice,
}: DrillProps) {
  const isLineAndLabel = exercise.kind === "line_and_label";
  const [stage, setStage] = useState<Stage>("line");
  const [selectedLine, setSelectedLine] = useState<number | null>(null);
  const [cause, setCause] = useState<string | null>(null);
  const [fix, setFix] = useState<string | null>(null);
  const [status, setStatus] = useState<DrillStatus>("idle");
  const [detail, setDetail] = useState("");
  const [wrongLine, setWrongLine] = useState<number | undefined>(undefined);
  const checkingRef = useRef(false);
  const checkRef = useRef<() => void>(() => undefined);
  const lines = (exercise.code ?? "").split("\n");

  const stageLabel: Record<Stage, string> = {
    line: "step 1 of 3 · pick the broken line",
    cause: isLineAndLabel ? "step 2 of 2 · pick the root cause" : "step 2 of 3 · what went wrong?",
    fix: "step 3 of 3 · pick the clean fix",
  };

  const advance = () => {
    setStatus("idle");
    setDetail("");
  };

  const check = async () => {
    if (checkingRef.current || status === "correct") return;

    if (stage === "line") {
      if (selectedLine === null) return;
      if (selectedLine === exercise.bugLine) {
        setStage("cause");
        setWrongLine(undefined);
        advance();
      } else {
        setWrongLine(selectedLine);
        setStatus("wrong");
        setDetail(
          `Line ${selectedLine + 1} runs fine on the sample in this lesson. The real failure comes from another line — re-read the expected result and trace it.`,
        );
        onAttempt(false);
      }
      return;
    }

    if (stage === "cause") {
      if (!cause) return;
      if (cause === exercise.causeAnswer) {
        if (isLineAndLabel) {
          setStatus("correct");
          setDetail(exercise.explanation);
          onAttempt(true);
        } else {
          setStage("fix");
          advance();
        }
      } else {
        setStatus("wrong");
        setDetail(counterExample(exercise, cause, "cause"));
        onAttempt(false);
      }
      return;
    }

    if (!fix) return;
    checkingRef.current = true;
    const result = await gradeExercise(exercise, {
      cause: cause ?? "",
      fix: fix ?? "",
    });
    checkingRef.current = false;
    setStatus(result.correct ? "correct" : "wrong");
    setDetail(
      result.correct
        ? exercise.explanation
        : counterExample(exercise, fix, "fix") || result.detail || exercise.explanation,
    );
    onAttempt(result.correct);
  };
  checkRef.current = () => void check();

  const moveLine = (delta: number) => {
    if (!lines.length) return;
    setSelectedLine((prev) => {
      if (prev === null) return delta > 0 ? 0 : lines.length - 1;
      return Math.min(lines.length - 1, Math.max(0, prev + delta));
    });
    if (status === "wrong") advance();
    setWrongLine(undefined);
  };

  const chooseCause = (id: string) => {
    if (stage !== "cause") return;
    setCause(id);
    if (status === "wrong") advance();
  };

  const chooseFix = (id: string) => {
    if (stage !== "fix" || status === "correct") return;
    setFix(id);
    if (status === "wrong") advance();
  };

  const canCheck =
    (stage === "line" && selectedLine !== null) ||
    (stage === "cause" && !!cause) ||
    (stage === "fix" && !!fix);

  const checkLabel =
    stage === "line" ? "check line" : stage === "cause" ? "check cause" : "check fix";

  useEffect(() => {
    if (!onController) return;
    const controller: DrillController = {
      canCheck: canCheck && status !== "correct",
      check: () => checkRef.current(),
      checkLabel,
      wrongFeedback: status === "wrong" ? detail : undefined,
      solved: status === "correct",
      solvedFeedback: status === "correct" ? exercise.explanation : undefined,
    };
    onController(controller);
  }, [canCheck, checkLabel, status, detail, exercise, onController]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || isTypingTarget(e) || e.metaKey || e.ctrlKey || e.altKey) return;
      const key = e.key;

      if (stage === "line") {
        if (key === "j" || key === "J" || key === "ArrowDown") {
          e.preventDefault();
          e.stopPropagation();
          moveLine(1);
          return;
        }
        if (key === "k" || key === "K" || key === "ArrowUp") {
          e.preventDefault();
          e.stopPropagation();
          moveLine(-1);
          return;
        }
        if (key === "Enter" && !onController) {
          e.preventDefault();
          e.stopPropagation();
          if (selectedLine !== null) void check();
        }
        return;
      }

      const n = Number(key);
      const options = stage === "cause" ? exercise.causes : exercise.fixes;
      if (Number.isInteger(n) && n >= 1 && n <= (options?.length ?? 0)) {
        e.preventDefault();
        e.stopPropagation();
        const option = options?.[n - 1];
        if (!option) return;
        if (stage === "cause") chooseCause(option.id);
        else chooseFix(option.id);
        return;
      }

      if (key === "Enter" && !onController) {
        e.preventDefault();
        e.stopPropagation();
        if (status === "correct") {
          onSolved();
          return;
        }
        if (status === "idle" && !checkingRef.current) {
          if ((stage === "cause" && cause) || (stage === "fix" && fix)) void check();
        }
      }
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage, selectedLine, cause, fix, status, exercise, onSolved, onController]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 font-mono text-[11px] lowercase text-muted">
          <Bug size={13} className="text-error" />
          {stageLabel[stage]}
        </div>
        {stage === "line" && (
          <div className="flex items-center gap-2 font-mono text-[10px] lowercase text-muted">
            <span>
              <Kbd>j</Kbd> <Kbd>k</Kbd> move
            </span>
            <span>
              <Kbd>enter</Kbd> check
            </span>
          </div>
        )}
      </div>

      <CodeBlock
        code={exercise.code ?? ""}
        lang={exercise.lang ?? "plain"}
        title={exercise.concept}
        onLineClick={
          stage === "line"
            ? (i) => {
                setSelectedLine(i);
                if (status === "wrong") advance();
                setWrongLine(undefined);
              }
            : undefined
        }
        selectedLine={stage === "line" ? selectedLine ?? undefined : undefined}
        highlightLine={
          stage !== "line" && !strict
            ? exercise.bugLine
            : status === "correct" && !strict
              ? exercise.bugLine
              : undefined
        }
        wrongLine={stage === "line" ? wrongLine : undefined}
      />

      {stage === "line" && (
        <p className="text-sm leading-relaxed text-muted">
          Click a line, or move with <Kbd>j</Kbd> <Kbd>k</Kbd> and press <Kbd>enter</Kbd>.{" "}
          {practice
            ? "Wrong checks lower accuracy but never end the run."
            : "One heart is lost for each wrong check."}
        </p>
      )}

      {stage !== "line" && (
        <div className="space-y-2.5">
          <p className="text-sm font-medium text-fg">What went wrong?</p>
          <div className="grid gap-2.5">
            {(exercise.causes ?? []).map((option, i) => {
              const picked = cause === option.id;
              const locked = stage !== "cause" || status === "correct";
              return (
                <button
                  key={option.id}
                  type="button"
                  disabled={locked}
                  onClick={() => chooseCause(option.id)}
                  className={cn(
                    "flex items-center gap-3 rounded-lg border px-4 py-3 text-left text-sm leading-snug transition-all duration-150",
                    "border-line bg-surface text-fg/85",
                    !locked && "hover:border-accent/45 hover:text-fg",
                    picked && "border-accent/65 bg-accent/[0.07] text-fg",
                    stage === "fix" && !picked && "opacity-40",
                    stage === "fix" && picked && "border-success/50 bg-success/[0.06] opacity-100",
                    status === "correct" && picked && "border-success/60 bg-success/[0.08]",
                  )}
                >
                  <span
                    className={cn(
                      "grid h-6 w-6 shrink-0 place-items-center rounded border font-mono text-[10px]",
                      picked ? "border-accent/60 text-accent" : "border-line text-muted",
                      (stage === "fix" && picked) || (status === "correct" && picked)
                        ? "border-success/60 text-success"
                        : "",
                    )}
                  >
                    {((stage === "fix" && picked) || (status === "correct" && picked)) ? (
                      <Check size={12} />
                    ) : (
                      i + 1
                    )}
                  </span>
                  {option.label}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {stage === "fix" && (
        <div className="quiet-in space-y-2.5">
          <p className="flex items-center gap-1.5 text-sm font-medium text-fg">
            <Wrench size={13} className="text-muted" /> Pick the clean fix
          </p>
          <div className="grid gap-2.5">
            {(exercise.fixes ?? []).map((option, i) => {
              const picked = fix === option.id;
              const done = status === "correct";
              return (
                <button
                  key={option.id}
                  type="button"
                  disabled={done}
                  onClick={() => chooseFix(option.id)}
                  className={cn(
                    "flex items-start gap-2.5 rounded-lg border px-4 py-3 text-left text-sm leading-snug transition-all duration-150",
                    "border-line bg-surface text-fg/85",
                    !done && "hover:border-accent/45 hover:text-fg",
                    picked && "border-accent/65 bg-accent/[0.07] text-fg",
                    done && picked && "border-success/60 bg-success/[0.08]",
                  )}
                >
                  <span className="mt-px flex shrink-0 items-center gap-1.5 font-mono text-[10px] text-muted">
                    <span>{i + 1}</span>
                    <ArrowRight size={12} />
                  </span>
                  {option.label}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {!onController && (
        <CheckBar
          status={status}
          feedback={detail}
          canCheck={canCheck && status !== "correct"}
          onCheck={check}
          onContinue={onSolved}
          hint={exercise.hint}
          strict={strict}
          checkLabel={checkLabel}
          continueLabel="continue"
        />
      )}
    </div>
  );
}
