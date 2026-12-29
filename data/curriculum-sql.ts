import type { CurriculumTier, LanguageCurriculum } from "@/lib/types";
import { card, languageKit, RANKS } from "./curriculum-builder";

const k = languageKit("sql");

const flashcards = [
  card(
    "sql-outer-join", "sql", 2, "LEFT JOIN vs INNER JOIN", "layers",
    "LEFT JOIN keeps every left row with NULLs on the right",
    "A right-table filter in WHERE turns LEFT JOIN back into INNER JOIN",
    "LEFT JOIN preserves unmatched left rows, but `WHERE right.col = value` rejects the NULL padding. Put the right-table condition in the ON clause.",
    "You moved `AND o.status = 'paid'` into the ON clause and zero-order customers returned.",
    "Inviting every member to dinner, then asking the waiter to remove guests whose plus-one did not order.",
  ),
  card(
    "sql-autocommit", "sql", 2, "Autocommit vs Transaction", "shield",
    "Two separate statements update together or not at all",
    "Outside a transaction each statement commits alone, so a failure leaves half the work applied",
    "Group related writes in BEGIN ... COMMIT and roll back on error or unexpected row counts.",
    "You wrapped the transfer in a transaction and checked the row count before commit.",
    "Mailing two separate cheques: if the second one bounces, the first one is still paid.",
  ),
  card(
    "sql-limit-ties", "sql", 3, "LIMIT with Ties", "list",
    "ORDER BY score DESC LIMIT 3 returns the top three rows, including ties",
    "LIMIT counts rows, so tied scores at the cutoff are cut arbitrarily",
    "LIMIT takes a row count, not a rank. Add a deterministic tiebreaker or use DENSE_RANK/window filtering to include ties.",
    "You added `, id ASC` so the same top-three rows come back every time.",
    "A race where the stopwatch only has room for three names, so a fourth runner with the same time is simply not listed.",
  ),
  card(
    "sql-date-range", "sql", 3, "Timestamp Range Filter", "funnel",
    "`WHERE created_at = '2026-12-01'` matches the whole day",
    "A timestamp column stores a time too, so equality misses everything after 00:00:00",
    "Use a half-open range: `created_at >= '2026-12-01' AND created_at < '2026-12-02'`.",
    "You changed the equality to a range and the daytime orders appeared.",
    "Looking for a delivery by date and only checking the parcels left at exactly midnight.",
  ),
  card(
    "sql-null-aggregate", "sql", 4, "AVG Skips NULL", "hash",
    "AVG(score) divides by every review row",
    "AVG ignores NULL rows and divides only by the non-NULL count",
    "Aggregates ignore NULL unless you convert it, for example `AVG(COALESCE(score, 0))`.",
    "You used COALESCE inside AVG so unanswered reviews counted as zero.",
    "A teacher who averages only the exams that were handed in and ignores the empty desks.",
  ),
  card(
    "sql-cte", "sql", 6, "CTE Step", "funnel",
    "A WITH query is a saved table you can reuse later",
    "A CTE is one named step for this query; it can be referenced twice but is not a stored table",
    "Use a CTE to name and isolate a step such as filtering paid orders before joining or ranking.",
    "You moved the paid-order filter into a WITH paid AS (...) and the main query got short.",
    "A labelled sub-assembly on the workbench: useful for this build, not a part on the shelf forever.",
  ),
  card(
    "sql-rank-ties", "sql", 6, "ROW_NUMBER vs DENSE_RANK", "list",
    "ROW_NUMBER and DENSE_RANK give the same top-N per group",
    "ROW_NUMBER breaks ties arbitrarily; DENSE_RANK gives equal scores the same rank",
    "Use ROW_NUMBER when you must pick exactly N rows with a tiebreaker. Use DENSE_RANK or RANK when tied scores must travel together.",
    "You switched to DENSE_RANK() and both tied second-place players were kept.",
    "Numbering students by height: ROW_NUMBER makes twins stand in arbitrary order; DENSE_RANK lets them share a place.",
  ),
  card(
    "sql-row-lock", "sql", 7, "Row Lock / Atomic Update", "lock",
    "Read the balance, then write the new balance in a second query",
    "Two concurrent transactions can read the same old balance and overwrite each other",
    "Lock the row with SELECT ... FOR UPDATE inside one transaction, or update atomically with a guard like `balance = balance - 50 WHERE balance >= 50`.",
    "You used the guarded decrement and checked the affected row count.",
    "Two cashiers each reading the same balance on a sticky note and both writing back after one withdrawal.",
  ),
  card(
    "sql-cents-contract", "sql", 8, "Ledger Cents Contract", "database",
    "A numeric column named amount_cents stores whatever number the app sends",
    "If the app sends dollars or joins one-to-many rows, cents totals silently drift",
    "Convert text dollars to integer cents once at ingest, validate the schema, and sum ledger amounts at the correct grain.",
    "You pre-aggregated ledger rows in a CTE before joining items and the revenue matched the bank.",
    "A receipt in cents, copied once per item in the bag, then added again as if each copy were a new sale.",
  ),
];

