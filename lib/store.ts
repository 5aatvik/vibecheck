"use client";

/**
 * Compatibility layer: the store now lives in context/UserProgressContext.tsx.
 * New code should import useUserProgress directly.
 */
export {
  useUserProgress as useVibeCheck,
  useUserProgress,
  getTrackProgress,
  levelFromXp,
  xpToNextLevel,
  migrateProgress,
  createDefaultProgress,
  emptyTrackProgress,
} from "@/context/UserProgressContext";
export type {
  UserProgress,
  TrackProgress,
  DailyHistory,
  AttemptRecord,
} from "@/context/UserProgressContext";
export type { DailyCompletion } from "@/lib/types";
