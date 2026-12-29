import type { Exercise } from "@/lib/types";

/**
 * Upgrade drills: predict-first outputs, line + root-cause hunters, two
 * multi-file audits and two prompt-golf editors. Every wrong choice carries a
 * concrete counter-example so feedback names the failing input.
 */
export const UPGRADE_DRILLS: Exercise[] = [
  /* ===================== PREDICT-FIRST, REVEAL-SECOND ===================== */
  {
    id: "u-c3-predict-print",
    tier: 3,
    track: "coding",
    kind: "predict_output",
    title: "The print you must trace",
    concept: "Predict before you peek",
    lang: "python",
    prompt: "Before any options appear, type the exact output. Think about the list length and the negative index.",
    predictInput: "nums = [4, 8, 15]",
    code: "nums = [4, 8, 15]\nnums.append(16)\nprint(len(nums), nums[-1])",
    accept: ["4 16", "4, 16", "4  16"],
    options: [
      {
        id: "a",
        label: "3 16",
        counter: "Fails on nums = [4, 8, 15]: append adds a fourth item, so len(nums) is 4, not 3.",
      },
      {
        id: "b",
        label: "4 16",
      },
      {
        id: "c",
        label: "4 15",
        counter: "Fails on nums = [4, 8, 15]: after append, nums[-1] is the last item 16, not 15.",
      },
      {
        id: "d",
        label: "IndexError",
        counter: "Fails on nums = [4, 8, 15]: nums[-1] counts from the end and is valid in Python.",
      },
    ],
    answer: "b",
    hint: "append adds one item at the end. nums[-1] is the last item.",
    explanation:
      "append makes the list four items long. A negative index counts from the end, so nums[-1] is 16. Output: 4 16.",
    xp: 26,
    flashcardId: "array",
  },
  {
    id: "u-c3-predict-truthy",
    tier: 4,
    track: "coding",
    kind: "predict_output",
    title: "The fallback that fires",
    concept: "Truthy and falsy values",
    lang: "javascript",
    prompt: "Predict what console.log prints. Decide first whether x counts as true or false.",
    predictInput: "x = 0",
    code: 'const x = 0;\nconst y = x || "guest";\nconsole.log(y);',
    accept: ["guest", '"guest"', "'guest'"],
    options: [
      { id: "a", label: "0", counter: "Fails on x = 0: 0 is falsy, so || skips it and returns the right side." },
      { id: "b", label: "guest" },
      { id: "c", label: "undefined", counter: 'Fails on x = 0: || returns "guest", not undefined.' },
      { id: "d", label: "false", counter: "Fails on x = 0: || returns the value on the right, not a Boolean." },
    ],
    answer: "b",
    hint: "In JavaScript, 0, \"\" and false all count as false in a test.",
    explanation:
      "0 is falsy, so the || operator falls through to the right side. y becomes \"guest\". This is called truthiness.",
    xp: 28,
    flashcardId: "truthiness",
  },
  {
    id: "u-c2-predict-sql",
    tier: 2,
    track: "coding",
    kind: "predict_output",
    title: "Counting with a hole",
    concept: "COUNT ignores NULL",
    lang: "sql",
    prompt: "One email is NULL. Predict the single number that COUNT(email) returns.",
    predictInput: "3 rows, one email is NULL",
    table: {
      columns: ["id", "email"],
      rows: [
        [1, "ava@example.com"],
        [2, "NULL"],
        [3, "ben@example.com"],
      ],
    },
    code: "SELECT COUNT(email) FROM users;",
    accept: ["2"],
    options: [
      { id: "a", label: "3", counter: "Fails on the 3-row table: COUNT(email) skips the NULL row, so it is not 3." },
      { id: "b", label: "2" },
      { id: "c", label: "1", counter: "Fails on the 3-row table: two rows have an email, so the count is 2." },
      { id: "d", label: "NULL", counter: "Fails on the 3-row table: COUNT returns 0 for all NULLs, and here two rows have values." },
    ],
    answer: "b",
    hint: "COUNT(column) counts non-NULL values, not rows.",
    explanation:
      "COUNT(email) ignores NULL and counts only the two real emails. That is the difference between COUNT(*) and COUNT(column).",
    xp: 22,
    flashcardId: "null",
  },
  {
    id: "u-c4-predict-float",
    tier: 4,
    track: "coding",
    kind: "predict_output",
    title: "The sum that is not equal",
    concept: "Floating-point error",
    lang: "python",
    prompt: "Predict the Boolean result. Do not assume 0.1 + 0.2 is exactly 0.3.",
    predictInput: "0.1 + 0.2",
    code: "print(0.1 + 0.2 == 0.3)",
    accept: ["false"],
    options: [
      { id: "a", label: "False" },
      { id: "b", label: "True", counter: "Fails on 0.1 + 0.2: the binary sum is 0.30000000000000004, so == 0.3 is False." },
      { id: "c", label: "0.3", counter: "Fails on 0.1 + 0.2: == returns a Boolean, not the sum itself." },
      { id: "d", label: "TypeError", counter: "Fails on 0.1 + 0.2: both values are floats and the comparison is valid." },
    ],
    answer: "a",
    hint: "Binary cannot store 0.1 or 0.2 exactly.",
    explanation:
      "0.1 + 0.2 is 0.30000000000000004, so == 0.3 is False. Use a tolerance or integer cents for money.",
    xp: 28,
    flashcardId: "floating-point",
  },

  /* ===================== LINE & ROOT-CAUSE HUNTER ===================== */
  {
    id: "u-c3-line-none",
    tier: 3,
    track: "coding",
    kind: "line_and_label",
    title: "The profile that had no name",
    concept: "None used as text",
    lang: "python",
    prompt: "This crashes on the sample user. Pick the broken line, then choose the root cause.",
    code: 'users = {"ava": None}\nname = users["ava"]\nprint(name.upper())',
    bugLine: 2,
    causes: [
      {
        id: "a",
        label: "None is used as text: name.upper() runs before any check for a missing value",
        counter: "Correct cause: on users = {\"ava\": None}, name is None and None has no upper().",
      },
      {
        id: "b",
        label: 'The key "ava" is missing from the dictionary',
        counter: 'Fails on users = {"ava": None}: the key "ava" exists, its value is None.',
      },
      {
        id: "c",
        label: "print cannot show text values",
        counter: 'Fails on users = {"ava": None}: print works fine; the crash happens on .upper().',
      },
    ],
    causeAnswer: "a",
    hint: "The line with the crash is the last one, but the cause is the missing None check.",
    explanation:
      "users[\"ava\"] is None, so name.upper() raises AttributeError. Check for None before calling text methods.",
    xp: 28,
    flashcardId: "null",
  },
  {
    id: "u-c4-line-undefined",
    tier: 4,
    track: "coding",
    kind: "line_and_label",
    title: "Two levels deep",
    concept: "Optional chaining",
    lang: "javascript",
    prompt: "The user object has no address. Pick the line that throws, then name the cause.",
    code: 'const user = { name: "Ava" };\nconst city = user.address.city;\nconsole.log(city);',
    bugLine: 1,
    causes: [
      {
        id: "a",
        label: "Reading .city on undefined: address does not exist, so optional chaining or a guard is needed",
        counter: "Correct cause: on { name: \"Ava\" }, user.address is undefined and .city throws TypeError.",
      },
      {
        id: "b",
        label: "const objects cannot hold nested fields",
        counter: "Fails on { name: \"Ava\" }: objects can nest; the problem is that address is absent.",
      },
      {
        id: "c",
        label: "console.log cannot print text",
        counter: "Fails on { name: \"Ava\" }: console.log prints text fine; the throw is on line 2.",
      },
    ],
    causeAnswer: "a",
    hint: "What is user.address when the object only has name?",
    explanation:
      "user.address is undefined, so .city throws TypeError. Use user?.address?.city or a guard. This is a missing-value failure.",
    xp: 28,
    flashcardId: "null",
  },
  {
    id: "u-c4-line-swallow",
    tier: 4,
    track: "coding",
    kind: "line_and_label",
    title: "The error that vanished",
    concept: "Swallowed exception",
    lang: "javascript",
    prompt: "Bad input returns undefined with no message. Pick the line that hides the real error, then the cause.",
    code: "function loadProfile(raw) {\n  try {\n    return JSON.parse(raw).user.id;\n  } catch (err) {\n    return undefined;\n  }\n}",
    bugLine: 4,
    causes: [
      {
        id: "a",
        label: "The catch returns undefined and hides the parse error, so callers never learn why it failed (swallowed exception)",
        counter: "Correct cause: on raw = \"not json\", JSON.parse throws and the catch discards the error.",
      },
      {
        id: "b",
        label: "JSON.parse cannot read text",
        counter: "Fails on raw = '{\"user\":{\"id\":1}}': JSON.parse reads text and returns an object.",
      },
      {
        id: "c",
        label: "The function returns too many values",
        counter: "Fails on the sample: a function returns one value; the silent catch is the real problem.",
      },
    ],
    causeAnswer: "a",
    hint: "When the JSON is bad, where does the error message go?",
    explanation:
      "The catch discards err and returns undefined. That hides the cause. Log the error or rethrow a clear one.",
    xp: 28,
    flashcardId: "swallowed-exception",
  },
  {
    id: "u-c6-line-weak-test",
    tier: 6,
    track: "coding",
    kind: "line_and_label",
    title: "The test that always passes",
    concept: "Weak assertion",
    lang: "javascript",
    prompt: "This test is green even when add() returns 7. Pick the line that cannot catch a bug, then the cause.",
    code: 'test("total is correct", () => {\n  const total = add(2, 3);\n  expect(total).toBeTruthy();\n});',
    bugLine: 2,
    causes: [
      {
        id: "a",
        label: "toBeTruthy passes for any non-zero value, so a wrong total like 7 still passes; assert expect(total).toBe(5)",
        counter: "Correct cause: add(2, 3) returning 7 is truthy, so the test stays green.",
      },
      {
        id: "b",
        label: "add(2, 3) returns text",
        counter: "Fails on add(2, 3): even if it returned text, the problem is the assertion has no expected value.",
      },
      {
        id: "c",
        label: "Tests cannot call helper functions",
        counter: "Fails on the sample: tests call helpers all the time; this assertion checks the wrong thing.",
      },
    ],
    causeAnswer: "a",
    hint: "Ask what values make this assertion fail. Only zero fails it.",
    explanation:
      "toBeTruthy only rejects falsy values. With no expected number, the test proves almost nothing. Assert the exact value.",
    xp: 34,
    flashcardId: "tautology-test",
  },

  /* ===================== MULTI-FILE FLOW AUDITS ===================== */
  {
    id: "u-c3-multi-id",
    tier: 3,
    track: "coding",
    kind: "multi_file_bug",
    title: "The id that changed type",
    concept: "String vs integer across files",
    lang: "javascript",
    prompt: "The page asks for /api/users/42 and gets an empty reply. Read all three files in the tabs, then name the mismatch.",
    files: [
      {
        name: "frontend.js",
        lang: "javascript",
        code: 'const id = form.id.value; // "42" from the text input\nconst res = await fetch(`/api/users/${id}`);\nconst user = await res.json();',
      },
      {
        name: "server.js",
        lang: "javascript",
        code: 'app.get("/api/users/:id", async (req, res) => {\n  // db looks up users by the raw INTEGER id column\n  const row = await db.findUserById(req.params.id);\n  res.json(row ?? null);\n});',
      },
      {
        name: "schema.js",
        lang: "javascript",
        code: '// users.id is an INTEGER column, not text\nexport const users = { id: "INTEGER", name: "TEXT" };',
      },
    ],
    causes: [
      {
        id: "a",
        label: 'The form sends id as text "42", but the query compares it with the INTEGER column, so no row matches',
        counter: 'Correct cause: sending "42" as text against INTEGER id matches zero rows.',
      },
      {
        id: "b",
        label: "fetch cannot call routes that start with /api",
        counter: "Fails on /api/users/42: fetch handles that route; the value type is the mismatch.",
      },
      {
        id: "c",
        label: "The users table has no id column",
        counter: "Fails on the sample schema: users.id exists and is an INTEGER.",
      },
    ],
    causeAnswer: "a",
    fixes: [
      {
        id: "a",
        label: "Convert and validate the id on the way in: Number(id) before the lookup",
        counter: "Correct fix: with Number(id), the lookup uses 42 and matches the INTEGER row.",
      },
      {
        id: "b",
        label: "Wrap the id in quotes inside the lookup: db.findUserById(\"'\" + id + \"'\")",
        counter: 'Still fails: the value is still text "42"; adding more quotes does not change the type.',
      },
      {
        id: "c",
        label: "Change fetch to a POST request",
        counter: 'Still fails: a POST with the same text id "42" returns the same empty reply.',
      },
    ],
    fixAnswer: "a",
    hint: "Read the comment on users.id. Then look at where the id came from.",
    explanation:
      "A text input yields a string. The database column is an integer, so the comparison finds nothing. Convert the id at the boundary and reject bad values.",
    xp: 34,
    flashcardId: "types",
  },
  {
    id: "u-c5-multi-null",
    tier: 5,
    track: "coding",
    kind: "multi_file_bug",
    title: "The guest order crash",
    concept: "NULL across the stack",
    lang: "javascript",
    prompt: "Guest orders crash the order page with a blank screen. Read the three tabs and find the cross-file mismatch.",
    files: [
      {
        name: "frontend.js",
        lang: "javascript",
        code: 'const res = await fetch("/api/orders/7");\nconst order = await res.json();\nrender(order.customer.name); // blank screen for guests',
      },
      {
        name: "server.js",
        lang: "javascript",
        code: 'app.get("/api/orders/:id", async (req, res) => {\n  const order = await db.getOrder(req.params.id);\n  // guest orders have no customer row\n  res.json({ id: order.id, customer: order.customer ?? null });\n});',
      },
      {
        name: "schema.js",
        lang: "javascript",
        code: "// customers are optional for guest orders\nconst order = { id: 7, customer: null }; // customer_id is nullable",
      },
    ],
    causes: [
      {
        id: "a",
        label: "Guest orders have no customer, so the API returns customer: null and the UI reads .name on null",
        counter: "Correct cause: for order 7 (a guest), customer is null, so order.customer.name throws.",
      },
      {
        id: "b",
        label: "The API drops orders that have no customer",
        counter: "Fails on guest order 7: the API still returns the order with customer: null.",
      },
      {
        id: "c",
        label: "fetch cannot read JSON from /api/orders",
        counter: "Fails on the sample: the JSON arrives fine; the crash is on .name of a null customer.",
      },
    ],
    causeAnswer: "a",
    fixes: [
      {
        id: "a",
        label: "Make the UI handle a missing customer: order.customer?.name ?? \"Guest\", and document nullable customer",
        counter: "Correct fix: with ?. the guest order renders as \"Guest\" instead of crashing.",
      },
      {
        id: "b",
        label: "Return an empty string instead of null for the missing customer",
        counter: 'Still breaks: render("") works only if every caller is changed; null still reaches .name elsewhere.',
      },
      {
        id: "c",
        label: "Remove customer from the SQL query",
        counter: "Still breaks: the UI still reads order.customer.name, now always undefined.",
      },
    ],
    fixAnswer: "a",
    hint: "LEFT JOIN keeps guest rows with a NULL customer. Who reads that field?",
    explanation:
      "LEFT JOIN returns NULL for guests. The API passes null through, and the UI assumes an object. Handle the null at the boundary: order.customer?.name ?? \"Guest\".",
    xp: 36,
    flashcardId: "null",
  },

  /* ===================== TOKEN GOLF & SPEC SURGERY ===================== */
  {
    id: "u-p5-golf-summary",
    tier: 5,
    track: "prompt",
    kind: "prompt_golf",
    title: "Token golf: the meeting summary",
    concept: "Edit the draft, keep the constraints",
    prompt: "The draft is padded and costs tokens. Trim the text in the editor, add only the constraints that change the result, and pass every test inside the budget.",
    specBase:
      "You are an amazing world-class assistant, so write a really nice and helpful summary of the meeting notes.",
    specBudget: 70,
    specPills: [
      { id: "scope", label: "Summarise only the 3 decisions in the notes", tokens: 8 },
      { id: "length", label: "3 bullets, max 12 words each", tokens: 6 },
      { id: "format", label: "Plain bullet list, no intro or outro", tokens: 7 },
      { id: "unknown", label: "Mark anything missing as unknown", tokens: 6 },
      { id: "fluff1", label: "Be world-class and amazing", tokens: 6 },
      { id: "fluff2", label: "Make it inspiring and energetic", tokens: 6 },
      { id: "extra", label: "Add 5 extra paragraphs", tokens: 5 },
    ],
    specRequired: ["scope", "length", "format", "unknown"],
    specTests: [
      {
        id: "t1",
        scenario: "Does it cover the right content?",
        vague: "The summary wanders through every side topic.",
        sharp: "Exactly the 3 decisions are covered.",
      },
      {
        id: "t2",
        scenario: "Is it short?",
        vague: "A long paragraph for each decision.",
        sharp: "3 bullets, each 12 words or fewer.",
      },
      {
        id: "t3",
        scenario: "Is the shape right?",
        vague: "Adds an intro and a closing paragraph.",
        sharp: "Plain bullets only, no intro or outro.",
      },
      {
        id: "t4",
        scenario: "What if a decision is missing?",
        vague: "Invents a plausible decision.",
        sharp: "Marks it as unknown.",
      },
      {
        id: "t5",
        scenario: "Does it stay inside the budget?",
        vague: "Fluffy base plus praise pills costs over 70 tokens.",
        sharp: "Trimmed draft and 4 key pills stay under 70 tokens.",
      },
    ],
    hint: "Cut praise from the draft. Keep scope, length, format and the unknown rule.",
    explanation:
      "Short and specific beats long and flattering. You trimmed the fluff and kept the four constraints that change the output.",
    xp: 36,
    flashcardId: "token-golf",
  },
  {
    id: "u-p6-golf-triage",
    tier: 6,
    track: "prompt",
    kind: "prompt_golf",
    title: "Token golf: ticket triage",
    concept: "One label, one shape, one budget",
    prompt: "Support tickets must be labelled by a script. Edit the draft, choose the constraints that make the output testable, and stay under the token budget.",
    specBase:
      "Look at this support ticket and tell me what it is about and how urgent it is in a helpful way.",
    specBudget: 68,
    specPills: [
      { id: "label", label: "Label: one of billing | bug | account", tokens: 7 },
      { id: "urgency", label: "Urgency: low | medium | high", tokens: 5 },
      { id: "json", label: "Return JSON only: label, urgency, reason", tokens: 7 },
      { id: "unknown", label: "If unclear, return label: unknown", tokens: 7 },
      { id: "fluff", label: "Explain your personal philosophy first", tokens: 7 },
      { id: "long", label: "Write 4 paragraphs of analysis", tokens: 6 },
    ],
    specRequired: ["label", "urgency", "json", "unknown"],
    specTests: [
      {
        id: "t1",
        scenario: "Can the script read the label?",
        vague: "Free-text answer with no fixed label set.",
        sharp: "Label is exactly one of billing, bug or account.",
      },
      {
        id: "t2",
        scenario: "Is urgency predictable?",
        vague: "Urgency described as a paragraph.",
        sharp: "Urgency is low, medium or high.",
      },
      {
        id: "t3",
        scenario: "Is the output parseable?",
        vague: "Markdown heading with prose below.",
        sharp: "Raw JSON with keys label, urgency, reason.",
      },
      {
        id: "t4",
        scenario: "What if the ticket is unclear?",
        vague: "Guesses a label anyway.",
        sharp: "Returns label: unknown.",
      },
      {
        id: "t5",
        scenario: "Does it stay inside the budget?",
        vague: "Draft plus fluff pills costs over 68 tokens.",
        sharp: "Trimmed draft and 4 key pills stay under 68 tokens.",
      },
    ],
    hint: "Remove extra instructions from the draft. Keep the fixed label set, urgency, JSON shape and the unknown rule.",
    explanation:
      "You turned a vague request into a tight, parseable classifier prompt. Fixed labels plus a JSON shape plus an unknown escape hatch make trips through a script safe.",
    xp: 40,
    flashcardId: "classification",
  },
];
