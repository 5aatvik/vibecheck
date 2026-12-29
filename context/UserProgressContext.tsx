"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type { DailyCompletion, LangId, Track } from "@/lib/types";
import {
  addDaysToKey,
  daysBetweenKeys,
  isDateKey,
  todayKey,
  weekStartKey,
} from "@/lib/utils";
import { bonusXpAward, exerciseXpAward, dailyXpAward } from "@/lib/xp";
import { computeDailyRating, START_RATING, type DailyKind } from "@/lib/rating";

export const STORAGE_KEY = "vibecheck:progress:v1";
export const BACKUP_KEY = "vibecheck:progress:v1:backup";
export const PROGRESS_VERSION = 3;
export const MAX_STREAK_FREEZES = 2;
export const DEFAULT_STREAK_FREEZES = 2;
const MAX_FREEZE_LOG = 12;

export interface AttemptRecord {
  drillId: string;
  correct: boolean;
  at: string;
}

export interface TrackProgress {
  xp: number;
  completed: string[];
  cards: string[];
  accuracy: {
    attempts: number;
    correct: number;
    history: AttemptRecord[];
  };
  currentUnit: number;
  /** Local Monday key -> XP earned that week. Used by the weekly league. */
  weeklyXp: Record<string, number>;
  /** Local date key -> drill ids that already paid one practice-XP replay. */
  replayAwards: Record<string, string[]>;
  /** Local date key -> bonus XP used today (speed runs, practice extras). */
  bonusXpByDate: Record<string, number>;
}

export interface DailyHistory {
  prompt: Record<string, DailyCompletion>;
  coding: Record<string, DailyCompletion>;
}

export interface FreezeLogEntry {
  /** Local date that was missed and covered by the freeze. */
  missedDate: string;
  /** ISO timestamp when the freeze was consumed. */
  usedAt: string;
}

export interface UserProgress {
  version: typeof PROGRESS_VERSION;
  theme: "light" | "dark";
  hearts: number;
  globalStreak: number;
  lastActive: string | null;
  leagueBonus: number;
  promptProgress: TrackProgress;
  codingProgressByLang: Record<LangId, TrackProgress>;
  dailyHistory: DailyHistory;
  streakFreezes: number;
  freezeLog: FreezeLogEntry[];
  /** Deterministic Elo-style Audit Rating for daily puzzles. */
  auditRating: number;
  /** Opt-in Nightmare / No-Hints daily tier. */
  dailyNightmare: boolean;
}

export type { DailyKind };

export const LANG_IDS: LangId[] = ["python", "javascript", "cpp", "sql"];

export function emptyTrackProgress(): TrackProgress {
  return {
    xp: 0,
    completed: [],
    cards: [],
    accuracy: { attempts: 0, correct: 0, history: [] },
    currentUnit: 1,
    weeklyXp: {},
    replayAwards: {},
    bonusXpByDate: {},
  };
}

export function createDefaultProgress(): UserProgress {
  return {
    version: PROGRESS_VERSION,
    theme: "dark",
    hearts: 5,
    globalStreak: 0,
    lastActive: null,
    leagueBonus: 0,
    promptProgress: emptyTrackProgress(),
    codingProgressByLang: {
      python: emptyTrackProgress(),
      javascript: emptyTrackProgress(),
      cpp: emptyTrackProgress(),
      sql: emptyTrackProgress(),
    },
    dailyHistory: { prompt: {}, coding: {} },
    streakFreezes: DEFAULT_STREAK_FREEZES,
    freezeLog: [],
    auditRating: START_RATING,
    dailyNightmare: false,
  };
}

