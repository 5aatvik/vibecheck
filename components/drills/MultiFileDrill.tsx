"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowRight, FileCode2 } from "lucide-react";
import type { DrillController, DrillProps } from "./shared";
import { CheckBar, isTypingTarget, Kbd, type DrillStatus } from "./shared";
import { CodeBlock } from "@/components/CodeBlock";
import { counterExample, gradeExercise } from "@/lib/evaluator";
import { cn } from "@/lib/utils";

/**
 * Multi-file flow audit: 2-3 short connected snippets in tabs. The bug is a
 * mismatch across files, so the learner names the cause and then the clean fix.
 */
export function MultiFileDrill({
  exercise,
  onAttempt,
  onSolved,
  onController,
  strict,
}: DrillProps) {
  const files = exercise.files ?? [];
  const [tab, setTab] = useState(0);
  const [stage, setStage] = useState<"cause" | "fix">("cause");
  const [cause, setCause] = useState<string | null>(null);
  const [fix, setFix] = useState<string | null>(null);
  const [status, setStatus] = useState<DrillStatus>("idle");
  const [detail, setDetail] = useState("");
  const checkingRef = useRef(false);
  const checkRef = useRef<() => void>(() => undefined);

  const advance = () => {
    setStatus("idle");
    setDetail("");
  };

  const check = async () => {
    if (checkingRef.current || status === "correct") return;
    if (stage === "cause") {
      if (!cause) return;
      if (cause === exercise.causeAnswer) {
        setStage("fix");
        advance();
      } else {
        setStatus("wrong");
        setDetail(counterExample(exercise, cause, "cause"));
        onAttempt(false);
      }
      return;
    }
    if (!fix) return;
    checkingRef.current = true;
    const result = await gradeExercise(exercise, { cause: cause ?? "", fix: fix ?? "" });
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

  const canCheck = stage === "cause" ? !!cause : !!fix;
  const checkLabel = stage === "cause" ? "check cause" : "check fix";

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

  const chooseCause = (id: string) => {
    if (stage !== "cause" || status === "correct") return;
    setCause(id);
    if (status === "wrong") advance();
  };
  const chooseFix = (id: string) => {
    if (stage !== "fix" || status === "correct") return;
    setFix(id);
    if (status === "wrong") advance();
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || isTypingTarget(e) || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === "Tab" && files.length > 1) {
        e.preventDefault();
        e.stopPropagation();
        setTab((t) => (t + (e.shiftKey ? -1 : 1) + files.length) % files.length);
        return;
      }
      const n = Number(e.key);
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
      if (e.key === "Enter" && !onController) {
        e.preventDefault();
        e.stopPropagation();
        if (status === "correct") onSolved();
        else if (status === "idle" && canCheck && !checkingRef.current) void check();
      }
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage, cause, fix, status, tab, files.length, exercise, onSolved, onController]);

  const active = files[Math.min(tab, Math.max(0, files.length - 1))];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 font-mono text-[11px] lowercase text-muted">
          <FileCode2 size={13} className="text-code" />
          {stage === "cause" ? "step 1 of 2 · find the cross-file mismatch" : "step 2 of 2 · pick the clean fix"}
        </div>
        <span className="flex items-center gap-1.5 font-mono text-[10px] lowercase text-muted">
          <Kbd>tab</Kbd> switch file
        </span>
      </div>

      {files.length > 0 && (
        <div className="overflow-hidden rounded-xl border border-line bg-surface">
          <div className="flex items-center gap-1 border-b border-line px-2.5 py-2">
            {files.map((file, i) => (
              <button
                key={file.name}
                type="button"
                onClick={() => setTab(i)}
                className={cn(
                  "rounded-md border px-3 py-1.5 font-mono text-xs transition-colors duration-150",
                  tab === i
                    ? "border-code/60 bg-code/10 text-code"
                    : "border-transparent text-muted hover:bg-surface-2 hover:text-fg",
                )}
                aria-pressed={tab === i}
              >
                {file.name}
              </button>
            ))}
          </div>
          {active && (
            <div key={active.name} className="quiet-in p-3">
              <CodeBlock
                code={active.code}
                lang={active.lang}
                title={active.name}
                highlightLine={undefined}
              />
            </div>
          )}
        </div>
      )}

      <div className="space-y-2.5">
        <p className="text-sm font-medium text-fg">
          {stage === "cause" ? "What is the root cause?" : "Pick the clean fix that aligns every file."}
        </p>
        <div className="grid gap-2.5">
          {(stage === "cause" ? exercise.causes ?? [] : exercise.fixes ?? []).map((option, i) => {
            const picked = stage === "cause" ? cause === option.id : fix === option.id;
            const done = status === "correct";
            const locked = (stage === "fix" && status === "correct") || done;
            return (
              <button
                key={option.id}
                type="button"
                disabled={locked}
                onClick={() => (stage === "cause" ? chooseCause(option.id) : chooseFix(option.id))}
                className={cn(
                  "flex items-start gap-3 rounded-lg border px-4 py-3 text-left text-sm leading-snug transition-all duration-150",
                  "border-line bg-surface text-fg/85",
                  !locked && "hover:border-accent/45 hover:text-fg",
                  picked && "border-accent/65 bg-accent/[0.07] text-fg",
                  stage === "fix" && cause && !picked && !done && "opacity-90",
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

      {!strict && exercise.hint && (
        <p className="font-mono text-[10px] lowercase text-muted">
          <Kbd>1–4</Kbd> pick · <Kbd>tab</Kbd> switch file
        </p>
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
