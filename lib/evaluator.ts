import type {
  Choice,
  DailyCodingIncident,
  DailyPromptPuzzle,
  Exercise,
  Flashcard,
  LangId,
} from "./types";
import { DAILY_CODING_POOL, DAILY_PROMPT_POOL } from "@/data/daily";
import { addDaysToKey } from "./utils";

export interface GradeResponse {
  choiceId?: string;
  predictText?: string;
  chips?: string[];
  cause?: string;
  fix?: string;
  selectedPills?: string[];
  /** Edited prompt text for prompt_golf. */
  promptText?: string;
}

export interface GradeResult {
  correct: boolean;
  xp: number;
  message: string;
  detail?: string;
}

/**
 * Swap-in point for a real LLM later. The app never calls the network by
 * default: the local rule-based provider grades everything deterministically.
 * To go live, implement this interface and call `registerAIProvider(yours)`.
 */
export interface AIProvider {
  id: string;
  name: string;
  grade(exercise: Exercise, response: GradeResponse): Promise<GradeResult>;
  complete(prompt: string): Promise<string>;
}

export function normalize(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/[.;,]+$/g, "")
    .replace(/\s+/g, " ");
}

export function estimateTokens(text: string) {
  if (!text.trim()) return 0;
  // A close-enough local estimate: ~4 characters per token plus word boundaries.
  return Math.max(1, Math.ceil(text.trim().length / 4));
}

/** Deterministic JSON check used by parser and extraction lessons. */
export function validateJsonOutput(raw: string, requiredKeys: string[]) {
  const text = raw.trim();
  if (text.startsWith("```")) {
    return { ok: false, error: "Remove markdown fences and return raw JSON." };
  }
  try {
    const value: unknown = JSON.parse(text);
    if (value === null || typeof value !== "object" || Array.isArray(value)) {
      return { ok: false, error: "Expected one JSON object." };
    }
    const missing = requiredKeys.filter((key) => !(key in (value as Record<string, unknown>)));
    if (missing.length) return { ok: false, error: `Missing keys: ${missing.join(", ")}` };
    return { ok: true, value };
  } catch {
    return { ok: false, error: "Invalid JSON syntax." };
  }
}

/** Deterministic regex check for fence, citation and injection tests. */
export function matchesPattern(text: string, pattern: string) {
  try {
    return new RegExp(pattern, "i").test(text);
  } catch {
    return false;
  }
}

/** Local checklist grader: each check is a regex the prompt must satisfy. */
export function runPromptChecks(
  prompt: string,
  checks: { id: string; label: string; pattern: string }[],
) {
  const results = checks.map((check) => ({
    id: check.id,
    label: check.label,
    pass: matchesPattern(prompt, check.pattern),
  }));
  return { results, passed: results.filter((r) => r.pass).length, total: results.length };
}

/**
 * Counter-example feedback for a wrong choice. Uses the authored `counter`
 * when present, otherwise builds one from the exercise's own failing case.
 */
export function counterExample(exercise: Exercise, chosenId?: string, stage?: "cause" | "fix") {
  const pool =
    stage === "cause"
      ? exercise.causes ?? []
      : stage === "fix"
        ? exercise.fixes ?? []
        : exercise.options ?? exercise.rosetta?.options ?? [];
  const picked = pool.find((o) => o.id === chosenId);
  if (picked?.counter) return picked.counter;
  if (exercise.kind === "predict" || exercise.kind === "predict_output" || exercise.kind === "rosetta") {
    const right = (exercise.options ?? exercise.rosetta?.options ?? []).find(
      (o) => o.id === (exercise.answer ?? exercise.rosetta?.answer),
    );
    return picked
      ? `Your pick, "${picked.label}", fails on the input shown. The code actually gives "${right?.label ?? "a different result"}".`
      : "That choice fails on the input shown.";
  }
  if (exercise.kind === "bug" || exercise.kind === "line_and_label" || exercise.kind === "multi_file_bug") {
    if (stage === "cause") {
      return picked
        ? `"${picked.label}" does not explain the failing case here. ${exercise.explanation}`
        : exercise.explanation;
    }
    return picked
      ? `That patch passes the happy path, but still fails the case in this lesson. ${exercise.explanation}`
      : exercise.explanation;
  }
  if (exercise.kind === "spec" || exercise.kind === "prompt_golf") {
    const failing = exercise.specTests?.find((t) => t.id) ?? exercise.specTests?.[0];
    const missing = (exercise.specRequired ?? []).filter((id) => id);
    return failing
      ? `Fails "${failing.scenario}": ${failing.vague}`
      : `The spec is missing ${missing.length} key constraints.`;
  }
  if (exercise.kind === "fill") {
    return `One or more chips break the sample shown. ${exercise.explanation}`;
  }
  return exercise.explanation;
}

