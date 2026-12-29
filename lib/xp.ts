/**
 * Single source of truth for XP math. Every screen, badge and persisted total
 * must use these helpers so the numbers can never drift apart.
 */

export const BOSS_XP_MULTIPLIER = 1.25;
export const STRICT_XP_MULTIPLIER = 2;
export const NIGHTMARE_XP_MULTIPLIER = 1.5;
export const REPLAY_XP_DIVISOR = 4;
/** Daily cap for bonus XP from speed runs and other practice sources. */
export const BONUS_XP_DAILY_CAP = 20;

function finiteNonNegative(value: number) {
  return Number.isFinite(value) ? Math.max(0, value) : 0;
}

export function firstTimeExerciseXp(
  baseXp: number,
  options: { boss?: boolean; strict?: boolean } = {},
) {
  const base = finiteNonNegative(baseXp);
  const boss = options.boss ? BOSS_XP_MULTIPLIER : 1;
  const strict = options.strict ? STRICT_XP_MULTIPLIER : 1;
  return Math.round(base * boss * strict);
}

/**
 * First solve pays the full amount. A replay pays a small practice reward at
 * most once per drill per day. Further replays pay 0 XP.
 */
export function exerciseXpAward(options: {
  baseXp: number;
  boss?: boolean;
  strict?: boolean;
  firstTime: boolean;
  replayPaidToday?: boolean;
}) {
  const full = firstTimeExerciseXp(options.baseXp, options);
  if (options.firstTime) return full;
  if (options.replayPaidToday) return 0;
  return Math.ceil(full / REPLAY_XP_DIVISOR);
}

export function dailyBaseXp(baseXp: number, nightmare: boolean) {
  const base = finiteNonNegative(baseXp);
  return nightmare ? Math.round(base * NIGHTMARE_XP_MULTIPLIER) : Math.round(base);
}

export function dailyXpAward(options: {
  baseXp: number;
  solved: boolean;
  nightmare: boolean;
  otherSolved: boolean;
  otherBaseXp: number;
}) {
  const base = options.solved ? dailyBaseXp(options.baseXp, options.nightmare) : 0;
  const otherBase = finiteNonNegative(options.otherBaseXp);
  // When both dailies are solved, each daily's own base is matched 1:1: every
  // completed daily ends at 2x its own base, and the second completion also
  // credits the matched bonus to the daily that was finished first.
  const comboBonus = options.solved && options.otherSolved ? base : 0;
  const otherComboBonus = options.solved && options.otherSolved ? otherBase : 0;
  return { base, comboBonus, otherComboBonus, total: base + comboBonus };
}

/** Derived total across the prompt track and every language track. */
export function totalXp(tracks: readonly { xp: number }[]) {
  return tracks.reduce((sum, track) => sum + finiteNonNegative(track.xp), 0);
}

export function bonusXpAward(amount: number, usedToday: number) {
  const requested = Math.floor(finiteNonNegative(amount));
  const used = Math.floor(finiteNonNegative(usedToday));
  const room = Math.max(0, BONUS_XP_DAILY_CAP - used);
  return Math.min(requested, room);
}