function finiteNumber(value: unknown, fallback = 0) {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

function nonNegativeInt(value: unknown, fallback = 0) {
  return Math.max(0, Math.floor(finiteNumber(value, fallback)));
}

function stringList(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return [...new Set(value.filter((v): v is string => typeof v === "string" && v.length > 0))];
}

function normalizeDateNumberMap(raw: unknown, maxEntries = 16): Record<string, number> {
  if (!raw || typeof raw !== "object") return {};
  const entries = Object.entries(raw as Record<string, unknown>)
    .filter(([key, value]) => isDateKey(key) && typeof value === "number" && Number.isFinite(value))
    .map(([key, value]) => [key, Math.max(0, Math.round(value as number))] as const)
    .sort(([a], [b]) => (a < b ? 1 : -1))
    .slice(0, maxEntries);
  return Object.fromEntries(entries);
}

function normalizeReplayAwards(raw: unknown): Record<string, string[]> {
  if (!raw || typeof raw !== "object") return {};
  const entries = Object.entries(raw as Record<string, unknown>)
    .filter(([key]) => isDateKey(key))
    .map(([key, value]) => [key, stringList(value).slice(0, 200)] as const)
    .sort(([a], [b]) => (a < b ? 1 : -1))
    .slice(0, 7);
  return Object.fromEntries(entries);
}

function normalizeTrackProgress(raw: unknown): TrackProgress {
  const base = emptyTrackProgress();
  if (!raw || typeof raw !== "object") return base;
  const r = raw as Partial<TrackProgress>;
  const accuracy = (r.accuracy ?? {}) as Partial<TrackProgress["accuracy"]>;
  const history = Array.isArray(accuracy.history)
    ? accuracy.history
        .filter((h): h is AttemptRecord => !!h && typeof h.drillId === "string")
        .map((h) => ({
          drillId: h.drillId,
          correct: !!h.correct,
          at: typeof h.at === "string" ? h.at : new Date().toISOString(),
        }))
        .slice(-200)
    : [];
  const correct = nonNegativeInt(accuracy.correct, 0);
  const attempts = Math.max(correct, nonNegativeInt(accuracy.attempts, 0));
  return {
    xp: Math.max(0, finiteNumber(r.xp, 0)),
    completed: stringList(r.completed),
    cards: stringList(r.cards),
    accuracy: {
      attempts,
      correct: Math.min(correct, attempts),
      history,
    },
    currentUnit:
      typeof r.currentUnit === "number" && Number.isFinite(r.currentUnit)
        ? Math.min(8, Math.max(1, Math.floor(r.currentUnit)))
        : 1,
    weeklyXp: normalizeDateNumberMap(r.weeklyXp, 26),
    replayAwards: normalizeReplayAwards(r.replayAwards),
    bonusXpByDate: normalizeDateNumberMap(r.bonusXpByDate, 14),
  };
}

function normalizeDailyMap(raw: unknown): Record<string, DailyCompletion> {
  if (!raw || typeof raw !== "object") return {};
  const out: Record<string, DailyCompletion> = {};
  for (const [date, value] of Object.entries(raw as Record<string, unknown>)) {
    if (!isDateKey(date) || !value || typeof value !== "object") continue;
    const v = value as Partial<DailyCompletion>;
    const solved = !!v.solved;
    const lang = LANG_IDS.includes(v.lang as LangId) ? (v.lang as LangId) : undefined;
    out[date] = {
      date,
      solved,
      seconds: Math.max(0, finiteNumber(v.seconds, 0)),
      accuracy: Math.min(100, Math.max(0, finiteNumber(v.accuracy, 0))),
      score: Math.max(0, finiteNumber(v.score, 0)),
      total: Math.max(0, finiteNumber(v.total, 0)),
      tokens: typeof v.tokens === "number" && Number.isFinite(v.tokens) ? Math.max(0, v.tokens) : undefined,
      baseXp: Math.max(0, finiteNumber(v.baseXp, 0)),
      xp: Math.max(0, finiteNumber(v.xp, solved ? 0 : 0)),
      comboBonus: Math.max(0, finiteNumber(v.comboBonus, 0)),
      comboAwarded: !!v.comboAwarded,
      share: typeof v.share === "string" ? v.share : "",
      at: typeof v.at === "string" ? v.at : new Date().toISOString(),
      nightmare: !!v.nightmare,
      ratingDelta: Math.round(finiteNumber(v.ratingDelta, 0)),
      parMet: !!v.parMet,
      lang,
    };
  }
  return out;
}

function normalizeFreezeLog(raw: unknown): FreezeLogEntry[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((entry): entry is FreezeLogEntry => {
      if (!entry || typeof entry !== "object") return false;
      const e = entry as Partial<FreezeLogEntry>;
      return isDateKey(e.missedDate) && typeof e.usedAt === "string";
    })
    .map((e) => ({ missedDate: e.missedDate, usedAt: e.usedAt }))
    .slice(-MAX_FREEZE_LOG);
}

function normalizeModernProgress(r: Record<string, unknown>): UserProgress {
  const codingRaw = (r.codingProgressByLang ?? {}) as Record<string, unknown>;
  const dailyRaw = (r.dailyHistory ?? {}) as Record<string, unknown>;
  return {
    version: PROGRESS_VERSION,
    theme: r.theme === "light" ? "light" : "dark",
    hearts: Math.min(5, Math.max(0, Math.floor(finiteNumber(r.hearts, 5)))),
    globalStreak: nonNegativeInt(r.globalStreak, 0),
    lastActive: isDateKey(r.lastActive) ? r.lastActive : null,
    leagueBonus: Math.max(0, finiteNumber(r.leagueBonus, 0)),
    promptProgress: normalizeTrackProgress(r.promptProgress),
    codingProgressByLang: {
      python: normalizeTrackProgress(codingRaw.python),
      javascript: normalizeTrackProgress(codingRaw.javascript),
      cpp: normalizeTrackProgress(codingRaw.cpp),
      sql: normalizeTrackProgress(codingRaw.sql),
    },
    dailyHistory: {
      prompt: normalizeDailyMap(dailyRaw.prompt),
      coding: normalizeDailyMap(dailyRaw.coding),
    },
    streakFreezes: Math.min(
      MAX_STREAK_FREEZES,
      nonNegativeInt(r.streakFreezes, DEFAULT_STREAK_FREEZES),
    ),
    freezeLog: normalizeFreezeLog(r.freezeLog),
    auditRating: Math.min(
      5000,
      Math.max(0, Math.round(finiteNumber(r.auditRating, START_RATING))),
    ),
    dailyNightmare: !!r.dailyNightmare,
  };
}

/**
 * Accepts version 3, version 2, partial modern saves, or the legacy v1 save.
 * Normalization never wipes older progress when new fields are missing.
 */
export function migrateProgress(raw: unknown): UserProgress {
  const base = createDefaultProgress();
  if (!raw || typeof raw !== "object") return base;
  const r = raw as Record<string, unknown>;

  if (
    (typeof r.version === "number" && r.version >= 2) ||
    "promptProgress" in r ||
    "codingProgressByLang" in r
  ) {
    return normalizeModernProgress(r);
  }

  /* Legacy save: { xp, hearts, streak, lastActive, lastDaily, dailyBest, theme,
     completed: { coding, prompt }, cards, leagueBonus }. */
  const legacyCompleted = (r.completed ?? {}) as Record<string, unknown>;
  const legacyCards = stringList(r.cards);
  const legacyXp = Math.max(0, finiteNumber(r.xp, 0));
  const legacyStreak = nonNegativeInt(r.streak, 0);
  const promptProgress = normalizeTrackProgress({
    xp: legacyXp,
    completed: stringList(legacyCompleted.prompt),
    cards: legacyCards,
    currentUnit: 1,
  });
  const pythonProgress = normalizeTrackProgress({
    xp: 0,
    completed: stringList(legacyCompleted.coding),
    cards: legacyCards,
    currentUnit: 1,
  });
  return {
    ...base,
    theme: r.theme === "light" ? "light" : "dark",
    hearts: Math.min(5, Math.max(0, Math.floor(finiteNumber(r.hearts, 5)))),
    globalStreak: legacyStreak,
    lastActive: isDateKey(r.lastActive) ? r.lastActive : null,
    leagueBonus: Math.max(0, finiteNumber(r.leagueBonus, 0)),
    promptProgress,
    codingProgressByLang: {
      ...base.codingProgressByLang,
      python: pythonProgress,
    },
  };
}

function safeParse(raw: string | null): unknown {
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function readProgress(): UserProgress {
  if (typeof window === "undefined") return createDefaultProgress();
  try {
    const mainRaw = window.localStorage.getItem(STORAGE_KEY);
    const backupRaw = window.localStorage.getItem(BACKUP_KEY);
    const mainParsed = safeParse(mainRaw);
    const backupParsed = safeParse(backupRaw);
    if (!mainParsed && backupParsed) return migrateProgress(backupParsed);
    if (!mainParsed) return createDefaultProgress();
    const main = migrateProgress(mainParsed);
    // A truncated payload that lost streak fields is not trusted on its own:
    // restore the last complete backup (keeping an explicit theme choice).
    const mainObj = mainParsed as Record<string, unknown>;
    const lostStreak = !("globalStreak" in mainObj) && !("streak" in mainObj);
    if (lostStreak && backupParsed) {
      const backup = migrateProgress(backupParsed);
      const theme = mainObj.theme === "light" || mainObj.theme === "dark" ? main.theme : backup.theme;
      return { ...backup, theme };
    }
    return main;
  } catch {
    return createDefaultProgress();
  }
}

export function getTrackProgress(
  progress: UserProgress,
  track: Track,
  language: LangId,
): TrackProgress {
  return track === "prompt" ? progress.promptProgress : progress.codingProgressByLang[language];
}

export function levelFromXp(xp: number) {
  return Math.max(1, Math.floor(Math.max(0, xp) / 120) + 1);
}

export function xpToNextLevel(xp: number) {
  const safeXp = Math.max(0, Number.isFinite(xp) ? xp : 0);
  const level = levelFromXp(safeXp);
  const floor = (level - 1) * 120;
  return {
    level,
    current: safeXp - floor,
    needed: 120,
    percent: Math.min(100, ((safeXp - floor) / 120) * 100),
  };
}

/**
 * Streak transition. Same-day actions are idempotent. A single missed day
 * consumes exactly one freeze when available. Clock rollbacks never reset or
 * increment the streak. A missing lastActive keeps an existing streak.
 */
export function advanceStreak(progress: UserProgress, now = new Date()): UserProgress {
  const today = todayKey(now);
  if (!progress.lastActive) {
    if (progress.globalStreak > 0) {
      return { ...progress, lastActive: today };
    }
    return { ...progress, globalStreak: 1, lastActive: today };
  }
  if (progress.lastActive === today) return progress;
  const gap = daysBetweenKeys(progress.lastActive, today);
  if (gap === null) {
    // Invalid stored date: keep what the learner earned and restart the clock.
    return { ...progress, lastActive: today, globalStreak: Math.max(1, progress.globalStreak) };
  }
  if (gap < 0) {
    // System clock moved backward: do not lose progress or move lastActive back.
    return progress;
  }
  if (gap === 1) {
    return { ...progress, globalStreak: progress.globalStreak + 1, lastActive: today };
  }
  const missedDate = addDaysToKey(today, -1);
  if (gap === 2 && progress.streakFreezes > 0) {
    return {
      ...progress,
      globalStreak: progress.globalStreak + 1,
      lastActive: today,
      streakFreezes: progress.streakFreezes - 1,
      freezeLog: [
        ...progress.freezeLog.slice(-(MAX_FREEZE_LOG - 1)),
        { missedDate, usedAt: now.toISOString() },
      ],
    };
  }
  return { ...progress, globalStreak: 1, lastActive: today };
}

export interface CompleteExerciseInput {
  baseXp: number;
  boss?: boolean;
  strict?: boolean;
  cardId?: string;
}

export interface CompleteDailyInput {
  solved: boolean;
  seconds: number;
  accuracy: number;
  score: number;
  total: number;
  tokens?: number;
  baseXp: number;
  /** Public puzzle / incident id shown in the share card. */
  label: string;
  /** "steps" for coding incident, "checks" for prompt audit. */
  unit?: string;
  nightmare: boolean;
}

export type DailyCompleteInput = CompleteDailyInput;

export interface DailyReceipt {
  entry: DailyCompletion;
  /** XP awarded by this call (0 on replay or failure). */
  awarded: number;
  ratingDelta: number;
  newRating: number;
  alreadyCompleted: boolean;
  comboBonus: number;
}

interface UserProgressContextValue {
  progress: UserProgress;
  hydrated: boolean;
  toggleTheme: () => void;
  completeExercise: (
    track: Track,
    language: LangId,
    id: string,
    input: CompleteExerciseInput,
  ) => number;
  recordAttempt: (track: Track, language: LangId, drillId: string, correct: boolean) => void;
  setCurrentUnit: (track: Track, language: LangId, tier: number) => void;
  loseHeart: () => void;
  refillHearts: () => void;
  completeDaily: (
    kind: DailyKind,
    language: LangId,
    input: CompleteDailyInput,
  ) => DailyReceipt;
  addXp: (track: Track, language: LangId, amount: number) => number;
  setDailyNightmare: (enabled: boolean) => void;
  reset: () => void;
}

const UserProgressContext = createContext<UserProgressContextValue | null>(null);

function updateTrack(
  p: UserProgress,
  track: Track,
  language: LangId,
  fn: (t: TrackProgress) => TrackProgress,
): UserProgress {
  if (track === "prompt") {
    return { ...p, promptProgress: fn(p.promptProgress) };
  }
  return {
    ...p,
    codingProgressByLang: {
      ...p.codingProgressByLang,
      [language]: fn(p.codingProgressByLang[language]),
    },
  };
}

function buildShare(options: {
  kind: DailyKind;
  date: string;
  label: string;
  nightmare: boolean;
  seconds: number;
  accuracy: number;
  score: number;
  total: number;
  tokens?: number;
  solved: boolean;
  ratingDelta: number;
}) {
  const mode = options.nightmare ? "nightmare" : "hard";
  const unit = options.kind === "coding" ? "steps" : "checks";
  const rating =
    options.ratingDelta > 0 ? ` · rating +${options.ratingDelta}` : "";
  if (!options.solved) {
    return `vibecheck daily ${options.kind} ${options.date} · ${options.label} · ${mode} · failed · ${options.seconds}s · ${options.accuracy}% accuracy · ${options.score}/${options.total} ${unit}`;
  }
  const tokenPart =
    options.kind === "prompt" && typeof options.tokens === "number"
      ? ` · ${options.tokens} tok`
      : "";
  return `vibecheck daily ${options.kind} ${options.date} · ${options.label} · ${mode} · ${options.seconds}s · ${options.accuracy}% accuracy · ${options.score}/${options.total} ${unit}${tokenPart}${rating}`;
}

/**
 * Pure exercise completion: XP, replay bookkeeping, completion list and streak.
 * Exported so the replay rules can be regression-tested without a browser.
 */
export function applyExerciseCompletion(
  progress: UserProgress,
  track: Track,
  language: LangId,
  id: string,
  input: CompleteExerciseInput,
  now = new Date(),
): { progress: UserProgress; awarded: number } {
  const today = todayKey(now);
  const week = weekStartKey(today);
  const trackProgress = getTrackProgress(progress, track, language);
  const firstTime = !trackProgress.completed.includes(id);
  const replayPaidToday = (trackProgress.replayAwards[today] ?? []).includes(id);
  let awarded = exerciseXpAward({
    baseXp: input.baseXp,
    boss: !!input.boss,
    strict: !!input.strict,
    firstTime,
    replayPaidToday,
  });
  if (!Number.isFinite(awarded) || awarded < 0) awarded = 0;
  const next = updateTrack(progress, track, language, (t) => {
    const already = t.completed.includes(id);
    const replayList = t.replayAwards[today] ?? [];
    const paidReplay = already && !replayList.includes(id) && awarded > 0;
    return {
      ...t,
      xp: t.xp + awarded,
      completed: already ? t.completed : [...t.completed, id],
      cards:
        input.cardId && !t.cards.includes(input.cardId)
          ? [...t.cards, input.cardId]
          : t.cards,
      weeklyXp: {
        ...t.weeklyXp,
        [week]: (t.weeklyXp[week] ?? 0) + awarded,
      },
      replayAwards: paidReplay
        ? { ...t.replayAwards, [today]: [...replayList, id].slice(-200) }
        : t.replayAwards,
    };
  });
  return { progress: advanceStreak(next, now), awarded };
}

/**
 * Pure daily completion. An already-solved daily is a replay: it returns the
 * stored entry and changes nothing (no XP, no rating, no streak, no combo).
 */
export function applyDailyCompletion(
  progress: UserProgress,
  kind: DailyKind,
  language: LangId,
  input: CompleteDailyInput,
  now = new Date(),
): { progress: UserProgress; receipt: DailyReceipt } {
  const today = todayKey(now);
  const week = weekStartKey(today);
  const existing = progress.dailyHistory[kind][today];
  const baseXp = Math.max(0, input.baseXp);
  const solved = !!input.solved;

  if (existing?.solved) {
    return {
      progress,
      receipt: {
        entry: existing,
        awarded: 0,
        ratingDelta: 0,
        newRating: progress.auditRating,
        alreadyCompleted: true,
        comboBonus: 0,
      },
    };
  }

  const andAccuracy = Math.min(100, Math.max(0, input.accuracy));
  const seconds = Math.max(0, input.seconds);
  const score = Math.max(0, input.score);
  const total = Math.max(1, input.total || 1);
  const otherKind: DailyKind = kind === "coding" ? "prompt" : "coding";
  const other = progress.dailyHistory[otherKind][today];
  const otherSolved = !!other?.solved;
  const otherBase = otherSolved ? Math.max(0, other?.baseXp ?? 0) : 0;

  const xpAward = dailyXpAward({
    baseXp,
    solved,
    nightmare: input.nightmare,
    otherSolved,
    otherBaseXp: otherBase,
  });
  const rating = computeDailyRating({
    rating: progress.auditRating,
    kind,
    solved,
    accuracy: andAccuracy,
    seconds,
    nightmare: input.nightmare,
  });
  const ratingDelta = solved ? rating.delta : 0;
  const newRating = solved ? rating.newRating : progress.auditRating;
  const entry: DailyCompletion = {
    date: today,
    solved,
    seconds,
    accuracy: andAccuracy,
    score,
    total,
    tokens: typeof input.tokens === "number" && Number.isFinite(input.tokens)
      ? Math.max(0, input.tokens)
      : undefined,
    baseXp: solved ? xpAward.base : 0,
    xp: xpAward.total,
    comboBonus: xpAward.comboBonus,
    comboAwarded: xpAward.comboBonus > 0,
    share: buildShare({
      kind,
      date: today,
      label: input.label,
      nightmare: input.nightmare,
      seconds,
      accuracy: andAccuracy,
      score,
      total,
      tokens: input.tokens,
      solved,
      ratingDelta,
    }),
    at: now.toISOString(),
    nightmare: input.nightmare,
    ratingDelta,
    parMet: solved && rating.parMet,
    lang: kind === "coding" ? language : undefined,
  };

  const updatedHistory: DailyHistory = {
    ...progress.dailyHistory,
    [kind]: { ...progress.dailyHistory[kind], [today]: entry },
  };
  if (solved && otherSolved && other) {
    updatedHistory[otherKind] = {
      ...progress.dailyHistory[otherKind],
      [today]: {
        ...other,
        xp: other.xp + xpAward.otherComboBonus,
        comboBonus: xpAward.otherComboBonus,
        comboAwarded: xpAward.otherComboBonus > 0,
      },
    };
  }
  let next: UserProgress = { ...progress, dailyHistory: updatedHistory };

  if (xpAward.total > 0) {
    next = updateTrack(next, kind === "prompt" ? "prompt" : "coding", language, (t) => ({
      ...t,
      xp: t.xp + xpAward.total,
      weeklyXp: {
        ...t.weeklyXp,
        [week]: (t.weeklyXp[week] ?? 0) + xpAward.total,
      },
    }));
  }
  if (solved && xpAward.otherComboBonus > 0 && other && otherSolved) {
    const otherTrack: Track = otherKind === "prompt" ? "prompt" : "coding";
    const otherLang: LangId =
      otherKind === "coding" && other.lang && LANG_IDS.includes(other.lang)
        ? other.lang
        : language;
    next = updateTrack(next, otherTrack, otherLang, (t) => ({
      ...t,
      xp: t.xp + xpAward.otherComboBonus,
      weeklyXp: {
        ...t.weeklyXp,
        [week]: (t.weeklyXp[week] ?? 0) + xpAward.otherComboBonus,
      },
    }));
  }
  if (solved) {
    next = { ...next, auditRating: newRating };
    next = advanceStreak(next, now);
  }
  return {
    progress: next,
    receipt: {
      entry,
      awarded: xpAward.total,
      ratingDelta,
      newRating,
      alreadyCompleted: false,
      comboBonus: xpAward.comboBonus,
    },
  };
}

export function UserProgressProvider({ children }: { children: React.ReactNode }) {
  const [progress, setProgress] = useState<UserProgress>(createDefaultProgress);
  const [hydrated, setHydrated] = useState(false);
  const progressRef = useRef<UserProgress>(progress);
  const loaded = useRef(false);

  const applyProgress = useCallback((fn: (p: UserProgress) => UserProgress) => {
    const before = progressRef.current;
    const after = fn(before);
    if (after !== before) {
      progressRef.current = after;
      setProgress(after);
    }
    return after;
  }, []);

  useEffect(() => {
    if (loaded.current) return;
    loaded.current = true;
    const stored = readProgress();
    progressRef.current = stored;
    setProgress(stored);
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      const serialized = JSON.stringify(progress);
      window.localStorage.setItem(STORAGE_KEY, serialized);
      window.localStorage.setItem(BACKUP_KEY, serialized);
      window.localStorage.setItem("vibecheck:theme", progress.theme);
    } catch {
      /* storage may be blocked or full: keep working in memory */
    }
    document.documentElement.classList.toggle("dark", progress.theme === "dark");
  }, [progress, hydrated]);

  const toggleTheme = useCallback(() => {
    applyProgress((p) => ({ ...p, theme: p.theme === "dark" ? "light" : "dark" }));
  }, [applyProgress]);

  const recordAttempt = useCallback(
    (track: Track, language: LangId, drillId: string, correct: boolean) => {
      applyProgress((p) =>
        updateTrack(p, track, language, (t) => ({
          ...t,
          accuracy: {
            attempts: t.accuracy.attempts + 1,
            correct: t.accuracy.correct + (correct ? 1 : 0),
            history: [
              ...t.accuracy.history.slice(-199),
              { drillId, correct, at: new Date().toISOString() },
            ],
          },
        })),
      );
    },
    [applyProgress],
  );

  const completeExercise = useCallback(
    (track: Track, language: LangId, id: string, input: CompleteExerciseInput) => {
      let awarded = 0;
      applyProgress((p) => {
        const result = applyExerciseCompletion(p, track, language, id, input);
        awarded = result.awarded;
        return result.progress;
      });
      return awarded;
    },
    [applyProgress],
  );

  const setCurrentUnit = useCallback(
    (track: Track, language: LangId, tier: number) => {
      applyProgress((p) =>
        updateTrack(p, track, language, (t) => {
          const safeTier = Math.min(8, Math.max(1, Math.floor(tier)));
          return t.currentUnit === safeTier ? t : { ...t, currentUnit: safeTier };
        }),
      );
    },
    [applyProgress],
  );

  const loseHeart = useCallback(() => {
    applyProgress((p) => ({ ...p, hearts: Math.max(0, p.hearts - 1) }));
  }, [applyProgress]);

  const refillHearts = useCallback(() => {
    applyProgress((p) => ({ ...p, hearts: 5 }));
  }, [applyProgress]);

  const completeDaily = useCallback(
    (kind: DailyKind, language: LangId, input: CompleteDailyInput): DailyReceipt => {
      let receipt: DailyReceipt | null = null;
      applyProgress((p) => {
        const result = applyDailyCompletion(p, kind, language, input);
        receipt = result.receipt;
        return result.progress;
      });
      return (
        receipt ?? {
          entry: {
            date: todayKey(),
            solved: false,
            seconds: 0,
            accuracy: 0,
            score: 0,
            total: 1,
            baseXp: 0,
            xp: 0,
            comboBonus: 0,
            comboAwarded: false,
            share: "",
            at: new Date().toISOString(),
            nightmare: input.nightmare,
            ratingDelta: 0,
            parMet: false,
          },
          awarded: 0,
          ratingDelta: 0,
          newRating: progressRef.current.auditRating,
          alreadyCompleted: false,
          comboBonus: 0,
        }
      );
    },
    [applyProgress],
  );

  const addXp = useCallback(
    (track: Track, language: LangId, amount: number) => {
      let awarded = 0;
      applyProgress((p) => {
        const today = todayKey();
        const week = weekStartKey(today);
        const t = getTrackProgress(p, track, language);
        awarded = bonusXpAward(amount, t.bonusXpByDate[today] ?? 0);
        if (awarded <= 0) return p;
        return updateTrack(p, track, language, (current) => ({
          ...current,
          xp: current.xp + awarded,
          weeklyXp: {
            ...current.weeklyXp,
            [week]: (current.weeklyXp[week] ?? 0) + awarded,
          },
          bonusXpByDate: {
            ...current.bonusXpByDate,
            [today]: (current.bonusXpByDate[today] ?? 0) + awarded,
          },
        }));
      });
      return awarded;
    },
    [applyProgress],
  );

  const setDailyNightmare = useCallback(
    (enabled: boolean) => {
      applyProgress((p) => (p.dailyNightmare === enabled ? p : { ...p, dailyNightmare: enabled }));
    },
    [applyProgress],
  );

  const reset = useCallback(() => {
    const current = progressRef.current;
    applyProgress(() => ({ ...createDefaultProgress(), theme: current.theme }));
  }, [applyProgress]);

  const value = useMemo<UserProgressContextValue>(
    () => ({
      progress,
      hydrated,
      toggleTheme,
      completeExercise,
      recordAttempt,
      setCurrentUnit,
      loseHeart,
      refillHearts,
      completeDaily,
      addXp,
      setDailyNightmare,
      reset,
    }),
    [
      progress,
      hydrated,
      toggleTheme,
      completeExercise,
      recordAttempt,
      setCurrentUnit,
      loseHeart,
      refillHearts,
      completeDaily,
      addXp,
      setDailyNightmare,
      reset,
    ],
  );

  return <UserProgressContext.Provider value={value}>{children}</UserProgressContext.Provider>;
}

export function useUserProgress() {
  const ctx = useContext(UserProgressContext);
  if (!ctx) throw new Error("useUserProgress must be used inside UserProgressProvider");
  return ctx;
}
