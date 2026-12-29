export type Track = "coding" | "prompt";
export type LangId = "python" | "javascript" | "cpp" | "sql";
export type ViewId = "learn" | "daily" | "deck" | "lab" | "league";
export type DrillKind =
  | "predict"
  | "fill"
  | "bug"
  | "spec"
  | "rosetta"
  | "predict_output"
  | "line_and_label"
  | "multi_file_bug"
  | "prompt_golf";
export type Lang = "plain" | "python" | "javascript" | "cpp" | "sql";
export type Accent = "green" | "violet" | "amber" | "coral";

export interface Choice {
  id: string;
  label: string;
  detail?: string;
  /** Exact failing input shown when this wrong choice is picked. */
  counter?: string;
}

export interface SpecPill {
  id: string;
  label: string;
  tokens: number;
}

export interface SpecTest {
  id: string;
  scenario: string;
  vague: string;
  sharp: string;
}

export interface Dataset {
  columns: string[];
  rows: (string | number | null)[][];
}

export interface DocsCard {
  title: string;
  source?: string;
  lines: string[];
  note?: string;
}

export interface SourceFile {
  name: string;
  lang: Lang;
  code: string;
}

export interface Exercise {
  id: string;
  tier: number;
  track: Track;
  kind: DrillKind;
  title: string;
  concept: string;
  lang?: Lang;
  prompt: string;
  input?: string;
  table?: Dataset;
  code?: string;
  hint: string;
  explanation: string;
  xp: number;
  flashcardId?: string;
  /** Boss lessons are tier capstones. Omit for a normal drill. */
  mode?: "drill" | "boss";
  /** Tier 8 cross-boundary capstone, tagged to the language audit lens. */
  capstone?: boolean;
  auditLens?: string;
  /** Collapsible reference card shown on hallucination and API drills. */
  docs?: DocsCard;

  /* predict */
  options?: Choice[];
  answer?: string;
  /** Accepted free-text predictions for predict_output (before options reveal). */
  accept?: string[];
  /** Input hint shown on the predict-first stage, e.g. "input: [1, 2, 3]". */
  predictInput?: string;

  /* multi_file_bug */
  files?: SourceFile[];

  /* fill */
  template?: string;
  chips?: string[];
  fills?: string[][];

  /* bug */
  bugLine?: number;
  causes?: Choice[];
  causeAnswer?: string;
  fixes?: Choice[];
  fixAnswer?: string;
  fixedCode?: string;

  /* spec */
  specBase?: string;
  specPills?: SpecPill[];
  specRequired?: string[];
  specBaseTokens?: number;
  specTests?: SpecTest[];
  /** Optional token ceiling for the built prompt. */
  specBudget?: number;

  /* rosetta */
  rosetta?: {
    logic: string;
    panels: { lang: Lang; code: string }[];
    question: string;
    options: Choice[];
    answer: string;
  };
}

export interface Flashcard {
  id: string;
  term: string;
  icon: string;
  plain: string;
  usedHow: string;
  analogy: string;
  tier: number;
  accent: Accent;
  track?: Track;
  /** Language-native card owner, when the card belongs to a coding track. */
  lang?: LangId;
  /** Contrast pair shown on the back: "looks like X, actually Y". */
  contrast?: { looks: string; actually: string };
}

export interface DailyCompletion {
  date: string;
  solved: boolean;
  seconds: number;
  accuracy: number;
  score: number;
  total: number;
  tokens?: number;
  baseXp: number;
  xp: number;
  comboBonus: number;
  comboAwarded: boolean;
  share: string;
  at: string;
  /** Whether this run used the opt-in nightmare / no-hints tier. */
  nightmare: boolean;
  /** Audit Rating change granted for this run (0 on replay or failure). */
  ratingDelta: number;
  /** Whether the run met the speed and accuracy par target. */
  parMet: boolean;
  /** Language of the coding incident, for partitioned combo accounting. */
  lang?: LangId;
}

export interface DailyCodingIncident {
  id: string;
  lang: LangId;
  title: string;
  concept: string;
  summary: string;
  code: string;
  predict: { question: string; options: Choice[]; answer: string };
  /** 1-based line numbers that must all be selected. */
  bugLines: number[];
  lineFeedback: string;
  causes: Choice[];
  causeAnswer: string;
  explanation: string;
  xp: number;
}

export interface DailyPromptAssertion {
  id: string;
  label: string;
  pattern: string;
  hint: string;
}

export interface DailyPromptPuzzle {
  id: string;
  title: string;
  concept: string;
  summary: string;
  draft: string;
  budget: number;
  pills: SpecPill[];
  required: string[];
  assertions: DailyPromptAssertion[];
  explanation: string;
  xp: number;
}

export interface TierMeta {
  id: number;
  rank: string;
  name: string;
  track: Track;
  title: string;
  blurb: string;
  accent: Accent;
  icon: string;
  skills: string[];
  /** Language that owns this tier, for coding tiers. */
  language?: LangId;
  /** One-line outcome for this tier. */
  goal?: string;
  /** Language idioms this tier covers. */
  idioms?: string[];
  /** Boss checkpoint drill id for this tier. */
  bossId?: string;
  /** Tier 8 cross-boundary capstone id. */
  capstoneId?: string;
  /** Audit lens for the Tier 8 capstone. */
  auditLens?: string;
}

export interface CurriculumTier {
  id: number;
  rank: string;
  name: string;
  title: string;
  goal: string;
  idioms: string[];
  skills: string[];
  accent: Accent;
  icon: string;
  bossId: string;
  capstoneId?: string;
  auditLens?: string;
}

/** One complete 8-tier coding curriculum for a single language. */
export interface LanguageCurriculum {
  id: LangId;
  label: string;
  short: string;
  track: "coding";
  tierCount: 8;
  primaryLens: string;
  accent: Accent;
  tiers: CurriculumTier[];
  drills: Exercise[];
  /** Tier 0 onboarding calibration checks. Optional for the learner to skip. */
  calibration: Exercise[];
  /** Language-native unlockable jargon flashcards. */
  flashcards: Flashcard[];
}
