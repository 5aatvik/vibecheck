import { describe, expect, test } from "bun:test";
import {
  applyDailyCompletion,
  applyExerciseCompletion,
  createDefaultProgress,
  type CompleteDailyInput,
  type CompleteExerciseInput,
  type UserProgress,
} from "@/context/UserProgressContext";
import { totalXp } from "@/lib/xp";

const NOW = new Date(2026, 11, 25, 9, 0, 0, 0);
const TODAY = "2026-12-25";
const WEEK = "2026-12-21";
const NEXT_DAY = new Date(2026, 11, 26, 9, 0, 0, 0);

function exerciseInput(patch: Partial<CompleteExerciseInput> = {}): CompleteExerciseInput {
  return { baseXp: 16, ...patch };
}

function dailyInput(patch: Partial<CompleteDailyInput> = {}): CompleteDailyInput {
  return {
    solved: true,
    seconds: 60,
    accuracy: 95,
    score: 4,
    total: 4,
    baseXp: 30,
    label: "p1-summary",
    nightmare: false,
    ...patch,
  };
}

describe("exercise completion and replay", () => {
  test("first solve pays full XP and records completion", () => {
    const result = applyExerciseCompletion(
      createDefaultProgress(),
      "prompt",
      "python",
      "p1",
      exerciseInput({ baseXp: 10 }),
      NOW,
    );
    expect(result.awarded).toBe(10);
    expect(result.progress.promptProgress.xp).toBe(10);
    expect(result.progress.promptProgress.completed).toEqual(["p1"]);
    expect(result.progress.promptProgress.weeklyXp).toEqual({ [WEEK]: 10 });
    expect(result.progress.promptProgress.replayAwards).toEqual({});
    expect(result.progress.globalStreak).toBe(1);
    expect(result.progress.lastActive).toBe(TODAY);
  });

  test("first replay on the same day pays a quarter and is recorded once", () => {
    const first = applyExerciseCompletion(
      createDefaultProgress(),
      "prompt",
      "python",
      "p1",
      exerciseInput({ baseXp: 16 }),
      NOW,
    );
    const replay = applyExerciseCompletion(
      first.progress,
      "prompt",
      "python",
      "p1",
      exerciseInput({ baseXp: 16 }),
      NOW,
    );
    expect(replay.awarded).toBe(4);
    expect(replay.progress.promptProgress.xp).toBe(20);
    expect(replay.progress.promptProgress.completed).toEqual(["p1"]);
    expect(replay.progress.promptProgress.replayAwards).toEqual({ [TODAY]: ["p1"] });
    expect(replay.progress.promptProgress.weeklyXp).toEqual({ [WEEK]: 20 });
    expect(replay.progress.globalStreak).toBe(1);
  });

  test("further replays on the same day pay 0", () => {
    const first = applyExerciseCompletion(
      createDefaultProgress(),
      "prompt",
      "python",
      "p1",
      exerciseInput({ baseXp: 16 }),
      NOW,
    );
    const replay = applyExerciseCompletion(first.progress, "prompt", "python", "p1", exerciseInput({ baseXp: 16 }), NOW);
    const again = applyExerciseCompletion(replay.progress, "prompt", "python", "p1", exerciseInput({ baseXp: 16 }), NOW);
    expect(again.awarded).toBe(0);
    expect(again.progress.promptProgress.xp).toBe(20);
    expect(again.progress.promptProgress.replayAwards).toEqual({ [TODAY]: ["p1"] });
  });

  test("a replay on the next day pays the practice reward again", () => {
    const first = applyExerciseCompletion(
      createDefaultProgress(),
      "prompt",
      "python",
      "p1",
      exerciseInput({ baseXp: 16 }),
      NOW,
    );
    const sameDayReplay = applyExerciseCompletion(
      first.progress,
      "prompt",
      "python",
      "p1",
      exerciseInput({ baseXp: 16 }),
      NOW,
    );
    const nextDay = applyExerciseCompletion(sameDayReplay.progress, "prompt", "python", "p1", exerciseInput({ baseXp: 16 }), NEXT_DAY);
    expect(nextDay.awarded).toBe(4);
    expect(nextDay.progress.promptProgress.xp).toBe(24);
    expect(nextDay.progress.promptProgress.replayAwards).toEqual({
      [TODAY]: ["p1"],
      "2026-12-26": ["p1"],
    });
    expect(nextDay.progress.promptProgress.weeklyXp).toEqual({ [WEEK]: 24 });
    expect(nextDay.progress.globalStreak).toBe(2);
  });

  test("a new drill on the same day still pays full XP", () => {
    const first = applyExerciseCompletion(createDefaultProgress(), "prompt", "python", "p1", exerciseInput({ baseXp: 16 }), NOW);
    const fresh = applyExerciseCompletion(first.progress, "prompt", "python", "p2", exerciseInput({ baseXp: 16 }), NOW);
    expect(fresh.awarded).toBe(16);
    expect(fresh.progress.promptProgress.xp).toBe(32);
    expect(fresh.progress.promptProgress.completed).toEqual(["p1", "p2"]);
    expect(fresh.progress.promptProgress.replayAwards).toEqual({});
  });

  test("exercise XP stays inside the selected language track", () => {
    const result = applyExerciseCompletion(
      createDefaultProgress(),
      "coding",
      "sql",
      "sql-1",
      exerciseInput({ baseXp: 12 }),
      NOW,
    );
    expect(result.progress.codingProgressByLang.sql.xp).toBe(12);
    expect(result.progress.codingProgressByLang.python.xp).toBe(0);
    expect(result.progress.promptProgress.xp).toBe(0);
    expect(totalXp(Object.values(result.progress.codingProgressByLang))).toBe(12);
  });
});

