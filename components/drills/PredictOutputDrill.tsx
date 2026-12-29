"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Eye, Terminal } from "lucide-react";
import type { DrillController, DrillProps } from "./shared";
import { CheckBar, isTypingTarget, Kbd, type DrillStatus } from "./shared";
import { CodeBlock, DatasetTable } from "@/components/CodeBlock";
import { gradeExercise, normalize } from "@/lib/evaluator";
import { cn } from "@/lib/utils";

/**
 * Predict-first drill: the learner types the predicted output BEFORE the options
 * or error state are revealed. Wrong predictions reveal the real output and the
 * multiple-choice options for a second attempt.
 */
export function PredictOutputDrill({
  exercise,
  onAttempt,
  onSolved,
  onController,
  strict,
}: DrillProps) {
  const [typed, setTyped] = useState("");
  const [revealed, setRevealed] = useState(false);
  const [choice, setChoice] = useState<string | null>(null);
  const [status, setStatus] = useState<DrillStatus>("idle");
  const [detail, setDetail] = useState("");
  const [busy, setBusy] = useState(false);
  const checkingRef = useRef(false);
  const checkRef = useRef<() => void>(() => undefined);
  const inputRef = useRef<HTMLInputElement>(null);
  const options = exercise.options ?? [];
  const accept = (exercise.accept ?? []).map((a) => normalize(a));
  const answerOption = options.find((o) => o.id === exercise.answer);

  const pick = (id: string) => {
    if (status === "correct" || !revealed) return;
    setChoice(id);
    if (status === "wrong") {
      setStatus("idle");
      setDetail("");
    }
  };

  const check = async () => {
    if (checkingRef.current || status === "correct") return;
    if (!revealed) {
      if (!typed.trim()) return;
      if (accept.includes(normalize(typed))) {
        checkingRef.current = true;
        setBusy(true);
        const result = await gradeExercise(exercise, { predictText: typed });
        checkingRef.current = false;
        setBusy(false);
        setStatus(result.correct ? "correct" : "wrong");
        setDetail(
          result.correct
            ? exercise.explanation
            : result.detail ?? result.message,
        );
        setRevealed(true);
        onAttempt(result.correct);
        return;
      }
      setRevealed(true);
      setStatus("wrong");
      setDetail(
        `Your prediction "${typed.trim()}" fails on ${exercise.predictInput ?? "this input"}. The code really produces "${answerOption?.label ?? "another value"}". Pick it below to confirm.`,
      );
      onAttempt(false);
      return;
    }
    if (!choice) return;
    checkingRef.current = true;
    setBusy(true);
    const result = await gradeExercise(exercise, { choiceId: choice, predictText: typed });
    checkingRef.current = false;
    setBusy(false);
    setStatus(result.correct ? "correct" : "wrong");
    setDetail(result.correct ? exercise.explanation : result.detail ?? result.message);
    onAttempt(result.correct);
  };
  checkRef.current = () => void check();

  const canCheck = status !== "correct" && !busy && (revealed ? !!choice : !!typed.trim());

  useEffect(() => {
    if (!onController) return;
    const controller: DrillController = {
      canCheck,
      check: () => checkRef.current(),
      checkLabel: revealed ? "check answer" : "reveal result",
      wrongFeedback: status === "wrong" ? detail : undefined,
      solved: status === "correct",
      solvedFeedback: status === "correct" ? exercise.explanation : undefined,
    };
    onController(controller);
  }, [canCheck, revealed, status, detail, exercise, onController]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || isTypingTarget(e) || e.metaKey || e.ctrlKey || e.altKey) return;
      if (!revealed) return;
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
        if (status === "correct") onSolved();
        else if (status === "idle" && choice && !busy) void check();
      }
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [revealed, choice, status, busy, exercise, onSolved, onController]);

  return (
    <div className="space-y-4">
      {exercise.table && <DatasetTable columns={exercise.table.columns} rows={exercise.table.rows} />}

      {exercise.code && (
        <CodeBlock code={exercise.code} lang={exercise.lang ?? "plain"} title={exercise.concept} />
      )}

      {exercise.predictInput && (
        <div className="flex flex-wrap items-center gap-2 rounded-lg border border-line bg-surface px-4 py-3 font-mono text-xs text-muted">
          <Terminal size={14} className="text-accent" />
          <span className="lowercase">input</span>
          <span className="rounded bg-surface-2 px-2 py-0.5 text-fg">{exercise.predictInput}</span>
        </div>
      )}

      <div className="space-y-2">
        <label
          htmlFor={`predict-${exercise.id}`}
          className="block font-mono text-sm lowercase text-fg"
        >
          what does this print or return first?
        </label>
        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            id={`predict-${exercise.id}`}
            ref={inputRef}
            value={typed}
            onChange={(e) => {
              setTyped(e.target.value);
              if (status === "wrong" && !revealed) {
                setStatus("idle");
                setDetail("");
              }
            }}
            disabled={status === "correct" || revealed}
            autoComplete="off"
            spellCheck={false}
            placeholder="type your prediction…"
            className="code-surface min-w-0 flex-1 rounded-lg border border-line px-3.5 py-2.5 font-mono text-sm text-fg outline-none transition-shadow duration-150 placeholder:text-muted/60 focus:border-accent/60 focus:ring-1 focus:ring-accent/40 disabled:opacity-60"
          />
          {!revealed && (
            <button
              type="button"
              onClick={() => {
                if (status === "correct" || busy) return;
                setRevealed(true);
                if (status === "idle") {
                  setStatus("wrong");
                  setDetail(
                    `You skipped the prediction. The code produces "${answerOption?.label ?? "a value"}". Pick it below.`,
                  );
                  onAttempt(false);
                }
              }}
              className="btn-quiet px-3 py-2 text-xs"
            >
              <Eye size={13} /> reveal options
            </button>
          )}
        </div>
        {!revealed && (
          <p className="font-mono text-[10px] lowercase text-muted">
            options and the error state stay hidden until you commit a prediction.
          </p>
        )}
      </div>

      {revealed && (
        <div className="quiet-in space-y-3">
          <div className="grid gap-2.5 sm:grid-cols-2">
            {options.map((option, i) => {
              const selected = choice === option.id;
              const isAnswer = status === "correct" && option.id === exercise.answer;
              return (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => pick(option.id)}
                  disabled={status === "correct"}
                  aria-pressed={selected}
                  className={cn(
                    "flex items-center gap-3 rounded-lg border px-4 py-3 text-left text-sm leading-snug transition-all duration-150",
                    "border-line bg-surface text-fg/85 hover:border-accent/45 hover:text-fg disabled:cursor-default",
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
          <p className="font-mono text-[10px] lowercase text-muted">
            <Kbd>1–{options.length}</Kbd> pick the revealed answer
          </p>
        </div>
      )}

      {!onController && (
        <CheckBar
          status={status}
          feedback={detail}
          canCheck={canCheck}
          onCheck={check}
          onContinue={onSolved}
          hint={exercise.hint}
          strict={strict}
          checkLabel={revealed ? "check answer" : "reveal result"}
          continueLabel="continue"
        />
      )}
    </div>
  );
}
