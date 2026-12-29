import type { TierMeta } from "@/lib/types";
import { CURRICULA } from "./curricula";

export const TIERS: TierMeta[] = [
  /* ============================ PROMPT ENGINEERING ============================ */
  {
    id: 1,
    rank: "Absolute Zero",
    name: "Clarity & Literal Thinking",
    track: "prompt",
    title: "Mean exactly what you say",
    blurb:
      "Start with plain-English requests. See why \"summarize this\" fails, then build a clear prompt with a 4-part frame, fences, and hard boundaries.",
    accent: "violet",
    icon: "sprout",
    skills: ["Vague prompts", "4-part frame", "Fences & isolation", "Negative rules"],
  },
  {
    id: 2,
    rank: "Beginner",
    name: "Structure, Formatting & Token Economy",
    track: "prompt",
    title: "Ask for shapes you can use",
    blurb:
      "Get answers with zero fluff: lists, Markdown tables, key-value output, strict JSON schemas, labels and entities. Then learn token golf.",
    accent: "violet",
    icon: "boxes",
    skills: ["Lists & tables", "JSON schema lock", "Classification & entities", "Token golf"],
  },
  {
    id: 3,
    rank: "Explorer",
    name: "Examples & Reasoning Control",
    track: "prompt",
    title: "Show the pattern, steer the thinking",
    blurb:
      "Use high-signal examples, calibrate edge cases, separate scratchpad reasoning from final output, and pick the right model and temperature.",
    accent: "violet",
    icon: "plug",
    skills: ["Few-shot examples", "Edge-case calibration", "Chain-of-thought", "Model routing & temperature"],
  },
  {
    id: 4,
    rank: "Detective",
    name: "Context Engineering & Grounding",
    track: "prompt",
    title: "Answer from the page, not memory",
    blurb:
      "Strip noisy context, ground answers in supplied sources, cite facts inline, refuse when the source is silent, and chain reliable steps.",
    accent: "violet",
    icon: "search",
    skills: ["Context hygiene", "Source grounding", "Refusal", "Prompt chaining"],
  },
  {
    id: 5,
    rank: "Builder",
    name: "Defensive Prompting & Eval Suites",
    track: "prompt",
    title: "Attack it, test it, defend it",
    blurb:
      "Learn how injection works, keep system rules separate from untrusted input, build mini eval suites, and debug regressions before launch.",
    accent: "violet",
    icon: "wrench",
    skills: ["Prompt injection", "System vs user isolation", "Mini eval suites", "Regression debugging"],
  },
  {
    id: 6,
    rank: "Pro",
    name: "Tool Calling, Schemas & Coding Agent Specs",
    track: "prompt",
    title: "Give agents tools and guardrails",
    blurb:
      "Define clear tool schemas, cap autonomous loops, write AGENTS.md specs for AI coders, and keep latency, caching and token cost under control.",
    accent: "violet",
    icon: "shield",
    skills: ["Tool schemas", "Loop guardrails", "AGENTS.md specs", "Latency & caching"],
  },
  {
    id: 7,
    rank: "Master",
    name: "Production Agentic Architecture",
    track: "prompt",
    title: "Design systems that survive",
    blurb:
      "Orchestrate multiple agents, recover from failures, audit prompt drift across model updates, and balance cost, accuracy and reliability.",
    accent: "amber",
    icon: "crown",
    skills: ["Multi-agent orchestration", "Failure recovery", "Prompt drift audits", "System tradeoffs"],
  },

  /* ============================ CODING LITERACY ============================ */
  {
    id: 1,
    rank: "Absolute Zero",
    name: "Pure Logic & Reading Plain-English Code",
    track: "coding",
    title: "Read logic, not syntax",
    blurb:
      "Zero syntax typing. Trace decisions, loops, changing values, black-box functions, lists and key-value records like a short story.",
    accent: "green",
    icon: "sprout",
    skills: ["Decision paths", "Repeating steps", "Boxes & labels", "Black-box functions", "Lists & records"],
  },
  {
    id: 2,
    rank: "Beginner",
    name: "How Apps Connect & Full SQL Track",
    track: "coding",
    title: "Follow a request end to end",
    blurb:
      "See how state, async waiting and HTTP move data between apps. Then run the full SQL track: filters, ORDER BY, joins, GROUP BY, HAVING and safe writes in transactions.",
    accent: "green",
    icon: "plug",
    skills: ["Scope & state", "Async / await", "HTTP & status codes", "SQL filters, joins, groups & transactions"],
  },
  {
    id: 3,
    rank: "Explorer",
    name: "AI Bug Patterns & Full C++ Track",
    track: "coding",
    title: "Catch AI slips across languages",
    blurb:
      "Name syntax, runtime and logic errors. Spot off-by-one and empty-input crashes, invented APIs, and the full C++ track: types, overflow, pointers, bounds and memory.",
    accent: "coral",
    icon: "search",
    skills: ["Error taxonomy", "Off-by-one & empty input", "Hallucinated APIs", "C++ types, pointers & memory"],
  },
  {
    id: 4,
    rank: "Detective",
    name: "Silent Failures, Edge Cases & Cross-Language Traps",
    track: "coding",
    title: "Find the bugs that do not shout",
    blurb:
      "Catch swallowed exceptions and ignored returns, compare truthiness and null across languages, test Unicode, floats and timezones, read stack traces fast, and fix code or prompt.",
    accent: "coral",
    icon: "search",
    skills: ["Swallowed exceptions", "Truthiness & null", "Edge cases: Unicode, floats, DST", "Stack traces", "Fix code vs fix prompt"],
  },
  {
    id: 5,
    rank: "Builder",
    name: "Git Diffs, Vibe-Coding & De-Bloating AI Code",
    track: "coding",
    title: "Turn AI drafts into small, tested code",
    blurb:
      "Read PR diffs and spot accidental deletions, decompose specs into testable functions, rescue bloated vibe code, and audit AI refactors for hidden regressions.",
    accent: "amber",
    icon: "wrench",
    skills: ["Git & PR diffs", "Spec-to-code decomposition", "Vibe-code rescue", "Refactor audits"],
  },
  {
    id: 6,
    rank: "Auditor",
    name: "Verification, Tests & Observability",
    track: "coding",
    title: "Prove the fix with tests and logs",
    blurb:
      "Spot fake AI tests, design minimal high-signal cases, read structured logs and traces to the failing service, and reproduce flaky bugs.",
    accent: "amber",
    icon: "shield",
    skills: ["Fake test detection", "High-signal test cases", "Logs, traces & metrics", "Flaky bug reproduction"],
  },
  {
    id: 7,
    rank: "Pro",
    name: "Senior Analyst Security & Scale Auditing",
    track: "coding",
    title: "Find the flaws tests do not catch",
    blurb:
      "Audit secrets, auth and ownership, SQL injection, XSS, command injection, memory safety, N+1 queries, unbounded loops and supply-chain risk.",
    accent: "coral",
    icon: "shield",
    skills: ["Secrets & auth", "Injection & memory safety", "Performance bottlenecks", "Dependency hygiene"],
  },
  {
    id: 8,
    rank: "Hero",
    name: "Polyglot Tech Lead & Incident Post-Mortems",
    track: "coding",
    title: "Review, sign off, learn from incidents",
    blurb:
      "Spot race conditions, choose hotfix, flag or rollback, run root-cause post-mortems, and sign off multi-file features across JS, Python, SQL and C++.",
    accent: "amber",
    icon: "crown",
    skills: ["Race conditions", "Blast-radius & rollback", "Post-mortem RCA", "Architecture sign-off"],
  },
];