describe("daily completion and replay", () => {
  test("first solved daily pays base XP, rating and streak", () => {
    const result = applyDailyCompletion(
      createDefaultProgress(),
      "coding",
      "python",
      dailyInput({ baseXp: 30 }),
      NOW,
    );
    expect(result.receipt.awarded).toBe(30);
    expect(result.receipt.comboBonus).toBe(0);
    expect(result.receipt.alreadyCompleted).toBe(false);
    expect(result.receipt.ratingDelta).toBeGreaterThan(0);
    expect(result.receipt.entry.solved).toBe(true);
    expect(result.receipt.entry.xp).toBe(30);
    expect(result.receipt.entry.lang).toBe("python");
    expect(result.receipt.entry.share).toContain("vibecheck daily coding 2026-12-25");
    expect(result.progress.codingProgressByLang.python.xp).toBe(30);
    expect(result.progress.codingProgressByLang.python.weeklyXp).toEqual({ [WEEK]: 30 });
    expect(result.progress.auditRating).toBe(result.receipt.newRating);
    expect(result.progress.globalStreak).toBe(1);
    expect(result.progress.lastActive).toBe(TODAY);
  });

  test("daily replay returns the stored entry and changes nothing", () => {
    const first = applyDailyCompletion(createDefaultProgress(), "coding", "python", dailyInput({ baseXp: 30 }), NOW);
    const replay = applyDailyCompletion(first.progress, "coding", "python", dailyInput({ baseXp: 30 }), NOW);
    expect(replay.receipt.alreadyCompleted).toBe(true);
    expect(replay.receipt.awarded).toBe(0);
    expect(replay.receipt.ratingDelta).toBe(0);
    expect(replay.receipt.comboBonus).toBe(0);
    expect(replay.receipt.newRating).toBe(first.progress.auditRating);
    expect(replay.receipt.entry).toEqual(first.receipt.entry);
    expect(replay.progress).toBe(first.progress);
    expect(replay.progress.codingProgressByLang.python.xp).toBe(30);
    expect(replay.progress.auditRating).toBe(first.progress.auditRating);
    expect(replay.progress.globalStreak).toBe(1);
  });

  test("second daily same day gets combo bonus and also credits the first daily", () => {
    const coding = applyDailyCompletion(createDefaultProgress(), "coding", "python", dailyInput({ baseXp: 30 }), NOW);
    const prompt = applyDailyCompletion(coding.progress, "prompt", "python", dailyInput({ baseXp: 30, label: "p1-summary" }), NOW);

    expect(prompt.receipt.awarded).toBe(60);
    expect(prompt.receipt.comboBonus).toBe(30);
    expect(prompt.receipt.entry.xp).toBe(60);
    expect(prompt.receipt.entry.comboAwarded).toBe(true);

    const promptEntry = prompt.progress.dailyHistory.prompt[TODAY];
    expect(promptEntry.xp).toBe(60);
    expect(prompt.progress.dailyHistory.coding[TODAY].xp).toBe(60);
    expect(prompt.progress.dailyHistory.coding[TODAY].comboBonus).toBe(30);
    expect(prompt.progress.dailyHistory.coding[TODAY].comboAwarded).toBe(true);

    expect(prompt.progress.codingProgressByLang.python.xp).toBe(60);
    expect(prompt.progress.promptProgress.xp).toBe(60);
    expect(prompt.progress.codingProgressByLang.python.weeklyXp).toEqual({ [WEEK]: 60 });
    expect(prompt.progress.promptProgress.weeklyXp).toEqual({ [WEEK]: 60 });

    // Replaying either daily afterwards changes no XP, combo, rating or streak.
    const replayCoding = applyDailyCompletion(prompt.progress, "coding", "python", dailyInput({ baseXp: 30 }), NOW);
    const replayPrompt = applyDailyCompletion(replayCoding.progress, "prompt", "python", dailyInput({ baseXp: 30 }), NOW);
    expect(replayCoding.receipt.awarded).toBe(0);
    expect(replayPrompt.receipt.awarded).toBe(0);
    expect(replayPrompt.progress.dailyHistory.coding[TODAY].xp).toBe(60);
    expect(replayPrompt.progress.dailyHistory.prompt[TODAY].xp).toBe(60);
    expect(replayPrompt.progress.codingProgressByLang.python.xp).toBe(60);
    expect(replayPrompt.progress.promptProgress.xp).toBe(60);
    expect(replayPrompt.progress.auditRating).toBe(prompt.progress.auditRating);
    expect(replayPrompt.progress.globalStreak).toBe(1);
  });

  test("failed daily pays nothing and can be retried the same day", () => {
    const failed = applyDailyCompletion(
      createDefaultProgress(),
      "coding",
      "python",
      dailyInput({ solved: false, accuracy: 20, score: 0, baseXp: 30 }),
      NOW,
    );
    expect(failed.receipt.awarded).toBe(0);
    expect(failed.receipt.ratingDelta).toBe(0);
    expect(failed.receipt.entry.solved).toBe(false);
    expect(failed.progress.codingProgressByLang.python.xp).toBe(0);
    expect(failed.progress.auditRating).toBe(1000);
    expect(failed.progress.globalStreak).toBe(0);
    expect(failed.progress.lastActive).toBeNull();

    const retry = applyDailyCompletion(failed.progress, "coding", "python", dailyInput({ baseXp: 30 }), NOW);
    expect(retry.receipt.alreadyCompleted).toBe(false);
    expect(retry.receipt.awarded).toBe(30);
    expect(retry.progress.codingProgressByLang.python.xp).toBe(30);
    expect(retry.progress.globalStreak).toBe(1);
  });

  test("nightmare daily uses 1.5x base and replay still pays nothing", () => {
    const result = applyDailyCompletion(
      createDefaultProgress(),
      "coding",
      "python",
      dailyInput({ baseXp: 30, nightmare: true }),
      NOW,
    );
    expect(result.receipt.awarded).toBe(45);
    expect(result.receipt.entry.nightmare).toBe(true);
    expect(result.receipt.entry.baseXp).toBe(45);
    const replay = applyDailyCompletion(result.progress, "coding", "python", dailyInput({ baseXp: 30, nightmare: true }), NOW);
    expect(replay.receipt.awarded).toBe(0);
    expect(replay.progress.codingProgressByLang.python.xp).toBe(45);
  });

  test("daily progress is stamped for the given local day", () => {
    const result = applyDailyCompletion(createDefaultProgress(), "coding", "python", dailyInput({ baseXp: 30 }), NOW);
    expect(result.receipt.entry.date).toBe(TODAY);
    expect(result.progress.dailyHistory.coding[TODAY]?.solved).toBe(true);
    expect(result.progress.dailyHistory.coding["2026-12-24"]).toBeUndefined();
    expect(result.progress.lastActive).toBe(TODAY);
  });
});

describe("combined replay and combo invariants", () => {
  test("exercise and daily XP add up without double counting", () => {
    let p: UserProgress = createDefaultProgress();
    p = applyExerciseCompletion(p, "prompt", "python", "p1", exerciseInput({ baseXp: 10 }), NOW).progress;
    p = applyDailyCompletion(p, "prompt", "python", dailyInput({ baseXp: 20 }), NOW).progress;
    p = applyExerciseCompletion(p, "prompt", "python", "p1", exerciseInput({ baseXp: 10 }), NOW).progress;
    p = applyDailyCompletion(p, "prompt", "python", dailyInput({ baseXp: 20 }), NOW).progress;
    expect(p.promptProgress.xp).toBe(10 + 20 + 3);
    expect(p.promptProgress.weeklyXp).toEqual({ [WEEK]: 33 });
    expect(p.globalStreak).toBe(1);
  });
});
