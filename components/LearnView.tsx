"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowRight, Check, Code2, Lock, Play, Trophy } from "lucide-react";
import type { Exercise, LangId, Track } from "@/lib/types";
import { LANGUAGES, LANG_INFO, ROSETTA_EXAMPLES, tiersFor } from "@/data/curriculum";
import { DRILLS, calibrationDrills, drillsFor } from "@/data/drills";
import { SpeedSprint } from "@/components/SpeedSprint";
import { CodeBlock } from "@/components/CodeBlock";
import { cn } from "@/lib/utils";
import { firstTimeExerciseXp } from "@/lib/xp";

interface LearnViewProps {
  track: Track;
  language: LangId;
  completed: string[];
  currentUnit: number;
  langPercents: Record<LangId, number>;
  strict: boolean;
  bonusCapRemaining: number;
  onLanguageChange: (lang: LangId) => void;
  onStart: (exercise: Exercise, index: number, total: number) => void;
  onOpenDeck: () => void;
  onSpeedXp: (amount: number) => number;
}

type Mode = "drill" | "boss" | "speed";
const MODES: Mode[] = ["drill", "boss", "speed"];

function FilterGroup({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <span className="mr-1 w-12 font-mono text-[11px] lowercase tracking-wide text-muted">
        {label}
      </span>
      {children}
    </div>
  );
}

function FilterPill({
  active,
  onClick,
  children,
  title,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
  title?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={title}
      aria-pressed={active}
      className={cn(
        "inline-flex h-8 items-center gap-1.5 rounded-lg border px-3 font-mono text-xs lowercase transition-colors duration-150",
        active
          ? "border-accent/50 bg-accent/10 text-accent"
          : "border-transparent text-muted hover:border-line hover:bg-surface-2/60 hover:text-fg",
      )}
    >
      {children}
    </button>
  );
}

