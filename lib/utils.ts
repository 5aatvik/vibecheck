export function cn(...parts: Array<string | false | null | undefined>) {
  return parts.filter(Boolean).join(" ");
}

export function formatXp(value: number) {
  return value >= 1000 ? `${(value / 1000).toFixed(value % 1000 === 0 ? 0 : 1)}k` : String(value);
}

/** Local calendar date as YYYY-MM-DD, never UTC. */
export function todayKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function isDateKey(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [y, m, d] = value.split("-").map(Number);
  const probe = new Date(y, m - 1, d);
  return probe.getFullYear() === y && probe.getMonth() === m - 1 && probe.getDate() === d;
}

function keyParts(key: string) {
  const [y, m, d] = key.split("-").map(Number);
  return { y, m, d };
}

/** Add calendar days to a local date key, safe across DST boundaries. */
export function addDaysToKey(key: string, days: number) {
  if (!isDateKey(key)) return key;
  const { y, m, d } = keyParts(key);
  const date = new Date(y, m - 1, d);
  date.setDate(date.getDate() + days);
  return todayKey(date);
}

/** Whole calendar days from `from` to `to` (to - from). Null when invalid. */
export function daysBetweenKeys(from: string, to: string): number | null {
  if (!isDateKey(from) || !isDateKey(to)) return null;
  const a = keyParts(from);
  const b = keyParts(to);
  const ms = Date.UTC(b.y, b.m - 1, b.d) - Date.UTC(a.y, a.m - 1, a.d);
  return Math.round(ms / 86_400_000);
}

export function yesterdayKey(date = new Date()) {
  const d = new Date(date);
  d.setDate(d.getDate() - 1);
  return todayKey(d);
}

/** Local Monday key for the week that contains `key` (weekly reset boundary). */
export function weekStartKey(key = todayKey()) {
  if (!isDateKey(key)) return weekStartKey(todayKey());
  const { y, m, d } = keyParts(key);
  const date = new Date(y, m - 1, d);
  const offset = (date.getDay() + 6) % 7;
  date.setDate(date.getDate() - offset);
  return todayKey(date);
}

/** Local date key for an ISO timestamp, if it parses. */
export function dateKeyFromTimestamp(value: string | null | undefined) {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return todayKey(date);
}

export function shuffle<T>(list: T[], seed = Date.now()): T[] {
  const arr = [...list];
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  const rand = () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function countWords(text: string) {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

/** Tiny, quiet terminal tick for keyboard feedback. Safe to call anywhere. */
export function playTone(kind: "ok" | "err" = "ok") {
  if (typeof window === "undefined") return;
  try {
    const Ctor =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return;
    const ctx = new Ctor();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.value = kind === "ok" ? 560 : 190;
    gain.gain.value = 0.025;
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.09);
    osc.stop(ctx.currentTime + 0.1);
    window.setTimeout(() => void ctx.close().catch(() => undefined), 250);
  } catch {
    /* audio is optional: ignore blocked contexts */
  }
}
