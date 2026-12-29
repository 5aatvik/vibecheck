"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { X } from "lucide-react";
import type { DrillController, DrillProps } from "./shared";
import { CheckBar, isTypingTarget, Kbd, type DrillStatus } from "./shared";
import { HighlightedLine } from "@/components/CodeBlock";
import { counterExample, gradeExercise } from "@/lib/evaluator";
import { cn } from "@/lib/utils";

export function FillDrill({
  exercise,
  onAttempt,
  onSolved,
  onController,
  strict,
}: DrillProps) {
  const parts = useMemo(() => (exercise.template ?? "").split(/(\{\d+\})/g), [exercise.template]);
  const slotCount = useMemo(
    () => (exercise.template?.match(/\{\d+\}/g) ?? []).length,
    [exercise.template],
  );
  const chips = exercise.chips ?? [];
  const [placed, setPlaced] = useState<(string | null)[]>(Array(slotCount).fill(null));
  const [status, setStatus] = useState<DrillStatus>("idle");
  const [detail, setDetail] = useState("");
  const [used, setUsed] = useState<number[]>([]);
  const [busy, setBusy] = useState(false);
  const checkingRef = useRef(false);
  const checkRef = useRef<() => void>(() => undefined);

  const placeChip = (chip: string, chipIndex: number) => {
    if (status === "correct" || used.includes(chipIndex)) return;
    const empty = placed.findIndex((p) => p === null);
    if (empty === -1) return;
    const next = [...placed];
    next[empty] = chip;
    setPlaced(next);
    setUsed((u) => [...u, chipIndex]);
    if (status === "wrong") {
      setStatus("idle");
      setDetail("");
    }
  };

  const clearSlot = (index: number) => {
    if (status === "correct") return;
    const value = placed[index];
    if (!value) return;
    const next = [...placed];
    next[index] = null;
    setPlaced(next);
    let chipIndex = -1;
    for (const ui of used) {
      if (chips[ui] === value) {
        chipIndex = ui;
        break;
      }
    }
    if (chipIndex >= 0) {
      setUsed((u) => u.filter((i) => i !== chipIndex));
    }
    setStatus("idle");
    setDetail("");
  };

  const removeLast = () => {
    for (let i = placed.length - 1; i >= 0; i -= 1) {
      if (placed[i] !== null) {
        clearSlot(i);
        return;
      }
    }
  };

  const check = async () => {
    if (checkingRef.current || status === "correct" || !placed.every(Boolean)) return;
    checkingRef.current = true;
    setBusy(true);
    const result = await gradeExercise(exercise, {
      chips: placed.map((p) => p ?? ""),
    });
    checkingRef.current = false;
    setBusy(false);
    setStatus(result.correct ? "correct" : "wrong");
    setDetail(result.correct ? exercise.explanation : counterExample(exercise));
    onAttempt(result.correct);
  };
  checkRef.current = () => void check();

  const canCheck = placed.every(Boolean) && !busy && status !== "correct";

  useEffect(() => {
    if (!onController) return;
    const controller: DrillController = {
      canCheck,
      check: () => checkRef.current(),
      checkLabel: "check answer",
      wrongFeedback: status === "wrong" ? detail : undefined,
      solved: status === "correct",
      solvedFeedback: status === "correct" ? exercise.explanation : undefined,
    };
    onController(controller);
  }, [canCheck, status, detail, exercise, onController]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || isTypingTarget(e) || e.metaKey || e.ctrlKey || e.altKey) return;

      if (e.key === "Backspace") {
        e.preventDefault();
        e.stopPropagation();
        removeLast();
        return;
      }
      if (e.key === "Enter" && !onController) {
        e.preventDefault();
        e.stopPropagation();
        if (status === "correct") onSolved();
        else if (placed.every(Boolean) && !busy) void check();
        return;
      }
      const n = Number(e.key);
      if (Number.isInteger(n) && n >= 1 && n <= chips.length) {
        e.preventDefault();
        e.stopPropagation();
        if (status !== "correct" && !used.includes(n - 1)) {
          placeChip(chips[n - 1], n - 1);
        }
      }
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [placed, used, status, busy, chips, exercise, onSolved, onController]);

  let slotCursor = 0;
  const filledCount = placed.filter(Boolean).length;

  return (
    <div className="space-y-4">
      <div className="code-surface overflow-hidden rounded-xl border border-line">
        <div className="flex items-center justify-between border-b border-line bg-surface px-4 py-2.5 font-mono text-xs lowercase text-muted">
          <span>
            <span className="text-accent">/</span> block builder
          </span>
          <span>
            {filledCount}/{slotCount} slots
          </span>
        </div>
        <div className="overflow-x-auto py-4 font-mono text-sm leading-7">
          {parts.map((part, i) => {
            if (!/^\{\d+\}$/.test(part)) {
              const lines = part.split("\n");
              return (
                <span key={i}>
                  {lines.map((line, li) => (
                    <span key={li}>
                      {li > 0 && <br />}
                      <span className="whitespace-pre">
                        <HighlightedLine line={line} lang={exercise.lang ?? "plain"} />
                      </span>
                    </span>
                  ))}
                </span>
              );
            }
            const slotIndex = slotCursor++;
            const value = placed[slotIndex];
            return (
              <button
                key={i}
                type="button"
                onClick={() => clearSlot(slotIndex)}
                className={cn(
                  "mx-1 inline-flex min-w-[86px] items-center justify-center gap-1 rounded border border-dashed px-2 py-0.5 align-middle font-mono text-sm transition-colors",
                  value
                    ? "border-accent/55 bg-accent/10 text-accent"
                    : "border-line bg-surface text-muted hover:border-accent/40",
                  status === "correct" && "border-success/60 bg-success/10 text-success",
                )}
                aria-label={
                  value ? `Slot ${slotIndex + 1}: ${value}. Remove.` : `Empty slot ${slotIndex + 1}`
                }
              >
                {value ?? "tap a chip"}
                {value && status !== "correct" && <X size={11} className="opacity-60" />}
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {chips.map((chip, i) => {
          const isUsed = used.includes(i);
          return (
            <button
              key={`${chip}-${i}`}
              type="button"
              disabled={isUsed || status === "correct"}
              onClick={() => placeChip(chip, i)}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 font-mono text-sm transition-colors duration-150",
                isUsed
                  ? "border-line/60 bg-transparent text-muted/40 line-through"
                  : "border-line bg-surface text-fg/85 hover:border-accent/50 hover:text-accent",
              )}
            >
              <span className="text-[10px] text-muted">{i + 1}</span>
              {chip}
            </button>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-[10px] lowercase text-muted">
        <span>
          <Kbd>1–{chips.length}</Kbd> place
        </span>
        <span>
          <Kbd>⌫</Kbd> remove
        </span>
        <span>
          <Kbd>enter</Kbd> check
        </span>
      </div>

      {!onController && (
        <CheckBar
          status={status}
          feedback={detail}
          canCheck={canCheck}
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