function correctMessage(exercise: Exercise) {
  switch (exercise.kind) {
    case "predict":
      return "Nice catch! You just traced the logic correctly.";
    case "predict_output":
      return "You predicted the real output before seeing the options.";
    case "line_and_label":
      return "Sharp eyes. You found the line and the root cause.";
    case "multi_file_bug":
      return "You traced the mismatch across the files.";
    case "prompt_golf":
      return "Tight prompt. Every constraint earns its place.";
    case "fill":
      return "You built it. The blocks fit together.";
    case "bug":
      return "Sharp eyes. You found the line and the reason.";
    case "spec":
      return "Spec locked. The AI now knows exactly what done means.";
    case "rosetta":
      return "You saw the shared idea under four different outfits.";
    default:
      return "Correct!";
  }
}

export const localProvider: AIProvider = {
  id: "local-rule-engine",
  name: "Offline Rule Engine",
  async grade(exercise, response) {
    let correct = false;

    if (exercise.kind === "predict") {
      correct = !!response.choiceId && response.choiceId === exercise.answer;
    }

    if (exercise.kind === "predict_output") {
      const typed = normalize(response.predictText ?? "");
      const accepted = (exercise.accept ?? []).map((a) => normalize(a));
      if (typed && accepted.includes(typed)) {
        correct = true;
      } else {
        correct = !!response.choiceId && response.choiceId === exercise.answer;
      }
    }

    if (exercise.kind === "rosetta") {
      correct =
        !!response.choiceId &&
        response.choiceId === (exercise.answer ?? exercise.rosetta?.answer);
    }

    if (exercise.kind === "fill") {
      const answers = exercise.fills ?? [];
      const chips = response.chips ?? [];
      correct =
        chips.length === answers.length &&
        answers.every((accepted, i) =>
          accepted.some((a) => normalize(a) === normalize(chips[i] ?? "")),
        );
    }

    if (exercise.kind === "bug" || exercise.kind === "multi_file_bug") {
      correct =
        response.cause === exercise.causeAnswer && response.fix === exercise.fixAnswer;
    }

    if (exercise.kind === "line_and_label") {
      correct = response.cause === exercise.causeAnswer;
    }

    if (exercise.kind === "spec" || exercise.kind === "prompt_golf") {
      const required = new Set(exercise.specRequired ?? []);
      const selected = new Set(response.selectedPills ?? []);
      const labels = [...selected].map((id) =>
        exercise.specPills?.find((pill) => pill.id === id)?.label ?? "",
      );
      const promptText = response.promptText
        ? [response.promptText, ...labels.map((label) => `• ${label}`)].join("\n")
        : [exercise.specBase ?? "", ...labels.map((label) => `• ${label}`)].join("\n");
      const tokens = estimateTokens(promptText);
      const underBudget =
        exercise.specBudget === undefined || tokens <= exercise.specBudget;
      correct =
        selected.size === required.size &&
        [...required].every((id) => selected.has(id)) &&
        underBudget;
    }

    return {
      correct,
      xp: correct ? exercise.xp : 0,
      message: correct ? correctMessage(exercise) : "Not quite yet. Read it once more and try again.",
      detail: correct ? exercise.explanation : counterExample(exercise, response.choiceId),
    };
  },
  async complete(prompt) {
    return simulateAIResponse(prompt);
  },
};