export function LearnView({
  track,
  language,
  completed,
  currentUnit,
  langPercents,
  strict,
  bonusCapRemaining,
  onLanguageChange,
  onStart,
  onOpenDeck,
  onSpeedXp,
}: LearnViewProps) {
  const isCoding = track === "coding";
  const [pickedTier, setPickedTier] = useState<number | null>(null);
  const [mode, setMode] = useState<Mode>("drill");
  const calibrationKey = `vibecheck:calibration:${language}`;
  const [calibrationSkipped, setCalibrationSkipped] = useState(false);

  useEffect(() => {
    if (!isCoding) {
      setCalibrationSkipped(false);
      return;
    }
    try {
      const saved = window.localStorage.getItem(calibrationKey);
      setCalibrationSkipped(saved === "skipped" || saved === "done");
    } catch {
      setCalibrationSkipped(false);
    }
  }, [calibrationKey, isCoding]);

  const calibration = useMemo(
    () => (isCoding ? calibrationDrills(language) : []),
    [isCoding, language],
  );

  const tierGroups = useMemo(
    () =>
      tiersFor(track, language).map((tier) => ({
        tier,
        exercises: drillsFor(track, tier.id, language),
      })),
    [track, language],
  );

  const isTierUnlocked = (tierId: number) => {
    if (tierId === 1) return true;
    const prev = tierGroups.find((g) => g.tier.id === tierId - 1);
    if (!prev) return true;
    if (prev.exercises.length === 0) return true;
    const done = prev.exercises.filter((e) => completed.includes(e.id)).length;
    return done >= Math.ceil(prev.exercises.length * 0.6);
  };

  const suggestedTierId = useMemo(() => {
    for (const g of tierGroups) {
      if (!isTierUnlocked(g.tier.id)) break;
      if (g.exercises.some((e) => !completed.includes(e.id))) return g.tier.id;
    }
    return tierGroups[tierGroups.length - 1]?.tier.id ?? 1;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tierGroups, completed]);

  const preferredUnit =
    currentUnit >= 1 && isTierUnlocked(currentUnit) ? currentUnit : suggestedTierId;
  const activeTierId = pickedTier ?? preferredUnit;
  const activeGroup = tierGroups.find((g) => g.tier.id === activeTierId) ?? tierGroups[0];
  const tier = activeGroup.tier;
  const allExercises = activeGroup.exercises;
  const doneCount = allExercises.filter((e) => completed.includes(e.id)).length;
  const tierPercent = Math.round((doneCount / Math.max(1, allExercises.length)) * 100);
  const locked = !isTierUnlocked(activeTierId);

  const nextUp = useMemo(() => {
    for (const g of tierGroups) {
      if (!isTierUnlocked(g.tier.id)) break;
      const idx = g.exercises.findIndex((e) => !completed.includes(e.id));
      if (idx !== -1) {
        return {
          exercise: g.exercises[idx],
          index: idx,
          total: g.exercises.length,
          tierId: g.tier.id,
        };
      }
    }
    return null;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tierGroups, completed]);

  const trackTotal = tierGroups.reduce((sum, g) => sum + g.exercises.length, 0);
  const trackDone = tierGroups.reduce(
    (sum, g) => sum + g.exercises.filter((e) => completed.includes(e.id)).length,
    0,
  );
  const trackPercent = Math.round((trackDone / Math.max(1, trackTotal)) * 100);

  const drillExercises = allExercises.filter((e) => (e.mode ?? "drill") !== "boss");
  const bossVisible = allExercises.filter((e) => e.mode === "boss");
  const visible = mode === "boss" ? bossVisible : drillExercises;
  const bossExercise = bossVisible[0];
  const capstoneExercise = allExercises.find((e) => e.capstone);
  const tierOneDone = tierGroups[0]
    ? tierGroups[0].exercises.filter((e) => completed.includes(e.id)).length
    : 0;
  const calibrationCleared =
    calibrationSkipped ||
    (calibration.length > 0 && calibration.every((e) => completed.includes(e.id)));
  const showCalibration = isCoding && calibration.length > 0 && !calibrationCleared && tierOneDone === 0;
  const skipCalibration = () => {
    try {
      window.localStorage.setItem(calibrationKey, "skipped");
    } catch {
      /* storage may be blocked */
    }
    setCalibrationSkipped(true);
  };

  const speedPool = useMemo(() => {
        const inTrack = DRILLS.filter(
        (d) =>
          d.track === track &&
          (d.kind === "predict" || d.kind === "predict_output") &&
          (d.options?.length ?? 0) > 0 &&
          d.tier >= 1 &&
          (track === "prompt" || d.lang === language),
      );
    const inTier = inTrack.filter((d) => d.tier === activeTierId);
    return inTier.length ? inTier : inTrack;
  }, [track, language, activeTierId]);

  const lensShort = LANG_INFO[language]?.short ?? "py";
  const langLabel = LANG_INFO[language]?.label ?? "python";
  const sectionLabel = isCoding ? `coding literacy · ${langLabel}` : "prompt engineering";
  const summary =
    mode === "speed"
      ? `${speedPool.length} quick-fire questions`
      : `${visible.length} shown / ${allExercises.length} total`;
  const compareExample = ROSETTA_EXAMPLES[(activeTierId - 1) % ROSETTA_EXAMPLES.length];

  return (
    <div className="space-y-8">
      {/* Obvious start / continue CTA, bound to the active track and language */}
      {nextUp ? (
        <button
          type="button"
          onClick={() => {
            setPickedTier(nextUp.tierId);
            onStart(nextUp.exercise, nextUp.index, nextUp.total);
          }}
          className="group card flex w-full items-center justify-between gap-5 p-6 text-left transition-colors duration-150 hover:border-accent/50 sm:p-8"
        >
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] lowercase text-muted">
              <span className={isCoding ? "text-code" : "text-accent"}>{sectionLabel}</span>
              <span className="text-muted/50">/</span>
              <span>
                tier {String(nextUp.tierId).padStart(2, "0")} ·{" "}
                {nextUp.exercise.kind.replace(/_/g, " ")}
              </span>
              {nextUp.exercise.mode === "boss" && (
                <span className="pill border border-accent/40 bg-accent/[0.05] text-accent">
                  boss
                </span>
              )}
            </div>
            <div className="mt-2 font-mono text-lg lowercase leading-snug tracking-tight text-fg sm:text-xl">
              continue: <span className="text-accent">{nextUp.exercise.title.toLowerCase()}</span>
            </div>
            <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-muted">
              {nextUp.exercise.prompt}
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-3 font-mono text-[11px] lowercase text-muted">
              <span>
                lesson {nextUp.index + 1} of {nextUp.total} in this unit
              </span>
              <span className="text-muted/50">·</span>
              <span>
                {trackDone}/{trackTotal} lessons clear ({trackPercent}%)
              </span>
              <span className="text-muted/50">·</span>
              <span>{trackPercent}% of {isCoding ? langLabel : "prompt track"}</span>
            </div>
          </div>
          <span className="btn-primary hidden shrink-0 sm:inline-flex">
            <Play size={13} fill="currentColor" />
            {trackDone === 0 ? "start" : "continue"}
            <ArrowRight
              size={15}
              className="transition-transform duration-150 group-hover:translate-x-0.5"
            />
          </span>
          <span className="btn-primary shrink-0 px-3 sm:hidden">
            <Play size={13} fill="currentColor" />
            <ArrowRight size={14} />
          </span>
        </button>
      ) : (
        <button
          type="button"
          onClick={onOpenDeck}
          className="card flex w-full items-center justify-between gap-5 p-6 text-left transition-colors duration-150 hover:border-accent/50 sm:p-8"
        >
          <div>
            <div className="font-mono text-[11px] lowercase text-accent">track complete</div>
            <div className="mt-2 font-mono text-lg lowercase tracking-tight text-fg sm:text-xl">
              every tier clear. review your jargon deck.
            </div>
            <p className="mt-1.5 text-sm leading-relaxed text-muted">
              You cleared {trackDone} of {trackTotal} lessons in {sectionLabel}.
            </p>
          </div>
          <span className="btn-primary shrink-0">
            <Trophy size={14} /> review cards <ArrowRight size={14} />
          </span>
        </button>
      )}

      {/* Tier 0 onboarding calibration: optional, skippable, default start stays Tier 1. */}
      {showCalibration && (
        <section className="card flex flex-col gap-4 border-accent/25 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] lowercase text-muted">
              <span className="text-accent">tier 00 · onboarding calibration</span>
              <span className="text-muted/50">/</span>
              <span>{langLabel} only</span>
            </div>
            <p className="mt-1.5 text-sm leading-relaxed text-fg/90">
              Three quick {langLabel} checks. Take them to confirm your starting point, or skip
              straight to Tier 01. Tier 01 is unlocked either way.
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onStart(calibration[0], 0, calibration.length)}
              className="btn-primary px-3 py-1.5 text-xs"
            >
              <Play size={12} fill="currentColor" /> start calibration
            </button>
            <button
              type="button"
              onClick={skipCalibration}
              className="btn-quiet px-3 py-1.5 text-xs"
            >
              skip to tier 01
            </button>
          </div>
        </section>
      )}

      {/* Inline filter bar: tier, language, mode */}
      <div className="card px-5 py-4 sm:px-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:flex-wrap lg:items-center lg:gap-x-8">
          <FilterGroup label="tier">
            {tierGroups.map((g) => {
              const t = g.tier;
              const unlocked = isTierUnlocked(t.id);
              return (
                <FilterPill
                  key={t.id}
                  active={activeTierId === t.id}
                  onClick={() => setPickedTier(t.id)}
                  title={`tier ${String(t.id).padStart(2, "0")} · ${t.rank.toLowerCase()}${unlocked ? "" : " · locked"}`}
                >
                  {String(t.id).padStart(2, "0")}
                  {!unlocked && <Lock size={9} className="opacity-60" />}
                </FilterPill>
              );
            })}
          </FilterGroup>

          <FilterGroup label="lang">
            {LANGUAGES.map((lens) => (
              <FilterPill
                key={lens.id}
                active={language === lens.id}
                onClick={() => onLanguageChange(lens.id)}
                title={`show ${lens.label} only · ${langPercents[lens.id] ?? 0}% complete`}
              >
                {lens.short} · {langPercents[lens.id] ?? 0}%
              </FilterPill>
            ))}
          </FilterGroup>

          <FilterGroup label="mode">
            {MODES.map((m) => (
              <FilterPill key={m} active={mode === m} onClick={() => setMode(m)}>
                {m}
              </FilterPill>
            ))}
          </FilterGroup>
        </div>
      </div>

      <div className="-mt-4 flex flex-wrap items-center justify-between gap-2 px-1 font-mono text-[11px] lowercase text-muted">
        <span>
          {sectionLabel} <span className="text-muted/50">/</span> tier{" "}
          {String(activeTierId).padStart(2, "0")} · {tier.rank.toLowerCase()}
          {isCoding && mode === "drill" && (
            <>
              {" "}
              <span className="text-muted/50">/</span> {lensShort} only
            </>
          )}
        </span>
        <span>{summary}</span>
      </div>

      {/* Tier header */}
      <section className="quiet-in flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
        <div className="max-w-2xl">
          <div className="flex flex-wrap items-center gap-2 font-mono text-xs lowercase text-muted">
            <span className={isCoding ? "text-code" : "text-accent"}>{sectionLabel}</span>
            <span className="text-muted/50">/</span>
            <span>
              tier {String(tier.id).padStart(2, "0")} · {tier.rank.toLowerCase()}
            </span>
          </div>
          <h1 className="mt-3 font-mono text-2xl lowercase leading-tight tracking-tight text-fg sm:text-[30px]">
            {tier.name}
          </h1>
          <p className="mt-3 text-[15px] leading-relaxed text-muted">{tier.blurb}</p>
          <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1.5 font-mono text-[11px] lowercase text-muted">
            {tier.skills.map((skill) => (
              <span key={skill}>#{skill.toLowerCase()}</span>
            ))}
          </div>
          {(bossExercise || capstoneExercise) && (
            <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[11px] lowercase text-muted">
              {bossExercise && (
                <span>
                  boss checkpoint:{" "}
                  <span className="text-accent">{bossExercise.title.toLowerCase()}</span>
                </span>
              )}
              {capstoneExercise && (
                <span>
                  capstone audit lens:{" "}
                  <span className="text-code">
                    {(capstoneExercise.auditLens ?? "cross-boundary").toLowerCase()}
                  </span>
                </span>
              )}
            </div>
          )}
          <div className="mt-5 flex items-center gap-3 font-mono text-[11px] lowercase text-muted">
            <span>
              {doneCount}/{allExercises.length} in this unit
            </span>
            <div className="h-1 w-40 overflow-hidden rounded-full bg-surface-2">
              <div
                className="h-full rounded-full bg-accent transition-[width] duration-500 ease-out"
                style={{ width: `${tierPercent}%` }}
              />
            </div>
            <span>{tierPercent}%</span>
          </div>
        </div>
      </section>

      {/* Lesson list / speed run */}
      <section className="card quiet-in overflow-hidden">
        <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-3.5 font-mono text-[11px] lowercase text-muted sm:px-6">
          <span>
            <span className="text-accent">/</span>{" "}
            {mode === "boss" ? "boss challenge" : mode === "speed" ? "speed run" : "lessons"}
          </span>
          <span>
            {doneCount}/{allExercises.length} done · {tierPercent}%
          </span>
        </div>

        {locked && (
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 border-b border-line bg-surface-2/40 px-5 py-3.5 text-sm text-muted sm:px-6">
            <Lock size={13} />
            Clear 60% of tier {String(activeTierId - 1).padStart(2, "0")} in {langLabel} to unlock
            this tier.
            <button
              type="button"
              onClick={() => setPickedTier(Math.max(1, activeTierId - 1))}
              className="font-mono text-xs lowercase text-accent hover:underline"
            >
              go to tier {String(Math.max(1, activeTierId - 1)).padStart(2, "0")} →
            </button>
          </div>
        )}

        {mode === "speed" ? (
          <SpeedSprint
            key={`${track}-${language}-${activeTierId}`}
            track={track}
            tierId={activeTierId}
            pool={speedPool}
            onAwardXp={onSpeedXp}
            bonusCapRemaining={bonusCapRemaining}
            onExit={() => setMode("drill")}
          />
        ) : visible.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="font-mono text-sm lowercase text-muted">
              nothing in {mode} mode for tier {String(activeTierId).padStart(2, "0")} yet.
            </p>
            {mode === "boss" && (
              <button
                type="button"
                onClick={() => setMode("drill")}
                className="btn-quiet mt-4 px-4 py-2 text-xs"
              >
                back to drills
              </button>
            )}
          </div>
        ) : (
          <div className="divide-y divide-line">
            {visible.map((exercise) => {
              const idx = allExercises.findIndex((e) => e.id === exercise.id);
              const done = completed.includes(exercise.id);
              const isNext = nextUp?.exercise.id === exercise.id;
              const lang =
                exercise.lang === "javascript"
                  ? "js"
                  : exercise.lang === "python"
                    ? "py"
                    : exercise.lang === "plain" || !exercise.lang
                      ? "plain"
                      : exercise.lang;
              return (
                <button
                  key={exercise.id}
                  type="button"
                  disabled={locked}
                  onClick={() => onStart(exercise, idx, allExercises.length)}
                  className={cn(
                    "group flex w-full items-center gap-4 px-5 py-4 text-left transition-colors duration-150 sm:px-6 sm:py-5",
                    locked ? "cursor-not-allowed opacity-45" : "hover:bg-surface-2/50",
                    isNext && !locked && "bg-accent/[0.04]",
                  )}
                >
                  <span className="flex w-6 shrink-0 justify-center font-mono text-xs text-muted">
                    {done ? (
                      <Check size={15} className="text-success" />
                    ) : locked ? (
                      <Lock size={13} />
                    ) : (
                      String(idx + 1).padStart(2, "0")
                    )}
                  </span>

                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                      <span className="text-[15px] font-medium leading-snug text-fg">
                        {exercise.title}
                      </span>
                      {exercise.mode === "boss" && (
                        <span className="pill border border-accent/35 bg-accent/[0.05] text-accent">
                          {exercise.capstone ? "capstone" : "boss"}
                        </span>
                      )}
                      {exercise.capstone && (
                        <span className="pill border border-code/35 bg-code/[0.05] text-code">
                          {exercise.auditLens?.toLowerCase() ?? "cross-boundary"}
                        </span>
                      )}
                      {isNext && !locked && (
                        <span className="font-mono text-[11px] lowercase text-accent">
                          start here
                        </span>
                      )}
                    </span>
                    <span className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 font-mono text-[11px] lowercase text-muted">
                      <span className={isCoding ? "text-code/90" : "text-accent/90"}>
                        {exercise.kind.replace(/_/g, " ")}
                      </span>
                      <span className="text-muted/50">·</span>
                      <span>{lang}</span>
                      <span className="text-muted/50">·</span>
                      <span>{exercise.concept.toLowerCase()}</span>
                      <span className="text-muted/50">·</span>
                      <span>
                        +{firstTimeExerciseXp(exercise.xp, {
                          boss: exercise.mode === "boss",
                          strict,
                        })}{" "}
                        xp
                      </span>
                    </span>
                  </span>

                  <span className="shrink-0 font-mono text-[11px] lowercase">
                    {done ? (
                      <span className="text-success">done</span>
                    ) : locked ? null : (
                      <ArrowRight
                        size={15}
                        className="text-muted opacity-0 transition-all duration-150 group-hover:translate-x-0.5 group-hover:opacity-100"
                      />
                    )}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* Cross-language comparison is strictly opt-in and collapsed. */}
      {isCoding && (
        <details className="card group px-5 py-4 sm:px-6">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-3 font-mono text-xs lowercase text-muted transition-colors hover:text-fg">
            <span className="flex items-center gap-2">
              <Code2 size={13} className="text-accent" />
              compare syntax <span className="text-muted/60">(opt-in)</span>
            </span>
            <span className="hidden text-[11px] sm:inline">
              {compareExample.title.toLowerCase()} · {langLabel} is active
            </span>
          </summary>
          <p className="mt-3 text-sm leading-relaxed text-muted">
            The main feed shows {langLabel} only. Open this drawer to compare the same idea in
            other languages.
          </p>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {compareExample.panels.map((panel) => (
              <div
                key={panel.lang}
                className={cn("space-y-2", panel.lang === language ? "opacity-100" : "opacity-75")}
              >
                <div className="flex items-center justify-between px-0.5 font-mono text-[10px] lowercase text-muted">
                  <span className={panel.lang === language ? "text-accent" : ""}>
                    {LANG_INFO[panel.lang].label}
                    {panel.lang === language ? " · active" : ""}
                  </span>
                  <span>{panel.lang === language ? "" : "reference only"}</span>
                </div>
                <CodeBlock code={panel.code} lang={panel.lang} />
              </div>
            ))}
          </div>
        </details>
      )}

      <p className="px-1 font-mono text-[11px] lowercase leading-relaxed text-muted">
        logic first · jargon after · syntax last. tier {String(activeTierId).padStart(2, "0")}{" "}
        opens after 60% of the tier before it.
      </p>
    </div>
  );
}