export const LANGUAGES = [
  { id: "python", label: "Python", short: "py", badge: "friendly" },
  { id: "javascript", label: "JavaScript", short: "js", badge: "web" },
  { id: "cpp", label: "C++", short: "cpp", badge: "strict" },
  { id: "sql", label: "SQL", short: "sql", badge: "data" },
] as const;

export type LanguageId = (typeof LANGUAGES)[number]["id"];

export const LANG_INFO: Record<LanguageId, { label: string; short: string; badge: string }> = {
  python: { label: "python", short: "py", badge: "friendly" },
  javascript: { label: "javascript / typescript", short: "js", badge: "web" },
  cpp: { label: "c++", short: "cpp", badge: "strict" },
  sql: { label: "sql", short: "sql", badge: "data" },
};

export const LANG_ORDER: LanguageId[] = ["python", "javascript", "cpp", "sql"];

/** Language-specific unit names for the 8 coding tiers. */
export const LANG_TIER_NAMES: Record<LanguageId, string[]> = {
  python: [
    "Python: Read & Trace the Basics",
    "Python Data: Lists, Dicts & Loops",
    "Python Bugs: Errors & Edge Cases",
    "Python Traps: NULL, Floats & Truthiness",
    "Python Functions & Small Fixes",
    "Python Tests & Failures",
    "Python Security & Scale",
    "Python Incident Review",
  ],
  javascript: [
    "JavaScript: Values, Types & Output",
    "JavaScript: Objects, Arrays & Async",
    "JavaScript Bugs: Errors & Edge Cases",
    "JavaScript Traps: NULL, Coercion & Types",
    "JavaScript Refactors & Small Fixes",
    "JavaScript Tests & Observability",
    "JavaScript Security & Dominators",
    "JavaScript Incident Review",
  ],
  cpp: [
    "C++: Types, Values & Output",
    "C++: Loops, Arrays & Functions",
    "C++ Bugs: Types & Compile Errors",
    "C++ Traps: Overflow, Bounds & UB",
    "C++ Pointers & Guardrails",
    "C++ Tests & Overflow Checks",
    "C++ Memory Safety & Scale",
    "C++ Incident Review",
  ],
  sql: [
    "SQL: SELECT, Filters & Rows",
    "SQL: Joins, Groups & Transactions",
    "SQL: Query Bugs & Edge Cases",
    "SQL Traps: NULLs & Comparisons",
    "SQL Joins & Fanout Fixes",
    "SQL Tests & Silent Failures",
    "SQL Injection & Safe Access",
    "SQL Incident Review",
  ],
};

