"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Coins, FlaskConical, Loader2, Plus, Sparkles, X } from "lucide-react";
import type { DrillController, DrillProps } from "./shared";
import type { DrillStatus } from "./shared";
import { isTypingTarget, Kbd } from "./shared";
import { estimateTokens } from "@/lib/evaluator";
import { cn } from "@/lib/utils";

export function SpecDrill({
  exercise,
  onAttempt,
  onSolved,
  onTokens,
  onController,
  strict,
}: DrillProps) {
  const pills = exercise.specPills ?? [];
  const required = exercise.specRequired ?? [];
  const tests = exercise.specTests ?? [];
  const isGolf = exercise.kind === "prompt_golf";
  const [draft, setDraft] = useState(exercise.specBase ?? "");
  const [selected, setSelected] = useState<string[]>([]);
  const [revealed, setRevealed] = useState(0);
  const [running, setRunning] = useState(false);
  const [finished, setFinished] = useState(false);
  const [status, setStatus] = useState<DrillStatus>("idle");
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const runRef = useRef<() => void>(() => undefined);
  const checking = useRef(false);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const baseText = isGolf ? draft : exercise.specBase ?? "";
  const promptText = [
    baseText,
    ...selected.map((id) => `• ${pills.find((p) => p.id === id)?.label ?? ""}`),
  ].join("\n");

  const tokens = estimateTokens(promptText);
  const requiredDone = required.filter((id) => selected.includes(id)).length;
  const allRequired = requiredDone === required.length;
  const overBudget = exercise.specBudget !== undefined && tokens > exercise.specBudget;
  const hasPrompt = baseText.trim().length > 0;
  const exact = allRequired && selected.length === required.length && !overBudget && hasPrompt;
  const meterLimit = exercise.specBudget ?? 120;
  const meter = Math.min(100, (tokens / meterLimit) * 100);

  useEffect(() => {
    onTokens?.(tokens);
  }, [tokens, onTokens]);

  const toggle = (id: string) => {
    if (running || status === "correct") return;
    setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
    setFinished(false);
    setRevealed(0);
    setStatus("idle");
  };

  const runTests = () => {
    if (running || status === "correct" || selected.length === 0 || checking.current) return;
    checking.current = true;
    timers.current.forEach(clearTimeout);
    timers.current = [];
    setRunning(true);
    setFinished(false);
    setRevealed(0);
    setStatus("idle");

    const willPass = exact;
    const finish = () => {
      checking.current = false;
      setRunning(false);
      setFinished(true);
      setStatus(willPass ? "correct" : "wrong");
      onAttempt(willPass);
    };
    if (tests.length === 0) {
      finish();
      return;
    }
    tests.forEach((_, i) => {
      const t = setTimeout(() => {
        setRevealed(i + 1);
        if (i === tests.length - 1) finish();
      }, 380 * (i + 1));
      timers.current.push(t);
    });
  };
  runRef.current = runTests;

  const wrongFeedback = () => {
    if (!hasPrompt) {
      return "The prompt is empty. Write the shortest instruction that keeps the constraints.";
    }
    if (overBudget) {
      return `Fails the budget test: ${tokens} tokens is over the ${exercise.specBudget}-token limit. Remove fluff or extra pills.`;
    }
    if (!allRequired) {
      const missing = required.filter((id) => !selected.includes(id));
      const firstTest = tests[missing.length > 0 ? 0 : 0];
      const missingLabels = missing
        .map((id) => pills.find((p) => p.id === id)?.label ?? id)
        .join(", ");
      return `${missing.length} key constraint${missing.length === 1 ? "" : "s"} missing: ${missingLabels}${
        firstTest ? `. Fails "${firstTest.scenario}": ${firstTest.vague}` : "."
      }`;
    }
    const failing = tests[selected.length > required.length ? tests.length - 1 : 0];
    return failing
      ? `Extra pills add weight without value. Fails "${failing.scenario}": ${failing.vague}`
      : "Remove the pills that add no value.";
  };

  const canCheck = !running && selected.length > 0 && status !== "correct";

  useEffect(() => {
    if (!onController) return;
    const controller: DrillController = {
      canCheck,
      check: () => runRef.current(),
      checkLabel: "check answer",
      wrongFeedback: finished && status === "wrong" ? wrongFeedback() : undefined,
      solved: status === "correct",
      solvedFeedback: status === "correct" ? exercise.explanation : undefined,
    };
    onController(controller);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [canCheck, finished, status, overBudget, allRequired, selected, tokens, exercise, onController]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || isTypingTarget(e) || e.metaKey || e.ctrlKey || e.altKey) return;

      const n = Number(e.key);
      if (Number.isInteger(n) && n >= 1 && n <= pills.length) {
        e.preventDefault();
        e.stopPropagation();
        const pill = pills[n - 1];
        if (pill) toggle(pill.id);
        return;
      }

      if (e.key === "Enter" && !onController) {
        e.preventDefault();
        e.stopPropagation();
        if (running) return;
        if (status === "correct") onSolved();
        else if (selected.length > 0) runTests();
      }
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running, status, selected, pills, exercise, onSolved, onController]);

  return (
    <div className="space-y-4">
      {/* Live token meter */}
      <div className="flex items-center gap-3 rounded-lg border border-line bg-surface px-4 py-3">
        <Coins size={16} className="shrink-0 text-accent" />
        <div className="min-w-0 flex-1">
          <div className="flex items-end justify-between font-mono text-[11px] lowercase tracking-wide text-muted">
            <span>token meter</span>
            <span className={cn("font-medium", overBudget ? "text-error" : "text-fg")}>
              {tokens} tok
              {exercise.specBudget !== undefined && (
                <span className="text-muted"> / {exercise.specBudget} budget</span>
              )}
            </span>
          </div>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-surface-2">
            <div
              className={cn(
                "h-full rounded-full transition-[width] duration-300 ease-out",
                overBudget ? "bg-error" : "bg-accent",
              )}
              style={{ width: `${meter}%` }}
            />
          </div>
        </div>
        <span className="hidden shrink-0 font-mono text-[11px] lowercase text-muted sm:block">
          {requiredDone}/{required.length} key constraints
        </span>
      </div>

      {/* Prompt editor (prompt_golf) or preview */}
      {isGolf ? (
        <div className="space-y-2">
          <label
            htmlFor={`golf-${exercise.id}`}
            className="block font-mono text-xs lowercase text-muted"
          >
            / prompt editor — cut the fluff, keep the meaning
          </label>
          <textarea
            id={`golf-${exercise.id}`}
            value={draft}
            onChange={(e) => {
              setDraft(e.target.value);
              setFinished(false);
              setRevealed(0);
              setStatus("idle");
            }}
            disabled={running || status === "correct"}
            rows={4}
            spellCheck={false}
            onKeyDown={(e) => {
              if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
                e.preventDefault();
                runTests();
              }
            }}
            className="code-surface w-full resize-y rounded-lg border border-line px-3.5 py-3 font-mono text-sm leading-7 text-fg outline-none transition-shadow duration-150 placeholder:text-muted/60 focus:border-accent/60 focus:ring-1 focus:ring-accent/40 disabled:opacity-70"
          />
          <p className="font-mono text-[10px] lowercase text-muted">
            edit the draft, then add constraint chips below · <Kbd>ctrl</Kbd> + <Kbd>enter</Kbd>{" "}
            runs the tests
          </p>
        </div>
      ) : (
        <div className="code-surface max-h-44 overflow-y-auto rounded-lg border border-line p-4">
          <p className="whitespace-pre-wrap font-mono text-sm leading-7 text-fg/75">
            {exercise.specBase}
            {selected.length > 0 && "\n"}
            {selected.map((id) => (
              <span key={id} className="block text-accent">
                + {pills.find((p) => p.id === id)?.label}
              </span>
            ))}
          </p>
        </div>
      )}

      {/* Constraint pills */}
      <div className="flex flex-wrap gap-2">
        {pills.map((pill, i) => {
          const on = selected.includes(pill.id);
          return (
            <button
              key={pill.id}
              type="button"
              onClick={() => toggle(pill.id)}
              disabled={running}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full border px-3 py-2 font-mono text-xs lowercase leading-none transition-colors duration-150 disabled:opacity-60",
                on
                  ? "border-accent/60 bg-accent/10 text-accent"
                  : "border-line bg-surface text-fg/75 hover:border-accent/40 hover:text-fg",
              )}
              aria-pressed={on}
            >
              <span className="text-[10px] text-muted">{i + 1}</span>
              {on ? <Check size={11} /> : <Plus size={11} />}
              {pill.label}
              <span className={cn("text-[10px]", on ? "text-accent/70" : "text-muted")}>
                +{pill.tokens}t
              </span>
            </button>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-[10px] lowercase text-muted">
        <span>
          <Kbd>1–{pills.length}</Kbd> toggle constraint
        </span>
        <span>
          <Kbd>enter</Kbd> check answer
        </span>
      </div>

      {/* Test cases */}
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <p className="flex items-center gap-1.5 font-mono text-xs lowercase text-muted">
            <FlaskConical size={13} className="text-accent" /> live tests
          </p>
          <button
            type="button"
            onClick={runTests}
            disabled={running || selected.length === 0 || status === "correct"}
            className="btn-quiet px-3 py-1.5 text-[11px]"
          >
            {running ? <Loader2 size={12} className="animate-spin" /> : <FlaskConical size={12} />}
            {running ? "running…" : `run ${tests.length} tests`}
          </button>
        </div>

        <div className="space-y-2">
          {tests.map((test, i) => {
            const shown = revealed > i;
            const pass = shown && exact;
            return (
              <div
                key={test.id}
                className={cn(
                  "flex items-start gap-3 rounded-lg border px-4 py-2.5 transition-colors duration-150",
                  !shown
                    ? "border-line bg-surface-2/30"
                    : pass
                      ? "border-success/35 bg-success/[0.05]"
                      : "border-error/35 bg-error/[0.05]",
                )}
              >
                <span
                  className={cn(
                    "mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full font-mono text-[9px]",
                    !shown
                      ? "border border-line text-muted"
                      : pass
                        ? "bg-success/20 text-success"
                        : "bg-error/20 text-error",
                  )}
                >
                  {running && i === revealed ? (
                    <Loader2 size={10} className="animate-spin" />
                  ) : shown ? (
                    pass ? (
                      <Check size={10} />
                    ) : (
                      <X size={10} />
                    )
                  ) : (
                    i + 1
                  )}
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-medium text-fg/90">{test.scenario}</p>
                  <p className="text-xs leading-relaxed text-muted">
                    {shown ? (pass ? test.sharp : test.vague) : "queued — run the tests."}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {finished && (
        <div
          className={cn(
            "quiet-in rounded-lg border px-4 py-3",
            status === "correct"
              ? "border-success/40 bg-success/[0.07]"
              : "border-accent/35 bg-accent/[0.05]",
          )}
        >
          <p className="flex items-center gap-1.5 font-mono text-xs lowercase text-fg">
            <Sparkles size={13} className={status === "correct" ? "text-success" : "text-accent"} />
            {status === "correct"
              ? "spec locked. every test agrees."
              : overBudget
                ? `over the ${exercise.specBudget ?? 0}-token budget. remove fluff or shorten the spec.`
                : allRequired
                  ? "tests pass, but the spec carries extra weight. remove the pills that add no value."
                  : `only ${requiredDone} of ${required.length} key constraints are in. keep tuning.`}
          </p>
          <p className="mt-1 text-sm leading-relaxed text-fg/80">{exercise.explanation}</p>
        </div>
      )}

      {!strict && (
        <div className="flex flex-wrap items-center justify-between gap-3 pt-0.5">
          <p className="max-w-[58%] text-xs leading-relaxed text-muted">{exercise.hint}</p>
        </div>
      )}

      {!onController && (
        <div className="flex flex-wrap items-center justify-between gap-3 pt-0.5">
          <span className="font-mono text-[10px] lowercase text-muted">
            {strict ? "strict · 2x xp" : ""}
          </span>
          {status === "correct" ? (
            <button type="button" onClick={onSolved} className="btn-primary min-w-[9.5rem]">
              continue
              <Kbd className="border-[#171717]/25 bg-transparent text-[#171717]/70">enter</Kbd>
            </button>
          ) : (
            <button
              type="button"
              onClick={runTests}
              disabled={running || selected.length === 0}
              className="btn-primary min-w-[9.5rem]"
            >
              {running ? <Loader2 size={14} className="animate-spin" /> : null}
              {running ? "testing…" : "check my spec"}
              <Kbd className="border-[#171717]/25 bg-transparent text-[#171717]/70">enter</Kbd>
            </button>
          )}
        </div>
      )}
    </div>
  );
}