const drills = [
  /* ============================== TIER 1 ============================== */
  k.po(
    { id: "sql-t1-where-order", tier: 1, title: "Expensive first", concept: "WHERE + ORDER BY", card: "sql-logical-order", hint: "Keep price > 5, then sort high to low.", explanation: "WHERE keeps latte (5 is excluded because it is not > 5), cake (7) and soup (6). ORDER BY price DESC lists cake then soup." },
    {
      code: "SELECT name\nFROM menu\nWHERE price > 5\nORDER BY price DESC;",
      table: { columns: ["name", "price"], rows: [["tea", 3], ["latte", 5], ["cake", 7], ["soup", 6]] },
      input: "menu rows shown",
      accept: ["cake, soup"],
      answer: 2,
      choices: [["cake, soup, latte", "Fails: latte has price 5 and the filter is strictly > 5."], ["soup, cake", "Fails: DESC puts the larger price 7 first."], ["cake, soup"], ["latte, cake, soup", "Fails: 5 does not pass price > 5."]],
    },
  ),
  k.line(
    { id: "sql-t1-order-dir", tier: 1, title: "The cheapest expensive dish", concept: "ORDER BY direction", card: "sql-logical-order", hint: "The goal is the most expensive item over 5.", explanation: "`ORDER BY price ASC LIMIT 1` returns the cheapest row above 5, which is soup (6), not cake (7). Use DESC for the highest price." },
    {
      code: "SELECT name\nFROM menu\nWHERE price > 5\nORDER BY price ASC\nLIMIT 1;",
      bugLine: 3,
      answer: 0,
      causes: [["`ORDER BY price ASC LIMIT 1` returns the cheapest qualifying row instead of the most expensive", "Fails: with cake 7 and soup 6 above 5, it returns soup."], ["`price > 5` excludes the most expensive dish", "Fails: cake at 7 passes > 5."], ["LIMIT 1 removes all rows", "Fails: LIMIT 1 returns one row."], ["WHERE runs after ORDER BY", "Fails: WHERE runs before ORDER BY."]],
    },
  ),
  k.pick(
    { id: "sql-t1-alias", tier: 1, title: "The alias that does not exist yet", concept: "SELECT alias in WHERE", card: "sql-logical-order", hint: "WHERE runs before SELECT.", explanation: "WHERE runs before SELECT, so the alias `p` does not exist yet in most engines. Use `price > 5` in WHERE or repeat the expression." },
    {
      code: "SELECT name, price AS p\nFROM menu\nWHERE p > 5;",
      answer: 1,
      choices: [["It returns every item priced over 5", "Fails: the alias p is not visible to WHERE."], ["It errors because WHERE runs before SELECT creates the alias p", "Fails: the ordering rule makes p unknown in WHERE."], ["It treats p as a column name and still works", "Fails: no column p exists in the table."], ["It filters after sorting", "Fails: WHERE is not a post-sort filter."]],
    },
  ),
  k.po(
    { id: "sql-t1-like", tier: 1, title: "Count the example domain", concept: "Pattern filter", card: "filter", hint: "The pattern ends with @example.com. Count matching rows.", explanation: "Two of the three emails end with @example.com, so COUNT(*) is 2." },
    {
      code: "SELECT COUNT(*)\nFROM users\nWHERE email LIKE '%@example.com';",
      table: { columns: ["id", "email"], rows: [[1, "ava@example.com"], [2, "ben@other.org"], [3, "cam@example.com"]] },
      input: "users rows shown",
      accept: ["2"],
      answer: 1,
      choices: [["1", "Fails: both ava and cam match."], ["2"], ["3", "Fails: ben@other.org does not end with @example.com."], ["0", "Fails: LIKE matches the two example.com rows."]],
    },
  ),
  k.po(
    { id: "sql-t1-between", tier: 1, title: "Between four and six", concept: "BETWEEN is inclusive", card: "sql-logical-order", hint: "BETWEEN includes both ends; then sort ascending.", explanation: "BETWEEN 4 AND 6 keeps latte (5) and soup (6). ORDER BY price sorts latte then soup." },
    {
      code: "SELECT name\nFROM menu\nWHERE price BETWEEN 4 AND 6\nORDER BY price;",
      table: { columns: ["name", "price"], rows: [["tea", 3], ["latte", 5], ["cake", 7], ["soup", 6]] },
      input: "menu rows shown",
      accept: ["latte, soup"],
      answer: 1,
      choices: [["latte only", "Fails: BETWEEN includes 6, so soup is kept."], ["latte, soup"], ["tea, latte, soup", "Fails: tea at 3 is below the lower bound."], ["soup, latte", "Fails: ascending price puts 5 before 6."]],
    },
  ),
  k.line(
    { id: "sql-t1-boss", tier: 1, title: "At least five, cheapest", concept: "Tier 1 boss", card: "sql-logical-order", mode: "boss", hint: "Cheapest item with price at least 5 is latte at 5.", explanation: "`price > 5` drops latte at exactly 5, so the query returns soup. For 'at least 5' use `price >= 5`." },
    {
      code: "SELECT name\nFROM menu\nWHERE price > 5\nORDER BY price ASC\nLIMIT 1;",
      bugLine: 2,
      answer: 0,
      causes: [["`price > 5` excludes latte at exactly 5, which is the cheapest item meeting 'at least 5'", "Fails: the query returns soup at 6 instead of latte at 5."], ["ASC should be DESC for cheapest", "Fails: ASC is correct for the cheapest."], ["LIMIT 1 hides the answer", "Fails: LIMIT 1 is correct for one cheapest row."], ["name must be in ORDER BY", "Fails: ordering by price is allowed."]],
    },
  ),

  /* ============================== TIER 2 ============================== */
  k.po(
    { id: "sql-t2-fanout", tier: 2, title: "The order that counted twice", concept: "One-to-many join fanout", card: "sql-fanout", hint: "Order 1 has two item rows. How often is its total summed?", explanation: "Order 1 (total 100) matches two item rows, so 100 is added twice. Order 2 (total 50) matches one row. SUM(o.total) is 250, not 150." },
    {
      code: "SELECT SUM(o.total)\nFROM orders o\nJOIN order_items i ON i.order_id = o.id;",
      input: "order 1 = 100 with 2 items; order 2 = 50 with 1 item",
      accept: ["250"],
      answer: 1,
      choices: [["150", "Fails: the join repeats order 1 once per item."], ["250"], ["100", "Fails: order 2 is included once and order 1 twice."], ["50", "Fails: order 1 contributes 200 by itself."]],
    },
  ),
  k.po(
    { id: "sql-t2-left-count", tier: 2, title: "The customer with zero orders", concept: "LEFT JOIN + COUNT", card: "sql-outer-join", hint: "COUNT(o.id) counts non-NULL order ids.", explanation: "LEFT JOIN keeps Ava with NULL order columns. COUNT(o.id) ignores NULL and returns 0 for Ava. Ben has two orders, so the rows are Ava 0 and Ben 2." },
    {
      code: "SELECT c.name, COUNT(o.id)\nFROM customers c\nLEFT JOIN orders o ON o.customer_id = c.id\nGROUP BY c.name\nORDER BY c.name;",
      input: "Ava has 0 orders; Ben has 2 orders",
      accept: ["ava 0, ben 2"],
      answer: 1,
      choices: [["Ben 2", "Fails: LEFT JOIN keeps Ava."], ["Ava 0, Ben 2"], ["Ava 1, Ben 2", "Fails: COUNT(o.id) ignores the NULL padding, so Ava is 0."], ["Ava NULL, Ben 2", "Fails: COUNT returns 0, not NULL."]],
    },
  ),
  k.line(
    { id: "sql-t2-inner", tier: 2, title: "The report that lost guests", concept: "INNER vs LEFT JOIN", card: "sql-outer-join", hint: "The goal is every customer, including those with no orders.", explanation: "Plain `JOIN` is INNER JOIN and removes customers without matching orders. Use LEFT JOIN to keep Ava." },
    {
      code: "SELECT c.name, COUNT(o.id) AS orders\nFROM customers c\nJOIN orders o ON o.customer_id = c.id\nGROUP BY c.name;",
      bugLine: 2,
      answer: 0,
      causes: [["Plain JOIN is INNER JOIN, so customers with no orders disappear", "Fails: Ava has zero orders and is missing from the report."], ["GROUP BY c.name should be GROUP BY orders", "Fails: grouping by customer name is correct."], ["COUNT(o.id) should be COUNT(*)", "Fails: COUNT(*) would count the NULL-padded row as 1 for Ava."], ["The ON condition is reversed", "Fails: o.customer_id = c.id is the correct match."]],
    },
  ),
  k.bug(
    { id: "sql-t2-having", tier: 2, title: "The filter in the wrong clause", concept: "WHERE vs HAVING", card: "sql-having", hint: "COUNT(*) is an aggregate; can WHERE see it?", explanation: "WHERE filters rows before grouping, so it cannot use COUNT(*). Move the aggregate filter to HAVING." },
    {
      code: "SELECT customer_id, COUNT(*) AS n\nFROM orders\nWHERE COUNT(*) > 1\nGROUP BY customer_id;",
      bugLine: 2,
      causeAnswer: 0,
      fixAnswer: 0,
      causes: [["`WHERE COUNT(*) > 1` uses an aggregate before grouping, which is not allowed", "Fails: the engine rejects COUNT in WHERE."], ["GROUP BY customer_id is wrong", "Fails: grouping by customer is the goal."], ["COUNT(*) should be COUNT(1)", "Fails: both are aggregates and both fail in WHERE."], ["customer_id is not a column", "Fails: it is on orders."]],
      fixes: [["Move `COUNT(*) > 1` to `HAVING`", "Fails: leaving the aggregate in WHERE still errors."], ["Put it in ORDER BY", "Fails: ORDER BY does not filter groups."], ["Use WHERE n > 1", "Fails: the alias n is not visible in WHERE and is not row-level."], ["Remove GROUP BY", "Fails: then COUNT applies to the whole table, not per customer."]],
    },
  ),
  k.multi(
    { id: "sql-t2-autocommit", tier: 2, title: "The half-finished transfer", concept: "Transaction boundary", card: "sql-autocommit", hint: "app.js runs two statements separately and never begins a transaction.", explanation: "Each statement runs in autocommit. If the second update fails, the debit from account 1 is already committed, so 100 is lost. Wrap both in one transaction and roll back on error." },
    {
      files: [
        { name: "transfer.sql", code: "UPDATE accounts SET balance = balance - 100 WHERE id = 1;\nUPDATE accounts SET balance = balance + 100 WHERE id = 2;" },
        { name: "app.js", lang: "javascript", code: 'await db.query("UPDATE accounts SET balance = balance - 100 WHERE id = 1");\nawait db.query("UPDATE accounts SET balance = balance + 100 WHERE id = 2");' },
      ],
      causeAnswer: 0,
      fixAnswer: 0,
      causes: [["The two updates run in separate autocommit statements, so a failure leaves the debit applied without the credit", "Fails: a crash between statements loses 100 from the total."], ["balance should be an int", "Fails: the type is fine."], ["The WHERE ids are reversed", "Fails: debit 1 and credit 2 is intended."], ["SELECT is needed before UPDATE", "Fails: a select does not make the writes atomic."]],
      fixes: [["Start a transaction, run both updates, check row counts, COMMIT or ROLLBACK on error", "Fails: two separate autocommit calls still split the transfer."], ["Run both queries in Promise.all", "Fails: that increases concurrency without atomicity."], ["Add a try/catch around each query", "Fails: the first update is already committed before the catch."], ["Double the amounts", "Fails: that does not link the two writes."]],
    },
  ),
  k.po(
    { id: "sql-t2-boss", tier: 2, title: "Repeat customers only", concept: "HAVING boss", card: "sql-having", mode: "boss", hint: "Keep groups with two or more orders.", explanation: "Ava has 2 orders and Cara has 3; Ben has 1 and is filtered out. ORDER BY customer_id gives Ava, Cara." },
    {
      code: "SELECT customer_id\nFROM orders\nGROUP BY customer_id\nHAVING COUNT(*) >= 2\nORDER BY customer_id;",
      table: { columns: ["order_id", "customer_id"], rows: [[1, "Ava"], [2, "Ava"], [3, "Cara"], [4, "Ben"], [5, "Cara"], [6, "Cara"]] },
      input: "orders rows shown",
      accept: ["ava, cara"],
      answer: 1,
      choices: [["Ava, Ben, Cara", "Fails: Ben has only one order."], ["Ava, Cara"], ["Cara only", "Fails: Ava has two orders and passes >= 2."], ["Ava, Cara, Cara", "Fails: GROUP BY returns one row per customer."]],
    },
  ),

  /* ============================== TIER 3 ============================== */
  k.po(
    { id: "sql-t3-null-exclude", tier: 3, title: "The rows NULL hides", concept: "Three-valued logic", card: "sql-null-3vl", hint: "status != 'inactive' is UNKNOWN when status is NULL.", explanation: "NULL != 'inactive' is UNKNOWN, not true, so NULL rows are dropped. Only the two active rows count: 2." },
    {
      code: "SELECT COUNT(*)\nFROM users\nWHERE status != 'inactive';",
      table: { columns: ["id", "status"], rows: [[1, "active"], [2, null], [3, "inactive"], [4, "active"]] },
      input: "users rows shown",
      accept: ["2"],
      answer: 1,
      choices: [["3", "Fails: NULL != inactive is UNKNOWN and excluded."], ["2"], ["1", "Fails: both active rows match."], ["0", "Fails: active rows are not NULL."]],
    },
  ),
  k.line(
    { id: "sql-t3-not-in-null", tier: 3, title: "NOT IN that returns nothing", concept: "NOT IN with NULL", card: "sql-null-3vl", hint: "What does NOT IN do when the subquery returns one NULL?", explanation: "If the subquery returns any NULL, `id NOT IN (...)` is UNKNOWN for every row, so the query returns zero rows. Use NOT EXISTS or filter NULLs out of the subquery." },
    {
      code: "SELECT id\nFROM customers\nWHERE id NOT IN (\n  SELECT customer_id FROM orders WHERE status = 'paid'\n);",
      bugLine: 2,
      answer: 0,
      causes: [["The subquery can return NULL customer_id; NOT IN then evaluates to UNKNOWN for every row", "Fails: one NULL in the list makes the whole result empty."], ["NOT IN cannot be used with numbers", "Fails: it works fine with numbers."], ["orders.status cannot equal paid", "Fails: the status value is valid text."], ["The outer table needs GROUP BY", "Fails: no aggregation is used."]],
    },
  ),
  k.line(
    {     id: "sql-t3-limit-ties", tier: 3, title: "Three winners for four finalists", concept: "LIMIT cuts ties", card: "sql-limit-ties", hint: "Four players tie at 100. How many rows does LIMIT 3 keep?", explanation: "LIMIT 3 returns exactly three rows. Four players are tied at score 100, so the fourth tied leader is dropped and, without a tiebreaker, which three appear is arbitrary. Add a deterministic rule or use DENSE_RANK to include ties." },
    {
      code: "SELECT name\nFROM scores\nORDER BY score DESC\nLIMIT 3;",
      bugLine: 2,
      answer: 0,
      table: { columns: ["name", "score"], rows: [["Ava", 100], ["Ben", 100], ["Cara", 100], ["Dan", 100], ["Eve", 90]] },
      causes: [["LIMIT 3 returns an arbitrary three rows among four players tied at 100 because there is no tiebreaker or rank rule", "Fails: the fourth tied leader is dropped with no deterministic rule."], ["ORDER BY score DESC drops scores below 100", "Fails: ORDER BY never removes rows."], ["LIMIT 3 should be LIMIT 100", "Fails: raising the limit ignores the tie contract instead of defining it."], ["The table has no name column", "Fails: name is selected correctly."]],
    },
  ),
  k.line(
    { id: "sql-t3-date", tier: 3, title: "The day that started at midnight", concept: "Timestamp equality", card: "sql-date-range", hint: "created_at has a time component. What does equality with a date match?", explanation: "`created_at = '2026-12-01'` compares to midnight only, so orders later that day are missed. Use a half-open range." },
    {
      code: "SELECT id\nFROM orders\nWHERE created_at = '2026-12-01';",
      bugLine: 2,
      answer: 0,
      causes: [["Equality with a date matches only midnight, so any timestamp after 00:00:00 is missed", "Fails: an order at 2026-12-01 09:30 is not equal to the date literal."], ["timestamp columns cannot use WHERE", "Fails: they can with a range."], ["SELECT id should be SELECT *", "Fails: the column list is fine."], ["The date literal needs double quotes", "Fails: SQL string literals use single quotes."]],
    },
  ),
  k.multi(
    { id: "sql-t3-schema-drift", tier: 3, title: "The column that was renamed", concept: "Schema/query drift", card: "schema", hint: "Check the column name in schema.sql against report.sql.", explanation: "The table's column is `buyer_id`, but report.sql selects `customer_id`. The query fails with column does not exist. Align the query to the schema (or add a compatibility view)." },
    {
      files: [
        { name: "schema.sql", code: "CREATE TABLE orders (\n  id bigint PRIMARY KEY,\n  buyer_id bigint NOT NULL,\n  total_cents integer NOT NULL\n);" },
        { name: "report.sql", code: "SELECT customer_id, SUM(total_cents)\nFROM orders\nGROUP BY customer_id;" },
      ],
      causeAnswer: 0,
      fixAnswer: 0,
      causes: [["report.sql selects `customer_id` but the table defines `buyer_id`, so the query fails", "Fails: selecting customer_id raises column does not exist."], ["SUM cannot be used with GROUP BY", "Fails: SUM with GROUP BY is valid."], ["total_cents should be text", "Fails: integer cents is the correct type."], ["orders needs a second primary key", "Fails: id is already a primary key."]],
      fixes: [["Use `buyer_id` in SELECT and GROUP BY", "Fails: retaining customer_id keeps the error."], ["Remove GROUP BY", "Fails: the column error remains."], ["Rename the table", "Fails: the column mismatch stays."], ["Select all columns with *", "Fails: report.sql explicitly names customer_id."]],
    },
  ),
  k.bug(
    { id: "sql-t3-boss", tier: 3, title: "Equal to nothing", concept: "= NULL boss", card: "sql-null-3vl", mode: "boss", hint: "= NULL is never true; use IS NULL.", explanation: "`status = NULL` is UNKNOWN for every row, so the query returns no rows. Use `status IS NULL` to find missing statuses." },
    {
      code: "SELECT id\nFROM orders\nWHERE status = NULL;",
      bugLine: 1,
      causeAnswer: 0,
      fixAnswer: 0,
      causes: [["`status = NULL` is UNKNOWN for every row, so nothing matches", "Fails: rows with NULL status are not returned."], ["orders has no status column", "Fails: status exists as a nullable column."], ["IS NULL only works on numbers", "Fails: IS NULL works on any nullable type."], ["SELECT id should be COUNT(*)", "Fails: the missing rows are the problem."]],
      fixes: [["Use `WHERE status IS NULL`", "Fails: = NULL still returns no rows."], ["Use `WHERE status = ''`", "Fails: empty text is not NULL."], ["Use `WHERE status IS NOT NULL`", "Fails: that returns the filled rows, the opposite."], ["Remove the WHERE clause", "Fails: that returns every row, not only missing statuses."]],
    },
  ),

  /* ============================== TIER 4 ============================== */
  k.po(
    { id: "sql-t4-count-null", tier: 4, title: "Count star versus count column", concept: "COUNT and NULL", card: "sql-null-3vl", hint: "COUNT(*) counts rows; COUNT(col) skips NULL.", explanation: "There are three rows, and customer_id is NULL in one of them. COUNT(*) is 3 and COUNT(customer_id) is 2, printing 3 2." },
    {
      code: "SELECT COUNT(*), COUNT(customer_id)\nFROM orders;",
      table: { columns: ["order_id", "customer_id"], rows: [[1, 10], [2, 10], [3, null]] },
      input: "orders rows shown",
      accept: ["3 2"],
      answer: 0,
      choices: [["3 2"], ["3 3", "Fails: COUNT(customer_id) ignores the NULL row."], ["2 2", "Fails: COUNT(*) still counts the NULL row as a row."], ["2 3", "Fails: the two counts are reversed."]],
    },
  ),
  k.line(
    { id: "sql-t4-not-in-null-list", tier: 4, title: "The NULL inside the list", concept: "NOT IN with NULL", card: "sql-null-3vl", hint: "NOT IN ('cancelled', NULL) compares with NULL for every row.", explanation: "A NULL in the NOT IN list makes the predicate UNKNOWN for every row, so the query returns zero rows. Use explicit IS NOT NULL and <>." },
    {
      code: "SELECT id\nFROM orders\nWHERE status NOT IN ('cancelled', NULL);",
      bugLine: 2,
      answer: 0,
      causes: [["The NULL in the NOT IN list makes the predicate UNKNOWN for every row, so no orders return", "Fails: paid orders also disappear."], ["status cannot be compared with text", "Fails: text comparison works; NULL is the issue."], ["id should be listed in the WHERE clause", "Fails: id is the selected column."], ["NOT IN only accepts one value", "Fails: NOT IN accepts a list."]],
    },
  ),
  k.line(
    { id: "sql-t4-avg-null", tier: 4, title: "The average that ignored blank reviews", concept: "AVG skips NULL", card: "sql-null-aggregate", hint: "AVG divides only by the non-NULL scores.", explanation: "AVG(score) ignores the NULL row and averages 4 and 2 to 3, not 2. Use AVG(COALESCE(score, 0)) if unanswered reviews count as zero." },
    {
      code: "SELECT AVG(score) AS avg_score\nFROM reviews;",
      bugLine: 0,
      answer: 0,
      causes: [["AVG ignores NULL rows, so it divides by 2 instead of every review row", "Fails: scores 4, NULL, 2 return 3 instead of the intended 2."], ["AVG should be SUM", "Fails: SUM would return 6, not an average."], ["reviews has no score column", "Fails: score exists."], ["The alias avg_score breaks the query", "Fails: aliases are fine."]],
    },
  ),
  k.bug(
    { id: "sql-t4-having-total", tier: 4, title: "The total that is not grouped", concept: "Aggregate in HAVING", card: "sql-having", hint: "total is a row column, not an aggregate. The goal is total spent over 100.", explanation: "The goal filters groups by total spending, which requires `HAVING SUM(total) > 100`. Referencing bare `total` is invalid or compares a single row." },
    {
      code: "SELECT customer_id\nFROM orders\nGROUP BY customer_id\nHAVING total > 100;",
      bugLine: 3,
      causeAnswer: 0,
      fixAnswer: 0,
      causes: [["`HAVING total > 100` references a non-aggregated row column instead of SUM(total)", "Fails: the group spends are not summed."], ["HAVING cannot compare numbers", "Fails: HAVING can compare aggregate numbers."], ["customer_id should be in HAVING", "Fails: customer_id is the grouping key."], ["The > sign points the wrong way", "Fails: direction is not the issue."]],
      fixes: [["Use `HAVING SUM(total) > 100`", "Fails: bare total is still not an aggregate."], ["Move it to `WHERE total > 100`", "Fails: WHERE filters single rows before grouping, not group totals."], ["Use `HAVING COUNT(total) > 100`", "Fails: that counts orders, not money."], ["Remove GROUP BY", "Fails: filtering the whole table as one group is wrong."]],
    },
  ),
  k.multi(
    { id: "sql-t4-leftjoin-where", tier: 4, title: "The guest list that shrank", concept: "WHERE negates LEFT JOIN", card: "sql-outer-join", hint: "report.sql filters the right table in WHERE. app.js expects every customer.", explanation: "The LEFT JOIN keeps customers with zero orders, but `WHERE o.status = 'paid'` rejects the NULL-padded orders, turning it back into an INNER JOIN. Move that condition into the ON clause." },
    {
      files: [
        { name: "report.sql", code: "SELECT c.id, COUNT(o.id) AS paid_orders\nFROM customers c\nLEFT JOIN orders o ON o.customer_id = c.id\nWHERE o.status = 'paid'\nGROUP BY c.id;" },
        { name: "app.js", lang: "javascript", code: '// dashboard expects every customer, including those with 0 paid orders\nconst rows = await db.query(paidOrdersSql, ["paid"]);' },
      ],
      causeAnswer: 0,
      fixAnswer: 0,
      causes: [["`WHERE o.status = 'paid'` rejects the NULL rows created by LEFT JOIN, so customers without paid orders disappear", "Fails: a customer with zero orders is missing from the dashboard."], ["COUNT(o.id) returns NULL for customers with no orders", "Fails: COUNT returns 0 when only NULLs are present, but the row is filtered out before counting."], ["LEFT JOIN cannot be grouped", "Fails: LEFT JOIN with GROUP BY is valid."], ["The ON clause is reversed", "Fails: o.customer_id = c.id is correct."]],
      fixes: [["Move `AND o.status = 'paid'` into the ON clause and keep LEFT JOIN", "Fails: keeping the filter in WHERE removes zero-order customers again."], ["Use COUNT(*) instead of COUNT(o.id)", "Fails: that counts the NULL row as 1 and does not restore the missing rows."], ["Remove the status filter completely", "Fails: that counts unpaid orders too."], ["Use INNER JOIN instead", "Fails: that also drops customers with zero orders."]],
    },
  ),
  k.po(
    { id: "sql-t4-boss", tier: 4, title: "Grouping the missing status", concept: "COALESCE + GROUP BY boss", card: "sql-null-3vl", mode: "boss", hint: "NULL becomes unknown and joins the two other NULL rows.", explanation: "Both NULL statuses map to unknown, forming one group of 2. Active forms the other group of 2. ORDER BY st puts active before unknown." },
    {
      code: "SELECT COALESCE(status, 'unknown') AS st, COUNT(*) AS n\nFROM users\nGROUP BY COALESCE(status, 'unknown')\nORDER BY st;",
      table: { columns: ["id", "status"], rows: [[1, "active"], [2, null], [3, "active"], [4, null]] },
      input: "users rows shown",
      accept: ["active 2, unknown 2"],
      answer: 1,
      choices: [["active 2, NULL 2", "Fails: COALESCE replaces NULL with unknown."], ["active 2, unknown 2"], ["active 2", "Fails: NULL rows are grouped as unknown by GROUP BY COALESCE."], ["unknown 4", "Fails: active rows keep their status."]],
    },
  ),

  /* ============================== TIER 5 ============================== */
  k.po(
    { id: "sql-t5-update-one", tier: 5, title: "How many rows changed?", concept: "WHERE key on UPDATE", card: "sql-missing-where", hint: "Only id 7 matches the WHERE.", explanation: "The WHERE matches one row, so UPDATE reports 1 row affected. Without WHERE it would change all three." },
    {
      code: "UPDATE orders\nSET status = 'refunded'\nWHERE id = 7;",
      table: { columns: ["id", "status"], rows: [[7, "paid"], [8, "paid"], [9, "shipped"]] },
      input: "orders rows shown",
      accept: ["1 row", "1"],
      answer: 0,
      choices: [["1 row"], ["3 rows", "Fails: only id 7 passes the WHERE."], ["0 rows", "Fails: id 7 exists."], ["Syntax error", "Fails: the statement is valid."]],
    },
  ),
  k.line(
    { id: "sql-t5-no-where", tier: 5, title: "Zero every balance", concept: "Missing WHERE", card: "sql-missing-where", hint: "Which clause limits which rows are updated?", explanation: "There is no WHERE clause, so every account gets balance 0. Always scope a mutation by key and preview with SELECT." },
    {
      code: "UPDATE accounts\nSET balance = 0;",
      bugLine: 1,
      answer: 0,
      causes: [["The UPDATE has no WHERE clause, so it changes every account", "Fails: all rows are zeroed, not only the target account."], ["balance cannot be set to 0", "Fails: 0 is a valid number."], ["UPDATE needs a VALUES clause", "Fails: UPDATE uses SET."], ["accounts is a reserved word", "Fails: it is a normal table name."]],
    },
  ),
  k.bug(
    { id: "sql-t5-overbroad", tier: 5, title: "All warehouses emptied", concept: "Missing key column", card: "sql-missing-where", hint: "The inventory table has one row per warehouse. The goal is only warehouse 2.", explanation: "WHERE product_id = 7 matches three warehouse rows, so all three get stock 0. Add warehouse_id to the WHERE." },
    {
      code: "UPDATE inventory\nSET stock = 0\nWHERE product_id = 7;",
      bugLine: 2,
      causeAnswer: 0,
      fixAnswer: 0,
      causes: [["The WHERE filters only by product_id, so every warehouse's stock for product 7 is zeroed", "Fails: three warehouses are cleared instead of only warehouse 2."], ["SET stock = 0 should be stock = stock", "Fails: that would update nothing at all."], ["product_id is not a column", "Fails: it is the product key."], ["UPDATE cannot touch more than one row", "Fails: UPDATE affects every matching row."]],
      fixes: [["Add `AND warehouse_id = 2` to WHERE (or whatever key the caller means)", "Fails: product_id alone still hits every warehouse."], ["Remove the WHERE clause", "Fails: that clears even more rows."], ["Change stock = 0 to stock = NULL", "Fails: that writes NULL to every matching row."], ["Use SELECT instead", "Fails: SELECT does not update the intended warehouse."]],
    },
  ),
  k.multi(
    { id: "sql-t5-job-scope", tier: 5, title: "The downgrade job without a key", concept: "Mutation scope across files", card: "sql-missing-where", hint: "query.sql updates every user who is not on the pro plan? The job is for one account.", explanation: "The query misses the account predicate, so the job downgrades every free user each run. Add `AND id = $2` and check the expected row count before commit." },
    {
      files: [
        { name: "query.sql", code: "UPDATE users\nSET plan = 'free'\nWHERE plan != 'pro';" },
        { name: "job.js", lang: "javascript", code: 'export async function downgrade(db, accountId) {\n  return db.query(sql, [accountId]);\n}' },
      ],
      causeAnswer: 0,
      fixAnswer: 0,
      causes: [["query.sql has no account id predicate, so the job downgrades every non-pro user even though job.js passes an accountId", "Fails: one accountId argument is ignored and the whole table is affected."], ["plan should be an enum", "Fails: text plan values work; the scope is wrong."], ["db.query cannot run UPDATE", "Fails: it can."], ["The job should return a string", "Fails: return type is not the issue."]],
      fixes: [["Use `WHERE id = $1` and pass the accountId, then verify one row changed", "Fails: leaving plan != pro still updates all free users."], ["Remove the argument from job.js", "Fails: that hides intent and still updates everyone."], ["Run the query twice", "Fails: that doubles the scope."], ["Change plan to pro", "Fails: that is the opposite operation."]],
    },
  ),
  k.golf(
    { id: "sql-t5-golf", tier: 5, title: "Golf the SQL update review", concept: "Mutation review prompt", card: "sql-missing-where", hint: "Require a WHERE key, a SELECT preview, a transaction and a rollback plan.", explanation: "A testable mutation-review prompt demands the WHERE key and predicates, a SELECT preview with expected row count, transaction boundaries and no schema changes in the same change." },
    {
      base: "You are a brilliant, world-class database architect and a very friendly helper, please review this SQL update in great detail and give us lots of thoughtful advice about style, naming, formatting and anything else that looks nice.",
      budget: 80,
      pills: [
        ["where", "Prove the WHERE clause matches only the intended rows"],
        ["preview", "Give a SELECT preview that returns the exact affected keys"],
        ["tx", "Wrap the update in a transaction with an affected-row check"],
        ["scope", "No schema changes in this patch"],
        ["style", "Rename every column to snake_case"],
        ["perf", "Suggest a new colour scheme for the admin panel"],
      ],
      required: ["where", "preview", "tx", "scope"],
      tests: [
        ["Is the row scope proven?", "It cannot say how many rows change.", "The WHERE clause targets exact keys and a preview returns them."],
        ["Can you see the rows first?", "It skips straight to UPDATE.", "A SELECT preview lists affected keys."],
        ["Can a failure half-apply?", "No transaction or row-count check.", "Transaction and row-count guard are included."],
        ["Is the schema safe?", "It drops and recreates the table.", "No schema changes in this patch."],
      ],
    },
  ),
  k.bug(
    { id: "sql-t5-boss", tier: 5, title: "The transfer that only debited", concept: "Transaction row-count boss", card: "sql-autocommit", mode: "boss", hint: "What if account 999 does not exist? Check row counts before COMMIT.", explanation: "The second UPDATE affects zero rows, yet COMMIT still runs. The debit stays and 100 disappears. Check the affected row count for each update and ROLLBACK if it is not 1." },
    {
      code: "BEGIN;\nUPDATE accounts SET balance = balance - 100 WHERE id = 1;\nUPDATE accounts SET balance = balance + 100 WHERE id = 999;\nCOMMIT;",
      bugLine: 3,
      causeAnswer: 0,
      fixAnswer: 0,
      causes: [["The second UPDATE may affect zero rows, but the transaction still commits the debit", "Fails: with id 999 missing, account 1 loses 100 and nobody gains it."], ["BEGIN must come after UPDATE", "Fails: BEGIN opens the transaction before statements."], ["100 should be a string", "Fails: numeric arithmetic is correct."], ["COMMIT is not allowed after UPDATE", "Fails: COMMIT after writes is standard."]],
      fixes: [["Check row counts after each UPDATE and ROLLBACK if either is not 1; optionally lock rows with FOR UPDATE", "Fails: committing unconditionally still commits a one-sided transfer."], ["Add a second COMMIT", "Fails: double commit does not restore money."], ["Use DELETE instead of UPDATE", "Fails: that destroys balances."], ["Increase the transfer to 1000", "Fails: the missing account still loses money."]],
    },
  ),

  /* ============================== TIER 6 ============================== */
  k.po(
    { id: "sql-t6-running", tier: 6, title: "The running total frame", concept: "Window default frame", card: "sql-window-trap", hint: "ORDER BY inside OVER makes it cumulative.", explanation: "With ORDER BY month inside the window, the default frame runs from the first row to the current row. Row 1 is 10, row 2 is 10 + 20 = 30." },
    {
      code: "SELECT month, SUM(amount) OVER (ORDER BY month) AS running\nFROM sales\nORDER BY month;",
      table: { columns: ["month", "amount"], rows: [[1, 10], [2, 20]] },
      input: "sales rows shown",
      accept: ["10, 30"],
      answer: 0,
      choices: [["10, 30"], ["10, 20", "Fails: ORDER BY in OVER makes the sum cumulative."], ["30, 30", "Fails: the first row sees only itself."], ["30, 10", "Fails: the running sum increases with month."]],
    },
  ),
  k.line(
    { id: "sql-t6-window-total", tier: 6, title: "The window that would not total", concept: "Remove ORDER BY for full partition", card: "sql-window-trap", hint: "The goal is each account's full total on every row.", explanation: "ORDER BY created_at inside OVER creates a running frame, not the whole account total. Remove ORDER BY or specify ROWS BETWEEN UNBOUNDED PRECEDING AND UNBOUNDED FOLLOWING." },
    {
      code: "SELECT id, account_id,\n  SUM(amount) OVER (PARTITION BY account_id ORDER BY created_at) AS account_total\nFROM ledger;",
      bugLine: 1,
      answer: 0,
      causes: [["ORDER BY inside OVER makes the frame cumulative, so account_total is a running sum, not the full total", "Fails: the second row shows a partial total instead of the whole account total."], ["PARTITION BY account_id is wrong", "Fails: partitioning by account is intended."], ["SUM cannot be used with OVER", "Fails: SUM OVER is valid."], ["created_at cannot be ordered", "Fails: timestamp ordering is valid."]],
    },
  ),
  k.po(
    { id: "sql-t6-cte", tier: 6, title: "Count the paid rows", concept: "CTE filter", card: "sql-cte", hint: "The CTE keeps only status paid; then count its rows.", explanation: "The paid CTE returns the two paid orders (ids 1 and 3), so the outer COUNT(*) is 2." },
    {
      code: "WITH paid AS (\n  SELECT customer_id\n  FROM orders\n  WHERE status = 'paid'\n)\nSELECT COUNT(*) FROM paid;",
      table: { columns: ["order_id", "customer_id", "status"], rows: [[1, 10, "paid"], [2, 11, "cancelled"], [3, 10, "paid"]] },
      input: "orders rows shown",
      accept: ["2"],
      answer: 1,
      choices: [["1", "Fails: two rows have status paid."], ["2"], ["3", "Fails: the cancelled row is filtered out."], ["0", "Fails: the CTE returns two rows."]],
    },
  ),
  k.line(
    { id: "sql-t6-row-number", tier: 6, title: "The second place that vanished", concept: "ROW_NUMBER vs ties", card: "sql-rank-ties", hint: "Two players are tied for second. Which rank keeps both?", explanation: "ROW_NUMBER gives tied rows different numbers, so one tied player is dropped by rn <= 2. Use DENSE_RANK or RANK and filter rk <= 2 to keep ties." },
    {
      code: "SELECT team, name, score\nFROM (\n  SELECT team, name, score,\n    ROW_NUMBER() OVER (PARTITION BY team ORDER BY score DESC) AS rn\n  FROM scores\n) t\nWHERE rn <= 2;",
      bugLine: 4,
      answer: 0,
      causes: [["ROW_NUMBER breaks ties arbitrarily, so a tied second-place player is dropped by rn <= 2", "Fails: with scores 10, 9, 9 only one of the two 9s is kept."], ["PARTITION BY team should be removed", "Fails: the goal is top two per team."], ["ORDER BY score DESC should be ASC", "Fails: top means highest first."], ["The subquery needs DISTINCT", "Fails: DISTINCT does not fix the ranking rule."]],
    },
  ),
  k.line(
    { id: "sql-t6-tautology", tier: 6, title: "The test that cannot fail", concept: "Always-true assertion", card: "unit-test", hint: "COUNT(*) is always at least 0.", explanation: "COUNT(*) >= 0 is true even with zero matching rows, so this check always passes. Assert the exact expected count or compare against a known fixture." },
    {
      code: "SELECT COUNT(*) >= 0 AS test_passed\nFROM orders\nWHERE id = 999;",
      bugLine: 0,
      answer: 0,
      causes: [["`COUNT(*) >= 0` is always true, so the test passes even when no row matches id 999", "Fails: the query returns true for an empty result."], ["COUNT(*) cannot be compared", "Fails: comparing aggregates is valid."], ["id should be in the SELECT list", "Fails: the assertion is the issue."], ["WHERE id = 999 raises an error", "Fails: it simply matches zero rows."]],
    },
  ),
  k.line(
    { id: "sql-t6-boss", tier: 6, title: "The window in the wrong place", concept: "Window function in WHERE boss", card: "sql-window-trap", mode: "boss", hint: "Window functions run after WHERE. Can WHERE filter them?", explanation: "Window functions are computed after WHERE, so `WHERE SUM(...) OVER (...)` is invalid. Compute the window in a CTE/subquery, then filter the alias outside." },
    {
      code: "SELECT id, total\nFROM orders\nWHERE SUM(total) OVER (PARTITION BY customer_id) > 100;",
      bugLine: 2,
      answer: 0,
      causes: [["Window functions are evaluated after WHERE, so a window expression cannot be used in WHERE", "Fails: the engine rejects SUM(...) OVER in WHERE."], ["SUM should be COUNT", "Fails: any window function is invalid in WHERE and SUM is the right measure."], ["PARTITION BY customer_id is wrong", "Fails: partitioning by customer matches the goal."], ["total is not a column", "Fails: total exists on orders."]],
    },
  ),

  /* ============================== TIER 7 ============================== */
  k.line(
    { id: "sql-t7-injection", tier: 7, title: "The email in quotes", concept: "SQL injection", card: "sql-injection-param", hint: "The app pastes $email straight between single quotes.", explanation: "The SQL text includes user input as code, so `' OR '1'='1` returns every order. Use a bound parameter (`$1`) and pass the email separately." },
    {
      code: "-- $email is concatenated by the app into the SQL string\nSELECT id, email\nFROM orders\nWHERE email = '$email';",
      bugLine: 3,
      answer: 0,
      causes: [["User input is concatenated directly into the SQL text, so quotes in the email can rewrite the predicate", "Fails: email `' OR '1'='1` returns every row."], ["The table orders has no email column", "Fails: the query names an email column."], ["Single quotes are not valid in SQL", "Fails: they are the standard string delimiter."], ["SELECT should use *", "Fails: the column list is not the security issue."]],
    },
  ),
  k.line(
    { id: "sql-t7-index-fn", tier: 7, title: "The index that cannot help", concept: "Non-sargable predicate", card: "sql-index-sargable", hint: "Wrapping created_at in DATE() hides the bare column from the index.", explanation: "Applying DATE() to created_at prevents a normal B-tree index on created_at from being used for a seek, forcing a scan. Rewrite as a half-open range on the bare column." },
    {
      code: "SELECT id\nFROM orders\nWHERE DATE(created_at) = '2026-12-01';",
      bugLine: 2,
      answer: 0,
      causes: [["Wrapping the indexed column in DATE() makes the predicate non-sargable, so the index is not used", "Fails: the query scans every row despite an index on created_at."], ["created_at has no index", "Fails: the lesson assumes one exists; the function blocks it."], ["DATE() always returns NULL", "Fails: DATE() returns the date part."], ["The literal needs double quotes", "Fails: SQL strings use single quotes."]],
    },
  ),
  k.bug(
    { id: "sql-t7-wildcard", tier: 7, title: "The search that scans everything", concept: "Leading wildcard index miss", card: "sql-index-sargable", hint: "A B-tree index is sorted from the first character. What does LIKE '%smith' match?", explanation: "A leading `%` means the index cannot seek by prefix, so the database scans every row. Store a reversed name or use a trigram/full-text index for suffix search." },
    {
      code: "SELECT id\nFROM users\nWHERE name LIKE '%smith';",
      bugLine: 2,
      causeAnswer: 0,
      fixAnswer: 0,
      causes: [["The leading wildcard `%smith` prevents a B-tree index seek on name, forcing a full scan", "Fails: an index on name cannot narrow rows when the first character is unknown."], ["LIKE cannot match text", "Fails: LIKE is made for text patterns."], ["name should be quoted", "Fails: name is a column identifier."], ["SELECT id returns rows", "Fails: returning ids is fine."]],
      fixes: [["Index the reversed name (or use trigram/full-text search) and search the reversed prefix", "Fails: keeping the leading % on a normal B-tree index still scans all rows."], ["Add an index on id", "Fails: the predicate filters name, not id."], ["Change %smith to %", "Fails: that scans even more rows."], ["Use name = '%smith'", "Fails: equality looks for the literal percent characters."]],
    },
  ),
  k.multi(
    { id: "sql-t7-tenant", tier: 7, title: "The invoice from another tenant", concept: "Missing ownership predicate", card: "authorization", hint: "repo.sql filters only by id. handler.js has req.user.tenantId.", explanation: "The query returns any invoice with that id regardless of owner, so a user from tenant 2 can read tenant 1's invoice. Add `AND tenant_id = $2` from the authenticated session." },
    {
      files: [
        { name: "repo.sql", code: "SELECT id, total_cents\nFROM invoices\nWHERE id = $1;" },
        { name: "handler.js", lang: "javascript", code: "export async function getInvoice(db, req, res) {\n  const row = await db.query(sql, [req.params.id]);\n  return res.json(row);\n}" },
      ],
      causeAnswer: 0,
      fixAnswer: 0,
      causes: [["The query looks up an invoice by id without the tenant predicate, so any signed-in user can read another tenant's invoice", "Fails: req.user.tenantId is never used."], ["res.json cannot send database rows", "Fails: rows are valid to send."], ["id should be a string", "Fails: the type does not grant ownership."], ["The handler needs a rate limit", "Fails: a rate limit does not stop one cross-tenant read."]],
      fixes: [["Filter by both keys: `WHERE id = $1 AND tenant_id = $2`, passing req.user.tenantId", "Fails: filtering only by id still leaks other tenants' invoices."], ["Return 404 for missing ids only", "Fails: the cross-tenant invoice exists."], ["Use SELECT * instead", "Fails: that exposes more columns without ownership checking."], ["URL-encode the id", "Fails: encoding does not add authorization."]],
    },
  ),
  k.pick(
    { id: "sql-t7-row-lock", tier: 7, title: "The double withdrawal", concept: "Read-modify-write race", card: "sql-row-lock", hint: "Two transactions read 100, then both write 50.", explanation: "Reading a balance and writing an absolute new value in separate statements loses concurrent updates. Use an atomic guarded update or lock the row with SELECT ... FOR UPDATE inside one transaction." },
    {
      code: "-- two concurrent transfer transactions\nSELECT balance FROM accounts WHERE id = 1; -- both read 100\nUPDATE accounts SET balance = 50 WHERE id = 1; -- both write 50",
      answer: 0,
      choices: [["Use `UPDATE accounts SET balance = balance - 50 WHERE id = 1 AND balance >= 50` and check the affected row count, or lock with SELECT ... FOR UPDATE", "Fails: absolute writes still let both transactions set 50."], ["Run both SELECTs faster", "Fails: timing changes do not remove the race."], ["Add an index on balance", "Fails: an index does not make the read-write pair atomic."], ["Use SELECT DISTINCT balance", "Fails: DISTINCT does not lock the row."]],
    },
  ),
  k.line(
    { id: "sql-t7-boss", tier: 7, title: "The filter that always passes", concept: "Security WHERE boss", card: "sql-injection-param", mode: "boss", hint: "Read the WHERE clause with AND/OR precedence: owner_id = 42 AND title = $1 OR 1=1.", explanation: "AND binds tighter than OR, so the condition is `(owner_id = 42 AND title = $1) OR 1=1`, which is true for every row. Remove the tautology and use a parameterized pattern." },
    {
      code: "-- $1 is raw search text from the URL\nSELECT id, title\nFROM documents\nWHERE owner_id = 42\n  AND title = $1 OR 1=1;",
      bugLine: 4,
      answer: 0,
      causes: [["`OR 1=1` makes the whole WHERE true for every row, so all owners' documents are returned", "Fails: the query returns rows with other owner_ids."], ["owner_id = 42 should be removed", "Fails: removing the owner filter widens access further."], ["The parameter $1 is invalid", "Fails: $1 is valid placeholder syntax."], ["title needs double quotes", "Fails: the OR tautology is the security bug."]],
    },
  ),

  /* ============================== TIER 8 ============================== */
  k.po(
    { id: "sql-t8-dense-rank", tier: 8, title: "Top of each team with ties", concept: "DENSE_RANK top-N", card: "sql-rank-ties", hint: "Both Ava and Ben have 10 in team A, and both rank 1.", explanation: "DENSE_RANK gives both 10s rank 1 in team A and Dan rank 1 in team B. ORDER BY team, name returns Ava, Ben, Dan." },
    {
      code: "WITH ranked AS (\n  SELECT team, name, DENSE_RANK() OVER (PARTITION BY team ORDER BY score DESC) AS rk\n  FROM scores\n)\nSELECT name FROM ranked WHERE rk = 1 ORDER BY team, name;",
      table: { columns: ["team", "name", "score"], rows: [["A", "Ava", 10], ["A", "Ben", 10], ["A", "Cara", 5], ["B", "Dan", 7]] },
      input: "scores rows shown",
      accept: ["ava, ben, dan"],
      answer: 1,
      choices: [["Ava, Dan", "Fails: DENSE_RANK gives Ben rank 1 too."], ["Ava, Ben, Dan"], ["Ava, Ben, Cara, Dan", "Fails: Cara has rank 2."], ["Dan", "Fails: team A has two rank-1 players."]],
    },
  ),
  k.multi(
    { id: "sql-t8-upstream", tier: 8, title: "The dollars that reached a cents column", concept: "Dollar/cents ingest boundary", card: "types", hint: "payload.json sends amount as text dollars. ingest.js passes Number(payload.amount) straight into amount_cents.", explanation: "The ingest sends 19.99 into an integer cents column (or stores 19.99 cents), so the ledger is 100 times low. Convert once at ingest: `Math.round(Number(payload.amount) * 100)` and validate the result." },
    {
      files: [
        { name: "payload.json", lang: "plain", code: '{"order_id": 42, "amount": "19.99", "currency": "USD"}' },
        { name: "ingest.js", lang: "javascript", code: 'export async function ingest(db, payload) {\n  await db.query(\n    "INSERT INTO ledger (order_id, amount_cents, currency) VALUES ($1, $2, $3)",\n    [payload.order_id, Number(payload.amount), payload.currency]\n  );\n}' },
        { name: "report.sql", code: "SELECT order_id, SUM(amount_cents) AS revenue_cents\nFROM ledger\nGROUP BY order_id;" },
      ],
      causeAnswer: 0,
      fixAnswer: 0,
      causes: [["ingest.js sends the dollar amount 19.99 into amount_cents without converting to integer cents", "Fails: report.sql sums 19.99 cents instead of 1999 cents for order 42."], ["report.sql has an extra GROUP BY", "Fails: grouping by order is valid."], ["currency contains uppercase letters", "Fails: currency casing does not change the amount."], ["order_id should be a string", "Fails: the id type is not the 100x error."]],
      fixes: [["Convert once at ingest: `Math.round(Number(payload.amount) * 100)` and reject non-finite values", "Fails: passing Number(amount) directly still stores dollars as cents."], ["Convert in report.sql by multiplying the sum by 100", "Fails: that hides bad stored data and breaks partial/rounding cases."], ["Change amount_cents to a float dollars column", "Fails: float money loses precision."], ["Store the raw string 19.99", "Fails: the column is integer cents."]],
    },
  ),
  k.line(
    { id: "sql-t8-fanout", tier: 8, title: "The revenue report that inflated", concept: "Fanout with an extra join", card: "sql-fanout", hint: "The ledger join is one-to-one, but order_items is one-to-many.", explanation: "Joining orders to order_items repeats each ledger row once per item, so SUM(l.amount_cents) counts the same payment multiple times. Pre-aggregate the ledger or sum item lines at item grain." },
    {
      code: "SELECT o.id, SUM(l.amount_cents) AS revenue_cents\nFROM orders o\nJOIN ledger l ON l.order_id = o.id\nJOIN order_items i ON i.order_id = o.id\nGROUP BY o.id;",
      bugLine: 3,
      answer: 0,
      causes: [["The join to order_items repeats each ledger row once per item, so SUM(l.amount_cents) inflates revenue", "Fails: a $19.99 order with 3 items reports 5997 cents."], ["SUM cannot take cents", "Fails: SUM on integers is normal."], ["GROUP BY o.id is wrong", "Fails: grouping by order is intended."], ["ledger has no order_id", "Fails: the join condition uses it."]],
    },
  ),
  k.golf(
    { id: "sql-t8-golf", tier: 8, title: "Golf the ledger migration prompt", concept: "Safe migration prompt golf", card: "sql-cents-contract", hint: "Require a cents check, a row-count check, transaction and fixture proof.", explanation: "A testable migration prompt requires a before/after cents fixture, transaction boundaries with row-count checks, a rollback plan and no direct production writes." },
    {
      base: "You are a brilliant, world-class database guru with deep experience, please read this migration carefully and share lots of thoughtful, friendly and detailed suggestions about naming, formatting and best practices in a warm and inspiring way.",
      budget: 82,
      pills: [
        ["fixture", "Prove the cents total against the stated fixture before and after"],
        ["tx", "Wrap each backfill in a transaction with an affected-row check"],
        ["rollback", "Give one rollback command to restore the prior values"],
        ["dryrun", "No production writes; run only on the test schema first"],
        ["praise", "Add an inspiring paragraph about clean data"],
        ["style", "Rename all tables to plural snake_case"],
      ],
      required: ["fixture", "tx", "rollback", "dryrun"],
      tests: [
        ["Are cents proven against a fixture?", "It says 'looks right' with no numbers.", "The fixture cents total is checked before and after."],
        ["Can a failure half-apply?", "No transaction or row-count check.", "Each backfill is wrapped and row counts are checked."],
        ["Can you undo it?", "No rollback command is given.", "One rollback command restores prior values."],
        ["Is production protected?", "It runs directly on prod.", "No production writes; test schema only."],
      ],
    },
  ),
  k.bug(
    { id: "sql-t8-race", tier: 8, title: "Both withdrawals saw one hundred", concept: "Lost update", card: "sql-row-lock", hint: "The app reads 100, then writes an absolute 50. Two requests do this at once.", explanation: "Writing an absolute balance from a previously read value loses concurrent updates: both transactions write 50, so one 50 withdrawal disappears. Use an atomic guarded decrement and check the affected row count, or lock the row inside the transaction." },
    {
      code: "-- app reads balance = 100 first\nBEGIN;\nUPDATE accounts SET balance = 50 WHERE id = 1;\nCOMMIT;\n-- second concurrent request also runs the same statements",
      bugLine: 2,
      causeAnswer: 0,
      fixAnswer: 0,
      causes: [["The UPDATE writes an absolute value computed from a stale read, so two concurrent withdrawals both set 50", "Fails: two 50 withdrawals leave 50 instead of 0."], ["BEGIN should come after UPDATE", "Fails: BEGIN must open the transaction."], ["balance should be a float", "Fails: the value type does not make the update atomic."], ["COMMIT ends the transaction early", "Fails: COMMIT is meant to end it after the update."]],
      fixes: [["`UPDATE accounts SET balance = balance - 50 WHERE id = 1 AND balance >= 50` and check one row changed, or lock the row with FOR UPDATE", "Fails: writing absolute 50 still loses one withdrawal."], ["Add an index on accounts.id", "Fails: the primary key is already indexed; the read-modify-write is still racing."], ["Run the UPDATE twice", "Fails: that would subtract 100 from one request and still race."], ["Remove BEGIN and COMMIT", "Fails: autocommit makes each statement standalone, not safer."]],
    },
  ),
  k.multi(
    {
      id: "sql-t8-boss", tier: 8, title: "The capstone: the revenue that doubled", concept: "Tier 8 cross-boundary capstone", card: "sql-cents-contract", mode: "boss", capstone: true, auditLens: "SQL ledger-integrity & query-contract audit", hint: "Read payload.json and ingest.js to confirm how cents are stored, then read report.sql's joins and SUM grain.", explanation: "Upstream sends amount \"19.99\" dollars; ingest.js converts correctly to 1999 integer cents under the USD contract. report.sql then joins orders to ledger AND order_items. The order_items join repeats each ledger row once per item, so SUM(l.amount_cents) multiplies a single payment by the item count. Fix report.sql: aggregate the ledger in a CTE by order_id first, then join that one-row-per-order result to orders (and keep item totals as a separate aggregated query). Never sum ledger cents on an item-grain join.",
    },
    {
      files: [
        { name: "payload.json", lang: "plain", code: '{"order_id": 42, "amount": "19.99", "currency": "usd"}' },
        { name: "ingest.js", lang: "javascript", code: "export async function ingest(db, payload) {\n  const cents = Math.round(Number(payload.amount) * 100);\n  await db.query(\n    \"INSERT INTO ledger (order_id, amount_cents, currency) VALUES ($1, $2, $3)\",\n    [payload.order_id, cents, payload.currency.toUpperCase()]\n  );\n}" },
        { name: "report.sql", code: "SELECT o.id AS order_id, SUM(l.amount_cents) AS revenue_cents\nFROM orders o\nJOIN ledger l ON l.order_id = o.id\nJOIN order_items i ON i.order_id = o.id\nWHERE l.currency = 'USD'\nGROUP BY o.id;" },
      ],
      causeAnswer: 0,
      fixAnswer: 0,
      causes: [["report.sql joins ledger to one-to-many order_items and sums ledger cents at item grain, inflating revenue", "Fails: order 42 with 1999 cents and 3 items reports 5997 cents."], ["ingest.js stored dollars instead of cents", "Fails: ingest.js correctly stores 1999 cents for amount 19.99."], ["The USD filter removes valid rows", "Fails: ingest.js uppercases usd to USD, so the filter matches."], ["payload.json amount text cannot be parsed", "Fails: Number(\"19.99\") is 19.99 and the code already multiplies by 100."]],
      fixes: [["Aggregate ledger cents per order in a CTE, then join that one-row-per-order result to orders", "Fails: summing l.amount_cents on the order_items join still multiplies per item."], ["Multiply by 100 in report.sql", "Fails: that makes the inflated total 100x larger."], ["Remove the GROUP BY", "Fails: the query then returns one row for the whole table or errors."], ["Store dollars as numeric in ledger", "Fails: the ledger contract is integer cents and the fanout remains."]],
    },
  ),
];

