import type {
  Choice,
  Dataset,
  Exercise,
  Flashcard,
  LangId,
  SourceFile,
  SpecPill,
  SpecTest,
} from "@/lib/types";

export const RANKS = [
  "Absolute Zero",
  "Beginner",
  "Explorer",
  "Detective",
  "Builder",
  "Auditor",
  "Pro",
  "Hero",
] as const;

export type Opt = readonly [label: string, counter?: string];
export type PillIn = readonly [id: string, label: string];
export type TestIn = readonly [scenario: string, vague: string, sharp: string];
export type FileIn = { name: string; code: string; lang?: LangId | "plain" };

const idAt = (i: number) => String.fromCharCode(97 + i);

function toChoices(opts: readonly Opt[]): Choice[] {
  return opts.map(([label, counter], i) => ({ id: idAt(i), label, counter }));
}

interface Common {
  id: string;
  tier: number;
  title: string;
  concept: string;
  hint: string;
  explanation: string;
  xp?: number;
  card?: string;
  mode?: "drill" | "boss";
  capstone?: boolean;
  auditLens?: string;
  prompt?: string;
}

const DEFAULT_PROMPT: Record<Exercise["kind"], string> = {
  predict: "Read the code and the goal. Pick the answer that matches the real behavior.",
  predict_output:
    "Trace this exact input. Type the output before the options and error state appear.",
  line_and_label:
    "The expected result is wrong. Click the exact buggy line, then pick the root cause.",
  bug: "This snippet has a real bug. Click the buggy line, then pick the cause and the clean fix.",
  multi_file_bug:
    "Read every file tab. The bug lives across a boundary. Name the root cause, then the clean fix.",
  prompt_golf:
    "Golf this prompt for an AI coder. Keep every testable constraint and stay under the token budget.",
  spec: "Build a tight specimen for the AI coder.",
  fill: "Fill the gaps.",
  rosetta: "Compare the languages.",
};

/** Creates a per-language drill builder. Every option gets an exact counter-example. */
export function languageKit(lang: LangId) {
  const make = (
    kind: Exercise["kind"],
    c: Common,
    extra: Partial<Exercise>,
  ): Exercise => ({
    id: c.id,
    tier: c.tier,
    track: "coding",
    kind,
    lang,
    title: c.title,
    concept: c.concept,
    prompt: c.prompt ?? DEFAULT_PROMPT[kind],
    hint: c.hint,
    explanation: c.explanation,
    xp: c.xp ?? 12 + c.tier * 4 + (c.mode === "boss" ? 8 : 0),
    flashcardId: c.card,
    mode: c.mode,
    capstone: c.capstone,
    auditLens: c.auditLens,
    ...extra,
  });

  return {
    /** predict_output: type the output first, then options reveal. */
    po(
      c: Common,
      d: {
        code: string;
        input?: string;
        accept: string[];
        choices: Opt[];
        answer: number;
        table?: Dataset;
      },
    ): Exercise {
      return make("predict_output", c, {
        code: d.code,
        predictInput: d.input,
        accept: d.accept,
        options: toChoices(d.choices),
        answer: idAt(d.answer),
        table: d.table,
      });
    },

    /** predict: multiple choice with predict-first feel and counters. */
    pick(
      c: Common,
      d: { code?: string; table?: Dataset; choices: Opt[]; answer: number },
    ): Exercise {
      return make("predict", c, {
        code: d.code,
        table: d.table,
        options: toChoices(d.choices),
        answer: idAt(d.answer),
      });
    },

    /** line_and_label: click the exact line, then pick the root cause. */
    line(
      c: Common,
      d: { code: string; bugLine: number; causes: Opt[]; answer: number; table?: Dataset },
    ): Exercise {
      return make("line_and_label", c, {
        code: d.code,
        bugLine: d.bugLine,
        causes: toChoices(d.causes),
        causeAnswer: idAt(d.answer),
        table: d.table,
      });
    },

    /** bug: click the line, pick the root cause, then pick the clean fix. */
    bug(
      c: Common,
      d: {
        code: string;
        bugLine: number;
        causes: Opt[];
        causeAnswer: number;
        fixes: Opt[];
        fixAnswer: number;
        table?: Dataset;
      },
    ): Exercise {
      return make("bug", c, {
        code: d.code,
        bugLine: d.bugLine,
        causes: toChoices(d.causes),
        causeAnswer: idAt(d.causeAnswer),
        fixes: toChoices(d.fixes),
        fixAnswer: idAt(d.fixAnswer),
        table: d.table,
      });
    },

    /** multi_file_bug: tabbed short files that cross layer boundaries. */
    multi(
      c: Common,
      d: {
        files: FileIn[];
        causes: Opt[];
        causeAnswer: number;
        fixes: Opt[];
        fixAnswer: number;
      },
    ): Exercise {
      const files: SourceFile[] = d.files.map((f) => ({
        name: f.name,
        code: f.code,
        lang: f.lang ?? lang,
      }));
      return make("multi_file_bug", c, {
        files,
        causes: toChoices(d.causes),
        causeAnswer: idAt(d.causeAnswer),
        fixes: toChoices(d.fixes),
        fixAnswer: idAt(d.fixAnswer),
      });
    },

    /** prompt_golf: token ceiling, constraint chips, live pass/fail cases. */
    golf(
      c: Common,
      d: {
        base: string;
        budget: number;
        pills: PillIn[];
        required: string[];
        tests: TestIn[];
      },
    ): Exercise {
      const specPills: SpecPill[] = d.pills.map(([id, label]) => ({
        id,
        label,
        tokens: Math.max(1, Math.ceil(label.length / 4)),
      }));
      const specTests: SpecTest[] = d.tests.map(([scenario, vague, sharp], i) => ({
        id: `t${i + 1}`,
        scenario,
        vague,
        sharp,
      }));
      return make("prompt_golf", c, {
        specBase: d.base,
        specBaseTokens: Math.max(1, Math.ceil(d.base.length / 4)),
        specBudget: d.budget,
        specPills,
        specRequired: d.required,
        specTests,
      });
    },
  };
}

/** Compact native flashcard builder. Every card carries a contrast pair. */
export function card(
  id: string,
  lang: LangId,
  tier: number,
  term: string,
  icon: string,
  looks: string,
  actually: string,
  plain: string,
  usedHow: string,
  analogy: string,
  accent: Flashcard["accent"] = "green",
): Flashcard {
  return {
    id,
    term,
    icon,
    plain,
    usedHow,
    analogy,
    tier,
    accent,
    track: "coding",
    lang,
    contrast: { looks, actually },
  };
}
