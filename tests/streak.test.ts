import { describe, expect, test } from "bun:test";
import {
  advanceStreak,
  createDefaultProgress,
  DEFAULT_STREAK_FREEZES,
  migrateProgress,
  MAX_STREAK_FREEZES,
  type UserProgress,
} from "@/context/UserProgressContext";
import { addDaysToKey, daysBetweenKeys, todayKey, weekStartKey } from "@/lib/utils";

/** Local-time date (never UTC) so the streak math matches the learner's clock. */
function localDate(y: number, m: number, d: number, hour = 9) {
  return new Date(y, m - 1, d, hour, 0, 0, 0);
}

function baseProgress(patch: Partial<UserProgress> = {}): UserProgress {
  return { ...createDefaultProgress(), ...patch };
}

describe("local date helpers", () => {
  test("calendar keys stay local across month and year ends", () => {
    expect(todayKey(localDate(2026, 12, 25))).toBe("2026-12-25");
    expect(addDaysToKey("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDaysToKey("2027-03-01", -1)).toBe("2027-02-28");
    expect(daysBetweenKeys("2026-12-31", "2027-01-01")).toBe(1);
    expect(daysBetweenKeys("2026-12-25", "2026-12-25")).toBe(0);
  });

  test("week starts on local Monday", () => {
    expect(weekStartKey("2026-12-25")).toBe("2026-12-21");
    expect(weekStartKey("2026-12-21")).toBe("2026-12-21");
    expect(weekStartKey("2026-12-27")).toBe("2026-12-21");
    expect(weekStartKey("2027-01-01")).toBe("2026-12-28");
  });
});

describe("advanceStreak", () => {
  test("first activity starts a 1-day streak", () => {
    const next = advanceStreak(baseProgress(), localDate(2026, 12, 25));
    expect(next.globalStreak).toBe(1);
    expect(next.lastActive).toBe("2026-12-25");
  });

  test("another solve on the same day is idempotent", () => {
    const start = baseProgress({ globalStreak: 4, lastActive: "2026-12-25" });
    const next = advanceStreak(start, localDate(2026, 12, 25, 23));
    expect(next).toBe(start);
    expect(next.globalStreak).toBe(4);
  });

  test("next calendar day increments the streak", () => {
    const start = baseProgress({ globalStreak: 4, lastActive: "2026-12-25" });
    const next = advanceStreak(start, localDate(2026, 12, 26));
    expect(next.globalStreak).toBe(5);
    expect(next.lastActive).toBe("2026-12-26");
    expect(next.streakFreezes).toBe(DEFAULT_STREAK_FREEZES);
    expect(next.freezeLog).toHaveLength(0);
  });

  test("year boundary increments the streak", () => {
    const start = baseProgress({ globalStreak: 9, lastActive: "2026-12-31" });
    const next = advanceStreak(start, localDate(2027, 1, 1));
    expect(next.globalStreak).toBe(10);
    expect(next.lastActive).toBe("2027-01-01");
  });

  test("one missed day consumes exactly one freeze and logs it", () => {
    const start = baseProgress({ globalStreak: 7, lastActive: "2026-12-23", streakFreezes: 2 });
    const now = localDate(2026, 12, 25, 8);
    const next = advanceStreak(start, now);
    expect(next.globalStreak).toBe(8);
    expect(next.lastActive).toBe("2026-12-25");
    expect(next.streakFreezes).toBe(1);
    expect(next.freezeLog).toEqual([
      { missedDate: "2026-12-24", usedAt: now.toISOString() },
    ]);
  });

  test("one missed day without a freeze resets to 1", () => {
    const start = baseProgress({ globalStreak: 7, lastActive: "2026-12-23", streakFreezes: 0 });
    const next = advanceStreak(start, localDate(2026, 12, 25));
    expect(next.globalStreak).toBe(1);
    expect(next.lastActive).toBe("2026-12-25");
    expect(next.streakFreezes).toBe(0);
    expect(next.freezeLog).toHaveLength(0);
  });

  test("two or more missed days reset without consuming a freeze", () => {
    const start = baseProgress({ globalStreak: 7, lastActive: "2026-12-22", streakFreezes: 2 });
    const next = advanceStreak(start, localDate(2026, 12, 25));
    expect(next.globalStreak).toBe(1);
    expect(next.streakFreezes).toBe(2);
    expect(next.freezeLog).toHaveLength(0);
  });

  test("clock rollback never resets or increments the streak", () => {
    const start = baseProgress({ globalStreak: 7, lastActive: "2026-12-25", streakFreezes: 2 });
    const next = advanceStreak(start, localDate(2026, 12, 24));
    expect(next).toBe(start);
    expect(next.globalStreak).toBe(7);
    expect(next.lastActive).toBe("2026-12-25");
    expect(next.streakFreezes).toBe(2);
  });

  test("missing lastActive keeps an existing streak and starts a new one at 0", () => {
    const kept = advanceStreak(
      baseProgress({ globalStreak: 12, lastActive: null }),
      localDate(2026, 12, 25),
    );
    expect(kept.globalStreak).toBe(12);
    expect(kept.lastActive).toBe("2026-12-25");

    const fresh = advanceStreak(baseProgress({ globalStreak: 0, lastActive: null }), localDate(2026, 12, 25));
    expect(fresh.globalStreak).toBe(1);
    expect(fresh.lastActive).toBe("2026-12-25");
  });

  test("freeze log stays capped", () => {
    let p = baseProgress({ globalStreak: 0, lastActive: "2026-01-01", streakFreezes: 2, freezeLog: [] });
    let cursor = localDate(2026, 1, 3);
    for (let i = 0; i < 15; i += 1) {
      p = advanceStreak({ ...p, streakFreezes: 2 }, cursor);
      expect(p.freezeLog.length).toBe(Math.min(i + 1, 12));
      cursor = new Date(cursor.getFullYear(), cursor.getMonth(), cursor.getDate() + 2);
    }
    expect(p.freezeLog).toHaveLength(12);
  });
});

describe("migrateProgress", () => {
  test("empty or malformed input returns safe defaults", () => {
    expect(migrateProgress(null)).toEqual(createDefaultProgress());
    expect(migrateProgress("nope")).toEqual(createDefaultProgress());
    expect(migrateProgress({})).toEqual(createDefaultProgress());
  });

  test("legacy v1 save keeps XP, completed lessons, streak and cards", () => {
    const migrated = migrateProgress({
      xp: 120,
      hearts: 3,
      streak: 5,
      lastActive: "2026-12-24",
      theme: "light",
      completed: { coding: ["d1"], prompt: ["p1"] },
      cards: ["card-a"],
    });
    expect(migrated.promptProgress.xp).toBe(120);
    expect(migrated.promptProgress.completed).toEqual(["p1"]);
    expect(migrated.codingProgressByLang.python.completed).toEqual(["d1"]);
    expect(migrated.globalStreak).toBe(5);
    expect(migrated.lastActive).toBe("2026-12-24");
    expect(migrated.theme).toBe("light");
    expect(migrated.version).toBe(3);
  });

  test("partial modern save keeps existing data and fills missing streak fields", () => {
    const migrated = migrateProgress({
      version: 3,
      theme: "light",
      promptProgress: { xp: 131, completed: ["p1"], cards: [] },
      codingProgressByLang: { python: { xp: 90, completed: ["d1"] } },
      dailyHistory: { prompt: { "2026-12-25": { solved: true, xp: 20, share: "ok" } }, coding: {} },
      auditRating: 1029,
    });
    expect(migrated.globalStreak).toBe(0);
    expect(migrated.lastActive).toBeNull();
    expect(migrated.streakFreezes).toBe(MAX_STREAK_FREEZES);
    expect(migrated.freezeLog).toEqual([]);
    expect(migrated.promptProgress.xp).toBe(131);
    expect(migrated.codingProgressByLang.python.xp).toBe(90);
    expect(migrated.codingProgressByLang.sql.xp).toBe(0);
    expect(migrated.dailyHistory.prompt["2026-12-25"].solved).toBe(true);
    expect(migrated.auditRating).toBe(1029);
  });

  test("modern save rejects invalid dates and clamps values", () => {
    const migrated = migrateProgress({
      version: 3,
      globalStreak: -4,
      lastActive: "2026-02-31",
      streakFreezes: 9,
      auditRating: 9999,
      promptProgress: {
        xp: -50,
        currentUnit: 99,
        accuracy: { attempts: 2, correct: 5, history: [{ drillId: "d1", correct: true, at: "x" }] },
        weeklyXp: { "2026-12-21": 10, bad: 4 },
        replayAwards: { "2026-12-25": ["d1", "d1"], bad: ["d2"] },
      },
      freezeLog: [{ missedDate: "2026-12-24", usedAt: "t" }, { missedDate: "bad", usedAt: "t" }],
    });
    expect(migrated.globalStreak).toBe(0);
    expect(migrated.lastActive).toBeNull();
    expect(migrated.streakFreezes).toBe(MAX_STREAK_FREEZES);
    expect(migrated.auditRating).toBe(5000);
    expect(migrated.promptProgress.xp).toBe(0);
    expect(migrated.promptProgress.currentUnit).toBe(8);
    expect(migrated.promptProgress.accuracy.attempts).toBe(5);
    expect(migrated.promptProgress.accuracy.correct).toBe(5);
    expect(migrated.promptProgress.weeklyXp).toEqual({ "2026-12-21": 10 });
    expect(migrated.promptProgress.replayAwards).toEqual({ "2026-12-25": ["d1"] });
    expect(migrated.freezeLog).toEqual([{ missedDate: "2026-12-24", usedAt: "t" }]);
  });
});
