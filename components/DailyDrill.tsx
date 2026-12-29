"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Check,
  CheckCircle2,
  Code2,
  Copy,
  FileText,
  Flame,
  Play,
  RotateCcw,
  Timer,
  X,
  Zap,
} from "lucide-react";
import type {
  DailyCompletion,
  DailyCodingIncident,
  DailyPromptPuzzle,
  LangId,
} from "@/lib/types";
import type { DailyCompleteInput, DailyReceipt } from "@/context/UserProgressContext";
import {
  estimateTokens,
  evaluateDailyPrompt,
  getDailyCodingIncident,
  getDailyPromptPuzzle,
  localDateKey,
  type DailyPromptResult,
} from "@/lib/evaluator";
import { dailyPar } from "@/lib/rating";
import { dailyBaseXp } from "@/lib/xp";
import { cn } from "@/lib/utils";
import { Kbd } from "@/components/drills/shared";
import { CodeBlock } from "@/components/CodeBlock";

const CODING_DURATION = 180;
const PROMPT_DURATION = 240;

type Phase = "intro" | "playing" | "result";
type CodingStep = "predict" | "lines" | "cause" | "done";

interface DailyDrillProps {
  language: LangId;
  streak: number;
  codingToday?: DailyCompletion;
  promptToday?: DailyCompletion;
  onComplete: (kind: "coding" | "prompt", input: DailyCompleteInput) => DailyReceipt;
  rating: number;
  nightmare: boolean;
  onToggleNightmare: (enabled: boolean) => void;
  freezes: number;
  freezeNotice: string | null;
  dateKey?: string;
}

function pickEntry(receipt: DailyReceipt | null, todayEntry: DailyCompletion | undefined) {
  if (!receipt) return todayEntry ?? null;
  if (todayEntry && todayEntry.at === receipt.entry.at) return todayEntry;
  return receipt.entry;
}

function CopyButton({ text, label = "copy result" }: { text: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };
  return (
    <button type="button" onClick={copy} className="btn-primary px-3 py-1.5 text-xs">
      {copied ? <Check size={13} /> : <Copy size={13} />}
      {copied ? "copied" : label}
    </button>
  );
}

function OptionButton({
  index,
  label,
  state,
  disabled,
  onClick,
}: {
  index: number;
  label: string;
  state: "idle" | "wrong" | "correct";
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "flex w-full items-start gap-3 rounded-lg border px-3.5 py-2.5 text-left text-sm leading-snug transition-colors duration-150 disabled:opacity-70",
        state === "wrong"
          ? "border-error/60 bg-error/[0.08] text-fg"
          : state === "correct"
            ? "border-success/60 bg-success/[0.08] text-fg"
            : "border-line bg-surface text-fg/85 hover:border-accent/45 hover:text-fg",
      )}
    >
      <span className="mt-0.5 font-mono text-[10px] text-muted">{index + 1}</span>
      <span className="min-w-0 flex-1">{label}</span>
    </button>
  );
}

function CounterBox({ title, text }: { title: string; text: string }) {
  return (
    <div className="quiet-in rounded-lg border border-error/40 bg-error/[0.07] px-3.5 py-2.5">
      <div className="flex items-start gap-2.5">
        <span className="mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded-full bg-error/20 font-mono text-[9px] text-error">
          ✕
        </span>
        <div className="min-w-0">
          <p className="font-mono text-[11px] lowercase tracking-tight text-error">{title}</p>
          <p className="mt-1 text-sm leading-relaxed text-fg/90">{text}</p>
        </div>
      </div>
    </div>
  );
}

