import { describe, expect, test } from "bun:test";
import {
  BONUS_XP_DAILY_CAP,
  bonusXpAward,
  dailyBaseXp,
  dailyXpAward,
  exerciseXpAward,
  firstTimeExerciseXp,
  totalXp,
} from "@/lib/xp";

describe("first-time exercise XP", () => {
  test("base, boss and strict multipliers", () => {
    expect(firstTimeExerciseXp(10)).toBe(10);
    expect(firstTimeExerciseXp(10, { boss: true })).toBe(13);
    expect(firstTimeExerciseXp(10, { strict: true })).toBe(20);
    expect(firstTimeExerciseXp(10, { boss: true, strict: true })).toBe(25);
  });

  test("bad input never produces negative or NaN XP", () => {
    expect(firstTimeExerciseXp(-10)).toBe(0);
    expect(firstTimeExerciseXp(Number.NaN)).toBe(0);
    expect(firstTimeExerciseXp(Number.POSITIVE_INFINITY)).toBe(0);
  });
});

describe("exercise replay XP", () => {
  test("first solve pays full XP", () => {
    expect(exerciseXpAward({ baseXp: 16, firstTime: true })).toBe(16);
    expect(exerciseXpAward({ baseXp: 16, boss: true, strict: true, firstTime: true })).toBe(40);
  });

  test("first replay of the day pays a quarter, rounded up", () => {
    expect(exerciseXpAward({ baseXp: 16, firstTime: false })).toBe(4);
    expect(exerciseXpAward({ baseXp: 10, firstTime: false })).toBe(3);
    expect(exerciseXpAward({ baseXp: 16, strict: true, firstTime: false })).toBe(8);
  });

  test("a second replay on the same day pays 0", () => {
    expect(exerciseXpAward({ baseXp: 16, firstTime: false, replayPaidToday: true })).toBe(0);
    expect(
      exerciseXpAward({ baseXp: 16, boss: true, strict: true, firstTime: false, replayPaidToday: true }),
    ).toBe(0);
  });
});

describe("daily XP and combo", () => {
  test("nightmare multiplies the daily base by 1.5", () => {
    expect(dailyBaseXp(30, false)).toBe(30);
    expect(dailyBaseXp(30, true)).toBe(45);
    expect(dailyBaseXp(-5, true)).toBe(0);
  });

  test("failed daily pays nothing and no combo", () => {
    expect(
      dailyXpAward({ baseXp: 30, solved: false, nightmare: false, otherSolved: true, otherBaseXp: 40 }),
    ).toEqual({ base: 0, comboBonus: 0, otherComboBonus: 0, total: 0 });
  });

  test("first solved daily pays its base only", () => {
    expect(
      dailyXpAward({ baseXp: 30, solved: true, nightmare: false, otherSolved: false, otherBaseXp: 0 }),
    ).toEqual({ base: 30, comboBonus: 0, otherComboBonus: 0, total: 30 });
  });

  test("second solved daily ends at 2x base and also credits the first daily", () => {
    const second = dailyXpAward({
      baseXp: 40,
      solved: true,
      nightmare: false,
      otherSolved: true,
      otherBaseXp: 30,
    });
    expect(second).toEqual({ base: 40, comboBonus: 40, otherComboBonus: 30, total: 80 });
  });

  test("replay of an already solved daily pays nothing (solved=false path)", () => {
    const replay = dailyXpAward({
      baseXp: 40,
      solved: false,
      nightmare: true,
      otherSolved: true,
      otherBaseXp: 30,
    });
    expect(replay.total).toBe(0);
    expect(replay.otherComboBonus).toBe(0);
  });
});

describe("total XP across tracks", () => {
  test("sums prompt and language tracks", () => {
    expect(totalXp([{ xp: 10 }, { xp: 20 }, { xp: 33.5 }])).toBe(63.5);
  });

  test("ignores negative, NaN and infinite values", () => {
    expect(totalXp([{ xp: 10 }, { xp: -5 }, { xp: Number.NaN }, { xp: Number.POSITIVE_INFINITY }])).toBe(10);
  });

  test("empty tracks sum to 0", () => {
    expect(totalXp([])).toBe(0);
  });
});

describe("bonus XP daily cap", () => {
  test("caps bonus XP at the daily limit", () => {
    expect(BONUS_XP_DAILY_CAP).toBe(20);
    expect(bonusXpAward(12, 0)).toBe(12);
    expect(bonusXpAward(10, 15)).toBe(5);
    expect(bonusXpAward(10, 20)).toBe(0);
    expect(bonusXpAward(100, 0)).toBe(20);
  });

  test("floors fractional and negative input", () => {
    expect(bonusXpAward(7.9, 0)).toBe(7);
    expect(bonusXpAward(-3, 0)).toBe(0);
    expect(bonusXpAward(5, -4)).toBe(5);
  });
});
