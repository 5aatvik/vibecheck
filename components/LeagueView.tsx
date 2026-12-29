"use client";

import { useMemo } from "react";
import { Crown, Flame, Medal, ShieldAlert, TrendingDown, TrendingUp, Users } from "lucide-react";
import { cn } from "@/lib/utils";

const COHORT_SIZE = 9;
const PROMOTE_COUNT = 5;
const DEMOTE_COUNT = 2;

interface PreviewRival {
  id: string;
  name: string;
  initials: string;
  xp: number;
  accuracy: number;
  atMs: number;
}

export interface LeagueRow {
  id: string;
  name: string;
  initials: string;
  xp: number;
  accuracy: number;
  atMs: number;
  rating?: number;
  you: boolean;
}

function hashString(value: string) {
  let h = 2166136261;
  for (let i = 0; i < value.length; i += 1) {
    h ^= value.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function seededUnit(seed: string) {
  return hashString(seed) / 0xffffffff;
}

const RIVAL_NAMES = [
  ["Ava", "AV"],
  ["Leo", "LE"],
  ["Mina", "MI"],
  ["Sam", "SA"],
  ["Noor", "NO"],
  ["Kai", "KA"],
  ["Ada", "AD"],
  ["Zoe", "ZO"],
  ["Ivo", "IV"],
] as const;

/**
 * Deterministic sort: weekly XP, then accuracy, then earliest completion
 * timestamp, then handle. Never depends on array order so ranks cannot flicker.
 */
export function compareLeagueRows(a: LeagueRow, b: LeagueRow) {
  if (b.xp !== a.xp) return b.xp - a.xp;
  if (b.accuracy !== a.accuracy) return b.accuracy - a.accuracy;
  if (a.atMs !== b.atMs) return a.atMs - b.atMs;
  return a.name.localeCompare(b.name) || a.id.localeCompare(b.id);
}

export function buildPreviewRivals(weekKey: string): PreviewRival[] {
  const [y, m, d] = weekKey.split("-").map(Number);
  const monday = new Date(y || 2026, (m || 1) - 1, d || 1).getTime();
  return RIVAL_NAMES.slice(0, COHORT_SIZE).map(([name, initials], i) => {
    const seed = `${weekKey}:${name}:${i}`;
    const xp = Math.round(20 + seededUnit(`${seed}:xp`) * 360);
    const accuracy = Math.round(68 + seededUnit(`${seed}:acc`) * 32);
    const minutes = Math.round(seededUnit(`${seed}:at`) * 60 * 24);
    return {
      id: `preview-${name.toLowerCase()}`,
      name,
      initials,
      xp,
      accuracy,
      atMs: monday + minutes * 60_000,
    };
  });
}

function safeNumber(value: unknown, fallback = 0) {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

function clampPercent(value: unknown) {
  return Math.min(100, Math.max(0, Math.round(safeNumber(value, 0))));
}

export function LeagueView({
  weeklyXp,
  rating,
  accuracy,
  streak,
  weekKey,
  completedAtMs,
}: {
  weeklyXp: number;
  rating: number;
  accuracy: number;
  streak: number;
  weekKey: string;
  completedAtMs: number | null;
}) {
  const xp = Math.max(0, Math.round(safeNumber(weeklyXp, 0)));
  const safeAccuracy = clampPercent(accuracy);
  const safeRating = Math.max(0, Math.round(safeNumber(rating, 1000)));
  const safeStreak = Math.max(0, Math.floor(safeNumber(streak, 0)));

  const rows = useMemo<LeagueRow[]>(() => {
    const you: LeagueRow = {
      id: "you",
      name: "You",
      initials: "YOU",
      xp,
      accuracy: safeAccuracy,
      atMs: typeof completedAtMs === "number" && Number.isFinite(completedAtMs)
        ? completedAtMs
        : Number.MAX_SAFE_INTEGER,
      rating: safeRating,
      you: true,
    };
    const rivals: LeagueRow[] = buildPreviewRivals(weekKey).map((rival) => ({
      ...rival,
      you: false,
    }));
    return [...rivals, you].sort(compareLeagueRows);
  }, [xp, safeAccuracy, safeRating, completedAtMs, weekKey]);

  const yourRank = Math.max(1, rows.findIndex((r) => r.you) + 1);
  const top = Math.max(1, rows[0]?.xp ?? 0);
  const promoted = yourRank <= PROMOTE_COUNT;
  const demoted = yourRank > rows.length - DEMOTE_COUNT;
  const yourRow = rows[yourRank - 1];

  return (
    <div className="space-y-6">
      <section className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-xl">
          <div className="font-mono text-[11px] lowercase text-muted">
            <span className="text-accent">/</span> weekly cohort · week of {weekKey}
          </div>
          <h1 className="mt-2 font-mono text-2xl lowercase tracking-tight text-fg sm:text-[28px]">
            league.
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            The week runs Monday 00:00 to Sunday 23:59 on this device&apos;s local calendar. Top{" "}
            {PROMOTE_COUNT} promote; bottom {DEMOTE_COUNT} demote. Ties break by accuracy, then
            earliest completion, then handle.
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-x-5 gap-y-1 font-mono text-[11px] lowercase text-muted">
          <div>
            rank <span className="text-accent">#{yourRank}</span>
          </div>
          <div>
            weekly xp <span className="text-fg">{xp}</span>
          </div>
          <div>
            rating <span className="text-fg">{safeRating}</span>
          </div>
          <div className="inline-flex items-center gap-1">
            <Flame size={12} className={safeStreak > 0 ? "text-accent" : ""} />{" "}
            <span className="text-fg">{safeStreak}d</span>
          </div>
        </div>
      </section>

      <section className="card flex flex-col gap-3 px-4 py-3 font-mono text-[11px] lowercase sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-muted">
          <span className="text-fg/90">your live row</span>
          <span>
            rank <span className="text-accent">#{yourRank}</span>
          </span>
          <span>
            weekly xp <span className="text-fg">{yourRow?.xp ?? 0}</span>
          </span>
          <span>
            accuracy <span className="text-fg">{yourRow?.accuracy ?? 0}%</span>
          </span>
          <span>
            rating <span className="text-fg">{safeRating}</span>
          </span>
        </div>
        <span
          className={cn(
            "pill border",
            promoted
              ? "border-success/45 text-success"
              : demoted
                ? "border-error/45 text-error"
                : "border-line text-muted",
          )}
        >
          {promoted ? (
            <>
              <TrendingUp size={11} /> promotion zone
            </>
          ) : demoted ? (
            <>
              <TrendingDown size={11} /> demotion zone
            </>
          ) : (
            "safe zone"
          )}
        </span>
      </section>

      {xp === 0 && (
        <p className="rounded-lg border border-line bg-surface px-4 py-3 font-mono text-[11px] lowercase text-muted">
          No league-eligible activity yet this week. Solve a drill or a daily to put points on the
          board. Your row stays at 0 XP until then.
        </p>
      )}

      <div className="grid grid-cols-3 gap-2">
        {rows.slice(0, 3).map((person, i) => (
          <div
            key={person.id}
            className={cn(
              "card relative flex flex-col items-center gap-1.5 p-3 text-center sm:p-4",
              i === 0 && "border-accent/40",
            )}
          >
            <span className="font-mono text-[10px] lowercase text-muted">
              #{i + 1} {i === 0 && <Crown size={11} className="ml-0.5 inline text-accent" />}
            </span>
            <span className="grid h-10 w-10 place-items-center rounded-full border border-line bg-surface-2 font-mono text-[11px] text-fg/80">
              {person.initials}
            </span>
            <p
              className={cn(
                "max-w-full truncate text-xs font-medium sm:text-sm",
                person.you ? "text-accent" : "text-fg",
              )}
            >
              {person.name}
            </p>
            <p className="font-mono text-[10px] lowercase text-muted sm:text-[11px]">
              {person.xp} xp · {person.accuracy}%
            </p>
          </div>
        ))}
      </div>

      <section className="card overflow-hidden">
        <div className="flex items-center justify-between border-b border-line px-4 py-2 font-mono text-[10px] lowercase text-muted">
          <span className="flex items-center gap-1.5">
            <Users size={12} /> local preview cohort
          </span>
          <span>
            top {PROMOTE_COUNT} promote · bottom {DEMOTE_COUNT} demote
          </span>
        </div>
        <ul>
          {rows.map((person, i) => {
            const isYou = person.you;
            const zoneStart = i === PROMOTE_COUNT;
            const demoteStart = i === rows.length - DEMOTE_COUNT;
            return (
              <li key={person.id}>
                {zoneStart && (
                  <div className="flex items-center gap-2 border-b border-line bg-surface-2/40 px-4 py-1.5 font-mono text-[10px] lowercase text-accent">
                    <TrendingUp size={11} /> promotion zone ends here
                  </div>
                )}
                {demoteStart && (
                  <div className="flex items-center gap-2 border-b border-line bg-surface-2/40 px-4 py-1.5 font-mono text-[10px] lowercase text-error">
                    <ShieldAlert size={11} /> demotion zone starts here
                  </div>
                )}
                <div
                  className={cn(
                    "flex items-center gap-3 border-b border-line px-4 py-2.5",
                    isYou && "bg-accent/[0.04]",
                  )}
                >
                  <span className="w-5 text-center font-mono text-[11px] text-muted">{i + 1}</span>
                  <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full border border-line bg-surface-2 font-mono text-[9px] text-fg/75">
                    {person.initials}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p
                      className={cn(
                        "truncate text-[13px] font-medium",
                        isYou ? "text-accent" : "text-fg/90",
                      )}
                    >
                      {person.name}
                      {isYou && (
                        <span className="ml-1.5 font-mono text-[10px] font-normal lowercase text-muted">
                          {"· "}local player{person.rating ? ` · rating ${person.rating}` : ""}
                        </span>
                      )}
                    </p>
                    <div className="mt-1.5 h-0.5 w-full overflow-hidden rounded-full bg-surface-2">
                      <div
                        className={cn("h-full rounded-full", isYou ? "bg-accent" : "bg-muted/50")}
                        style={{
                          width: `${Math.max(6, Math.min(100, (person.xp / top) * 100))}%`,
                        }}
                      />
                    </div>
                  </div>
                  <div className="shrink-0 text-right font-mono text-[11px] text-muted">
                    <div>{person.xp} xp</div>
                    <div className="text-[10px]">{person.accuracy}% acc</div>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      <p className="flex items-start gap-2 text-xs leading-relaxed text-muted">
        <Medal size={13} className="mt-0.5 shrink-0 text-accent" />
        Local preview cohort: rivals are deterministic simulated rows for this week on this device,
        not real accounts. No server sync exists, and your row always shows your real local weekly
        XP, accuracy and Audit Rating.
      </p>
    </div>
  );
}