let activeProvider: AIProvider = localProvider;

export function registerAIProvider(provider: AIProvider) {
  activeProvider = provider;
}

export function getAIProvider() {
  return activeProvider;
}

export function gradeExercise(exercise: Exercise, response: GradeResponse) {
  return activeProvider.grade(exercise, response);
}

/**
 * Deterministic mock of an LLM's behaviour, used by the spec builder preview so
 * the app runs fully offline with zero API keys.
 */
export function simulateAIResponse(prompt: string) {
  const lower = prompt.toLowerCase();
  const hasLimit = /under|max|limit|sentence|bullet|word/.test(lower);
  const hasFormat = /table|json|list|columns|bullet/.test(lower);
  const hasAudience = /for (a|an|my|the|busy|beginner|team|parent|five|5)/.test(lower);
  const hasTone = /tone|friendly|warm|plain|playful|formal/.test(lower);

  if (hasLimit && hasFormat && (hasAudience || hasTone)) {
    return "Sharp, short and in the shape you asked for. No filler.";
  }
  if (hasLimit) {
    return "Shorter, but the shape still drifts. Add a format and an audience.";
  }
  if (hasFormat) {
    return "Right shape, wrong length. Add a hard limit.";
  }
  return "Here is a long, generic answer. I guessed the goal, the length and the reader.";
}

export function shareScore(correct: number, total: number) {
  const perfect = correct === total;
  return perfect ? "Flawless run" : correct >= total * 0.7 ? "Solid run" : "Warming up";
}

/* ============================ DAILY CHALLENGES ============================ */

export type DailyKind = "coding" | "prompt";

/** Local calendar date key, YYYY-MM-DD. Never UTC. */
export function localDateKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/** Days since 2026-01-01 for a YYYY-MM-DD key. Stable across timezones. */
export function dailySerial(dateKey: string) {
  const [y, m, d] = dateKey.split("-").map(Number);
  if (!y || !m || !d) return 1;
  return Math.max(1, Math.floor((Date.UTC(y, m - 1, d) - Date.UTC(2026, 0, 1)) / 86_400_000) + 1);
}

