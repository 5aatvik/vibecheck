import type { CurriculumTier, LanguageCurriculum } from "@/lib/types";
import { card, languageKit, RANKS } from "./curriculum-builder";

const k = languageKit("python");

const flashcards = [
  card(
    "py-late-binding", "python", 5, "Late-Binding Closure", "repeat",
    "A lambda inside a loop captures that loop's value",
    "It captures the loop variable itself, so all lambdas see the final value",
    "Closures look up free variables when called, not when defined. Bind the value with a default argument or a factory.",
    "You changed `lambda: i` to `lambda i=i: i` and each function kept its own number.",
    "Three notes that all say 'see the board' instead of copying the number written when each was made.",
  ),
  card(
    "py-generator-once", "python", 6, "Single-Use Generator", "repeat",
    "A generator can be iterated as many times as a list",
    "A generator is exhausted after one pass and yields nothing after that",
    "Generators stream values once and remember their position. Store a list if you must loop twice.",
    "You wrapped the generator in `list(...)` before the second loop.",
    "A train ticket that is punched on the first ride and cannot be used again.",
  ),
  card(
    "py-swallowed-error", "python", 6, "Swallowed Exception", "shield-alert",
    "`except Exception: pass` keeps the app calm and safe",
    "It hides real failures, so callers report success while data is missing",
    "Catch only the errors you can handle, log them and return a clear failure signal.",
    "You replaced the bare except with a logged error and a False return.",
    "A smoke alarm with its battery removed because the beeping was annoying.",
  ),
  card(
    "py-boundary-cents", "python", 8, "Money Boundary Contract", "blueprint",
    "A function named create_charge just returns the amount it was given",
    "The unit and field name at each boundary decide whether cents stay cents",
    "Parse text dollars with Decimal once, store integer cents under an explicit cents key, and never convert again downstream.",
    "You fixed service.py to return amount_cents and ledger.py to read amount_cents without multiplying.",
    "A parcel labelled in grams that the next depot labels as kilograms before weighing it again.",
  ),
];