const tierMeta: Omit<CurriculumTier, "rank">[] = [
  { id: 1, name: "SQL: SELECT, filters & row order", title: "Ask the table a precise question", goal: "Use WHERE, ORDER BY, BETWEEN, LIKE and SELECT aliases in the right order.", idioms: ["SELECT / WHERE / ORDER BY", "logical clause order"], skills: ["row filters", "sort direction", "pattern matching", "clause order"], accent: "amber", icon: "sprout", bossId: "sql-t1-boss" },
  { id: 2, name: "SQL: joins, groups & transactions", title: "Follow the row grain", goal: "Trace INNER vs LEFT JOIN, join fanout, GROUP BY/HAVING and transaction boundaries.", idioms: ["INNER vs LEFT JOIN fanout", "GROUP BY / HAVING"], skills: ["row grain", "aggregates", "LEFT JOIN counts", "autocommit"], accent: "amber", icon: "boxes", bossId: "sql-t2-boss" },
  { id: 3, name: "SQL: query bugs, NULLs & time", title: "Name the silent wrong answer", goal: "Spot NULL filtering, NOT IN traps, LIMIT ties, timestamp equality and schema drift.", idioms: ["NOT IN with NULL", "timestamp equality"], skills: ["three-valued logic", "tie handling", "date ranges", "schema alignment"], accent: "coral", icon: "search", bossId: "sql-t3-boss" },
  { id: 4, name: "SQL traps: NULLs, averages & outer joins", title: "NULL is not a value", goal: "Handle COUNT/AVG NULL rules, HAVING aggregates and WHERE filters that break LEFT JOIN.", idioms: ["NULL three-valued logic", "aggregate NULL rules"], skills: ["COUNT(column)", "COALESCE", "ON vs WHERE", "group filters"], accent: "coral", icon: "ghost", bossId: "sql-t4-boss" },
  { id: 5, name: "SQL safe writes & fix specs", title: "Scope every mutation", goal: "Add missing WHERE keys, check affected rows, wrap transactions and golf review prompts.", idioms: ["missing WHERE on mutations", "transaction row counts"], skills: ["UPDATE scope", "row-count guards", "rollback", "mutation review prompts"], accent: "amber", icon: "wrench", bossId: "sql-t5-boss" },
  { id: 6, name: "SQL windows, CTEs & failure proofs", title: "Know every frame", goal: "Catch cumulative window frames, ROW_NUMBER tie loss, tautology tests and window functions in WHERE.", idioms: ["CTE and window traps", "window frames"], skills: ["DENSE_RANK", "running vs partition totals", "CTEs", "test assertions"], accent: "amber", icon: "shield", bossId: "sql-t6-boss" },
  { id: 7, name: "SQL injection, indexes & access audit", title: "Find the flaws tests miss", goal: "Audit injection, non-sargable predicates, missing tenant predicates and read-modify-write races.", idioms: ["SQL injection & missing indexes", "row locks"], skills: ["bound parameters", "sargable ranges", "ownership filters", "atomic updates"], accent: "coral", icon: "shield-alert", bossId: "sql-t7-boss" },
  { id: 8, name: "SQL incident review & capstone", title: "Sign off the ledger", goal: "Reconcile upstream money payloads, join fanout, ranking ties and lost updates.", idioms: ["cross-boundary cents contracts", "fanout at report grain"], skills: ["revenue reconciliation", "rank ties", "safe migrations", "ledger sign-off"], accent: "amber", icon: "crown", bossId: "sql-t8-boss", capstoneId: "sql-t8-boss", auditLens: "SQL ledger-integrity & query-contract audit" },
];

