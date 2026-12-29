import type { DocsCard, Exercise } from "@/lib/types";
import { SYLLABUS_PROMPT } from "./drills-syllabus-prompt";
import { SYLLABUS_CODING } from "./drills-syllabus-coding";
import {
  CODING_EXPANDED_REPLACED_IDS,
  SYLLABUS_CODING_EXPANDED,
} from "./drills-syllabus-coding-expanded";

/** Old boss IDs (and the old token-golf) are replaced in place so saved progress still matches. */
export const REPLACED_DRILL_IDS = new Set<string>([
  "p1-boss",
  "p2-boss",
  "p3-boss",
  "p4-boss-bug",
  "p5-spec-builder",
  "p6-boss",
  "p7-agent-brief",
  "p5-token-golf",
  "c1-boss",
  "c2-boss",
  "c4-boss-null",
  "c5-boss-spec",
  "c6-boss-spec",
  "c7-boss-rollout",
]);

/** The Rosetta lesson stays playable as a regular coding drill. */
export const DEMOTED_DRILL_IDS = new Set<string>(["c3-rosetta"]);

/** Move existing lessons into the tier where the Part 2/3 syllabus needs them. */
export const TIER_OVERRIDES: Record<string, number> = {
  /* prompt */
  "p2-role": 1,
  "p3-fill": 1,
  "p2-fewshot": 3,
  "p5-temperature": 3,
  "p3-context-stack": 4,
  "p3-json-output": 2,
  "p3-schema": 2,
  "p3-chain": 4,
  "p4-fake-tool": 4,
  "p4-rubric": 5,
  "p4-abstention": 4,
  "p4-sycophancy": 5,
  "p2-iteration": 5,
  "p5-fill": 5,
  "p5-acceptance": 6,
  "p5-reprompt": 5,
  "p6-injection": 5,
  "p6-bloat": 4,
  "p6-fill": 4,
  "p6-pii": 5,
  "p6-rag": 4,
  "p7-pr-review": 6,
  "p7-eval": 7,
  "p7-observability": 7,
  "p7-redteam": 5,
  "p7-caching": 6,
  /* coding */
  "c2-boolean": 1,
  "c2-loop": 1,
  "c2-array": 1,
  "c2-string": 1,
  "c2-repeat-fill": 1,
  "c2-function": 1,
  "c3-json": 1,
  "c3-json-fill": 1,
  "c3-api": 2,
  "c3-sql-filter": 2,
  "c3-sql-count": 2,
  "c3-sql-fill": 2,
  "c4-bug-python": 3,
  "c4-bug-cpp": 3,
  "c4-hallucination": 3,
  "c4-bug-js": 3,
  "c4-bug-sql": 3,
  "c5-one-line": 4,
  "c5-spec": 5,
  "c5-edge-case": 4,
  "c5-validate": 5,
  "c5-tests": 6,
  "c5-reprompt": 4,
  "c6-bloat": 5,
  "c6-secret": 7,
  "c6-auth": 7,
  "c6-pii": 7,
  "c6-xss": 7,
  "c6-cmd-injection": 7,
  "c6-memory": 7,
  "c6-nested-loop": 7,
  "c6-n1": 7,
  "c6-deps": 7,
  "c6-boss-spec": 7,
  "c7-sql-injection": 7,
  "c7-rate-limit": 7,
  "c7-pr-diff": 5,
  "c7-sql-update": 2,
  "c7-race": 8,
  "c7-rollback": 8,
  "c7-postmortem": 8,
  "c7-signoff": 8,
  "c7-boss-rollout": 8,
};

/** Collapsible reference cards for API and hallucination drills. */
export const DOCS_OVERRIDES: Record<string, DocsCard> = {
  "c4-hallucination": {
    title: "pandas — DataFrame methods",
    source: "pandas.pydata.org · API reference",
    lines: [
      "drop_duplicates(subset=None, keep='first') removes duplicate rows.",
      "fillna(value=None, method=None) fills missing values.",
      "There is no remove_all_duplicates_and_fill_gaps method.",
    ],
    note: "If the exact method name is not in the reference, it does not exist.",
  },
  "c3-api": {
    title: "JSON API response",
    source: "MDN · Working with JSON",
    lines: [
      "An API reply is usually a JSON object with named keys.",
      "Read a field by its exact key: reply[\"status\"].",
      "A missing key is not the same as a key whose value is null.",
    ],
    note: "Check the response shape before you read a field.",
  },
  "p4-fake-tool": {
    title: "Package registry check",
    source: "npm / PyPI registry rules",
    lines: [
      "Search the official registry for the exact package name.",
      "Open the package page and read the exported functions.",
      "No package named auto-cleaner-ai with clean_all() exists.",
    ],
    note: "Confidence is not evidence. Verify the package and the function.",
  },
};