const drills = [
  /* ============================== TIER 1 ============================== */
  k.po(
    { id: "py-t1-none", tier: 1, title: "None is not a value", concept: "None vs falsy", card: "py-none-falsy", hint: "None fails an if test, so which branch runs?", explanation: "`None` is falsy, so the if branch is skipped and the else branch prints no." },
    {
      code: 'x = None\nif x:\n    print("yes")\nelse:\n    print("no")',
      input: "x = None",
      accept: ["no"],
      answer: 1,
      choices: [["yes", "Fails: None is falsy, so the if branch is skipped."], ["no"], ["0", "Fails: no number is printed anywhere."], ["None", "Fails: the else branch prints the literal word no."]],
    },
  ),
  k.line(
    { id: "py-t1-indent", tier: 1, title: "The early return", concept: "Indentation & scope", card: "py-none-falsy", hint: "Which line sits inside the loop by mistake?", explanation: "`return result` is indented inside the loop, so the function returns after the first price and gives 2, not 5." },
    {
      code: "def total(prices):\n    result = 0\n    for p in prices:\n        result += p\n        return result\n\nprint(total([2, 3]))",
      bugLine: 4,
      answer: 0,
      causes: [["`return result` is indented inside the loop, so it exits after the first pass", "Fails: the loop only adds 2 before returning; the missing 3 proves it never ran."], ["`result = 0` should start at 1", "Fails: starting at 1 would give 3, still not 5."], ["`prices` is not a list", "Fails: `[2, 3]` is a list."], ["`+=` cannot add integers", "Fails: `+=` works; the driver returns early."]],
    },
  ),
  k.po(
    { id: "py-t1-bool", tier: 1, title: "Zero is falsy", concept: "Truthiness", card: "boolean", hint: "Zero is not the same as True.", explanation: "`0` is falsy, so the else branch prints zero." },
    {
      code: 'x = 0\nif x:\n    print("yes")\nelse:\n    print("zero")',
      input: "x = 0",
      accept: ["zero"],
      answer: 1,
      choices: [["yes", "Fails: 0 is falsy, so the if branch does not run."], ["zero"], ["0", "Fails: the else branch prints the word zero, not the digit."], ["nothing", "Fails: the else branch always prints."]],
    },
  ),
  k.pick(
    { id: "py-t1-negative", tier: 1, title: "Last item first", concept: "List indexing", card: "array", hint: "A negative index counts from the end.", explanation: "`nums[-1]` reads the last item, so it prints 9." },
    {
      code: "nums = [4, 7, 9]\nprint(nums[-1])",
      answer: 2,
      choices: [["4", "Fails: index -1 is the last item, not the first."], ["7", "Fails: 7 sits at index -2."], ["9"], ["IndexError", "Fails: -1 is a valid index for a non-empty list."]],
    },
  ),
  k.po(
    { id: "py-t1-str", tier: 1, title: "Text plus text", concept: "Strings join", card: "string", hint: "Quotes make text, and + joins text.", explanation: "`\"5\" + \"3\"` joins into `\"53\"`; nothing is added as numbers." },
    {
      code: 'a = "5"\nb = "3"\nprint(a + b)',
      input: 'a = "5", b = "3"',
      accept: ["53"],
      answer: 1,
      choices: [["8", "Fails: quoted values are strings, so + joins them."], ["53"], ['"53"', "Fails: print shows the text without quote marks."], ["TypeError", "Fails: + on two strings is valid."]],
    },
  ),
  k.po(
    { id: "py-t1-boss", tier: 1, title: "The empty basket", concept: "Truthiness chain", card: "py-none-falsy", mode: "boss", hint: "An empty list and None both fail if, so check the elif.", explanation: "`items` is empty and `x` is None. Both tests fail, so the else branch sets empty." },
    {
      code: 'x = None\nitems = []\nif items:\n    x = "full"\nelif x:\n    x = "value"\nelse:\n    x = "empty"\nprint(x)',
      input: "x = None, items = []",
      accept: ["empty"],
      answer: 2,
      choices: [["full", "Fails: an empty list is falsy, so the first branch is skipped."], ["value", "Fails: `elif x` checks None, which is falsy."], ["empty"], ["None", "Fails: the else branch replaces x with empty."]],
    },
  ),

  /* ============================== TIER 2 ============================== */
  k.po(
    { id: "py-t2-comp", tier: 2, title: "The filtered square", concept: "List comprehension", card: "py-comprehension-scope", hint: "Zero fails the if filter.", explanation: "`if n` drops 0. The remaining numbers 1 and 2 become 1 and 4, so the list is [1, 4]." },
    {
      code: "squares = [n * n for n in range(3) if n]\nprint(squares)",
      input: "range(3)",
      accept: ["[1, 4]"],
      answer: 1,
      choices: [["[0, 1, 4]", "Fails: zero is falsy and is removed by the filter."], ["[1, 4]"], ["[1, 4, 9]", "Fails: range(3) stops before 3."], ["[2, 4]", "Fails: the expression is n*n, not n*2."]],
    },
  ),
  k.line(
    { id: "py-t2-mutdefault", tier: 2, title: "The basket that remembers", concept: "Mutable default", card: "py-mutable-default", hint: "The default list is created when the function is defined.", explanation: "The default `bucket=[]` is one shared list. The first call stores a; the second call returns [a, b]." },
    {
      code: 'def add_item(item, bucket=[]):\n    bucket.append(item)\n    return bucket\n\nprint(add_item("a"))\nprint(add_item("b"))',
      bugLine: 0,
      answer: 0,
      causes: [["`bucket=[]` creates one shared list for every call", "Fails: the second call prints [a, b], proving the first list survived."], ["`append` removes old items", "Fails: append only adds."], ["`item` is a global variable", "Fails: item is a parameter local to the call."], ["`print` reuses its buffer", "Fails: the function itself returns the larger list."]],
    },
  ),
  k.bug(
    { id: "py-t2-alias", tier: 2, title: "Two boards, one row", concept: "Shallow copy", card: "py-shallow-alias", hint: "`a[:]` copies only the outer list.", explanation: "`a[:]` makes a new outer list, but both outer lists still point to the same inner rows. Changing b[0][0] changes a[0][0] too." },
    {
      code: "import copy\na = [[0, 0], [0, 0]]\nb = a[:]\nb[0][0] = 9\nprint(a[0][0])",
      bugLine: 2,
      causeAnswer: 0,
      fixAnswer: 0,
      causes: [["`a[:]` is a shallow copy, so the inner rows are still shared", "Fails: a[0][0] becomes 9, matching b[0][0]."], ["`a` has too many rows", "Fails: row count does not affect the shared inner row."], ["Integers are mutable", "Fails: integers are immutable; the list element is reassigned."], ["`copy` import shadows the name", "Fails: the import is unused and harmless."]],
      fixes: [["Use `b = copy.deepcopy(a)`", "Fails: only a deep copy gives nested rows their own memory."], ["Use `b = a`", "Fails: that aliases everything and still changes a."], ["Change a to a tuple of lists", "Fails: the inner lists remain shared."], ["Sort both lists first", "Fails: sorting does not copy nested objects."]],
    },
  ),
  k.multi(
    { id: "py-t2-shared-store", tier: 2, title: "The shared request store", concept: "Default mutable in a service", card: "py-mutable-default", hint: "Check the default argument in service.py and how handler.py calls it.", explanation: "`store=[]` lives on the function object. Every request shares that list, so tags from earlier requests leak into later ones." },
    {
      files: [
        { name: "handler.py", code: 'from service import save_job\n\ndef handle(req):\n    tags = req.get("tags", [])\n    return save_job(tags)' },
        { name: "service.py", code: "def save_job(tags, store=[]):\n    store.extend(tags)\n    return store" },
      ],
      causeAnswer: 0,
      fixAnswer: 0,
      causes: [["`store=[]` is a mutable default shared across every call", "Fails: request 2 receives request 1's tags in the same list."], ["`extend` returns None", "Fails: extend returns None but save_job returns store."], ["`req.get` throws when tags is missing", "Fails: get returns the default [] safely."], ["The import runs a new service per request", "Fails: Python imports the module once."]],
      fixes: [["Default to `store=None` and create a new list inside", "Fails: without that, the shared default list stays."], ["Use `store=()` instead", "Fails: tuples have no extend method."], ["Return a copy after extend", "Fails: the shared list still accumulates every request."], ["Call save_job only once", "Fails: the second request still reuses the polluted default."]],
    },
  ),
  k.po(
    { id: "py-t2-count", tier: 2, title: "Count the repeats", concept: "Dict counting", card: "json", hint: "get returns 0 the first time a word appears.", explanation: "a appears twice, so counts[\"a\"] ends at 2." },
    {
      code: 'counts = {}\nfor word in ["a", "b", "a"]:\n    counts[word] = counts.get(word, 0) + 1\nprint(counts["a"])',
      input: '["a", "b", "a"]',
      accept: ["2"],
      answer: 1,
      choices: [["1", "Fails: a is counted twice."], ["2"], ["3", "Fails: there are three words, but only two are a."], ["KeyError", "Fails: a is present before the final print."]],
    },
  ),
  k.po(
    { id: "py-t2-boss", tier: 2, title: "The skipped number", concept: "Loop + continue", card: "py-comprehension-scope", mode: "boss", hint: "continue skips only the current lap.", explanation: "The loop adds 1 and 3; 2 is skipped by continue, so total is 4." },
    {
      code: "total = 0\nfor n in [1, 2, 3]:\n    if n == 2:\n        continue\n    total += n\nprint(total)",
      input: "[1, 2, 3]",
      accept: ["4"],
      answer: 1,
      choices: [["6", "Fails: continue prevents adding 2."], ["4"], ["3", "Fails: 3 is added as well, so 1 + 3 = 4."], ["2", "Fails: 2 is skipped, not added."]],
    },
  ),

  /* ============================== TIER 3 ============================== */
  k.po(
    { id: "py-t3-range", tier: 3, title: "The sum that stops early", concept: "Off-by-one range", card: "off-by-one", hint: "range(1, 4) stops before 4.", explanation: "range(1, 4) gives 1, 2 and 3, so the total is 6, not 10." },
    {
      code: "total = 0\nfor n in range(1, 4):\n    total += n\nprint(total)",
      input: "range(1, 4)",
      accept: ["6"],
      answer: 1,
      choices: [["10", "Fails: 4 is excluded from range(1, 4)."], ["6"], ["9", "Fails: 1 + 2 + 3 = 6."], ["4", "Fails: every value is summed, not only the last."]],
    },
  ),
  k.line(
    { id: "py-t3-key", tier: 3, title: "The missing age", concept: "Dict KeyError", card: "py-keyerror", hint: "The profile has name only. What happens on lookup?", explanation: "`user[\"age\"]` raises KeyError because the key is absent. Use `.get(\"age\")` when the field is optional." },
    {
      code: 'user = {"name": "Ava"}\nprint(user["age"])',
      bugLine: 1,
      answer: 0,
      causes: [["`user[\"age\"]` raises KeyError because age is not in the dict", "Fails: the profile has only name, so the lookup fails."], ["`print` cannot show strings", "Fails: print shows strings fine."], ["A dict cannot hold a single entry", "Fails: one-entry dicts are valid."], ["The comma after string breaks it", "Fails: there is no comma; the line is valid syntax."]],
    },
  ),
  k.line(
    { id: "py-t3-empty", tier: 3, title: "Average of nothing", concept: "Empty-input boundary", card: "edge-case", hint: "What does len(xs) return for an empty list?", explanation: "On an empty list len(xs) is 0, so dividing raises ZeroDivisionError. Return 0 or raise a clear ValueError before dividing." },
    {
      code: "def average(xs):\n    return sum(xs) / len(xs)\n\nprint(average([]))",
      bugLine: 1,
      answer: 0,
      causes: [["The division runs before checking for an empty list", "Fails: len([]) is 0, so the division raises ZeroDivisionError."], ["sum cannot add an empty list", "Fails: sum([]) returns 0, which is valid."], ["The function name is reserved", "Fails: average is a normal function name."], ["print needs a string argument", "Fails: print accepts numbers."]],
    },
  ),
  k.multi(
    { id: "py-t3-boundary", tier: 3, title: "Dollars into cents", concept: "Cross-layer unit mismatch", card: "types", hint: "payload.json stores amount as text dollars. billing.py expects integer cents.", explanation: "The API passes the string \"19.90\" to a function that expects integer cents. Multiply by 100 and convert to int (or Decimal) at the boundary." },
    {
      files: [
        { name: "payload.json", lang: "plain", code: '{"amount": "19.90", "currency": "USD"}' },
        { name: "api.py", code: 'def handle(payload):\n    return charge(payload["amount"])' },
        { name: "billing.py", code: "def charge(cents):\n    if not isinstance(cents, int):\n        raise TypeError('cents must be int')\n    return cents" },
      ],
      causeAnswer: 0,
      fixAnswer: 0,
      causes: [["The API sends a dollars string where billing requires integer cents", "Fails: isinstance check rejects the string and the value is 100x low."], ["The JSON file is invalid", "Fails: the JSON object is valid."], ["billing.py cannot raise TypeError", "Fails: the guard deliberately raises it."], ["currency must come first in JSON", "Fails: key order does not matter."]],
      fixes: [["Convert at the boundary: `int(Decimal(payload[\"amount\"]) * 100)`", "Fails: billing still rejects raw strings without this conversion."], ["Send the float 19.9 instead", "Fails: billing requires int and floats lose cent precision."], ["Remove the isinstance guard", "Fails: the unit mismatch then silently stores 19.9 as cents."], ["Send the string with a $ sign", "Fails: still text and still wrong units."]],
    },
  ),
  k.po(
    { id: "py-t3-float", tier: 3, title: "Point three is not exact", concept: "Float comparison", card: "number", hint: "Binary floats cannot store 0.1 exactly.", explanation: "0.1 + 0.2 is 0.30000000000000004, so equality with 0.3 is False. Compare within a small tolerance." },
    {
      code: "print(0.1 + 0.2 == 0.3)",
      input: "0.1 + 0.2",
      accept: ["false"],
      answer: 1,
      choices: [["True", "Fails: 0.1 + 0.2 lands just above 0.3 in binary floating point."], ["False"], ["0.3", "Fails: the comparison prints a boolean, not a number."], ["TypeError", "Fails: comparing two floats is valid."]],
    },
  ),
  k.line(
    { id: "py-t3-boss", tier: 3, title: "The profile without email", concept: "KeyError on nested field", card: "py-keyerror", mode: "boss", hint: "Does every user in the list have an email key?", explanation: "Ava matches by name, then the function returns user[\"email\"], but that key is absent. Return `user.get(\"email\")` and handle None." },
    {
      code: 'def find_email(users, name):\n    for user in users:\n        if user["name"] == name:\n            return user["email"]\n    return None\n\nprint(find_email([{"name": "Ava"}], "Ava").lower())',
      bugLine: 3,
      answer: 0,
      causes: [["`user[\"email\"]` assumes the optional key exists", "Fails: Ava's dict has only name, so the lookup raises KeyError."], ["`for` cannot loop over a list of dicts", "Fails: it can; each user is a dict."], ["`lower()` is not a string method", "Fails: lower exists; the crash happens earlier."], ["`find_email` returns a list", "Fails: it returns a single email or None."]],
    },
  ),

  /* ============================== TIER 4 ============================== */
  k.po(
    { id: "py-t4-or-zero", tier: 4, title: "Zero fee becomes fifty", concept: "Falsy default with or", card: "py-none-falsy", hint: "0 is falsy, so `amount or 50` ignores it.", explanation: "`0 or 50` takes 50 because 0 is falsy. A real zero fee is replaced. Use `if amount is None` for missing values." },
    {
      code: "def fee(amount):\n    return amount or 50\nprint(fee(0), fee(20))",
      input: "fee(0), fee(20)",
      accept: ["50 20"],
      answer: 1,
      choices: [["0 20", "Fails: 0 is falsy, so `or` returns 50."], ["50 20"], ["0 50", "Fails: 20 is truthy and is returned unchanged."], ["50 50", "Fails: 20 is truthy."]],
    },
  ),
  k.line(
    { id: "py-t4-float-eq", tier: 4, title: "The exact three", concept: "Float equality trap", card: "number", hint: "0.1 + 0.2 is not exactly 0.3.", explanation: "Binary float addition gives 0.30000000000000004, so `== 0.3` is False and the else branch runs." },
    {
      code: 'price = 0.1 + 0.2\nif price == 0.3:\n    print("exact")\nelse:\n    print("drift")',
      bugLine: 1,
      answer: 0,
      causes: [["Comparing floats with `==` assumes exact binary values", "Fails: 0.1 + 0.2 is 0.30000000000000004, so it prints drift."], ["0.3 is not a valid float", "Fails: 0.3 is a valid float literal."], ["`price` must be an int", "Fails: float arithmetic is legal."], ["The else branch is unreachable", "Fails: the False comparison reaches it."]],
    },
  ),
  k.bug(
    { id: "py-t4-get-key", tier: 4, title: "One lookup safe, one loud", concept: "get vs bracket", card: "py-keyerror", hint: "Line 2 uses get safely and then brackets the same missing key.", explanation: "d.get(\"b\") returns None, but d[\"b\"] raises KeyError. Use get for both or check membership first." },
    {
      code: 'd = {"a": 1}\nfirst = d.get("b")\nsecond = d["b"]\nprint(first, second)',
      bugLine: 2,
      causeAnswer: 0,
      fixAnswer: 0,
      causes: [["`d[\"b\"]` raises KeyError while `get` safely returns None", "Fails: b is missing, so the bracket lookup crashes."], ["`get` changes the dict", "Fails: get never mutates."], ["`d` cannot hold one key", "Fails: dicts of any size work."], ["`first` is undefined", "Fails: get returns None, which is a valid value."]],
      fixes: [["Use `d.get(\"b\")` for both lookups", "Fails: the bracket on line 3 still raises."], ["Use `d[\"b\"]` for both", "Fails: both would raise when b is missing."], ["Delete the get line", "Fails: the crash remains on line 3."], ["Wrap the dict in a list", "Fails: that breaks the lookup syntax."]],
    },
  ),
  k.po(
    { id: "py-t4-not-none", tier: 4, title: "Falsy is not None", concept: "`not x` vs `x is None`", card: "py-none-falsy", hint: "`not []` is True, but `[] is None` is False.", explanation: "An empty list is falsy and not None, so print shows True False." },
    {
      code: "x = []\nprint(not x, x is None)",
      input: "x = []",
      accept: ["true false"],
      answer: 1,
      choices: [["False True", "Fails: [] is falsy, so not x is True, and [] is not None."], ["True False"], ["True True", "Fails: [] is not None."], ["False False", "Fails: not [] is True."]],
    },
  ),
  k.multi(
    { id: "py-t4-tax-zero", tier: 4, title: "The zero tax rate", concept: "Falsy zero across files", card: "py-none-falsy", hint: "payload.json sets tax_rate to 0. pricing.py checks `if not rate`.", explanation: "0 is a valid rate, but `if not rate` treats it as missing and applies 20%. Check `rate is None` instead." },
    {
      files: [
        { name: "payload.json", lang: "plain", code: '{"amount": 100, "tax_rate": 0}' },
        { name: "handler.py", code: 'from pricing import with_tax\n\ndef handle(payload):\n    return with_tax(payload["amount"], payload.get("tax_rate"))' },
        { name: "pricing.py", code: "def with_tax(amount, rate):\n    if not rate:\n        rate = 0.2\n    return amount * (1 + rate)" },
      ],
      causeAnswer: 0,
      fixAnswer: 0,
      causes: [["`if not rate` treats a real 0 rate as missing", "Fails: with tax_rate 0 the result is 120, not 100."], ["JSON cannot store the number 0", "Fails: 0 is valid JSON."], ["`with_tax` returns a string", "Fails: it returns a number."], ["`payload.get` ignores an existing key", "Fails: when the key exists, get returns its value."]],
      fixes: [["Check `if rate is None:` instead", "Fails: `not rate` still catches 0 until this check replaces it."], ["Use `rate or 0.2`", "Fails: that still replaces 0 with 0.2."], ["Drop the default rate", "Fails: a truly missing rate would then crash."], ["Default tax_rate to 0.2 in JSON", "Fails: the payload genuinely has zero tax."]],
    },
  ),
  k.po(
    { id: "py-t4-boss", tier: 4, title: "Missing twice", concept: "None handling", card: "py-none-falsy", mode: "boss", hint: "display checks `is not None`, so both None values become missing.", explanation: "Both lookups return None (one stored, one absent). `display` returns missing for both." },
    {
      code: 'data = {"count": None}\ndef display(v):\n    return v if v is not None else "missing"\nprint(display(data.get("count")), display(data.get("absent")))',
      input: 'data = {"count": None}',
      accept: ["missing missing"],
      answer: 0,
      choices: [["missing missing"], ["None missing", "Fails: display converts None to missing."], ["missing None", "Fails: data.get(absent) also returns None and becomes missing."], ["None None", "Fails: display never returns None."]],
    },
  ),

  /* ============================== TIER 5 ============================== */
  k.po(
    { id: "py-t5-mutate-arg", tier: 5, title: "The helper edits your list", concept: "Objects pass by reference", card: "py-shallow-alias", hint: "append changes the caller's list object.", explanation: "Lists are mutable objects. The helper receives a reference to the same list and appends to it, so the caller sees the new tag." },
    {
      code: 'def add_tag(tags):\n    tags.append("new")\n\ntags = ["old"]\nadd_tag(tags)\nprint(tags)',
      input: 'tags = ["old"]',
      accept: ["['old', 'new']"],
      answer: 1,
      choices: [["['old']", "Fails: append mutates the same list object."], ["['old', 'new']"], ["['new']", "Fails: append keeps old items."], ["TypeError", "Fails: lists are mutable."]],
    },
  ),
  k.bug(
    { id: "py-t5-shallow-fix", tier: 5, title: "The shared inner row", concept: "Deep copy", card: "py-shallow-alias", hint: "Only nested rows need deep copying.", explanation: "A shallow copy shares the nested rows. `copy.deepcopy` makes independent inner rows." },
    {
      code: "import copy\nrows = [[1, 2], [3, 4]]\ncopy_rows = rows.copy()\ncopy_rows[0][0] = 99\nprint(rows[0][0])",
      bugLine: 2,
      causeAnswer: 0,
      fixAnswer: 0,
      causes: [["`.copy()` clones only the outer list, so inner rows are shared", "Fails: rows[0][0] prints 99, proving the mutation crossed over."], ["`import copy` is unused", "Fails: the unused import does not cause the bug."], ["Index 0 is invalid", "Fails: index 0 exists in both lists."], ["The rows are tuples", "Fails: they are lists and mutable."]],
      fixes: [["Use `copy.deepcopy(rows)`", "Fails: a shallow `.copy()` still shares the inner row."], ["Use `rows + []`", "Fails: concatenation also makes only a shallow copy."], ["Use `list(rows)`", "Fails: list() is another shallow copy."], ["Delete the import", "Fails: that leaves the shallow copy in place."]],
    },
  ),
  k.line(
    { id: "py-t5-no-return", tier: 5, title: "The lookup that gives None", concept: "Missing return", card: "function", hint: "Look at the if branch: it computes a value but never returns it.", explanation: "`d[key]` is evaluated and thrown away. The function then returns None, so `+ 1` raises TypeError. Return the value inside the if." },
    {
      code: 'def lookup(d, key):\n    if key in d:\n        d[key]\n    return None\n\nprint(lookup({"a": 2}, "a") + 1)',
      bugLine: 2,
      answer: 0,
      causes: [["The if branch evaluates `d[key]` but never returns it", "Fails: lookup returns None and None + 1 raises TypeError."], ["`in` does not work on dicts", "Fails: `in` checks dict keys."], ["The key must be a string", "Fails: a is a string and exists."], ["`return None` is a syntax error", "Fails: returning None is valid."]],
    },
  ),
  k.multi(
    { id: "py-t5-mutating-helper", tier: 5, title: "The cleaner that changes the source", concept: "Unexpected side effect", card: "py-shallow-alias", hint: "Compare what service.py returns with what handler.py still reads.", explanation: "`normalize` mutates each input row in place. handler.py reads the original rows afterwards and sees changed data. Build new dicts instead." },
    {
      files: [
        { name: "service.py", code: 'def normalize(rows):\n    for row in rows:\n        row["name"] = row["name"].strip()\n    return rows' },
        { name: "handler.py", code: 'from service import normalize\n\ndef handle(rows):\n    clean = normalize(rows)\n    return {"count": len(clean), "first": rows[0]["name"]}' },
      ],
      causeAnswer: 0,
      fixAnswer: 0,
      causes: [["`normalize` mutates the caller's row dicts in place", "Fails: after the call, rows[0][name] already has surrounding spaces removed."], ["`strip()` removes letters", "Fails: strip removes whitespace only."], ["`len(clean)` counts dict keys", "Fails: clean is a list."], ["The import order breaks normalize", "Fails: the import is correct."]],
      fixes: [["Return new dicts: `[{**row, \"name\": row[\"name\"].strip()} for row in rows]`", "Fails: leaving the in-place loop keeps the side effect."], ["Call normalize twice", "Fails: the original rows are still mutated."], ["Remove the return statement", "Fails: that breaks the caller."], ["Copy only the list with `rows[:]`", "Fails: the row dicts inside are still shared."]],
    },
  ),
  k.golf(
    { id: "py-t5-golf", tier: 5, title: "Golf the fix prompt", concept: "Precise code-fix prompt", card: "py-mutable-default", hint: "Keep scope, signature, one regression test and no new packages. Trim the praise.", explanation: "A tight fix prompt names the file, the exact function contract, one failing test for the bug, and a no-new-dependencies rule." },
    {
      base: "You are an amazing world-class Python expert with years of experience, please look at this function and make it better and super clean and helpful, and fix any bugs you see in the list handling for us.",
      budget: 74,
      pills: [
        ["scope", "Touch only the function body in utils.py"],
        ["sig", "Keep the exact function name and signature"],
        ["test", "Add one regression test for an empty list"],
        ["deps", "Do not add new dependencies"],
        ["rewrite", "Rewrite the whole module from scratch"],
        ["style", "Make it look modern and Pythonic"],
      ],
      required: ["scope", "sig", "test", "deps"],
      tests: [
        ["Does the AI stay in one file?", "It edits four unrelated modules.", "Only utils.py changes."],
        ["Can callers still import it?", "The signature is renamed and callers break.", "Name and signature stay identical."],
        ["Is there proof for the edge case?", "No test, the fix is a guess.", "One empty-list regression test is added."],
        ["Did it install packages?", "It adds orjson and attrs.", "No new dependencies are used."],
      ],
    },
  ),
  k.line(
    { id: "py-t5-boss", tier: 5, title: "Three delays on the same board", concept: "Late-binding closure", card: "py-late-binding", mode: "boss", hint: "A lambda sees the loop variable's final value when it is called.", explanation: "Every lambda closes over the same `i`, which ends at 2 after the loop. Binding with `lambda i=i: i` captures each value at creation." },
    {
      code: "def make_adders():\n    funcs = []\n    for i in range(3):\n        funcs.append(lambda: i)\n    return funcs\n\nprint([f() for f in make_adders()])",
      bugLine: 3,
      answer: 0,
      causes: [["The lambda closes over the loop variable, which ends at 2", "Fails: the printed list is [2, 2, 2], not [0, 1, 2]."], ["`range(3)` stops at 2", "Fails: range yields 0, 1 and 2 as expected."], ["List comprehensions cannot call functions", "Fails: calling f() is valid."], ["`funcs` is local and disappears", "Fails: make_adders returns the list."]],
    },
  ),

  /* ============================== TIER 6 ============================== */
  k.po(
    { id: "py-t6-generator", tier: 6, title: "The second sum is zero", concept: "Generator single use", card: "py-generator-once", hint: "A generator remembers how far it has moved.", explanation: "The generator is consumed by the first sum. The second sum sees an exhausted generator and returns 0." },
    {
      code: "evens = (n for n in [2, 4] if n > 2)\nprint(sum(evens))\nprint(sum(evens))",
      input: "generator of [2, 4] filtered > 2",
      accept: ["4 then 0", "4 0"],
      answer: 1,
      choices: [["4 then 4", "Fails: a generator cannot replay its values."], ["4 then 0"], ["0 then 4", "Fails: the first pass consumes the one value 4."], ["raises TypeError", "Fails: summing an exhausted generator returns 0."]],
    },
  ),
  k.line(
    { id: "py-t6-event-loop", tier: 6, title: "The report that freezes chat", concept: "GIL and async misuse", card: "py-gil-async", hint: "build_report is CPU-heavy and runs directly inside the async handler.", explanation: "Calling CPU-heavy build_report synchronously blocks the event loop. Awaiting `asyncio.to_thread` (or a process pool for CPU work) frees the loop." },
    {
      code: 'async def handler(request):\n    report = build_report(request)  # CPU heavy, 4 seconds\n    send_heartbeat()\n    return {"report": report}',
      bugLine: 1,
      answer: 0,
      causes: [["The CPU-heavy call runs on the event loop thread and blocks every other request", "Fails: send_heartbeat waits 4 seconds for build_report."], ["async functions cannot return dicts", "Fails: returning a dict from async is valid."], ["send_heartbeat must be async", "Fails: the freeze comes from the blocking call above."], ["The GIL makes dicts unsafe", "Fails: this is a scheduling problem, not a data race."]],
    },
  ),
  k.line(
    { id: "py-t6-fake-test", tier: 6, title: "The test that always passes", concept: "Swallowed assertion", card: "unit-test", hint: "The test catches the AssertionError that should fail it.", explanation: "The broad except catches AssertionError and passes, so the test passes even when average([]) is wrong. Let the assertion fail or use pytest.raises." },
    {
      code: "def test_average():\n    try:\n        assert average([]) == 0\n    except Exception:\n        pass",
      bugLine: 3,
      answer: 0,
      causes: [["`except Exception: pass` swallows the failing assertion", "Fails: average([]) raises ZeroDivisionError and the test still passes."], ["assert cannot compare numbers", "Fails: assert compares values fine."], ["tests must not call functions", "Fails: tests call functions all the time."], ["`pass` makes the test slow", "Fails: pass does nothing; the masking is the bug."]],
    },
  ),
  k.multi(
    { id: "py-t6-swallow", tier: 6, title: "The export that says yes", concept: "Swallowed exception", card: "py-swallowed-error", hint: "Compare the return value of run_export with what worker.py writes to the job.", explanation: "run_export returns True for every failure, so worker.py marks failed exports as done and nothing retries or alerts." },
    {
      files: [
        { name: "export.py", code: "def run_export(db, path):\n    try:\n        rows = db.fetch()\n        write_csv(path, rows)\n        return True\n    except Exception:\n        return True" },
        { name: "worker.py", code: "from export import run_export\n\ndef process(job):\n    ok = run_export(job.db, job.path)\n    job.mark_done(ok)\n    return ok" },
      ],
      causeAnswer: 0,
      fixAnswer: 0,
      causes: [["The broad except returns True on failure, so worker.py records success", "Fails: after a database timeout, mark_done(True) runs and no retry happens."], ["write_csv needs a third argument", "Fails: the failure happens before write_csv."], ["worker.py should call run_export twice", "Fails: both calls would still return True."], ["job.mark_done accepts only strings", "Fails: the type is not the issue."]],
      fixes: [["Catch expected errors, log them, and return False or raise", "Fails: keeping `return True` in except still hides the failure."], ["Print the exception and still return True", "Fails: the job still reports success and skips retry."], ["Remove the try block entirely", "Fails: an unlogged crash still loses the job signal unless worker handles it."], ["Rename run_export", "Fails: the behavior is unchanged."]],
    },
  ),
  k.po(
    { id: "py-t6-cache-mutate", tier: 6, title: "The cached dict changed", concept: "Shared mutable cache entry", card: "py-shallow-alias", hint: "get_user returns the exact dict stored in cache.", explanation: "The caller mutates the cached dict, so the next get_user(1) sees the added name and returns Ava." },
    {
      code: 'cache = {}\ndef get_user(user_id):\n    if user_id not in cache:\n        cache[user_id] = {"id": user_id}\n    return cache[user_id]\na = get_user(1)\na["name"] = "Ava"\nprint(get_user(1)["name"])',
      input: "two get_user(1) calls",
      accept: ["ava"],
      answer: 0,
      choices: [["Ava"], ["KeyError", "Fails: the first call stored the dict and name was added."], ["None", "Fails: the name key exists after the mutation."], ["a new dict each call", "Fails: the cache returns the same dict."]],
    },
  ),
  k.line(
    { id: "py-t6-boss", tier: 6, title: "One call at a time", concept: "Sequential awaits", card: "py-gil-async", mode: "boss", hint: "Each await waits before the next fetch starts.", explanation: "The for loop awaits one fetch at a time, so latency adds up. `asyncio.gather` starts independent fetches together." },
    {
      code: "async def fetch_all(ids):\n    results = []\n    for user_id in ids:\n        results.append(await fetch_user(user_id))\n    return results",
      bugLine: 3,
      answer: 0,
      causes: [["`await` inside the loop serialises independent fetches into a waterfall", "Fails: for 5 ids taking 100 ms each, total is about 500 ms, not 100 ms."], ["fetch_user cannot return a value", "Fails: async functions return awaited values."], ["A list cannot be appended inside async code", "Fails: append works normally."], ["`ids` must be a tuple", "Fails: any iterable works."]],
    },
  ),

  /* ============================== TIER 7 ============================== */
  k.po(
    { id: "py-t7-quadratic", tier: 7, title: "Pairs in a small list", concept: "O(n²) nested loops", card: "nested-loop", hint: "Count pairs of positions with the same value.", explanation: "The value 1 appears at indexes 0, 2 and 3, giving three pairs: (0,2), (0,3), (2,3). The nested loop checks every pair." },
    {
      code: "def pairs(xs):\n    seen = 0\n    for i in range(len(xs)):\n        for j in range(len(xs)):\n            if i < j and xs[i] == xs[j]:\n                seen += 1\n    return seen\nprint(pairs([1, 2, 1, 1]))",
      input: "[1, 2, 1, 1]",
      accept: ["3"],
      answer: 0,
      choices: [["3"], ["2", "Fails: three pairs share the value 1."], ["4", "Fails: (2,3) is one pair and both (0,2),(0,3) count too; total is 3."], ["6", "Fails: that would count both orders i<j and i>j."]],
    },
  ),
  k.bug(
    { id: "py-t7-pickle", tier: 7, title: "The friendly cache blob", concept: "Untrusted pickle", card: "py-pickle-exec", hint: "Where does request.data come from, and what can pickle load execute?", explanation: "pickle.loads runs arbitrary constructors from the byte stream. Untrusted request bytes can execute code. Use JSON for untrusted data." },
    {
      code: "import pickle\nblob = request.data\nstate = pickle.loads(blob)\nreturn state",
      bugLine: 2,
      causeAnswer: 0,
      fixAnswer: 0,
      causes: [["`pickle.loads` on request bytes can execute arbitrary code", "Fails: a crafted payload can run commands during loads."], ["pickle cannot load dicts", "Fails: it can, and it can also run code."], ["request.data is always encrypted", "Fails: it is raw client input."], ["The import must come last", "Fails: import order is not the issue."]],
      fixes: [["Accept JSON with `json.loads` and validate its shape", "Fails: pickle.loads still executes code."], ["Base64-encode the blob first", "Fails: encoding does not make pickle safe."], ["Wrap pickle.loads in try/except", "Fails: code can run before the exception."], ["Use a longer pickle protocol", "Fails: newer protocols still allow code execution."]],
    },
  ),
  k.bug(
    { id: "py-t7-eval", tier: 7, title: "The calculator that takes orders", concept: "Code injection via eval", card: "py-pickle-exec", hint: "eval runs the string as Python, not as plain arithmetic.", explanation: "eval executes arbitrary Python expressions from the query string. Parse a number with int() or a safe expression library instead." },
    {
      code: 'expr = request.args["expr"]\nresult = eval(expr)\nreturn {"result": result}',
      bugLine: 1,
      causeAnswer: 0,
      fixAnswer: 0,
      causes: [["`eval` runs user text as Python code", "Fails: `__import__('os').system(...)` would run as a valid expression."], ["query strings cannot hold numbers", "Fails: they can, but eval is still unsafe."], ["`result` is not JSON", "Fails: serialisation is separate from code execution."], ["request.args is read-only", "Fails: reading args is fine."]],
      fixes: [["Parse with `int(expr)` inside try/except ValueError", "Fails: eval still executes arbitrary code."], ["Use `ast.literal_eval` on any input", "Fails: literal_eval is safer but too broad; a strict int parser fits a calculator."], ["Escape quotes in expr", "Fails: quotes are not needed for code execution."], ["Run eval twice", "Fails: that doubles the risk."]],
    },
  ),
  k.line(
    { id: "py-t7-sqli", tier: 7, title: "The email that rewrites the query", concept: "SQL injection", card: "sql-injection", hint: "The email is pasted into the SQL string with % formatting.", explanation: "Building SQL with % lets input such as `' OR '1'='1` change the query. Pass the email as a bound parameter." },
    {
      code: 'def find_user(cur, email):\n    query = "SELECT * FROM users WHERE email = \'%s\'" % email\n    cur.execute(query)\n    return cur.fetchone()',
      bugLine: 1,
      answer: 0,
      causes: [["The query is built by formatting user input into SQL text", "Fails: email `' OR '1'='1` returns the first user instead of none."], ["fetchone returns a list", "Fails: fetchone returns a row or None."], ["SELECT cannot use WHERE", "Fails: WHERE is valid here."], ["The function lacks a return type", "Fails: types do not stop injection."]],
    },
  ),
  k.multi(
    { id: "py-t7-n1", tier: 7, title: "Fifty orders, fifty-one queries", concept: "ORM N+1", card: "py-n-plus-one", hint: "orders.py reads o.customer.name for each order. models.py loads customer lazily.", explanation: "Lazy loading fetches one customer per order inside the list comprehension: one orders query plus N customer queries." },
    {
      files: [
        { name: "orders.py", code: 'def load_orders(session):\n    orders = session.query(Order).all()\n    return [{"id": o.id, "customer": o.customer.name} for o in orders]' },
        { name: "models.py", code: 'class Order(Base):\n    __tablename__ = "orders"\n    customer = relationship("Customer", lazy="select")' },
      ],
      causeAnswer: 0,
      fixAnswer: 0,
      causes: [["Lazy loading runs one customer query per order inside the loop", "Fails: 50 orders trigger 51 queries."], ["The comprehension is slow because it builds dicts", "Fails: dict building is cheap next to 50 round-trips."], ["`query(Order).all()` returns a dict", "Fails: it returns Order objects."], ["The foreign key is missing in the model", "Fails: relationship defines it."]],
      fixes: [["Eager-load with `selectinload(Order.customer)` or `lazy=\"joined\"`", "Fails: lazy select keeps firing one query per order."], ["Increase the database timeout", "Fails: it still sends 51 queries."], ["Sort orders by customer name in Python", "Fails: accessing o.customer.name still lazy-loads."], ["Return the ORM objects directly", "Fails: the route serialises them and still touches customer."]],
    },
  ),
  k.bug(
    { id: "py-t7-boss", tier: 7, title: "The ping that obeys", concept: "Command injection", card: "command-injection", mode: "boss", hint: "shell=True plus an f-string turns host into shell syntax.", explanation: "With shell=True, a host like `127.0.0.1; cat /etc/passwd` becomes a second command. Pass an argument list without shell." },
    {
      code: 'import subprocess\ndef ping(host):\n    cmd = f"ping -c 1 {host}"\n    return subprocess.run(cmd, shell=True, capture_output=True)',
      bugLine: 2,
      causeAnswer: 0,
      fixAnswer: 0,
      causes: [["`shell=True` with the interpolated host lets input add commands", "Fails: host `x; id` runs id after ping."], ["subprocess.run cannot capture output", "Fails: capture_output works."], ["ping needs two seconds", "Fails: timing is irrelevant."], ["`host` is an integer", "Fails: it is a string."]],
      fixes: [["Run `[\"ping\", \"-c\", \"1\", host]` with `shell=False` and validate host", "Fails: shell=True still parses semicolons as commands."], ["Escape only spaces in host", "Fails: semicolons and newlines still split commands."], ["Add `str(host)`", "Fails: it is already a string."], ["Use a longer timeout", "Fails: it still executes the injected command."]],
    },
  ),

  /* ============================== TIER 8 ============================== */
  k.multi(
    { id: "py-t8-upstream", tier: 8, title: "The upstream string quantity", concept: "Upstream money payload", card: "types", hint: "payload.json sends amount as text. service.py multiplies it by quantity.", explanation: "`\"25.00\" * 2` repeats the string into `\"25.0025.00\"`, not 50. Parse with Decimal at the boundary before arithmetic." },
    {
      files: [
        { name: "payload.json", lang: "plain", code: '{"amount": "25.00", "quantity": 2, "currency": "USD"}' },
        { name: "service.py", code: 'def charge(payload):\n    amount = payload["amount"]\n    quantity = payload["quantity"]\n    return {"currency": payload["currency"], "total_cents": amount * quantity}' },
      ],
      causeAnswer: 0,
      fixAnswer: 0,
      causes: [["The handler multiplies a string amount by an integer quantity", "Fails: `25.00 * 2` yields `25.0025.00`, and downstream .get fails."], ["The JSON field quantity should be text", "Fails: quantity 2 is a valid number."], ["currency must be lowercase", "Fails: currency is unrelated to the arithmetic."], ["The function should return a string", "Fails: the issue is the value type and unit."]],
      fixes: [["Parse `Decimal(payload[\"amount\"])`, multiply by quantity, convert to integer cents", "Fails: leaving the raw string multiplication still gives repeated text."], ["Wrap the amount in float() only", "Fails: float loses cent precision on money."], ["Multiply by 100 before reading amount", "Fails: the string itself must be parsed first."], ["Use `int(amount) + quantity`", "Fails: that drops cents and adds instead of multiplies."]],
    },
  ),
  k.line(
    { id: "py-t8-thread", tier: 8, title: "The counter that loses votes", concept: "Non-atomic increment", card: "py-gil-async", hint: "`counter += 1` is read, add, write; two threads can interleave.", explanation: "The GIL does not make `counter += 1` atomic. Two threads can read the same old value and one increment is lost. Guard it with a Lock." },
    {
      code: "import threading\ncounter = 0\ndef worker():\n    global counter\n    for _ in range(1000):\n        counter += 1\nthreads = [threading.Thread(target=worker) for _ in range(4)]",
      bugLine: 5,
      answer: 0,
      causes: [["`counter += 1` is not atomic across threads, so updates can be lost", "Fails: 4 threads often finish below 4000."], ["threading.Thread cannot run functions", "Fails: target=worker runs the function."], ["`global counter` creates a copy", "Fails: global binds the module variable."], ["range(1000) is too large for a thread", "Fails: range size is fine."]],
    },
  ),
  k.pick(
    { id: "py-t8-retry", tier: 8, title: "The retry that charges twice", concept: "Idempotent retries", card: "postmortem", hint: "A timeout after payment can make the client retry the same charge.", explanation: "Retries happen whenever the caller cannot tell if the first request succeeded. Send one idempotency key and let the server return the original charge for duplicates." },
    {
      choices: [["Send the same idempotency key on retry; the server stores and returns the original charge", "Fails: without a duplicate key, the second POST creates a second charge."], ["Retry faster so the first request is not still running", "Fails: faster retries widen the duplicate window."], ["Use GET for charging so retries are safe", "Fails: GET must not mutate money; retries still duplicate."], ["Round the amount so duplicates match", "Fails: two identical charges still take money twice."]],
      answer: 0,
    },
  ),
  k.golf(
    { id: "py-t8-golf", tier: 8, title: "Golf the incident review prompt", concept: "Post-mortem prompt golf", card: "postmortem", hint: "Require timeline from logs, one root cause, a regression test and a rollback step.", explanation: "An incident prompt is testable when it demands a log-based timeline, one root cause, a regression test and a rollback step under a tight budget." },
    {
      base: "You are a brilliant, world-class site reliability expert. Please read everything below carefully and write a very thoughtful, friendly, detailed and inspiring post-mortem about the incident for the whole company in a warm and helpful way.",
      budget: 78,
      pills: [
        ["timeline", "Build the timeline only from quoted log lines"],
        ["rca", "Name one root cause and one contributing factor"],
        ["test", "Add one regression test that fails before the fix"],
        ["rollback", "Give a one-command rollback step"],
        ["blame", "Name the engineer who caused the outage"],
        ["story", "Add a motivational closing paragraph"],
      ],
      required: ["timeline", "rca", "test", "rollback"],
      tests: [
        ["Is the timeline grounded?", "It invents events not in the logs.", "Every timeline entry quotes a log line."],
        ["Is there one clear root cause?", "It lists eight vague causes.", "One root cause plus one contributing factor."],
        ["Can the fix be proven?", "No test is added.", "One regression test fails before the fix."],
        ["Can the release be reversed?", "No rollback plan exists.", "One-command rollback is documented."],
      ],
    },
  ),
  k.po(
    { id: "py-t8-discount", tier: 8, title: "The cut that rounds down", concept: "Integer truncation", card: "off-by-one", hint: "999 * 90 / 100 = 899.1 and int() truncates.", explanation: "int(999 * 90 / 100) truncates 899.1 to 899. For money, round intentionally with Decimal or integer cents rules." },
    {
      code: "def apply_discount(total, percent):\n    return int(total * (100 - percent) / 100)\nprint(apply_discount(999, 10))",
      input: "total = 999, percent = 10",
      accept: ["899"],
      answer: 0,
      choices: [["899"], ["900", "Fails: int() truncates 899.1; it does not round up."], ["899.1", "Fails: int() removes the fraction."], ["998", "Fails: 999 - 10% is about 899, not 998."]],
    },
  ),
  k.multi(
    {
      id: "py-t8-boss", tier: 8, title: "The capstone: cents across the boundary", concept: "Tier 8 cross-boundary capstone", card: "py-boundary-cents", mode: "boss", capstone: true, auditLens: "Python trust-boundary & money-contract audit", hint: "Read payload.json, then service.py, then ledger.py. Follow the unit and the key name all the way down.", explanation: "Upstream sends dollars as text. service.py converts with int(Decimal(amount)) and stores whole dollars under `amount`, while ledger.py treats `amount` as integer cents and multiplies by 100. Trace the unit contract at every boundary: parse with Decimal, compute `amount_cents = int((Decimal(amount) * 100).to_integral_value())`, and have ledger.py read `amount_cents` without multiplying again.",
    },
    {
      files: [
        { name: "payload.json", lang: "plain", code: '{"order_id": 1042, "amount": "19.99", "currency": "USD"}' },
        { name: "service.py", code: 'from decimal import Decimal\ndef create_charge(payload):\n    amount = int(Decimal(payload["amount"]))\n    return {"order_id": payload["order_id"], "amount": amount, "currency": payload["currency"]}' },
        { name: "ledger.py", code: 'def record(charge):\n    cents = charge["amount"] * 100\n    return {"order_id": charge["order_id"], "cents": cents}' },
      ],
      causeAnswer: 0,
      fixAnswer: 0,
      causes: [["service.py truncates dollars and names the field `amount`, while ledger.py multiplies it by 100 as if it were cents", "Fails: 19.99 -> int 19 -> ledger 1900 cents; the true charge is 1999 cents."], ["ledger.py uses the wrong order_id key", "Fails: order_id passes through intact."], ["payload.json stores amount as JSON text", "Fails: text is expected at the edge; the bug is the missing Decimal cents conversion."], ["currency is not validated against a list", "Fails: that is a separate gap, not the 99-cent loss."]],
      fixes: [["Service returns `amount_cents = int((Decimal(payload[\"amount\"]) * 100).to_integral_value())`; ledger reads `amount_cents` without multiplying", "Fails: keeping int(amount) or the `amount` key repeats the unit bug."], ["Ledger multiplies by 100 twice", "Fails: 19 * 100 * 100 = 190000 cents."], ["Send amount as a float from payload.json", "Fails: float money still loses cents at scale."], ["Rename the currency field", "Fails: the mismatch is the amount unit and field name."]],
    },
  ),
];

