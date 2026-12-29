import { describe, expect, test } from "bun:test";
import { buildPreviewRivals, compareLeagueRows, type LeagueRow } from "@/components/LeagueView";

function row(patch: Partial<LeagueRow> & { id: string }): LeagueRow {
  return {
    name: "Rival",
    initials: "RI",
    xp: 0,
    accuracy: 50,
    atMs: 1000,
    you: false,
    ...patch,
  };
}

describe("league tie-break order", () => {
  test("higher weekly XP ranks first", () => {
    const a = row({ id: "a", name: "A", xp: 100 });
    const b = row({ id: "b", name: "B", xp: 80 });
    expect([a, b].sort(compareLeagueRows).map((r) => r.id)).toEqual(["a", "b"]);
    expect([b, a].sort(compareLeagueRows).map((r) => r.id)).toEqual(["a", "b"]);
  });

  test("equal XP: higher accuracy wins", () => {
    const a = row({ id: "a", name: "A", xp: 100, accuracy: 90 });
    const b = row({ id: "b", name: "B", xp: 100, accuracy: 80 });
    expect([b, a].sort(compareLeagueRows).map((r) => r.id)).toEqual(["a", "b"]);
  });

  test("equal XP and accuracy: earlier completion wins", () => {
    const early = row({ id: "early", name: "Zed", xp: 100, accuracy: 90, atMs: 500 });
    const late = row({ id: "late", name: "Amy", xp: 100, accuracy: 90, atMs: 900 });
    expect([late, early].sort(compareLeagueRows).map((r) => r.id)).toEqual(["early", "late"]);
  });

  test("equal XP, accuracy and time: handle breaks the tie", () => {
    const a = row({ id: "z", name: "Ada", xp: 100, accuracy: 90, atMs: 500 });
    const b = row({ id: "a", name: "Zoe", xp: 100, accuracy: 90, atMs: 500 });
    expect([b, a].sort(compareLeagueRows).map((r) => r.name)).toEqual(["Ada", "Zoe"]);
  });

  test("user row with no completion time never wins a full tie against a rival", () => {
    const you = row({
      id: "you",
      name: "You",
      xp: 120,
      accuracy: 100,
      atMs: Number.MAX_SAFE_INTEGER,
      you: true,
    });
    const rival = row({ id: "r", name: "Ava", xp: 120, accuracy: 100, atMs: 500 });
    expect([you, rival].sort(compareLeagueRows).map((r) => r.id)).toEqual(["r", "you"]);
  });

  test("sorting is independent of input order", () => {
    const rows = [
      row({ id: "c", name: "C", xp: 50, accuracy: 70, atMs: 300 }),
      row({ id: "a", name: "A", xp: 90, accuracy: 80, atMs: 200 }),
      row({ id: "you", name: "You", xp: 70, accuracy: 90, atMs: 100, you: true }),
      row({ id: "b", name: "B", xp: 70, accuracy: 60, atMs: 50 }),
      row({ id: "d", name: "D", xp: 70, accuracy: 90, atMs: 100 }),
    ];
    // "you" and "d" tie on XP, accuracy and time, so the handle breaks it (D < You).
    const expected = ["a", "d", "you", "b", "c"];
    expect(rows.slice().sort(compareLeagueRows).map((r) => r.id)).toEqual(expected);
    expect(rows.slice().reverse().sort(compareLeagueRows).map((r) => r.id)).toEqual(expected);
  });
});

describe("deterministic preview cohort", () => {
  test("same week gives identical rivals", () => {
    const first = buildPreviewRivals("2026-12-21");
    const second = buildPreviewRivals("2026-12-21");
    expect(first).toEqual(second);
    expect(first).toHaveLength(9);
  });

  test("rivals have unique ids and in-range finite stats", () => {
    const rivals = buildPreviewRivals("2026-12-21");
    const ids = new Set(rivals.map((r) => r.id));
    expect(ids.size).toBe(9);
    for (const r of rivals) {
      expect(Number.isFinite(r.xp)).toBe(true);
      expect(r.xp).toBeGreaterThanOrEqual(20);
      expect(r.xp).toBeLessThan(381);
      expect(r.accuracy).toBeGreaterThanOrEqual(68);
      expect(r.accuracy).toBeLessThan(101);
      expect(r.atMs).toBeGreaterThanOrEqual(new Date(2026, 11, 21).getTime());
      expect(r.atMs).toBeLessThan(new Date(2026, 11, 22).getTime());
    }
  });

  test("a different week gives a different cohort", () => {
    const week1 = buildPreviewRivals("2026-12-21");
    const week2 = buildPreviewRivals("2026-12-28");
    expect(week1.map((r) => r.xp)).not.toEqual(week2.map((r) => r.xp));
  });
});