/** Prompt engineering tiers stay language-neutral. */
const PROMPT_TIERS = TIERS.filter((t) => t.track === "prompt");

export function curriculumFor(language: LanguageId) {
  return CURRICULA[language] ?? CURRICULA.python;
}

export function calibrationFor(language: LanguageId) {
  return curriculumFor(language).calibration;
}

/**
 * Coding tiers come straight from the four separate full curricula, so each
 * language has its own tier names, goals, idioms, boss and capstone ids.
 */
export function tiersFor(track: "coding" | "prompt", language: LanguageId = "python"): TierMeta[] {
  if (track === "prompt") return PROMPT_TIERS;
  const curriculum = curriculumFor(language);
  return curriculum.tiers.map((tier) => ({
    id: tier.id,
    rank: tier.rank,
    name: tier.name,
    track: "coding" as const,
    title: tier.title,
    blurb: tier.goal,
    accent: tier.accent,
    icon: tier.icon,
    skills: tier.skills,
    language: curriculum.id,
    goal: tier.goal,
    idioms: tier.idioms,
    bossId: tier.bossId,
    capstoneId: tier.capstoneId,
    auditLens: tier.auditLens,
  }));
}

export function getTierMeta(
  track: "coding" | "prompt",
  tier: number,
  language: LanguageId = "python",
) {
  return tiersFor(track, language).find((t) => t.id === tier);
}