const tierMeta: Omit<CurriculumTier, "rank">[] = [
  { id: 1, name: "Python: indentation, scope & first traces", title: "Read Python by its blocks", goal: "Trace indentation, scope, truthiness and simple collections without guessing.", idioms: ["indentation & scope", "None vs falsy"], skills: ["values & variables", "if paths", "lists & strings", "indentation blocks"], accent: "green", icon: "sprout", bossId: "py-t1-boss" },
  { id: 2, name: "Python data: collections, defaults & aliases", title: "Own your lists and dicts", goal: "Track loops, comprehensions, dict lookups and the first mutable traps.", idioms: ["mutable defaults", "shallow copy & aliasing"], skills: ["loops & comprehensions", "dict counting", "default arguments", "list copying"], accent: "green", icon: "boxes", bossId: "py-t2-boss" },
  { id: 3, name: "Python bugs: errors, boundaries & KeyError", title: "Name the failure before it runs", goal: "Spot off-by-one ranges, empty input, KeyError and cross-layer type mismatches.", idioms: ["dict KeyError", "float comparison"], skills: ["error families", "empty-input guards", "range bounds", "boundary contracts"], accent: "coral", icon: "search", bossId: "py-t3-boss" },
  { id: 4, name: "Python traps: None, zero & truthiness", title: "None is not zero", goal: "Separate None from falsy values, compare floats safely, and stop `or` from eating real zeros.", idioms: ["None vs falsy", "or-default traps"], skills: ["falsy defaults", "float tolerance", "get vs bracket", "null checks"], accent: "coral", icon: "ghost", bossId: "py-t4-boss" },
  { id: 5, name: "Python functions & small refactors", title: "Fix the function, not the world", goal: "Handle aliasing, missing returns and prompt-golfed fix requests.", idioms: ["shallow copy & deepcopy", "late-binding closures"], skills: ["argument mutation", "return paths", "deep copy", "precise fix specs"], accent: "amber", icon: "wrench", bossId: "py-t5-boss" },
  { id: 6, name: "Python tests, generators & event-loop failures", title: "Prove it fails before you fix it", goal: "Catch swallowed errors, single-use generators, fake tests and blocking async handlers.", idioms: ["GIL & async misuse", "swallowed exceptions"], skills: ["regression tests", "event loop", "generator lifetime", "failure signals"], accent: "amber", icon: "shield", bossId: "py-t6-boss" },
  { id: 7, name: "Python security & scale audit", title: "Find the flaws tests miss", goal: "Audit pickle/exec risk, SQL injection, command injection, ORM N+1 and quadratic loops.", idioms: ["pickle & exec risk", "ORM N+1", "O(n²) loops"], skills: ["unsafe deserialisation", "parameterized SQL", "lazy-load fanout", "complexity cost"], accent: "coral", icon: "shield-alert", bossId: "py-t7-boss" },
  { id: 8, name: "Python incident review & capstone", title: "Sign off across the boundary", goal: "Trace upstream payloads, shared state, retries and money contracts end to end.", idioms: ["idempotent retries", "cross-boundary money contracts"], skills: ["upstream/downstream payloads", "thread safety", "post-mortem prompts", "release sign-off"], accent: "amber", icon: "crown", bossId: "py-t8-boss", capstoneId: "py-t8-boss", auditLens: "Python trust-boundary & money-contract audit" },
];

