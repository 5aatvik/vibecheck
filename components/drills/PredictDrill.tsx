"use client";

import { useEffect, useRef, useState } from "react";
import { Check, HelpCircle } from "lucide-react";
import type { DrillController, DrillProps } from "./shared";
import { CheckBar, isTypingTarget, type DrillStatus } from "./shared";
import { CodeBlock, DatasetTable } from "@/components/CodeBlock";
import { gradeExercise } from "@/lib/evaluator";
import { cn } from "@/lib/utils";

export function PredictDrill({ exercise, onAttempt, onSolved, onController, strict }: DrillProps) {
  const [choice, setChoice] = useState<string | null>(null);
  const [status, setStatus] = useState<DrillStatus>("idle");
  const [detail, setDetail] = useState<string>("");
  const [busy, setBusy] = useState(false);
  const checkingRef = useRef(false);
  const checkRef = useRef<() => void>(() => undefined);
  const options = exercise.options ?? [];

  const pick = (id: string) => {
    if (status === "correct") return;
    setChoice(id);
    if (status === "wrong") {
      setStatus("idle");
      setDetail("");
    }
  };

  const check = async () => {
    if (!choice || checkingRef.current || status === "correct") return;
    checkingRef.current = true;
    setBusy(true);
    const result = await gradeExercise(exercise, { choiceId: choice });
    checkingRef.current = false;
    setBusy(false);
    setStatus(result.correct ? "correct" : "wrong");
    setDetail(result.detail ?? result.message);
    onAttempt(result.correct);
  };
  checkRef.current = () => void check();

  useEffect(() => {
    if (!onController) return;
    const controller: DrillController = {
      canCheck: !!choice && !busy && status !== "correct",
      check: () => checkRef.current(),
      checkLabel: "check answer",
      wrongFeedback: status === "wrong" ? detail : undefined,
      solved: status === "correct",
      solvedFeedback: status === "correct" ? exercise.explanation : undefined,
    };
    onController(controller);
  }, [choice, busy, status, detail, exercise, onController]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || isTypingTarget(e) || e.metaKey || e.ctrlKey || e.altKey) return;

      const n = Number(e.key);
      if (Number.isInteger(n) && n >= 1 && n <= options.length) {
        e.preventDefault();
        e.stopPropagation();
        const option = options[n - 1];
        if (option) pick(option.id);
        return;
      }

      if (e.key === "Enter" && !onController) {
        e.preventDefault();
        e.stopPropagation();
        if (status === "correct") {
          onSolved();
          return;
        }
        if (status === "idle" && choice && !busy) void check();
      }
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [choice, status, busy, exercise, onSolved, onController]);

  return (
    <div className="space-y-4">
      {exercise.table && <DatasetTable columns={exercise.table.columns} rows={exercise.table.rows} />}

      {exercise.code && (
        <CodeBlock
          code={exercise.code}
          lang={exercise.lang ?? "plain"}
          title={exercise.concept}
          highlightLine={strict ? undefined : undefined}
        />
      )}

      <div className="grid gap-2.5 sm:grid-cols-2">
        {options.map((option, i) => {
          const selected = choice === option.id;
          const isAnswer = status === "correct" && option.id === exercise.answer;
          return (
            <button
              key={option.id}
              type="button"
              onClick={() => pick(option.id)}
              aria-pressed={selected}
              className={cn(
                "flex items-center gap-3 rounded-lg border px-4 py-3 text-left text-sm leading-snug transition-all duration-150",
                "border-line bg-surface text-fg/85 hover:border-accent/45 hover:text-fg",
                selected && "border-accent/65 bg-accent/[0.07] text-fg",
                isAnswer && "border-success/60 bg-success/[0.08] text-fg",
              )}
            >
              <span
                className={cn(
                  "grid h-6 w-6 shrink-0 place-items-center rounded border font-mono text-[10px]",
                  selected ? "border-accent/60 text-accent" : "border-line text-muted",
                  isAnswer && "border-success/60 text-success",
                )}
              >
                {isAnswer ? <Check size={12} /> : i + 1}
              </span>
              <span>{option.label}</span>
            </button>
          );
        })}
      </div>

      {!options.length && (
        <p className="flex items-center gap-2 text-sm text-muted">
          <HelpCircle size={15} /> This drill needs options in the data file.
        </p>
      )}

      {!onController && (
        <CheckBar
          status={status}
          feedback={detail}
          canCheck={!!choice && !busy && status !== "correct"}
          onCheck={check}
          onContinue={onSolved}
          hint={exercise.hint}
          strict={strict}
          continueLabel="continue"
        />
      )}
    </div>
  );
}