export const ROSETTA_EXAMPLES = [
  {
    id: "adult-check",
    title: "Is this person an adult?",
    plain:
      "One idea, four outfits: store an age, test if it is 18 or more, then say the result.",
    input: "age = 20",
    panels: [
      {
        lang: "python" as const,
        code: 'age = 20\nif age >= 18:\n    print("adult")\nelse:\n    print("minor")',
      },
      {
        lang: "javascript" as const,
        code: 'const age = 20;\nif (age >= 18) {\n  console.log("adult");\n} else {\n  console.log("minor");\n}',
      },
      {
        lang: "cpp" as const,
        code: '#include <iostream>\nint main() {\n  int age = 20;\n  if (age >= 18) std::cout << "adult";\n  else std::cout << "minor";\n}',
      },
      {
        lang: "sql" as const,
        code: "SELECT CASE\n  WHEN age >= 18 THEN 'adult'\n  ELSE 'minor'\nEND AS stage\nFROM people\nWHERE name = 'Ava';",
      },
    ],
  },
  {
    id: "cart-total",
    title: "Add up a shopping cart",
    plain:
      "Same human goal: walk the list, add each price, keep a running total.",
    input: "prices = [3, 5, 2]",
    panels: [
      {
        lang: "python" as const,
        code: "prices = [3, 5, 2]\ntotal = 0\nfor price in prices:\n    total = total + price\nprint(total)",
      },
      {
        lang: "javascript" as const,
        code: "const prices = [3, 5, 2];\nlet total = 0;\nfor (const price of prices) {\n  total += price;\n}\nconsole.log(total);",
      },
      {
        lang: "cpp" as const,
        code: "int prices[] = {3, 5, 2};\nint total = 0;\nfor (int p : prices) {\n  total += p;\n}\nstd::cout << total;",
      },
      {
        lang: "sql" as const,
        code: "SELECT SUM(price) AS total\nFROM cart_items\nWHERE cart_id = 7;",
      },
    ],
  },
  {
    id: "keep-big-orders",
    title: "Keep only big orders",
    plain: "Filter a list down to the rows that pass one rule.",
    input: "orders: 4, 12, 9, 25",
    panels: [
      {
        lang: "python" as const,
        code: "orders = [4, 12, 9, 25]\nbig = [o for o in orders if o > 10]\nprint(big)",
      },
      {
        lang: "javascript" as const,
        code: "const orders = [4, 12, 9, 25];\nconst big = orders.filter((o) => o > 10);\nconsole.log(big);",
      },
      {
        lang: "cpp" as const,
        code: 'std::vector<int> orders = {4, 12, 9, 25};\nfor (int o : orders)\n  if (o > 10) std::cout << o << " ";',
      },
      {
        lang: "sql" as const,
        code: "SELECT id, amount\nFROM orders\nWHERE amount > 10;",
      },
    ],
  },
  {
    id: "count-by-category",
    title: "Count items per category",
    plain:
      "Same human question: group rows by a label, then count how many sit in each group.",
    input: "orders: 3 books, 2 books, 1 lamp",
    panels: [
      {
        lang: "python" as const,
        code: 'orders = ["book", "lamp", "book"]\ncounts = {}\nfor item in orders:\n    counts[item] = counts.get(item, 0) + 1\nprint(counts)',
      },
      {
        lang: "javascript" as const,
        code: 'const orders = ["book", "lamp", "book"];\nconst counts = {};\nfor (const item of orders) {\n  counts[item] = (counts[item] || 0) + 1;\n}\nconsole.log(counts);',
      },
      {
        lang: "cpp" as const,
        code: 'std::map<std::string, int> counts;\nfor (const auto& item : orders) counts[item]++;\nfor (const auto& [item, n] : counts) std::cout << item << ": " << n << "\\n";',
      },
      {
        lang: "sql" as const,
        code: "SELECT category, COUNT(*) AS total\nFROM orders\nGROUP BY category;",
      },
    ],
  },
];