export const SYLLABUS_DRILLS: Exercise[] = [
  ...SYLLABUS_PROMPT,
  ...SYLLABUS_CODING.filter((d) => !CODING_EXPANDED_REPLACED_IDS.has(d.id)),
  ...SYLLABUS_CODING_EXPANDED,
];

const ORDER_GROUPS: Record<string, string[]> = {
  "prompt-1": [
    "p1-summary", "p1-frame", "p2-role", "p1-genie", "p1-fences", "p3-fill",
    "p1-boundaries", "p1-context", "p1-audience", "p1-fill", "p1-boss",
  ],
  "prompt-2": [
    "p2-table", "p2-fill", "p2-classify", "p2-entities", "p3-json-output",
    "p3-schema", "p5-token-golf", "p2-boss",
  ],
  "prompt-3": ["p2-fewshot", "p3-edge-examples", "p3-cot", "p3-routing", "p5-temperature", "p3-boss"],
  "prompt-4": [
    "p3-context-stack", "p4-grounding", "p4-citation", "p6-fill", "p6-rag",
    "p4-abstention", "p3-chain", "p6-bloat", "p4-fake-tool", "p4-boss-bug",
  ],
  "prompt-5": [
    "p6-injection", "p5-isolation", "p5-eval-suite", "p5-regression", "p4-rubric",
    "p4-sycophancy", "p7-redteam", "p6-pii", "p2-iteration", "p5-reprompt",
    "p5-fill", "p5-spec-builder",
  ],
  "prompt-6": [
    "p6-tool-schema", "p6-loop-guardrails", "p6-agents-md", "p5-acceptance",
    "p7-pr-review", "p7-caching", "p6-latency", "p6-boss",
  ],
  "prompt-7": [
    "p7-orchestration", "p7-recovery", "p7-drift", "p7-tradeoffs", "p7-eval",
    "p7-observability", "p7-agent-brief",
  ],
  "coding-1": [
    "c1-rain", "c1-morning", "c1-score", "c1-types", "c2-boolean", "c2-string",
    "c2-loop", "c2-repeat-fill", "c2-function", "c2-array", "c3-json", "c3-json-fill",
    "c1-order", "c1-sandwich", "c1-boss",
  ],
  "coding-2": [
    "c2-scope", "c2-async", "c2-http", "c3-api", "c3-sql-filter", "c3-sql-order",
    "c3-sql-fill", "c2-sql-join", "c2-sql-dup", "c2-sql-group", "c2-sql-having",
    "c3-sql-count", "c7-sql-update", "c2-sql-tx", "c2-boss",
  ],
  "coding-3": [
    "c3-error-types", "c4-bug-python", "c4-bug-js", "c3-divzero", "c4-hallucination",
    "c3-ghost-param", "c4-bug-cpp", "c3-cpp-division", "c3-cpp-overflow", "c3-cpp-pointers",
    "c3-cpp-oob", "c3-cpp-memory", "c3-rosetta", "c4-bug-sql", "c3-boss-sweep",
  ],
  "coding-4": [
    "c4-swallowed", "c4-truthiness", "c4-mutable-default", "c4-unicode", "c4-float",
    "c4-timezone", "c5-edge-case", "c4-stacktrace", "c5-one-line", "c5-reprompt", "c4-boss-null",
  ],
  "coding-5": [
    "c7-pr-diff", "c5-diff-hunk", "c5-decompose", "c5-spec", "c6-bloat", "c5-rescue",
    "c5-validate", "c5-refactor-audit", "c5-boss-spec",
  ],
  "coding-6": ["c6-fake-tests", "c5-tests", "c6-logs", "c6-flaky", "c6-boss-investigation"],
  "coding-7": [
    "c6-secret", "c6-auth", "c6-pii", "c7-sql-injection", "c6-xss", "c6-cmd-injection",
    "c6-memory", "c6-nested-loop", "c6-n1", "c7-rate-limit", "c6-deps", "c6-boss-spec",
  ],
  "coding-8": [
    "c7-race", "c8-blast-radius", "c7-rollback", "c7-postmortem", "c7-signoff", "c7-boss-rollout",
  ],
};

export const SYLLABUS_ORDER: Record<string, number> = Object.fromEntries(
  Object.values(ORDER_GROUPS).flatMap((ids) => ids.map((id, index) => [id, index] as const)),
);
