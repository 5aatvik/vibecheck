import type { Choice, Exercise } from "@/lib/types";

const C = (id: string, label: string, counter?: string): Choice => ({ id, label, counter });

/**
 * Real, language-specific seed drills so every language has playable content
 * in its own tier list. No snippet here mixes in another language.
 */
export const LANG_SEED_DRILLS: Exercise[] = [
  /* ============================== PYTHON ============================== */
  {
    id: "u-py5-mutable",
    tier: 5,
    track: "coding",
    kind: "predict",
    lang: "python",
    title: "The basket that remembers",
    concept: "Mutable default argument",
    prompt: "Two calls use the same hidden basket. What prints?",
    code:
      'def add_item(item, basket=[]):\n    basket.append(item)\n    return basket\n\nprint(add_item("apple"))\nprint(add_item("pear"))',
    options: [
      C("a", "['apple'] then ['apple', 'pear']"),
      C(
        "b",
        "['apple'] then ['pear']",
        "Fails on the second call: the default list is created once, not once per call.",
      ),
      C("c", "TypeError on the second call", "No error: a list default is valid, just shared."),
      C(
        "d",
        "['apple', 'pear'] twice",
        "Fails on the first call: only one item is appended before each print.",
      ),
    ],
    answer: "a",
    hint: "The default list is built once when the function is defined.",
    explanation:
      "Default arguments are evaluated once. Every call shares the same list, so the second call sees the first apple. Use None as the default and create a new list inside.",
    xp: 30,
    flashcardId: "mutable-default",
  },
  {
    id: "u-py6-shared-cache",
    tier: 6,
    track: "coding",
    kind: "predict",
    lang: "python",
    title: "The cache that keeps old keys",
    concept: "State that leaks between calls",
    prompt: "A helper remembers keys between calls. What prints?",
    code:
      'def seen_before(key, seen={}):\n    if key in seen:\n        return True\n    seen[key] = True\n    return False\n\nprint(seen_before("a"))\nprint(seen_before("a"))',
    options: [
      C("a", "False then True"),
      C(
        "b",
        "False then False",
        "Fails on the second call: the first call stored key 'a' in the shared dict.",
      ),
      C("c", "True then True", "Fails on the first call: the dict starts empty."),
      C("d", "KeyError", "No error: `in` checks membership safely."),
    ],
    answer: "a",
    hint: "The default dict survives after the first call.",
    explanation:
      "This is the same mutable-default trap inside a test helper. The second call sees stale state from the first, which makes tests order-dependent. Use `seen=None` and create a dict inside.",
    xp: 30,
    flashcardId: "unit-test",
  },
  {
    id: "u-py8-retry-charge",
    tier: 8,
    track: "coding",
    kind: "predict",
    lang: "python",
    title: "The retry that charges twice",
    concept: "Idempotent retries",
    prompt:
      "A network timeout happens right after db.charge succeeds, before db.mark_paid runs. The client retries pay. What happens?",
    code:
      "def pay(order_id):\n    if not db.has_paid(order_id):\n        db.charge(order_id)\n        db.mark_paid(order_id)",
    options: [
      C(
        "a",
        "The order is charged twice: the check and the charge are not atomic, and no idempotency key stops the retry",
      ),
      C(
        "b",
        "Nothing: the timeout rolls back db.charge",
        "Fails: db.charge already committed; the timeout only lost the response.",
      ),
      C("c", "The retry is blocked forever", "No lock exists, so nothing blocks the retry."),
      C("d", "db.has_paid raises an error", "The check runs normally; it just sees an unpaid order."),
    ],
    answer: "a",
    hint: "The timeout happened after the side effect. What does the next call see?",
    explanation:
      "The retry sees has_paid still false and charges again. Money moves on an at-most-once check with no atomic guard. Use a transaction with a unique idempotency key on the charge.",
    xp: 40,
    flashcardId: "race-condition",
  },

  /* ============================= JAVASCRIPT ============================= */
  {
    id: "u-js1-label",
    tier: 1,
    track: "coding",
    kind: "predict",
    lang: "javascript",
    title: "The cart that grows",
    concept: "Reassigning a value",
    prompt: "Read the three lines. What does the console show?",
    code: "let cart = 1;\ncart = cart + 2;\nconsole.log(cart);",
    options: [
      C("a", "1"),
      C("b", "2", "Fails on line 2: the old value 1 is replaced by 1 + 2."),
      C("c", "3"),
      C("d", "12", "No string is involved: both values are numbers."),
    ],
    answer: "c",
    hint: "The label cart holds a number, and line 2 replaces it.",
    explanation:
      "`cart` starts at 1 and is reassigned to `1 + 2`, which is 3. `let` allows the label to point at a new value.",
    xp: 10,
    flashcardId: "variable",
  },

  /* ================================= C++ ================================= */
  {
    id: "u-cpp1-score",
    tier: 1,
    track: "coding",
    kind: "predict",
    lang: "cpp",
    title: "The C++ score box",
    concept: "Variables and output",
    prompt: "What does this C++ program print?",
    code:
      "#include <iostream>\n\nint main() {\n  int score = 10;\n  score = score + 5;\n  std::cout << score;\n}",
    options: [
      C("a", "10"),
      C("b", "15"),
      C("c", "105", "No text is joined here: both values are ints."),
      C("d", "A compile error", "The program is valid C++."),
    ],
    answer: "b",
    hint: "Line 5 replaces score with the old value plus five.",
    explanation:
      "`score` holds an int. Line 5 assigns `10 + 5`, so `std::cout << score` prints 15.",
    xp: 10,
    flashcardId: "variable",
  },
  {
    id: "u-cpp2-sum",
    tier: 2,
    track: "coding",
    kind: "predict",
    lang: "cpp",
    title: "The C++ accumulator",
    concept: "Loops and running totals",
    prompt: "The loop runs from 1 to 3. What does it print?",
    code:
      "#include <iostream>\n\nint main() {\n  int total = 0;\n  for (int i = 1; i <= 3; ++i) {\n    total += i;\n  }\n  std::cout << total;\n}",
    options: [
      C("a", "3", "That is the last value of i, not the sum."),
      C("b", "6"),
      C("c", "10", "Fails: the loop stops at i = 3, inclusive."),
      C("d", "A compile error", "The loop and += are valid C++."),
    ],
    answer: "b",
    hint: "Write the values of total after each pass: 1, 3, 6.",
    explanation:
      "`total += i` adds 1, then 2, then 3. The final value is 6. The loop condition `i <= 3` includes 3.",
    xp: 12,
    flashcardId: "loop",
  },
  {
    id: "u-cpp4-bounds",
    tier: 4,
    track: "coding",
    kind: "predict",
    lang: "cpp",
    title: "The index one past the end",
    concept: "Out-of-bounds access",
    prompt: "The array has 3 slots (0, 1, 2). What is the real problem with a[3]?",
    code: "int a[3] = {1, 2, 3};\nstd::cout << a[3];",
    options: [
      C("a", "It reads past the end of the array: undefined behavior, not a safe 0"),
      C("b", "It always prints 3 safely", "No: slot 3 does not exist."),
      C("c", "The compiler rejects a[3]", "C++ does not bounds-check raw arrays at compile time."),
      C("d", "It prints the last element", "The last valid index is 2, not 3."),
    ],
    answer: "a",
    hint: "Valid indexes are 0 to 2. What does the standard promise about index 3?",
    explanation:
      "Index 3 is outside the array. In C++ that is undefined behavior: it may read garbage, crash, or appear to work. Never trust a raw array read without a bounds check.",
    xp: 20,
    flashcardId: "out-of-bounds",
  },
  {
    id: "u-cpp5-byvalue",
    tier: 5,
    track: "coding",
    kind: "predict",
    lang: "cpp",
    title: "The function that edits a copy",
    concept: "Pass by value vs reference",
    prompt: "bump takes an int by value. What does main print?",
    code:
      "#include <iostream>\n\nvoid bump(int x) {\n  x = x + 1;\n}\n\nint main() {\n  int n = 1;\n  bump(n);\n  std::cout << n;\n}",
    options: [
      C("a", "1"),
      C("b", "2", "Fails: x is a copy, so n in main never changes."),
      C("c", "0", "Nothing sets n to 0."),
      C("d", "A compile error", "Passing an int by value is valid."),
    ],
    answer: "a",
    hint: "The parameter int x is a new local variable.",
    explanation:
      "Passing by value copies the argument. `bump` changes its local copy, so `n` stays 1. Use `int& x` to change the caller's value.",
    xp: 24,
    flashcardId: "pointer-reference",
  },
  {
    id: "u-cpp6-overflow",
    tier: 6,
    track: "coding",
    kind: "predict",
    lang: "cpp",
    title: "The test that expects a wrap",
    concept: "Signed overflow is undefined",
    prompt:
      "A test computes INT_MAX + 1 in a signed int and expects a wrapped negative number. What does the C++ standard say?",
    code:
      "#include <climits>\nint main() {\n  int big = INT_MAX;\n  int next = big + 1;\n  std::cout << next;\n}",
    options: [
      C("a", "Signed overflow is undefined behavior: anything can happen, so the test proves nothing"),
      C("b", "It is defined to wrap to INT_MIN", "Wrapping is only guaranteed for unsigned types."),
      C("c", "It throws std::overflow_error", "C++ does not throw on integer overflow."),
      C("d", "It saturates at INT_MAX", "No saturation happens for int."),
    ],
    answer: "a",
    hint: "Signed vs unsigned: only one has defined wraparound.",
    explanation:
      "Adding 1 to INT_MAX overflows a signed int, which is undefined behavior. The optimizer may assume it never happens. Use a wider type or an explicit check instead of testing for a wrap.",
    xp: 28,
    flashcardId: "integer-overflow",
  },
  {
    id: "u-cpp8-uaf",
    tier: 8,
    track: "coding",
    kind: "predict",
    lang: "cpp",
    title: "The pointer after delete",
    concept: "Use after free",
    prompt: "An incident review sees this code. What is the flaw?",
    code: "int* p = new int(5);\ndelete p;\nstd::cout << *p;",
    options: [
      C("a", "Use after free: the pointer is read after delete, which is undefined behavior"),
      C("b", "It leaks memory but prints 5 safely", "The memory is freed, not leaked, and reading it is not safe."),
      C("c", "It prints 0 by design", "delete does not zero the old memory."),
      C("d", "delete copies the value so p stays valid", "delete ends the object's lifetime."),
    ],
    answer: "a",
    hint: "What is the lifetime of the int after `delete p`?",
    explanation:
      "After `delete p`, `*p` reads freed memory. That is use after free and undefined behavior. Set the pointer to nullptr or use a smart pointer so the owner ends the lifetime cleanly.",
    xp: 40,
    flashcardId: "undefined-behavior",
  },

  /* ================================= SQL ================================= */
  {
    id: "u-sql1-filter",
    tier: 1,
    track: "coding",
    kind: "predict",
    lang: "sql",
    title: "The adults in the table",
    concept: "SELECT with WHERE",
    prompt: "Which names return from this query?",
    table: {
      columns: ["name", "age"],
      rows: [
        ["Ava", 20],
        ["Ben", 15],
        ["Cleo", 18],
      ],
    },
    code: "SELECT name\nFROM users\nWHERE age >= 18;",
    options: [
      C("a", "Ava and Cleo"),
      C("b", "Ava only", "Fails on Cleo: age 18 satisfies `age >= 18`."),
      C("c", "Ava, Ben and Cleo", "Fails on Ben: 15 is below 18."),
      C("d", "No rows", "Two rows match the filter."),
    ],
    answer: "a",
    hint: "Keep the rows where age is 18 or more, including 18.",
    explanation:
      "`WHERE age >= 18` keeps Ava (20) and Cleo (18). Ben (15) is filtered out. `>=` includes the boundary value.",
    xp: 12,
    flashcardId: "filter",
  },
  {
    id: "u-sql4-null",
    tier: 4,
    track: "coding",
    kind: "predict",
    lang: "sql",
    title: "The rows NULL hides",
    concept: "NULL comparisons",
    prompt: "discount is NULL for rows 2 and 4. What number does COUNT(*) return?",
    table: {
      columns: ["id", "discount"],
      rows: [
        [1, 10],
        [2, "NULL"],
        [3, 5],
        [4, "NULL"],
      ],
    },
    code: "SELECT COUNT(*)\nFROM orders\nWHERE discount != 10;",
    options: [
      C("a", "1"),
      C("b", "2", "Fails: NULL != 10 is UNKNOWN, not true, so NULL rows are excluded."),
      C("c", "3", "Fails: row 1 has discount 10 and is excluded; NULL rows are excluded too."),
      C("d", "4", "Fails: the WHERE clause removes rows."),
    ],
    answer: "a",
    hint: "In SQL, comparing NULL with != gives UNKNOWN.",
    explanation:
      "Only row 3 has a non-NULL discount that is not 10. Rows with NULL discount give UNKNOWN in the WHERE test and are dropped. Add `OR discount IS NULL` if you need them.",
    xp: 22,
    flashcardId: "null",
  },
  {
    id: "u-sql5-leftjoin",
    tier: 5,
    track: "coding",
    kind: "predict",
    lang: "sql",
    title: "The customer with zero orders",
    concept: "LEFT JOIN counts",
    prompt: "Ben has no orders. What does this query return?",
    table: {
      columns: ["customer", "id"],
      rows: [
        ["Ava", 1],
        ["Ben", 2],
      ],
    },
    code:
      "SELECT c.name, COUNT(o.id) AS orders\nFROM customers c\nLEFT JOIN orders o ON o.customer_id = c.id\nGROUP BY c.name;",
    options: [
      C("a", "Ava 2, Ben 0"),
      C("b", "Ava 2 only, Ben is dropped", "Fails: LEFT JOIN keeps customers with no matching order."),
      C("c", "Ava 4, Ben 0", "Fails: COUNT(o.id) counts the two matching orders once each."),
      C("d", "An error because COUNT cannot be zero", "COUNT returns 0 when no non-NULL values exist."),
    ],
    answer: "a",
    hint: "LEFT JOIN keeps Ben with a NULL order id; COUNT ignores NULL.",
    explanation:
      "The LEFT JOIN keeps Ben with NULL order columns. `COUNT(o.id)` ignores NULL, so Ben gets 0 while Ava gets 2. `COUNT(*)` would wrongly give Ben 1.",
    xp: 26,
    flashcardId: "sql-join",
  },
  {
    id: "u-sql6-silent",
    tier: 6,
    track: "coding",
    kind: "predict",
    lang: "sql",
    title: "The filter that deletes guests",
    concept: "WHERE on a LEFT JOIN",
    prompt:
      "The author wanted every customer and NULL order for guests. Ben has no orders. What does `WHERE o.id IS NOT NULL` do?",
    code:
      "SELECT c.name, o.id\nFROM customers c\nLEFT JOIN orders o ON o.customer_id = c.id\nWHERE o.id IS NOT NULL;",
    options: [
      C("a", "It silently turns the LEFT JOIN into an INNER JOIN and removes Ben"),
      C("b", "It keeps Ben with a NULL id", "Fail: Ben's o.id is NULL, so the WHERE test rejects his row."),
      C("c", "It errors because o.id is NULL", "NULL comparisons are allowed; IS NOT NULL is valid."),
      C("d", "It duplicates Ben once per order", "Ben has no orders to duplicate."),
    ],
    answer: "a",
    hint: "The WHERE clause runs after the join and rejects NULL rows.",
    explanation:
      "Putting `o.id IS NOT NULL` in WHERE removes every row the LEFT JOIN preserved for guests. To keep them, put the condition in the ON clause or test `o.id IS NULL` instead.",
    xp: 28,
    flashcardId: "sql-join",
  },
  {
    id: "u-sql7-injection",
    tier: 7,
    track: "coding",
    kind: "predict",
    lang: "sql",
    title: "The email that rewrites the query",
    concept: "SQL injection",
    prompt: "The app glues user input into the SQL string. What does this input do?",
    code:
      "email = \"' OR '1'='1\"\nquery = \"SELECT * FROM users WHERE email = '\" + email + \"'\"",
    options: [
      C("a", "The injected OR makes the WHERE clause true, so every user row returns"),
      C("b", "The database treats the whole string as a plain email and returns no rows", "Fails: the quote closes the string early and adds an OR condition."),
      C("c", "The query fails with a syntax error", "The injected quotes are balanced, so the SQL is valid."),
      C("d", "Only the first user is returned", "OR '1'='1' is true for every row."),
    ],
    answer: "a",
    hint: "Look where the single quote closes the email string.",
    explanation:
      "The input closes the string and appends `OR '1'='1'`, which is true for every row. Use parameterized queries: `WHERE email = ?` with the value passed separately.",
    xp: 34,
    flashcardId: "sql-injection",
  },
  {
    id: "u-sql8-txn",
    tier: 8,
    track: "coding",
    kind: "predict",
    lang: "sql",
    title: "The transfer that loses 100",
    concept: "Transactions and atomic writes",
    prompt:
      "Accounts 1 and 2 both hold 500. Each UPDATE auto-commits, and the app crashes between them. What is the state?",
    code:
      "UPDATE accounts SET balance = balance - 100 WHERE id = 1;\n-- app crashes here, before the matching credit\nUPDATE accounts SET balance = balance + 100 WHERE id = 2;",
    options: [
      C("a", "Account 1 has 400 and account 2 has 500: 100 is lost, because there is no transaction"),
      C("b", "Both statements roll back automatically", "Fails: each UPDATE already committed on its own."),
      C("c", "Account 2 gets the 100 anyway from the log", "No redo runs for a committed debit with no matching statement."),
      C("d", "The database refuses the first update", "The first update is valid and commits."),
    ],
    answer: "a",
    hint: "Auto-commit means each statement is permanent the moment it runs.",
    explanation:
      "Without a transaction, the debit persists while the credit never runs, so 100 vanishes. Wrap both updates in one transaction so either both commit or neither does.",
    xp: 40,
    flashcardId: "transaction",
  },
];
