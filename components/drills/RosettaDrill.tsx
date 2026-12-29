"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Languages } from "lucide-react";
import type { DrillController, DrillProps } from "./shared";
import { CheckBar, isTypingTarget, Kbd, type DrillStatus } from "./shared";
import { CodeBlock } from "@/components/CodeBlock";
import { gradeExercise } from "@/lib/evaluator";
import { cn } from "@/lib/utils";

const TABS = [
  { lang: "python", label: "py" },
  { lang: "javascript", label: "js" },
  { lang: "cpp", label: "cpp" },
  { lang: "sql", label: "sql" },
] as const;

export function RosettaDrill({
  exercise,
  onAttempt,
  onSolved,
  onController,
  strict,
}: DrillProps) {
  const rosetta = exercise.rosetta;
  const [tab, setTab] = useState<string>("python");
  const [choice, setChoice] = useState<string | null>(null);
  const [status, setStatus] = useState<DrillStatus>("idle");
  const [detail, setDetail] = useState("");
  const [busy, setBusy] = useState(false);
  const checkingRef = useRef(false);
  const checkRef = useRef<() => void>(() => undefined);

  const panels = rosetta?.panels ?? [];
  const options = rosetta?.options ?? [];

  const pick = (id: string) => {
    if (status === "correct") return;
    setChoice(id);
    if (status === "wrong") {
      setStatus("idle");
      setDetail("");
    }
  };

  const check = async () => {
    if (!choice || checkingRef.current || status === "correct" || !rosetta) return;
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

  const canCheck = !!choice && !busy && status !== "correct";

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

  const cyclePanel = (dir: 1 | -1) => {
    if (!panels.length) return;
    const current = panels.findIndex((p) => p.lang === tab);
    const next = (Math.max(0, current) + dir + panels.length) % panels.length;
    setTab(panels[next].lang);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || isTypingTarget(e) || e.metaKey || e.ctrlKey || e.altKey) return;

      if (e.key === "Tab") {
        e.preventDefault();
        e.stopPropagation();
        cyclePanel(e.shiftKey ? -1 : 1);
        return;
      }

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
  }, [tab, choice, status, busy, exercise, onSolved, onController]);

  if (!rosetta) return null;
  const panel = panels.find((p) => p.lang === tab) ?? panels[0];

  return (
    <div className="space-y-4">
      <div className="flex items-start gap-2.5 rounded-lg border border-line bg-surface px-4 py-3">
        <Languages size={15} className="mt-0.5 shrink-0 text-accent" />
        <p className="text-sm leading-relaxed text-fg/85">{rosetta.logic}</p>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="no-scrollbar flex gap-1.5 overflow-x-auto">
          {TABS.map((t) => {
            const has = panels.some((x) => x.lang === t.lang);
            if (!has) return null;
            return (
              <button
                key={t.lang}
                type="button"
                onClick={() => setTab(t.lang)}
                className={cn(
                  "whitespace-nowrap rounded-lg border px-3 py-1.5 font-mono text-xs lowercase transition-colors duration-150",
                  tab === t.lang
                    ? "border-accent/60 bg-accent/10 text-accent"
                    : "border-line bg-surface text-muted hover:border-accent/40 hover:text-fg",
                )}
              >
                {t.label}
              </button>
            );
          })}
        </div>
        <div className="flex items-center gap-2 font-mono text-[10px] lowercase text-muted">
          <span>
            <Kbd>tab</Kbd> next lang
          </span>
          <span className="hidden sm:inline">· same logic, four outfits</span>
        </div>
      </div>

      <div key={panel.lang} className="quiet-in">
        <CodeBlock
          code={panel.code}
          lang={panel.lang}
          title={`${panel.lang === "cpp" ? "c++" : panel.lang} · same logic`}
        />
      </div>

      <p className="text-sm font-medium text-fg">{rosetta.question}</p>
      <div className="grid gap-2.5 sm:grid-cols-2">
        {rosetta.options.map((option, i) => {
          const selected = choice === option.id;
          const isAnswer = status === "correct" && option.id === rosetta.answer;
          return (
            <button
              key={option.id}
              type="button"
              onClick={() => pick(option.id)}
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
              {option.label}
            </button>
          );
        })}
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