function hashKey(key: string) {
  let h = 2166136261;
  for (let i = 0; i < key.length; i += 1) {
    h ^= key.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function rawDailyIndex(dateKey: string, poolSize: number, salt: string) {
  if (poolSize <= 0) return 0;
  const h = hashKey(`${dateKey}:${salt}`);
  return (h + dailySerial(dateKey) * 7) % poolSize;
}

/**
 * Deterministic index for a date key. The two dailies use different salts.
 * Consecutive days never repeat the same puzzle when the pool has 2+ items.
 */
const dailyIndexCache = new Map<string, number>();

function finalDailyIndex(dateKey: string, poolSize: number, salt: string): number {
  const cacheKey = `${salt}:${poolSize}:${dateKey}`;
  const cached = dailyIndexCache.get(cacheKey);
  if (cached !== undefined) return cached;
  let index = rawDailyIndex(dateKey, poolSize, salt);
  if (poolSize > 1 && dateKey > "2026-01-01") {
    const previousKey = addDaysToKey(dateKey, -1);
    if (previousKey < dateKey) {
      const previous = finalDailyIndex(previousKey, poolSize, salt);
      if (index === previous) index = (index + 1) % poolSize;
    }
  }
  dailyIndexCache.set(cacheKey, index);
  return index;
}

export function selectDailyIndex(dateKey: string, poolSize: number, salt = "coding") {
  if (poolSize <= 0) return 0;
  return finalDailyIndex(dateKey, poolSize, salt);
}

/**
 * Date-seeded coding incident. When a language is given, the incident comes
 * from that language's own hard pool so the daily uses the active track.
 */
export function getDailyCodingIncident(
  dateKey = localDateKey(),
  language?: LangId,
): DailyCodingIncident {
  const pool = language
    ? DAILY_CODING_POOL.filter((incident) => incident.lang === language)
    : DAILY_CODING_POOL;
  const list = pool.length ? pool : DAILY_CODING_POOL;
  const salt = language ? `coding:${language}` : "coding";
  const index = selectDailyIndex(dateKey, list.length, salt);
  return list[index] ?? list[0];
}

export function getDailyCodingIncidentsForLang(language: LangId) {
  return DAILY_CODING_POOL.filter((incident) => incident.lang === language);
}

export function getDailyPromptPuzzle(dateKey = localDateKey()): DailyPromptPuzzle {
  const index = selectDailyIndex(dateKey, DAILY_PROMPT_POOL.length, "prompt");
  return DAILY_PROMPT_POOL[index] ?? DAILY_PROMPT_POOL[0];
}

export interface DailyCodingAnswer {
  predictId?: string;
  /** 1-based line numbers. */
  lines?: number[];
  causeId?: string;
}

export interface DailyCodingResult {
  predictOk: boolean;
  linesOk: boolean;
  causeOk: boolean;
  correct: boolean;
  passed: number;
  total: number;
  lineFeedback?: string;
  predictCounter?: string;
  causeCounter?: string;
}

export function evaluateDailyCoding(
  incident: DailyCodingIncident,
  answer: DailyCodingAnswer,
): DailyCodingResult {
  const predictOk = answer.predictId === incident.predict.answer;
  const chosenLines = [...new Set(answer.lines ?? [])].sort((a, b) => a - b);
  const expectedLines = [...incident.bugLines].sort((a, b) => a - b);
  const linesOk =
    chosenLines.length === expectedLines.length &&
    chosenLines.every((line, i) => line === expectedLines[i]);
  const causeOk = answer.causeId === incident.causeAnswer;

  const predictPick = incident.predict.options.find((o: Choice) => o.id === answer.predictId);
  const causePick = incident.causes.find((o: Choice) => o.id === answer.causeId);

  const passed = [predictOk, linesOk, causeOk].filter(Boolean).length;
  return {
    predictOk,
    linesOk,
    causeOk,
    correct: predictOk && linesOk && causeOk,
    passed,
    total: 3,
    lineFeedback: linesOk ? undefined : incident.lineFeedback,
    predictCounter: predictOk
      ? undefined
      : (predictPick?.counter ??
        `That prediction misses the real failure: ${incident.explanation}`),
    causeCounter: causeOk
      ? undefined
      : (causePick?.counter ?? `That cause does not explain the failing case. ${incident.explanation}`),
  };
}

export interface DailyPromptResult {
  tokens: number;
  budgetOk: boolean;
  requiredOk: boolean;
  exactPills: boolean;
  assertions: { id: string; label: string; pass: boolean; hint: string }[];
  passed: number;
  total: number;
  correct: boolean;
}

/** Deterministic audit for the hard daily prompt puzzle. */
export function evaluateDailyPrompt(
  puzzle: DailyPromptPuzzle,
  draft: string,
  selectedPills: string[],
): DailyPromptResult {
  const labels = selectedPills
    .map((id) => puzzle.pills.find((pill) => pill.id === id)?.label ?? "")
    .filter(Boolean);
  const promptText = [draft.trim(), ...labels.map((label) => `• ${label}`)].join("\n");
  const tokens = estimateTokens(promptText);
  const budgetOk = tokens > 0 && tokens <= puzzle.budget;
  const assertions = puzzle.assertions.map((assertion) => ({
    id: assertion.id,
    label: assertion.label,
    pass: matchesPattern(promptText, assertion.pattern),
    hint: assertion.hint,
  }));
  const requiredOk = puzzle.required.every((id) => selectedPills.includes(id));
  const exactPills = requiredOk && selectedPills.length === puzzle.required.length;
  const assertionPasses = assertions.filter((a) => a.pass).length;
  const passed = assertionPasses + (budgetOk ? 1 : 0) + (exactPills ? 1 : 0);
  const total = assertions.length + 2;
  return {
    tokens,
    budgetOk,
    requiredOk,
    exactPills,
    assertions,
    passed,
    total,
    correct: assertions.every((a) => a.pass) && budgetOk && exactPills && draft.trim().length > 0,
  };
}

export type { Flashcard };
