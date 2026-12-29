import type { Exercise } from "@/lib/types";

const A = (id: string, label: string) => ({ id, label });

/** Part 3 (expanded) · Polyglot AI Coding Literacy, 8 tiers: new lessons + replacement bosses. */
export const SYLLABUS_CODING_EXPANDED: Exercise[] = [
  /* ============================ TIER 2 · FULL SQL TRACK ============================ */
  {
    id: "c3-sql-order",
    tier: 2,
    track: "coding",
    kind: "predict",
    title: "Sort, then cut the list",
    concept: "ORDER BY & LIMIT",
    lang: "sql",
    prompt: "The orders table has four rows. Which rows does this query return?",
    table: {
      columns: ["id", "customer", "total"],
      rows: [
        [1, "Ava", 40],
        [2, "Ben", 25],
        [3, "Kai", 60],
        [4, "Mina", 10],
      ],
    },
    code: "SELECT customer, total\nFROM orders\nORDER BY total DESC\nLIMIT 2;",
    options: [
      A("a", "Ava 40, Ben 25"),
      A("b", "Kai 60, Ava 40"),
      A("c", "Mina 10, Ben 25"),
      A("d", "All four rows"),
    ],
    answer: "b",
    hint: "ORDER BY sorts first. LIMIT keeps the first rows after sorting.",
    explanation:
      "WHERE filters rows, ORDER BY sorts them, and LIMIT cuts the list after the sort. DESC means biggest first, so the two largest orders come back.",
    xp: 22,
    flashcardId: "order-by",
  },
  {
    id: "c2-sql-dup",
    tier: 2,
    track: "coding",
    kind: "predict",
    title: "The join that doubled the order",
    concept: "JOIN duplicated row trap",
    lang: "sql",
    prompt:
      "Order 1 has total 100 and two items in order_items. What total does this query report?",
    table: {
      columns: ["orders.id", "orders.total", "order_items.name", "order_items.price"],
      rows: [
        [1, 100, "pen", 60],
        [1, 100, "book", 40],
      ],
    },
    code:
      "SELECT o.id, SUM(o.total) AS total\nFROM orders o\nINNER JOIN order_items i ON i.order_id = o.id\nGROUP BY o.id;",
    options: [A("a", "100"), A("b", "200"), A("c", "160"), A("d", "40")],
    answer: "b",
    hint: "The join makes one row per item, so order 1 appears twice before SUM runs.",
    explanation:
      "A one-to-many join duplicates the parent row once per child. SUM(o.total) adds 100 twice and reports 200. Sum the item prices, or group the child table first, so the fan-out cannot inflate the total.",
    xp: 24,
    flashcardId: "join-fanout",
  },
  {
    id: "c2-sql-having",
    tier: 2,
    track: "coding",
    kind: "predict",
    title: "The filter that belongs after grouping",
    concept: "GROUP BY, HAVING & NULL traps",
    lang: "sql",
    prompt:
      "Which query returns only customers with more than one order, and counts only orders that are not cancelled?",
    options: [
      A(
        "a",
        "SELECT customer, COUNT(*) FROM orders GROUP BY customer HAVING COUNT(*) > 1;",
      ),
      A(
        "b",
        "SELECT customer, COUNT(*) AS total FROM orders WHERE status <> 'cancelled' GROUP BY customer HAVING COUNT(*) > 1;",
      ),
      A("c", "SELECT customer FROM orders WHERE COUNT(*) > 1;"),
      A("d", "SELECT customer, SUM(status) FROM orders HAVING status <> 'cancelled';"),
    ],
    answer: "b",
    hint: "WHERE filters rows before grouping. HAVING filters groups after grouping.",
    explanation:
      "WHERE runs before GROUP BY, so it removes cancelled orders first. HAVING runs after grouping, so it keeps only groups with more than one row. Remember that COUNT(column) skips NULL values while COUNT(*) counts every row.",
    xp: 24,
    flashcardId: "having",
  },
  {
    id: "c2-sql-tx",
    tier: 2,
    track: "coding",
    kind: "predict",
    title: "The half-finished money transfer",
    concept: "Transactions & rollbacks",
    lang: "sql",
    prompt:
      "A transfer subtracts 100 from Ava, then adds 100 to Ben. The server crashes between the two statements. Which plan keeps the money safe?",
    options: [
      A("a", "Run the two UPDATEs one after the other with no wrapper"),
      A(
        "b",
        "Wrap both UPDATEs in BEGIN ... COMMIT and run ROLLBACK on error, so both apply or neither does",
      ),
      A("c", "Use DELETE then INSERT with no transaction"),
      A("d", "Add LIMIT 1 to each UPDATE"),
    ],
    answer: "b",
    hint: "A transaction is all-or-nothing.",
    explanation:
      "A transaction groups statements so they commit together or roll back together. A crash before COMMIT undoes the first update, so the money cannot vanish halfway.",
    xp: 24,
    flashcardId: "transaction",
  },

  /* ============================ TIER 3 · C++ TRACK ============================ */
  {
    id: "c3-cpp-overflow",
    tier: 3,
    track: "coding",
    kind: "predict",
    title: "The number that wraps",
    concept: "Static types & integer overflow",
    lang: "cpp",
    prompt: "INT_MAX is the largest int. What happens on line 2?",
    code: "#include <climits>\nint count = INT_MAX;\ncount = count + 1;\nstd::cout << count;",
    options: [
      A("a", "It prints 2147483648 as a wider number"),
      A("b", "Signed integer overflow: the value wraps to a negative number, which is undefined behavior"),
      A("c", "C++ throws a runtime error and stops"),
      A("d", "count becomes 0 safely"),
    ],
    answer: "b",
    hint: "A fixed-size int has a maximum. Adding one past it overflows.",
    explanation:
      "Signed integer overflow is undefined behavior in C++. On common systems INT_MAX + 1 wraps to a negative number. Check limits or use a wider type such as long long.",
    xp: 24,
    flashcardId: "integer-overflow",
  },

  /* ============================ TIER 4 · SILENT FAILURES & TRAPS ============================ */
  {
    id: "c4-unicode",
    tier: 4,
    track: "coding",
    kind: "predict",
    title: "The emoji that counts as two",
    concept: "Unicode & emoji length",
    lang: "javascript",
    prompt: "An emoji sits at the end of the text. What does text.length print in JavaScript?",
    code: 'const text = "hi 👍";\nconsole.log(text.length);',
    options: [A("a", "3"), A("b", "4"), A("c", "5"), A("d", "6")],
    answer: "c",
    hint: "\"hi \" is three code units. JavaScript counts this emoji as two.",
    explanation:
      "JavaScript strings count UTF-16 code units. The thumbs-up emoji is a surrogate pair, so \"hi 👍\".length is 5, not 4. Use [...text].length or Intl.Segmenter when you count visible characters.",
    xp: 26,
    flashcardId: "unicode-length",
  },
  {
    id: "c4-float",
    tier: 4,
    track: "coding",
    kind: "predict",
    title: "Point three is not exact",
    concept: "Floating-point traps",
    lang: "javascript",
    prompt: "What do these two lines print?",
    code: "console.log(0.1 + 0.2);\nconsole.log(0.1 + 0.2 === 0.3);",
    options: [
      A("a", "0.3 then true"),
      A("b", "0.30000000000000004 then false"),
      A("c", "0.3 then false"),
      A("d", "An error"),
    ],
    answer: "b",
    hint: "Decimals such as 0.1 cannot be stored exactly in binary floating point.",
    explanation:
      "0.1 and 0.2 are stored as close binary approximations. Their sum is 0.30000000000000004, so 0.1 + 0.2 === 0.3 is false. Compare with a small tolerance, or use integer cents for money.",
    xp: 26,
    flashcardId: "floating-point",
  },
  {
    id: "c4-timezone",
    tier: 4,
    track: "coding",
    kind: "predict",
    title: "The meeting that moved an hour",
    concept: "Timezones & DST",
    lang: "plain",
    prompt:
      "A London team stores a 09:00 meeting as the text '2026-03-29 09:00' with no timezone. On that date the clocks jump forward. Which storage design survives timezone and DST changes?",
    options: [
      A("a", "Save the local text with no zone and hope"),
      A("b", "Save a UTC timestamp plus the user's IANA timezone, and convert only for display"),
      A("c", "Save Date.now() as a number and always show UTC"),
      A("d", "Save only the day of the week"),
    ],
    answer: "b",
    hint: "A local clock time is ambiguous on DST change days. UTC has no jumps.",
    explanation:
      "Store instants in UTC and keep the IANA zone (for example Europe/London). Convert at display time. A bare local string becomes an hour off when daylight saving changes.",
    xp: 26,
    flashcardId: "timezone-utc",
  },
  {
    id: "c4-boss-null",
    tier: 4,
    track: "coding",
    kind: "predict",
    mode: "boss",
    title: "Cross-Language Trap Triager",
    concept: "Audit four deceptive snippets",
    lang: "plain",
    prompt:
      "Four snippets look correct at a glance. A user reports 'no rows at all even though the record exists'. Tap the snippet that explains this silent zero-row result.",
    code:
      "# A. python\ndef add(x, bag=[]):\n    bag.append(x)\n    return bag\n\n// B. javascript\nconst items = [];\nif (items) console.log(items[0]);\n\n-- C. sql\nSELECT name FROM users WHERE deleted_at = NULL;\n\n// D. javascript\nconsole.log(0.1 + 0.2 === 0.3);",
    options: [
      A("a", "A: the default list is shared by every call"),
      A("b", "B: [] is truthy, so an empty list enters the branch"),
      A("c", "C: = NULL is never true in SQL; NULL needs IS NULL"),
      A("d", "D: 0.1 + 0.2 is not exactly 0.3"),
    ],
    answer: "c",
    hint: "Which line quietly returns an empty result instead of an error when data exists?",
    explanation:
      "All four are silent traps. Only the SQL line turns existing rows into zero results: = NULL is never true, so deleted_at IS NULL is the correct test. The others share state, take a wrong branch or miscompare a float. Read each language's edge rules before you trust a 'looks right' snippet.",
    xp: 30,
    flashcardId: "truthiness",
  },

  /* ============================ TIER 5 · GIT DIFFS & DE-BLOATING ============================ */
  {
    id: "c5-diff-hunk",
    tier: 5,
    track: "coding",
    kind: "bug",
    title: "The deletion in the AI diff",
    concept: "Reading Git & PR diffs",
    lang: "javascript",
    prompt:
      "The AI says it 'simplified' the refund function. Tap the removed (-) line whose deletion makes the new query refund every order.",
    code:
      "  export async function refund(orderId) {\n-   if (!orderId) throw new Error(\"missing id\");\n-   await db.query(\"UPDATE orders SET refunded = true WHERE id = ?\", [orderId]);\n+   await db.query(\"UPDATE orders SET refunded = true\");\n  }",
    bugLine: 2,
    causes: [
      A("a", "The removed line held the WHERE id = ? filter; the new query has no scoping"),
      A("b", "The removed guard was only a comment"),
      A("c", "The refund flag should be text"),
      A("d", "The async keyword is missing"),
    ],
    causeAnswer: "a",
    fixes: [
      A("a", "Restore WHERE id = ? and the missing-id guard, then rerun the refund tests"),
      A("b", "Keep the deletion and add a console.log"),
      A("c", "Delete the function"),
      A("d", "Rename orderId to id"),
    ],
    fixAnswer: "a",
    hint: "In a diff, - lines were removed. Ask what rule each removed line enforced.",
    explanation:
      "A diff hides regressions in deleted lines. The removed line carried WHERE id = ?, so the new query updates every row. Diff reviews must read the deletions, not only the additions.",
    xp: 30,
    flashcardId: "diff-hunk",
  },
  {
    id: "c5-boss-spec",
    tier: 5,
    track: "coding",
    kind: "spec",
    mode: "boss",
    title: "PR Diff & Refactor Audit",
    concept: "Review an AI diff, cut bloat, catch a regression",
    lang: "plain",
    prompt:
      "Review a messy AI-generated pull request for the order module. Tap the constraints that make the cleanup safe to merge.",
    specBase: "Review an AI-generated PR that cleans up the order module before merge.",
    specBaseTokens: 16,
    specBudget: 115,
    specPills: [
      { id: "diff", label: "Diff: read every + and - line, flag unrelated file edits", tokens: 9 },
      { id: "bloat", label: "Bloat: delete dead code and duplicate state, keep behavior", tokens: 9 },
      { id: "regress", label: "Regression: removed guard and edge-case branch still work", tokens: 9 },
      { id: "contract", label: "Contract: public names, return shapes and errors stay the same", tokens: 9 },
      { id: "tests", label: "Tests: visible and hidden suites pass, with one regression test", tokens: 9 },
      { id: "summary", label: "Merge on the agent's short PR description alone", tokens: 9 },
      { id: "rewrite", label: "Rename every public helper and ship a 900-line diff", tokens: 9 },
    ],
    specRequired: ["diff", "bloat", "regress", "contract", "tests"],
    specTests: [
      {
        id: "t1",
        scenario: "Accidental deletion in the diff",
        vague: "A removed WHERE line ships inside a 'cleanup'.",
        sharp: "Every - line is reviewed and the guard and WHERE survive.",
      },
      {
        id: "t2",
        scenario: "AI bloat",
        vague: "Two loading flags and 48 dead lines remain.",
        sharp: "Dead code and duplicate state are removed.",
      },
      {
        id: "t3",
        scenario: "Behavior regression",
        vague: "An empty cart now takes a different branch.",
        sharp: "Edge-case behavior and error text stay the same.",
      },
      {
        id: "t4",
        scenario: "Caller contract",
        vague: "A renamed helper breaks checkout.",
        sharp: "Public names and return shapes are unchanged.",
      },
      {
        id: "t5",
        scenario: "Proof of safety",
        vague: "Only the happy path runs.",
        sharp: "Visible and hidden suites pass plus a regression test.",
      },
    ],
    hint: "Read the diff, remove bloat, protect the deleted guard, keep the contract and prove it with tests.",
    explanation:
      "A PR audit checks the diff line by line, deletes dead code and duplicate state, protects removed guards and edge cases, keeps public names stable and proves behavior with tests.",
    xp: 34,
    flashcardId: "refactor",
  },

  /* ============================ TIER 6 · VERIFICATION, TESTS & OBSERVABILITY ============================ */
  {
    id: "c6-fake-tests",
    tier: 6,
    track: "coding",
    kind: "bug",
    title: "The test that cannot fail",
    concept: "Fake & cheating AI tests",
    lang: "javascript",
    prompt:
      "This AI test passes even when calcTotal returns 0 or -999. Tap the line that makes the test useless.",
    code:
      'test("total is correct", () => {\n  const result = calcTotal([10, 5]);\n  expect(result).toBeDefined();\n  expect(true).toBe(true);\n});',
    bugLine: 3,
    causes: [
      A("a", "It asserts a constant, so it can never fail"),
      A("b", "calcTotal needs more arguments"),
      A("c", "Tests cannot use const"),
      A("d", "The test name is too short"),
    ],
    causeAnswer: "a",
    fixes: [
      A("a", "Assert the real value: expect(result).toBe(15), and add empty-input and boundary cases"),
      A("b", "Delete toBeDefined and keep expect(true).toBe(true)"),
      A("c", "Run the test twice"),
      A("d", "Remove the test name"),
    ],
    fixAnswer: "a",
    hint: "Ask one question for each line: what wrong result would still pass?",
    explanation:
      "A test that asserts a constant, or only checks that something is defined, proves nothing. Good tests fail when the result is wrong and cover the happy path, boundaries and bad input. Also watch for over-mocking and skipped failure paths.",
    xp: 30,
    flashcardId: "tautology-test",
  },
  {
    id: "c6-logs",
    tier: 6,
    track: "coding",
    kind: "predict",
    title: "The symptom in the log soup",
    concept: "Structured logs, traces & error metrics",
    lang: "plain",
    prompt:
      "Shoppers see checkout fail. Use the timestamps, levels and request_id values. Which service is the root cause?",
    code:
      "10:02:11 INFO  gateway   GET /checkout   200     41ms\n10:02:12 ERROR payments  POST /charge    500     db_timeout  request_id=8f2\n10:02:12 INFO  gateway   GET /checkout   500     3002ms      request_id=8f2\n10:02:13 WARN  email     queue lag 120s\n10:02:14 INFO  auth      token check ok  12ms",
    options: [A("a", "gateway"), A("b", "payments"), A("c", "email"), A("d", "auth")],
    answer: "b",
    hint: "Follow the shared request_id from the user-facing 500 to the first error.",
    explanation:
      "The gateway 500 carries request_id=8f2, and the first error with that id is payments returning 500 db_timeout. Correlate by trace or request id, then read the first error in the chain. Email lag is a separate warning.",
    xp: 30,
    flashcardId: "structured-logs",
  },
  {
    id: "c6-flaky",
    tier: 6,
    track: "coding",
    kind: "predict",
    title: "Passes locally, fails in CI",
    concept: "Reproducing bugs & flaky behavior",
    lang: "plain",
    prompt:
      "A test fails about once in ten CI runs and always passes on your laptop. It shares one seeded database row with other tests and reads the real clock. Which fix isolates the flaky cause?",
    options: [
      A("a", "Add retry(5) until it turns green and move on"),
      A("b", "Freeze the clock and random seed, give the test its own data, and run it in random order to prove it is stable"),
      A("c", "Delete the test because it passed locally"),
      A("d", "Add sleep(3) before the assertion"),
    ],
    answer: "b",
    hint: "Flaky tests usually depend on time, random values, shared state or order.",
    explanation:
      "Pin time and randomness, isolate the data, and test in a different order. A retry hides the bug; a fixed seed and clean state make the failure reproducible.",
    xp: 30,
    flashcardId: "flaky-test",
  },
  {
    id: "c6-boss-investigation",
    tier: 6,
    track: "coding",
    kind: "spec",
    mode: "boss",
    title: "Test & Log Investigation",
    concept: "Catch useless tests and trace a real failure",
    lang: "plain",
    prompt:
      "Checkout is failing and the AI wrote the tests. Tap the controls that expose the useless tests and trace the failure to the exact service.",
    specBase: "Investigate a failing checkout and its AI-written tests before the fix ships.",
    specBaseTokens: 17,
    specBudget: 125,
    specPills: [
      { id: "fake", label: "Fake tests: remove assertions that can never fail", tokens: 8 },
      { id: "cases", label: "Cases: happy path, boundary, null and malformed input", tokens: 8 },
      { id: "logs", label: "Logs: correlate by request_id and find the first error", tokens: 8 },
      { id: "repro", label: "Repro: pin time, seed and state to reproduce flaky runs", tokens: 8 },
      { id: "proof", label: "Proof: failing test first, then fix, then green run", tokens: 8 },
      { id: "green", label: "Green: retry until tests pass and skip the failure path", tokens: 8 },
      { id: "blame", label: "Blame: guess the service from the noisiest log line", tokens: 8 },
    ],
    specRequired: ["fake", "cases", "logs", "repro", "proof"],
    specTests: [
      {
        id: "t1",
        scenario: "Does the AI test prove anything?",
        vague: "expect(true).toBe(true) stays green on broken code.",
        sharp: "Every assertion checks real output and fails on wrong results.",
      },
      {
        id: "t2",
        scenario: "Which inputs are covered?",
        vague: "One happy-path case only.",
        sharp: "Happy path, boundaries, null and malformed inputs.",
      },
      {
        id: "t3",
        scenario: "Which service failed?",
        vague: "The noisiest warning gets the blame.",
        sharp: "request_id links the user error to the first failing service.",
      },
      {
        id: "t4",
        scenario: "Can you reproduce the flake?",
        vague: "It passes after a retry, so the ticket closes.",
        sharp: "Pinned clock, seed and isolated state reproduce it on demand.",
      },
      {
        id: "t5",
        scenario: "Was the fix proven?",
        vague: "The change looks reasonable.",
        sharp: "Failing test first, then a green run after the fix.",
      },
    ],
    hint: "Remove fake assertions, cover the inputs, follow the request id, reproduce the flake and prove the fix with a failing test first.",
    explanation:
      "You caught two useless AI tests and traced the failure from a noisy log dump to the first failing service. Then you isolated the flake and proved the fix. That is an investigation, not a guess.",
    xp: 36,
    flashcardId: "root-cause-trail",
  },

  /* ============================ TIER 8 · HERO ============================ */
  {
    id: "c8-blast-radius",
    tier: 8,
    track: "coding",
    kind: "predict",
    title: "Hotfix, flag, or roll back?",
    concept: "Blast-radius & rollback decisions",
    lang: "plain",
    prompt:
      "A deploy raises checkout errors to 40% for all users. The previous version was healthy, and the new feature sits behind a flag. What is the senior first move?",
    options: [
      A("a", "Write a hotfix on the production server while the errors continue"),
      A("b", "Turn the flag off or roll back to the last healthy version first, then diagnose and ship a tested fix"),
      A("c", "Wait for the daily error report"),
      A("d", "Increase the timeout so errors look less frequent"),
    ],
    answer: "b",
    hint: "Stop the harm first. Limit the blast radius, then debug on a calm system.",
    explanation:
      "When a recent change causes a wide outage, reduce the blast radius immediately: disable the flag or roll back. Debug and hotfix after the bleeding stops. A feature flag is fastest when the change is already gated.",
    xp: 34,
    flashcardId: "blast-radius",
  },
];

/** Old syllabus entries that the expanded file replaces in place (same IDs). */
export const CODING_EXPANDED_REPLACED_IDS = new Set<string>(["c4-boss-null", "c5-boss-spec"]);