export function DailyDrill({
  language,
  streak,
  codingToday,
  promptToday,
  onComplete,
  rating,
  nightmare,
  onToggleNightmare,
  freezes,
  freezeNotice,
  dateKey,
}: DailyDrillProps) {
  const today = useMemo(() => dateKey ?? localDateKey(), [dateKey]);
  const incident = useMemo<DailyCodingIncident>(
    () => getDailyCodingIncident(today, language),
    [today, language],
  );
  const puzzle = useMemo<DailyPromptPuzzle>(() => getDailyPromptPuzzle(today), [today]);
  const comboToday = !!codingToday?.solved && !!promptToday?.solved;

  /* ------------------------- Daily Coding Incident ------------------------- */
  const [codingPhase, setCodingPhase] = useState<Phase>("intro");
  const [codingRun, setCodingRun] = useState(0);
  const [codingSeconds, setCodingSeconds] = useState(CODING_DURATION);
  const [codingStep, setCodingStep] = useState<CodingStep>("predict");
  const [codingPredictPick, setCodingPredictPick] = useState<string | null>(null);
  const [codingLines, setCodingLines] = useState<number[]>([]);
  const [codingWrongLines, setCodingWrongLines] = useState<number[]>([]);
  const [codingCausePick, setCodingCausePick] = useState<string | null>(null);
  const [codingPredictErr, setCodingPredictErr] = useState<string | null>(null);
  const [codingLineErr, setCodingLineErr] = useState<string | null>(null);
  const [codingCauseErr, setCodingCauseErr] = useState<string | null>(null);
  const [codingSolved, setCodingSolved] = useState(false);
  const [codingShare, setCodingShare] = useState("");
  const [codingReceipt, setCodingReceipt] = useState<DailyReceipt | null>(null);
  const [codingStats, setCodingStats] = useState({ attempts: 0, correct: 0, score: 0, total: 3 });
  const codingRef = useRef({ attempts: 0, correct: 0, score: 0, submitted: false, solved: false });

  const finishCoding = useCallback(
    (solved: boolean, score: number) => {
      if (codingRef.current.submitted) return;
      codingRef.current.submitted = true;
      codingRef.current.solved = solved;
      const attempts = codingRef.current.attempts;
      const correct = codingRef.current.correct;
      const accuracy = attempts > 0 ? Math.round((correct / attempts) * 100) : 100;
      const elapsed = Math.max(0, CODING_DURATION - codingSeconds);
      const safeScore = Math.min(3, Math.max(0, Math.floor(score)));
      const receipt = onComplete("coding", {
        solved,
        seconds: elapsed,
        accuracy,
        score: safeScore,
        total: 3,
        baseXp: incident.xp,
        label: incident.id,
        unit: "steps",
        nightmare,
      });
      setCodingSolved(receipt.entry.solved);
      setCodingShare(receipt.entry.share);
      setCodingReceipt(receipt);
      setCodingStats({
        attempts,
        correct,
        score: receipt.entry.score,
        total: receipt.entry.total,
      });
      setCodingPhase("result");
    },
    [codingSeconds, incident.id, incident.xp, nightmare, onComplete],
  );

  useEffect(() => {
    if (codingPhase !== "playing") return;
    if (codingSeconds <= 0) {
      finishCodingRef.current(false, codingRef.current.score);
      return;
    }
    const t = setTimeout(() => setCodingSeconds((s) => Math.max(0, s - 1)), 1000);
    return () => clearTimeout(t);
  }, [codingPhase, codingSeconds]);

  const startCoding = () => {
    codingRef.current = { attempts: 0, correct: 0, score: 0, submitted: false, solved: false };
    setCodingStats({ attempts: 0, correct: 0, score: 0, total: 3 });
    setCodingStep("predict");
    setCodingPredictPick(null);
    setCodingLines([]);
    setCodingWrongLines([]);
    setCodingCausePick(null);
    setCodingPredictErr(null);
    setCodingLineErr(null);
    setCodingCauseErr(null);
    setCodingSolved(false);
    setCodingShare("");
    setCodingReceipt(null);
    setCodingSeconds(CODING_DURATION);
    setCodingRun((r) => r + 1);
    setCodingPhase("playing");
  };

  const recordCodingAttempt = (correct: boolean, score?: number) => {
    codingRef.current.attempts += 1;
    if (correct) codingRef.current.correct += 1;
    if (typeof score === "number") codingRef.current.score = score;
    setCodingStats((prev) => ({
      attempts: codingRef.current.attempts,
      correct: codingRef.current.correct,
      score: score ?? prev.score,
      total: 3,
    }));
  };

  const noHintMessage = (fallback: string) =>
    nightmare
      ? "Nightmare / no-hints mode hides the counter-example. Re-trace the incident and try again."
      : fallback;

  const pickCodingPredict = (id: string) => {
    if (codingStep !== "predict" || codingRef.current.submitted) return;
    setCodingPredictPick(id);
    setCodingPredictErr(null);
    if (id === incident.predict.answer) {
      recordCodingAttempt(true, 1);
      setCodingStep("lines");
    } else {
      recordCodingAttempt(false);
      const pick = incident.predict.options.find((o) => o.id === id);
      setCodingPredictErr(
        noHintMessage(pick?.counter ?? `That prediction misses the failure. ${incident.explanation}`),
      );
    }
  };

  const toggleCodingLine = (line: number) => {
    if (codingStep !== "lines") return;
    setCodingLineErr(null);
    setCodingWrongLines([]);
    setCodingLines((prev) =>
      prev.includes(line) ? prev.filter((l) => l !== line) : [...prev, line].sort((a, b) => a - b),
    );
  };

  const confirmCodingLines = () => {
    if (codingStep !== "lines" || codingLines.length === 0) return;
    const expected = [...incident.bugLines].sort((a, b) => a - b);
    const ok =
      codingLines.length === expected.length && codingLines.every((line, i) => line === expected[i]);
    if (ok) {
      recordCodingAttempt(true, 2);
      setCodingWrongLines([]);
      setCodingLineErr(null);
      setCodingStep("cause");
    } else {
      recordCodingAttempt(false);
      setCodingWrongLines(codingLines);
      setCodingLineErr(noHintMessage(incident.lineFeedback));
    }
  };

  const pickCodingCause = (id: string) => {
    if (codingStep !== "cause" || codingRef.current.submitted) return;
    setCodingCausePick(id);
    setCodingCauseErr(null);
    if (id === incident.causeAnswer) {
      recordCodingAttempt(true, 3);
      setCodingStep("done");
      finishCoding(true, 3);
    } else {
      recordCodingAttempt(false);
      const pick = incident.causes.find((o) => o.id === id);
      setCodingCauseErr(
        noHintMessage(pick?.counter ?? `That cause does not explain the failing case. ${incident.explanation}`),
      );
    }
  };

  /* ---------------------- Daily Prompt Audit & Golf ---------------------- */
  const [promptPhase, setPromptPhase] = useState<Phase>("intro");
  const [promptSeconds, setPromptSeconds] = useState(PROMPT_DURATION);
  const [promptDraft, setPromptDraft] = useState(puzzle.draft);
  const [promptSelected, setPromptSelected] = useState<string[]>([]);
  const [promptAudit, setPromptAudit] = useState<DailyPromptResult | null>(null);
  const [promptSolved, setPromptSolved] = useState(false);
  const [promptShare, setPromptShare] = useState("");
  const [promptReceipt, setPromptReceipt] = useState<DailyReceipt | null>(null);
  const [promptStats, setPromptStats] = useState({ attempts: 0, correct: 0, passed: 0, total: 0 });
  const promptRef = useRef({ attempts: 0, correct: 0, submitted: false });
  const [, setPromptTick] = useState(0);

  const promptLabels = promptSelected
    .map((id) => puzzle.pills.find((p) => p.id === id)?.label ?? "")
    .filter(Boolean);
  const promptText = [promptDraft.trim(), ...promptLabels.map((label) => `• ${label}`)].join(
    "\n",
  );
  const liveTokens = estimateTokens(promptText);
  const overBudget = liveTokens > puzzle.budget;

  const finishPrompt = useCallback(
    (solved: boolean, audit: DailyPromptResult | null) => {
      if (promptRef.current.submitted) return;
      promptRef.current.submitted = true;
      const attempts = promptRef.current.attempts;
      const correct = promptRef.current.correct;
      const accuracy = attempts > 0 ? Math.round((correct / attempts) * 100) : 100;
      const elapsed = Math.max(0, PROMPT_DURATION - promptSeconds);
      const passed = audit?.passed ?? promptStats.passed;
      const total = audit?.total ?? puzzle.assertions.length + 2;
      const tokens = audit?.tokens ?? liveTokens;
      const receipt = onComplete("prompt", {
        solved,
        seconds: elapsed,
        accuracy,
        score: passed,
        total,
        tokens,
        baseXp: puzzle.xp,
        label: puzzle.id,
        unit: "checks",
        nightmare,
      });
      setPromptSolved(receipt.entry.solved);
      setPromptShare(receipt.entry.share);
      setPromptReceipt(receipt);
      setPromptStats({
        attempts,
        correct,
        passed: receipt.entry.score,
        total: receipt.entry.total,
      });
      setPromptPhase("result");
    },
    [
      liveTokens,
      nightmare,
      onComplete,
      promptSeconds,
      promptStats.passed,
      puzzle.assertions.length,
      puzzle.id,
      puzzle.xp,
    ],
  );
  // Refs keep the countdown from resetting on every editor keystroke.
  const finishPromptRef = useRef(finishPrompt);
  finishPromptRef.current = finishPrompt;
  const promptAuditRef = useRef(promptAudit);
  promptAuditRef.current = promptAudit;
  const finishCodingRef = useRef(finishCoding);
  finishCodingRef.current = finishCoding;

  useEffect(() => {
    if (promptPhase !== "playing") return;
    if (promptSeconds <= 0) {
      finishPromptRef.current(false, promptAuditRef.current);
      return;
    }
    const t = setTimeout(() => setPromptSeconds((s) => Math.max(0, s - 1)), 1000);
    return () => clearTimeout(t);
  }, [promptPhase, promptSeconds]);

  const startPrompt = () => {
    promptRef.current = { attempts: 0, correct: 0, submitted: false };
    setPromptDraft(puzzle.draft);
    setPromptSelected([]);
    setPromptAudit(null);
    setPromptSolved(false);
    setPromptShare("");
    setPromptReceipt(null);
    setPromptStats({ attempts: 0, correct: 0, passed: 0, total: puzzle.assertions.length + 2 });
    setPromptSeconds(PROMPT_DURATION);
    setPromptPhase("playing");
  };

  const togglePromptPill = (id: string) => {
    if (promptPhase !== "playing" || promptSolved) return;
    setPromptSelected((prev) =>
      prev.includes(id) ? prev.filter((p) => p !== id) : [...prev, id],
    );
    setPromptAudit(null);
    setPromptTick((t) => t + 1);
  };

  const runPromptAudit = () => {
    if (promptPhase !== "playing" || promptSolved) return;
    const result = evaluateDailyPrompt(puzzle, promptDraft, promptSelected);
    setPromptAudit(result);
    promptRef.current.attempts += 1;
    if (result.correct) promptRef.current.correct += 1;
    setPromptStats({
      attempts: promptRef.current.attempts,
      correct: promptRef.current.correct,
      passed: result.passed,
      total: result.total,
    });
    if (result.correct) {
      finishPrompt(true, result);
    }
  };

  const codingElapsed = Math.max(0, CODING_DURATION - codingSeconds);
  const promptElapsed = Math.max(0, PROMPT_DURATION - promptSeconds);
  const codingPar = dailyPar("coding", nightmare);
  const promptPar = dailyPar("prompt", nightmare);
  const anyPlaying = codingPhase === "playing" || promptPhase === "playing";
  const shownCoding = pickEntry(codingReceipt, codingToday);
  const shownPrompt = pickEntry(promptReceipt, promptToday);

  const codingProgressBadge = codingToday?.solved ? (
    <span className="inline-flex items-center gap-1 font-mono text-[10px] lowercase text-success">
      <CheckCircle2 size={11} /> done today
    </span>
  ) : (
    <span className="font-mono text-[10px] lowercase text-muted">not done yet</span>
  );
  const promptProgressBadge = promptToday?.solved ? (
    <span className="inline-flex items-center gap-1 font-mono text-[10px] lowercase text-success">
      <CheckCircle2 size={11} /> done today
    </span>
  ) : (
    <span className="font-mono text-[10px] lowercase text-muted">not done yet</span>
  );

  return (
    <div className="space-y-6">
      <section className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="font-mono text-[11px] lowercase text-muted">
            <span className="text-accent">/</span> daily ritual · {today}
          </div>
          <h1 className="mt-2 font-mono text-2xl lowercase tracking-tight text-fg sm:text-[28px]">
            {nightmare ? "two nightmare dailies." : "two hard dailies."}
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">
            One coding incident and one prompt audit, both live today. Solve either to keep your
            streak. Solve both to light the 2x combo bonus. Solved dailies raise your Audit
            Rating; beating par earns a larger gain.
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-2 font-mono text-[11px] lowercase">
            <span className="rounded-full border border-line px-2 py-0.5 text-muted">
              audit rating <span className="text-fg">{rating}</span>
            </span>
            <span className="rounded-full border border-line px-2 py-0.5 text-muted">
              freezes <span className={freezes > 0 ? "text-fg" : "text-error"}>{freezes}/2</span>
            </span>
            <button
              type="button"
              onClick={() => onToggleNightmare(!nightmare)}
              disabled={anyPlaying}
              aria-pressed={nightmare}
              title="Nightmare hides counter-examples and raises the par. 1.5x daily XP and higher rating stakes."
              className={cn(
                "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 transition-colors disabled:cursor-not-allowed disabled:opacity-60",
                nightmare
                  ? "border-error/50 bg-error/[0.08] text-error"
                  : "border-line text-muted hover:border-accent/50 hover:text-fg",
              )}
            >
              nightmare / no-hints {nightmare ? "on" : "off"}
            </button>
          </div>
          {nightmare && (
            <p className="mt-2 max-w-2xl text-xs leading-relaxed text-error/90">
              Mastery tier: counter-examples and audit hints are hidden. Daily XP is 1.5x. Par is{" "}
              {codingPar.seconds}s / {codingPar.accuracy}% for coding and {promptPar.seconds}s /{" "}
              {promptPar.accuracy}% for the prompt audit.
            </p>
          )}
          {freezeNotice && (
            <p className="mt-2 inline-flex rounded-md border border-accent/30 bg-accent/[0.06] px-2.5 py-1 font-mono text-[11px] lowercase text-accent">
              {freezeNotice}
            </p>
          )}
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-[11px] lowercase text-muted">
            <span className="inline-flex items-center gap-1">
              <Flame size={12} className={streak > 0 ? "text-accent" : ""} /> streak{" "}
              <span className={streak > 0 ? "text-accent" : "text-fg"}>{streak}d</span>
            </span>
            <span
              className={cn(
                "inline-flex items-center gap-1 rounded-full border px-2 py-0.5",
                comboToday
                  ? "border-accent/50 bg-accent/10 text-accent"
                  : "border-line text-muted",
              )}
            >
              <Zap size={11} /> 2x daily combo {comboToday ? "lit" : "locked"}
            </span>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-3 font-mono text-[11px] lowercase">
          <span
            className={cn(
              "pill border",
              codingToday?.solved
                ? "border-success/50 bg-success/[0.08] text-success"
                : "border-line text-muted",
            )}
          >
            <Code2 size={11} /> coding
          </span>
          <span
            className={cn(
              "pill border",
              promptToday?.solved
                ? "border-success/50 bg-success/[0.08] text-success"
                : "border-line text-muted",
            )}
          >
            <FileText size={11} /> prompt
          </span>
        </div>
      </section>

      <div className="grid gap-6 xl:grid-cols-2">
        {/* ====================== DAILY CODING INCIDENT ====================== */}
        <section className="card quiet-in flex flex-col overflow-hidden">
          <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3 sm:px-5">
            <div className="flex min-w-0 items-center gap-2 font-mono text-xs lowercase">
              <Code2 size={14} className="shrink-0 text-code" />
              <span className="text-fg/90">daily coding incident</span>
              <span className="pill border border-accent/35 bg-accent/[0.06] text-accent">hard</span>
            </div>
            <div className="flex items-center gap-2">
              {codingPhase === "playing" ? (
                <span
                  className={cn(
                    "inline-flex items-center gap-1 font-mono text-[11px] lowercase",
                    codingSeconds <= 20 ? "text-error" : "text-accent",
                  )}
                >
                  <Timer size={12} /> {codingSeconds}s
                </span>
              ) : (
                codingProgressBadge
              )}
            </div>
          </div>

          {codingPhase === "playing" && (
            <div className="h-1 w-full bg-surface-2">
              <div
                className={cn(
                  "h-full transition-[width] duration-1000",
                  codingSeconds <= 20 ? "bg-error" : "bg-accent",
                )}
                style={{ width: `${(codingSeconds / CODING_DURATION) * 100}%` }}
              />
            </div>
          )}

          <div className="flex-1 space-y-4 p-4 sm:p-5">
            {codingPhase === "intro" && (
              <>
                <div>
                  <p className="font-mono text-base lowercase leading-snug tracking-tight text-fg">
                    {incident.title.toLowerCase()}
                  </p>
                  <p className="mt-1 text-sm leading-relaxed text-muted">{incident.summary}</p>
                </div>
                <div className="flex flex-wrap gap-2 font-mono text-[10px] lowercase text-muted">
                  <span className="pill border border-line">{incident.lang}</span>
                  <span className="pill border border-line">{incident.concept.toLowerCase()}</span>
                  <span className="pill border border-line">180 seconds</span>
                  <span
                    className={cn(
                      "pill border",
                      nightmare
                        ? "border-error/45 text-error"
                        : "border-accent/35 text-accent",
                    )}
                  >
                    {nightmare ? "nightmare" : "hard"} · +{dailyBaseXp(incident.xp, nightmare)} xp
                  </span>
                </div>
                <p className="font-mono text-[10px] lowercase text-muted">
                  par: ≤{codingPar.seconds}s · ≥{codingPar.accuracy}% accuracy · beat par for bonus
                  rating
                </p>
                <ol className="space-y-1.5 text-sm leading-relaxed text-muted">
                  <li>1. Predict how the incident fails.</li>
                  <li>2. Click the exact buggy line or lines.</li>
                  <li>3. Name the true root cause from the distractors.</li>
                </ol>
                <button type="button" onClick={startCoding} className="btn-primary">
                  <Play size={13} fill="currentColor" />{" "}
                  {codingToday?.solved ? "replay coding incident" : "start coding incident"}
                </button>
              </>
            )}

            {codingPhase === "playing" && (
              <>
                <div>
                  <div className="flex flex-wrap items-center gap-1.5 font-mono text-[10px] lowercase text-muted">
                    <span className="pill border border-line text-fg/80">{incident.title}</span>
                    <span
                      className={cn(
                        "pill border",
                        codingStep === "predict"
                          ? "border-accent/50 text-accent"
                          : "border-line opacity-60",
                      )}
                    >
                      1 predict
                    </span>
                    <span
                      className={cn(
                        "pill border",
                        codingStep === "lines"
                          ? "border-accent/50 text-accent"
                          : "border-line opacity-60",
                      )}
                    >
                      2 lines
                    </span>
                    <span
                      className={cn(
                        "pill border",
                        codingStep === "cause"
                          ? "border-accent/50 text-accent"
                          : "border-line opacity-60",
                      )}
                    >
                      3 cause
                    </span>
                  </div>
                  <p className="mt-2 text-sm leading-relaxed text-muted">{incident.summary}</p>
                </div>

                <CodeBlock
                  key={`${codingRun}-lines`}
                  code={incident.code}
                  lang={incident.lang}
                  title={`${incident.lang} · incident source`}
                  selectedLines={codingLines.map((n) => n - 1)}
                  wrongLines={codingWrongLines.map((n) => n - 1)}
                  onLineClick={
                    codingStep === "lines" ? (index) => toggleCodingLine(index + 1) : undefined
                  }
                />

                {codingStep === "predict" && (
                  <div className="space-y-2.5">
                    <p className="text-sm font-medium text-fg/90">{incident.predict.question}</p>
                    <div className="space-y-2">
                      {incident.predict.options.map((option, i) => (
                        <OptionButton
                          key={option.id}
                          index={i}
                          label={option.label}
                          state={
                            codingPredictErr && codingPredictPick === option.id ? "wrong" : "idle"
                          }
                          onClick={() => pickCodingPredict(option.id)}
                        />
                      ))}
                    </div>
                    {codingPredictErr && (
                      <CounterBox title="counter-example." text={codingPredictErr} />
                    )}
                  </div>
                )}

                {codingStep === "lines" && (
                  <div className="space-y-2.5">
                    <p className="text-sm leading-relaxed text-muted">
                      Click every buggy line in the code block above, then confirm.
                    </p>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-mono text-[11px] lowercase text-muted">
                        selected lines:{" "}
                        <span className="text-fg">
                          {codingLines.length ? codingLines.join(", ") : "none"}
                        </span>
                      </span>
                      <button
                        type="button"
                        onClick={confirmCodingLines}
                        disabled={codingLines.length === 0}
                        className="btn-primary px-3 py-1.5 text-xs"
                      >
                        confirm lines
                      </button>
                    </div>
                    {codingLineErr && <CounterBox title="counter-example." text={codingLineErr} />}
                  </div>
                )}

                {codingStep === "cause" && (
                  <div className="space-y-2.5">
                    <p className="text-sm font-medium text-fg/90">
                      Lines confirmed. What is the true root cause?
                    </p>
                    <div className="space-y-2">
                      {incident.causes.map((option, i) => (
                        <OptionButton
                          key={option.id}
                          index={i}
                          label={option.label}
                          state={
                            codingCauseErr && codingCausePick === option.id ? "wrong" : "idle"
                          }
                          onClick={() => pickCodingCause(option.id)}
                        />
                      ))}
                    </div>
                    {codingCauseErr && <CounterBox title="counter-example." text={codingCauseErr} />}
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3 font-mono text-[10px] lowercase text-muted">
                  <span>
                    accuracy{" "}
                    <span className="text-fg">
                      {codingStats.attempts > 0
                        ? Math.round((codingStats.correct / codingStats.attempts) * 100)
                        : 100}
                      %
                    </span>
                  </span>
                  <span>elapsed {codingElapsed}s</span>
                  <button
                    type="button"
                    onClick={() => {
                      codingRef.current.submitted = true;
                      setCodingPhase("intro");
                    }}
                    className="hover:text-fg"
                  >
                    <Kbd>esc</Kbd> pause
                  </button>
                </div>
              </>
            )}

            {codingPhase === "result" && (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-2 font-mono text-xs lowercase">
                  {codingSolved ? (
                    <span className="text-success">incident closed.</span>
                  ) : (
                    <span className="text-error">time.</span>
                  )}
                  {shownCoding?.nightmare && <span className="text-error">nightmare</span>}
                  {codingReceipt?.alreadyCompleted && (
                    <span className="text-muted">already credited today · replay only</span>
                  )}
                </div>
                <p className="text-sm leading-relaxed text-fg/90">{incident.explanation}</p>
                <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] lowercase">
                  <span className="pill border border-accent/35 bg-accent/[0.06] text-accent">
                    <Zap size={11} /> +{shownCoding?.xp ?? 0} xp
                  </span>
                  {!!shownCoding?.comboBonus && (
                    <span className="pill border border-accent/35 text-accent">
                      2x combo bonus +{shownCoding.comboBonus}
                    </span>
                  )}
                  {(shownCoding?.ratingDelta ?? 0) > 0 && (
                    <span className="pill border border-success/40 text-success">
                      rating +{shownCoding?.ratingDelta}
                    </span>
                  )}
                  {shownCoding?.parMet && (
                    <span className="pill border border-accent/40 text-accent">par met · bonus rating</span>
                  )}
                  <span className="pill border border-line text-muted">
                    {shownCoding?.score ?? codingStats.score}/{shownCoding?.total ?? 3} steps
                  </span>
                  <span className="pill border border-line text-muted">
                    accuracy {shownCoding?.accuracy ?? 0}%
                  </span>
                </div>
                {codingReceipt?.alreadyCompleted && (
                  <p className="text-xs leading-relaxed text-muted">
                    This daily is already solved today. Replays grant no extra XP, rating, combo or
                    streak credit.
                  </p>
                )}
                {(codingShare || shownCoding?.share) && (
                  <div className="code-surface rounded-md border border-line p-3 text-left">
                    <p className="whitespace-pre-wrap break-words font-mono text-xs leading-6 text-fg/80">
                      {shownCoding?.share || codingShare}
                    </p>
                  </div>
                )}
                <div className="flex flex-wrap items-center gap-2">
                  {(shownCoding?.share || codingShare) && (
                    <CopyButton
                      text={shownCoding?.share || codingShare}
                      label="copy coding result"
                    />
                  )}
                  <button type="button" onClick={startCoding} className="btn-quiet px-3 py-1.5 text-xs">
                    <RotateCcw size={13} /> run again (practice)
                  </button>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* ===================== DAILY PROMPT AUDIT & GOLF ===================== */}
        <section className="card quiet-in flex flex-col overflow-hidden">
          <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3 sm:px-5">
            <div className="flex min-w-0 items-center gap-2 font-mono text-xs lowercase">
              <FileText size={14} className="shrink-0 text-accent" />
              <span className="text-fg/90">daily prompt audit &amp; golf</span>
              <span className="pill border border-accent/35 bg-accent/[0.06] text-accent">hard</span>
            </div>
            <div className="flex items-center gap-2">
              {promptPhase === "playing" ? (
                <span
                  className={cn(
                    "inline-flex items-center gap-1 font-mono text-[11px] lowercase",
                    promptSeconds <= 20 ? "text-error" : "text-accent",
                  )}
                >
                  <Timer size={12} /> {promptSeconds}s
                </span>
              ) : (
                promptProgressBadge
              )}
            </div>
          </div>

          {promptPhase === "playing" && (
            <div className="h-1 w-full bg-surface-2">
              <div
                className={cn(
                  "h-full transition-[width] duration-1000",
                  promptSeconds <= 20 ? "bg-error" : "bg-accent",
                )}
                style={{ width: `${(promptSeconds / PROMPT_DURATION) * 100}%` }}
              />
            </div>
          )}

          <div className="flex-1 space-y-4 p-4 sm:p-5">
            {promptPhase === "intro" && (
              <>
                <div>
                  <p className="font-mono text-base lowercase leading-snug tracking-tight text-fg">
                    {puzzle.title.toLowerCase()}
                  </p>
                  <p className="mt-1 text-sm leading-relaxed text-muted">{puzzle.summary}</p>
                </div>
                <div className="flex flex-wrap gap-2 font-mono text-[10px] lowercase text-muted">
                  <span className="pill border border-line">{puzzle.concept.toLowerCase()}</span>
                  <span className="pill border border-line">budget {puzzle.budget} tok</span>
                  <span className="pill border border-line">240 seconds</span>
                  <span
                    className={cn(
                      "pill border",
                      nightmare
                        ? "border-error/45 text-error"
                        : "border-accent/35 text-accent",
                    )}
                  >
                    {nightmare ? "nightmare" : "hard"} · +{dailyBaseXp(puzzle.xp, nightmare)} xp
                  </span>
                </div>
                <p className="font-mono text-[10px] lowercase text-muted">
                  par: ≤{promptPar.seconds}s · ≥{promptPar.accuracy}% accuracy · beat par for bonus
                  rating
                </p>
                <p className="text-sm leading-relaxed text-muted">
                  Trim the draft in the editor, keep only the constraints that make it testable,
                  and pass every assertion inside the token budget.
                </p>
                <button type="button" onClick={startPrompt} className="btn-primary">
                  <Play size={13} fill="currentColor" />{" "}
                  {promptToday?.solved ? "replay prompt audit" : "start prompt audit"}
                </button>
              </>
            )}

            {promptPhase === "playing" && (
              <>
                <div className="flex items-center justify-between gap-2 font-mono text-[10px] lowercase text-muted">
                  <span className="pill border border-line text-fg/80">{puzzle.title}</span>
                  {promptSolved ? (
                    <span className="text-success">all checks pass</span>
                  ) : (
                    <span>audit in progress</span>
                  )}
                </div>

                <div className="flex items-center gap-3 rounded-lg border border-line bg-surface px-3.5 py-2.5">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-end justify-between font-mono text-[11px] lowercase text-muted">
                      <span>token budget</span>
                      <span className={cn(overBudget ? "text-error" : "text-fg")}>
                        {liveTokens} tok / {puzzle.budget}
                      </span>
                    </div>
                    <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-surface-2">
                      <div
                        className={cn(
                          "h-full rounded-full transition-[width] duration-300",
                          overBudget ? "bg-error" : "bg-accent",
                        )}
                        style={{
                          width: `${Math.min(100, (liveTokens / puzzle.budget) * 100)}%`,
                        }}
                      />
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  <label
                    htmlFor={`daily-golf-${puzzle.id}`}
                    className="block font-mono text-xs lowercase text-muted"
                  >
                    / prompt editor — cut the fluff, keep the constraints
                  </label>
                  <textarea
                    id={`daily-golf-${puzzle.id}`}
                    value={promptDraft}
                    onChange={(e) => {
                      setPromptDraft(e.target.value);
                      setPromptAudit(null);
                      setPromptTick((t) => t + 1);
                    }}
                    disabled={promptSolved}
                    rows={4}
                    spellCheck={false}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
                        e.preventDefault();
                        runPromptAudit();
                      }
                    }}
                    className="code-surface w-full resize-y rounded-lg border border-line px-3.5 py-3 font-mono text-sm leading-7 text-fg outline-none transition-shadow duration-150 placeholder:text-muted/60 focus:border-accent/60 focus:ring-1 focus:ring-accent/40 disabled:opacity-70"
                  />
                  <p className="font-mono text-[10px] lowercase text-muted">
                    <Kbd>ctrl</Kbd> + <Kbd>enter</Kbd> runs the audit
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  {puzzle.pills.map((pill, i) => {
                    const on = promptSelected.includes(pill.id);
                    return (
                      <button
                        key={pill.id}
                        type="button"
                        onClick={() => togglePromptPill(pill.id)}
                        disabled={promptSolved}
                        aria-pressed={on}
                        className={cn(
                          "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 font-mono text-[11px] lowercase leading-none transition-colors duration-150 disabled:opacity-60",
                          on
                            ? "border-accent/60 bg-accent/10 text-accent"
                            : "border-line bg-surface text-muted hover:border-accent/40 hover:text-fg",
                        )}
                      >
                        <span className="opacity-60">{i + 1}</span>
                        {pill.label}
                        <span className="opacity-60">+{pill.tokens}t</span>
                      </button>
                    );
                  })}
                </div>

                {promptAudit && (
                  <div className="space-y-2">
                    <div
                      className={cn(
                        "rounded-lg border px-3.5 py-2.5",
                        promptAudit.correct
                          ? "border-success/40 bg-success/[0.07]"
                          : "border-error/40 bg-error/[0.07]",
                      )}
                    >
                      <p className="font-mono text-[11px] lowercase text-fg">
                        {promptAudit.correct ? (
                          <span className="text-success">
                            all {promptAudit.total} checks pass. prompt locked.
                          </span>
                        ) : (
                          <span className="text-error">
                            {promptAudit.passed}/{promptAudit.total} checks pass. fix the failed
                            ones.
                          </span>
                        )}
                      </p>
                    </div>
                    <ul className="space-y-1.5">
                      {promptAudit.assertions.map((assertion) => (
                        <li
                          key={assertion.id}
                          className={cn(
                            "rounded-md border px-3 py-2 text-xs leading-relaxed",
                            assertion.pass
                              ? "border-success/30 bg-success/[0.05]"
                              : "border-error/35 bg-error/[0.05]",
                          )}
                        >
                          <span className="flex items-center gap-1.5 font-mono text-[11px] lowercase">
                            {assertion.pass ? (
                              <Check size={12} className="text-success" />
                            ) : (
                              <X size={12} className="text-error" />
                            )}
                            <span className={assertion.pass ? "text-success" : "text-error"}>
                              {assertion.label}
                            </span>
                          </span>
                          {!assertion.pass && (
                            <p className="mt-1 text-muted">
                              {nightmare
                                ? "nightmare / no-hints: audit hint hidden. Re-read the failed check."
                                : `counter-example: ${assertion.hint}`}
                            </p>
                          )}
                        </li>
                      ))}
                      <li
                        className={cn(
                          "flex items-center gap-1.5 rounded-md border px-3 py-2 font-mono text-[11px] lowercase",
                          promptAudit.budgetOk
                            ? "border-success/30 bg-success/[0.05] text-success"
                            : "border-error/35 bg-error/[0.05] text-error",
                        )}
                      >
                        {promptAudit.budgetOk ? <Check size={12} /> : <X size={12} />}
                        {promptAudit.tokens} tokens vs {puzzle.budget} budget
                      </li>
                      <li
                        className={cn(
                          "flex items-center gap-1.5 rounded-md border px-3 py-2 font-mono text-[11px] lowercase",
                          promptAudit.exactPills
                            ? "border-success/30 bg-success/[0.05] text-success"
                            : "border-error/35 bg-error/[0.05] text-error",
                        )}
                      >
                        {promptAudit.exactPills ? <Check size={12} /> : <X size={12} />}
                        {promptAudit.requiredOk
                          ? promptAudit.exactPills
                            ? "exact constraint set"
                            : "extra constraints add weight"
                          : "key constraints are missing"}
                      </li>
                    </ul>
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
                  <span className="font-mono text-[10px] lowercase text-muted">
                    accuracy{" "}
                    <span className="text-fg">
                      {promptStats.attempts > 0
                        ? Math.round((promptStats.correct / promptStats.attempts) * 100)
                        : 100}
                      %
                    </span>{" "}
                    · elapsed {promptElapsed}s
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        promptRef.current.submitted = true;
                        setPromptPhase("intro");
                      }}
                      className="font-mono text-[10px] lowercase text-muted hover:text-fg"
                    >
                      <Kbd>esc</Kbd> pause
                    </button>
                    <button
                      type="button"
                      onClick={runPromptAudit}
                      disabled={promptSolved}
                      className="btn-primary px-3 py-1.5 text-xs"
                    >
                      run audit
                    </button>
                  </div>
                </div>
              </>
            )}

            {promptPhase === "result" && (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-2 font-mono text-xs lowercase">
                  {promptSolved ? (
                    <span className="text-success">prompt audit cleared.</span>
                  ) : (
                    <span className="text-error">time.</span>
                  )}
                  {shownPrompt?.nightmare && <span className="text-error">nightmare</span>}
                  {promptReceipt?.alreadyCompleted && (
                    <span className="text-muted">already credited today · replay only</span>
                  )}
                </div>
                <p className="text-sm leading-relaxed text-fg/90">{puzzle.explanation}</p>
                <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] lowercase">
                  <span className="pill border border-accent/35 bg-accent/[0.06] text-accent">
                    <Zap size={11} /> +{shownPrompt?.xp ?? 0} xp
                  </span>
                  {!!shownPrompt?.comboBonus && (
                    <span className="pill border border-accent/35 text-accent">
                      2x combo bonus +{shownPrompt.comboBonus}
                    </span>
                  )}
                  {(shownPrompt?.ratingDelta ?? 0) > 0 && (
                    <span className="pill border border-success/40 text-success">
                      rating +{shownPrompt?.ratingDelta}
                    </span>
                  )}
                  {shownPrompt?.parMet && (
                    <span className="pill border border-accent/40 text-accent">par met · bonus rating</span>
                  )}
                  <span className="pill border border-line text-muted">
                    {shownPrompt?.score ?? promptStats.passed}/{shownPrompt?.total ?? promptStats.total}{" "}
                    checks
                  </span>
                  <span className="pill border border-line text-muted">
                    {shownPrompt?.tokens ?? 0} tok · accuracy {shownPrompt?.accuracy ?? 0}%
                  </span>
                </div>
                {promptReceipt?.alreadyCompleted && (
                  <p className="text-xs leading-relaxed text-muted">
                    This daily is already solved today. Replays grant no extra XP, rating, combo or
                    streak credit.
                  </p>
                )}
                {(promptShare || shownPrompt?.share) && (
                  <div className="code-surface rounded-md border border-line p-3 text-left">
                    <p className="whitespace-pre-wrap break-words font-mono text-xs leading-6 text-fg/80">
                      {shownPrompt?.share || promptShare}
                    </p>
                  </div>
                )}
                <div className="flex flex-wrap items-center gap-2">
                  {(shownPrompt?.share || promptShare) && (
                    <CopyButton
                      text={shownPrompt?.share || promptShare}
                      label="copy prompt result"
                    />
                  )}
                  <button type="button" onClick={startPrompt} className="btn-quiet px-3 py-1.5 text-xs">
                    <RotateCcw size={13} /> run again (practice)
                  </button>
                </div>
              </div>
            )}
          </div>
        </section>
      </div>

      {comboToday && (
        <section className="quiet-in rounded-xl border border-accent/40 bg-accent/[0.06] px-5 py-3 font-mono text-xs lowercase text-accent">
          <Zap size={12} className="mr-1.5 inline" /> 2x daily combo bonus earned today: both
          dailies are complete. Your streak is safe.
        </section>
      )}
    </div>
  );
}