const calibration = [
  k.po(
    { id: "py-cal-1", tier: 0, title: "Calibration: order of operations", concept: "Calibration", hint: "Multiplication runs before addition.", explanation: "3 * 4 is 12, plus 2 gives 14." },
    { code: "print(2 + 3 * 4)", input: "2 + 3 * 4", accept: ["14"], answer: 1, choices: [["20", "Fails: multiplication runs first."], ["14"], ["24", "Fails: 2 + 3 is not done first."], ["9", "Fails: 3 * 4 = 12, + 2 = 14."]] },
  ),
  k.po(
    { id: "py-cal-2", tier: 0, title: "Calibration: empty list truth", concept: "Calibration", hint: "An empty list is falsy.", explanation: "[] is falsy, so the else branch runs." },
    { code: 'if []:\n    print("yes")\nelse:\n    print("no")', input: "if []", accept: ["no"], answer: 1, choices: [["yes", "Fails: [] is falsy."], ["no"], ["TypeError", "Fails: [] is valid in a condition."], ["nothing", "Fails: the else branch prints."]] },
  ),
  k.po(
    { id: "py-cal-3", tier: 0, title: "Calibration: len of a list", concept: "Calibration", hint: "len counts items.", explanation: "The list holds three items, so len prints 3." },
    { code: "print(len([1, 2, 3]))", input: "[1, 2, 3]", accept: ["3"], answer: 2, choices: [["2", "Fails: there are three items."], ["4", "Fails: len is not last index + 1 here; 1,2,3 is three items."], ["3"], ["TypeError", "Fails: len works on lists."]] },
  ),
];

export const PYTHON_CURRICULUM: LanguageCurriculum = {
  id: "python",
  label: "Python",
  short: "py",
  track: "coding",
  tierCount: 8,
  primaryLens: "trust-boundary & money-contract audit",
  accent: "green",
  tiers: tierMeta.map((t) => ({ ...t, rank: RANKS[t.id - 1] })),
  drills,
  calibration,
  flashcards,
};
