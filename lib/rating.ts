/**
 * Deterministic Audit Rating (Elo-style) for daily puzzles. Solved dailies
 * always move the rating up; beating the speed/accuracy par adds a bonus.
 * Failed attempts never subtract rating so learners can retry safely.
 */

export const START_RATING = 1000;
export const RATING_MIN = 0;
export const RATING_MAX = 5000;

export type DailyKind = "coding" | "prompt";

export interface DailyPar {
  seconds: number;
  accuracy: number;
}

export function dailyPar(kind: DailyKind, nightmare: boolean): DailyPar {
  if (kind === "coding") {
    return nightmare ? { seconds: 90, accuracy: 95 } : { seconds: 120, accuracy: 85 };
  }
  return nightmare ? { seconds: 150, accuracy: 95 } : { seconds: 180, accuracy: 90 };
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

export function computeDailyRating(options: {
  rating: number;
  kind: DailyKind;
  solved: boolean;
  accuracy: number;
  seconds: number;
  nightmare: boolean;
}) {
  const rating = Number.isFinite(options.rating)
    ? clamp(options.rating, RATING_MIN, RATING_MAX)
    : START_RATING;
  const par = dailyPar(options.kind, options.nightmare);
  const accuracy = clamp(Number.isFinite(options.accuracy) ? options.accuracy : 0, 0, 100);
  const seconds = Number.isFinite(options.seconds) ? Math.max(0, options.seconds) : par.seconds;
  const parMet = options.solved && seconds <= par.seconds && accuracy >= par.accuracy;

  if (!options.solved) {
    return { delta: 0, newRating: rating, parMet: false, par };
  }

  // Higher-rated players need cleaner, faster runs to keep climbing.
  const expected = clamp(
    (options.nightmare ? 0.68 : 0.55) + (rating - START_RATING) / 5000,
    0.5,
    0.95,
  );
  const speedScore = clamp(1 - seconds / Math.max(1, par.seconds * 2), 0, 1);
  const performance = 0.55 + 0.35 * (accuracy / 100) + 0.1 * speedScore;
  const k = options.nightmare ? 48 : 32;
  const delta = Math.max(1, Math.round(k * (performance - expected) + (parMet ? k * 0.125 : 0)));

  return {
    delta,
    newRating: clamp(rating + delta, RATING_MIN, RATING_MAX),
    parMet,
    par,
  };
}