const calibration = [
  k.po(
    { id: "sql-cal-1", tier: 0, title: "Calibration: simple filter", concept: "Calibration", hint: "price > 4 keeps latte and cake.", explanation: "tea at 3 fails; latte at 5 and cake at 7 pass, so COUNT(*) is 2." },
    { code: "SELECT COUNT(*) FROM menu WHERE price > 4;", table: { columns: ["name", "price"], rows: [["tea", 3], ["latte", 5], ["cake", 7]] }, input: "menu rows shown", accept: ["2"], answer: 1, choices: [["1", "Fails: both latte and cake pass."], ["2"], ["3", "Fails: tea at 3 is excluded."], ["0", "Fails: two rows pass."]] },
  ),
  k.po(
    { id: "sql-cal-2", tier: 0, title: "Calibration: ascending order", concept: "Calibration", hint: "ASC puts the smallest first.", explanation: "ORDER BY price ASC returns prices 3, 5, 7, so the first is 3." },
    { code: "SELECT price FROM menu ORDER BY price ASC LIMIT 1;", table: { columns: ["name", "price"], rows: [["tea", 3], ["latte", 5], ["cake", 7]] }, input: "menu rows shown", accept: ["3"], answer: 0, choices: [["3"], ["7", "Fails: DESC would return 7; ASC returns the smallest."], ["5", "Fails: 5 is the middle value."], ["tea", "Fails: the query selects price, not name."]] },
  ),
  k.po(
    { id: "sql-cal-3", tier: 0, title: "Calibration: count rows", concept: "Calibration", hint: "COUNT(*) counts every row in the table.", explanation: "The table has three rows, so COUNT(*) prints 3." },
    { code: "SELECT COUNT(*) FROM orders;", table: { columns: ["id", "status"], rows: [[1, "paid"], [2, "paid"], [3, "shipped"]] }, input: "orders rows shown", accept: ["3"], answer: 1, choices: [["2", "Fails: all three rows count, regardless of status."], ["3"], ["1", "Fails: COUNT(*) counts every row."], ["0", "Fails: the table has three rows."]] },
  ),
];

export const SQL_CURRICULUM: LanguageCurriculum = {
  id: "sql",
  label: "SQL",
  short: "sql",
  track: "coding",
  tierCount: 8,
  primaryLens: "ledger-integrity & query-contract audit",
  accent: "amber",
  tiers: tierMeta.map((t) => ({ ...t, rank: RANKS[t.id - 1] })),
  drills,
  calibration,
  flashcards,
};
