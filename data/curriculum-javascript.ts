import type { CurriculumTier, LanguageCurriculum } from "@/lib/types";
import { card, languageKit, RANKS } from "./curriculum-builder";

const k = languageKit("javascript");

const flashcards = [
  card(
    "js-shallow-spread", "javascript", 5, "Shallow Spread", "copy",
    "`{ ...obj }` clones every nested value too",
    "Only the top level is new; nested objects and arrays are shared",
    "Spread and `Object.assign` copy one level. Nested arrays or objects stay aliased unless you clone them too.",
    "You copied the nested tags array separately before pushing to it.",
    "A new folder holding the same paper documents as the old folder.",
  ),
  card(
    "js-equality-type", "javascript", 6, "NaN & Number Parsing", "hash",
    "`Number(\"12px\")` returns 12 and NaN equals NaN",
    "Number rejects trailing text with NaN, and NaN is never equal to itself",
    "`Number()` is strict about the whole string, `parseInt` stops at the first bad character, and `NaN !== NaN`.",
    "You checked `Number.isNaN(total)` after parsing the input.",
    "A calculator that refuses the whole sum when one button is not a digit.",
  ),
  card(
    "js-boundary-contract", "javascript", 8, "Payload Contract", "blueprint",
    "Two services sharing a field name always agree on type and casing",
    "JSON has no schema; client camelCase and server snake_case drift silently",
    "Validate and map payload fields at every boundary. A missing or renamed field becomes undefined, not an error.",
    "You added a schema parser that mapped orderId to order_id and rejected bad amounts.",
    "Two forms asking for the same detail under different labels and assuming the answers will line up.",
  ),
];

const drills = [
  /* ============================== TIER 1 ============================== */
  k.po(
    { id: "js-t1-loose-eq", tier: 1, title: "Empty text equals zero", concept: "== vs ===", card: "js-strict-equality", hint: "Loose equality converts both sides to numbers first.", explanation: "`\"\" == 0` is true because empty text converts to 0. `===` compares value and type, so it is false." },
    {
      code: 'console.log("" == 0, "" === 0)',
      input: '"" and 0',
      accept: ["true false"],
      answer: 1,
      choices: [["false false", "Fails: loose == coerces empty text to 0."], ["true false"], ["true true", "Fails: === does not coerce, so string never equals number."], ["TypeError", "Fails: both comparisons are valid."]],
    },
  ),
  k.line(
    { id: "js-t1-eq-bug", tier: 1, title: "The adult who was blank", concept: "Loose equality bug", card: "js-strict-equality", hint: "An empty string passes `age == 0`.", explanation: "`age == 0` treats \"\" as 0, so an empty form field returns true for adult. Use `===` and validate the number first." },
    {
      code: 'function isAdult(age) {\n  if (age == "") return true;\n  return age >= 18;\n}\nconsole.log(isAdult(""));',
      bugLine: 1,
      answer: 0,
      causes: [["`age == \"\"` coerces values, so other blank or numeric inputs slip through the check", "Fails: the special branch is wrong and loose equality hides type errors."], ["`>=` cannot compare numbers", "Fails: >= works on numbers."], ["The function returns a string", "Fails: both returns are booleans."], ["console.log cannot call functions", "Fails: calling is valid."]],
    },
  ),
  k.po(
    { id: "js-t1-plus", tier: 1, title: "Text plus number", concept: "Implicit coercion", card: "types", hint: "With a string on the left, + joins as text.", explanation: "`\"2\" + 3` converts 3 to text and joins them, giving 23." },
    {
      code: 'const total = "2" + 3;\nconsole.log(total);',
      input: '"2" + 3',
      accept: ["23"],
      answer: 1,
      choices: [["5", "Fails: + sees a string and joins instead of adding."], ["23"], ["NaN", "Fails: + on a string is defined concatenation."], ["TypeError", "Fails: JavaScript allows mixed +."]],
    },
  ),
  k.pick(
    { id: "js-t1-typeof", tier: 1, title: "What type is null?", concept: "typeof quirks", card: "js-nullish", hint: "It is a famous old bug in the language.", explanation: "`typeof null` returns \"object\" for historical reasons, even though null is its own primitive value." },
    {
      code: 'console.log(typeof null);',
      answer: 1,
      choices: [["\"null\"", "Fails: typeof has no null result."], ["\"object\"", "Fails: null is a primitive, not an object, but typeof says object."], ["\"undefined\"", "Fails: typeof undefined is undefined, not null."], ["\"number\"", "Fails: that is NaN."]],
    },
  ),
  k.po(
    { id: "js-t1-var-hoist", tier: 1, title: "Printed before the box", concept: "Hoisting with var", card: "variable", hint: "var declarations move up but their value does not.", explanation: "The `var x` box exists before the line, so reading it prints undefined. The assignment to 5 happens after the print." },
    {
      code: "console.log(x);\nvar x = 5;",
      input: "console.log(x); var x = 5;",
      accept: ["undefined"],
      answer: 0,
      choices: [["undefined"], ["5", "Fails: the assignment happens after the print."], ["ReferenceError", "Fails: var is hoisted, so the name exists."], ["null", "Fails: an uninitialised var is undefined, not null."]],
    },
  ),
  k.line(
    { id: "js-t1-boss", tier: 1, title: "The form that trusted ==", concept: "Coercion in a guard", card: "js-strict-equality", mode: "boss", hint: "What does Number('') become when compared loosely?", explanation: "`amount == 0` is true for null, false, \"\" and \"0\". The guard rejects real non-zero strings but lets blanks through. Use `=== 0` on a parsed number." },
    {
      code: 'function checkAmount(amount) {\n  if (amount == 0) return "reject";\n  return "ok";\n}\nconsole.log(checkAmount(""));',
      bugLine: 1,
      answer: 0,
      causes: [["`amount == 0` coerces blank strings and booleans to 0, so the guard misfires", "Fails: checkAmount(\"\") returns reject, not ok."], ["`===` should be replaced by `=`", "Fails: assignment changes nothing and breaks the condition."], ["The string return type is invalid", "Fails: returning strings is valid."], ["console.log needs a semicolon", "Fails: semicolons are optional here."]],
    },
  ),

  /* ============================== TIER 2 ============================== */
  k.po(
    { id: "js-t2-nullish", tier: 2, title: "Zero is a real quantity", concept: "|| vs ??", card: "js-nullish", hint: "`||` falls back on every falsy value; `??` only on null or undefined.", explanation: "`0 || 10` gives 10, but `0 ?? 10` keeps 0. Use `??` when zero or empty text is valid." },
    {
      code: "const qty = 0;\nconsole.log(qty || 10, qty ?? 10);",
      input: "qty = 0",
      accept: ["10 0"],
      answer: 0,
      choices: [["10 0"], ["0 10", "Fails: || replaces 0 with 10."], ["10 10", "Fails: ?? keeps 0 because 0 is not nullish."], ["0 0", "Fails: || treats 0 as falsy."]],
    },
  ),
  k.bug(
    { id: "js-t2-prototype", tier: 2, title: "Every array gets a new trick", concept: "Prototype mutation", card: "js-prototype-mutation", hint: "Where does Array.prototype live: one array or every array?", explanation: "Adding `last` to Array.prototype changes every array in the runtime and can collide with libraries. Use a plain helper." },
    {
      code: "Array.prototype.last = function () {\n  return this[this.length - 1];\n};\nconst rows = [{ id: 1 }];\nconsole.log(rows.last());",
      bugLine: 0,
      causeAnswer: 0,
      fixAnswer: 0,
      causes: [["Adding to `Array.prototype` mutates every array in the whole realm", "Fails: any library iterating array keys now sees last."], ["`this.length - 1` is always invalid", "Fails: for a non-empty array it is the last index."], ["`rows` is not an array", "Fails: rows is an array."], ["Arrow functions cannot be methods", "Fails: this is a normal function expression."]],
      fixes: [["Write `const last = (arr) => arr[arr.length - 1]`", "Fails: keeping the prototype assignment still leaks globally."], ["Assign to `rows.last` only", "Fails: the global prototype line above is still the problem."], ["Freeze `rows` instead", "Fails: that does not undo the prototype change."], ["Use `Object.keys` in the method", "Fails: the global pollution remains."]],
    },
  ),
  k.line(
    { id: "js-t2-var-loop", tier: 2, title: "Three timers, one number", concept: "Closure over var", card: "js-closure-stale", hint: "var creates one shared binding for the whole loop.", explanation: "All three callbacks close over the same `i`, which is 3 after the loop. Use `let` so each lap gets its own binding." },
    {
      code: "for (var i = 0; i < 3; i++) {\n  setTimeout(() => console.log(i), 0);\n}",
      bugLine: 0,
      answer: 0,
      causes: [["`var i` is one shared function-scoped binding, so every callback sees 3", "Fails: the output is 3, 3, 3 instead of 0, 1, 2."], ["setTimeout runs immediately", "Fails: it queues the callback for later."], ["Arrow functions cannot read i", "Fails: they capture i by reference."], ["console.log only prints once", "Fails: it is called three times."]],
    },
  ),
  k.multi(
    { id: "js-t2-missing-await", tier: 2, title: "The promise that had no name", concept: "Missing await across files", card: "api", hint: "profile.js reads user.name from what loadUser returns before it resolves.", explanation: "`loadUser(7)` returns a Promise. Reading `.name` on a Promise gives undefined. Await the call inside an async function." },
    {
      files: [
        { name: "api.js", code: 'export async function loadUser(id) {\n  const res = await fetch("/api/users/" + id);\n  return res.json();\n}' },
        { name: "profile.js", code: 'import { loadUser } from "./api.js";\n\nconst user = loadUser(7);\nconsole.log(user.name);' },
      ],
      causeAnswer: 0,
      fixAnswer: 0,
      causes: [["`loadUser` is async, so `user` is a Promise and not the user object", "Fails: `user.name` prints undefined because a Promise has no name."], ["fetch cannot call a local URL", "Fails: the URL is fine."], ["res.json is synchronous", "Fails: json() returns another Promise."], ["profile.js has no export", "Fails: being a module entry is fine."]],
      fixes: [["Make the caller async and `const user = await loadUser(7)`", "Fails: reading .name on the Promise still gives undefined."], ["Add `.json()` again in profile.js", "Fails: the first json() already parsed the body."], ["Use `loadUser(7).name`", "Fails: still reading a property on a Promise."], ["Remove async from api.js", "Fails: fetch still returns a Promise."]],
    },
  ),
  k.po(
    { id: "js-t2-map-filter", tier: 2, title: "Double, then keep big", concept: "Array methods", card: "array", hint: "map doubles every item first, then filter keeps values > 2.", explanation: "map gives [2, 4, 6]; filter keeps 4 and 6, so the result is [4, 6]." },
    {
      code: "const out = [1, 2, 3].map((n) => n * 2).filter((n) => n > 2);\nconsole.log(out);",
      input: "[1, 2, 3]",
      accept: ["[4, 6]"],
      answer: 1,
      choices: [["[2, 4, 6]", "Fails: the filter removes 2."], ["[4, 6]"], ["[3]", "Fails: map runs before filter."], ["[2, 4]", "Fails: 6 is > 2 and must stay."]],
    },
  ),
  k.po(
    { id: "js-t2-boss", tier: 2, title: "Zero stays zero", concept: "Nullish boss", card: "js-nullish", mode: "boss", hint: "Check both operators with a real 0.", explanation: "`0 ?? 5` keeps 0 because 0 is not nullish; `0 || 5` returns 5 because 0 is falsy. The print shows 0 5." },
    {
      code: "const n = 0;\nconsole.log(n ?? 5, n || 5);",
      input: "n = 0",
      accept: ["0 5"],
      answer: 1,
      choices: [["5 0", "Fails: ?? keeps 0; || replaces it."], ["0 5"], ["5 5", "Fails: ?? does not treat 0 as nullish."], ["0 0", "Fails: || does treat 0 as falsy."]],
    },
  ),

  /* ============================== TIER 3 ============================== */
  k.line(
    { id: "js-t3-loop", tier: 3, title: "One step past the end", concept: "Off-by-one loop", card: "off-by-one", hint: "Two items sit at indexes 0 and 1. What is index 2?", explanation: "`i <= cart.length` allows i = 2, so the last log prints undefined. Use `i < cart.length`." },
    {
      code: 'const cart = ["apple", "pear"];\nfor (let i = 0; i <= cart.length; i++) {\n  console.log(cart[i]);\n}',
      bugLine: 1,
      answer: 0,
      causes: [["`<=` lets i reach length, which is one past the last index", "Fails: the third log prints undefined."], ["Arrays cannot hold text", "Fails: arrays hold strings fine."], ["`let` cannot be used in a for loop", "Fails: let is standard there."], ["console.log needs two arguments", "Fails: one argument is fine."]],
    },
  ),
  k.line(
    { id: "js-t3-undefined", tier: 3, title: "Two levels deep", concept: "Undefined property access", card: "js-nullish", hint: "Does user have a profile object?", explanation: "`user.profile` is undefined, so reading `.city` throws TypeError. Use optional chaining `user.profile?.city` or validate." },
    {
      code: 'const user = { name: "Ava" };\nconsole.log(user.profile.city);',
      bugLine: 1,
      answer: 0,
      causes: [["`user.profile` is undefined, so reading `.city` throws TypeError", "Fails: only name exists on the object."], ["const objects cannot be read", "Fails: const only stops reassignment."], ["city is a reserved word", "Fails: city is a normal property."], ["console.log cannot print nested values", "Fails: nested access works when objects exist."]],
    },
  ),
  k.po(
    { id: "js-t3-event-order", tier: 3, title: "A D C B", concept: "Microtasks vs timers", card: "js-event-loop", hint: "Promise callbacks run before setTimeout callbacks.", explanation: "Sync logs A and D run first. The resolved promise microtask logs C before the timer macrotask logs B, giving A D C B." },
    {
      code: 'console.log("A");\nsetTimeout(() => console.log("B"), 0);\nPromise.resolve().then(() => console.log("C"));\nconsole.log("D");',
      input: "sync + timer 0 + resolved promise",
      accept: ["a d c b", "a,d,c,b", "a d c b"],
      answer: 2,
      choices: [["A B C D", "Fails: timers do not run before synchronous logs."], ["A D B C", "Fails: microtasks run before timers, so C precedes B."], ["A D C B"], ["A C D B", "Fails: D is synchronous and runs before the microtask."]],
    },
  ),
  k.multi(
    { id: "js-t3-id-type", tier: 3, title: "The id that changed type", concept: "String vs number id", card: "js-strict-equality", hint: "payload.json has a number id. Express route params are strings.", explanation: "`req.params.id` is \"42\" and `payload.id` is 42. `===` says false. Parse one side to the same type at the boundary." },
    {
      files: [
        { name: "payload.json", lang: "plain", code: '{"id": 42, "status": "paid"}' },
        { name: "route.js", code: 'export function matches(req, payload) {\n  return req.params.id === payload.id;\n}' },
      ],
      causeAnswer: 0,
      fixAnswer: 0,
      causes: [["Route params are strings while JSON id is a number, so `===` is false", "Fails: \"42\" === 42 is false and the lookup misses."], ["JSON cannot store numbers", "Fails: 42 is a valid JSON number."], ["`===` compares object identity", "Fails: for primitives it compares value and type."], ["req.params is always undefined", "Fails: Express fills params."]],
      fixes: [["Parse both as numbers once: `Number(req.params.id) === payload.id`", "Fails: comparing the string and number directly still fails."], ["Use `==` everywhere", "Fails: loose equality hides other type bugs."], ["Stringify only the payload", "Fails: that changes the contract for every consumer."], ["Rename the parameter to idString", "Fails: renaming does not change the type."]],
    },
  ),
  k.po(
    { id: "js-t3-closure", tier: 3, title: "Two clicks on a box", concept: "Closure mutation", card: "js-closure-stale", hint: "The arrow closes over count itself, not a snapshot.", explanation: "Both calls mutate the same `count` binding in the closure: 0 becomes 1, then 2." },
    {
      code: "let count = 0;\nconst inc = () => { count += 1; };\ninc();\ninc();\nconsole.log(count);",
      input: "two inc() calls",
      accept: ["2"],
      answer: 1,
      choices: [["0", "Fails: inc mutates the captured count."], ["2"], ["1", "Fails: two increments add 2."], ["NaN", "Fails: count starts at 0."]],
    },
  ),
  k.line(
    { id: "js-t3-boss", tier: 3, title: "The counter frozen at one", concept: "Stale closure with empty deps", card: "js-closure-stale", mode: "boss", hint: "The effect runs once and closes over count = 0 forever.", explanation: "With `[]` deps, the interval callback keeps the count from the first render. Use `setCount((c) => c + 1)` so it reads the latest value." },
    {
      code: "useEffect(() => {\n  const id = setInterval(() => setCount(count + 1), 1000);\n  return () => clearInterval(id);\n}, []);",
      bugLine: 1,
      answer: 0,
      causes: [["The interval callback closes over the first `count`, so it keeps setting 1", "Fails: the display goes 0 -> 1 and never reaches 2."], ["setInterval cannot call setCount", "Fails: calling a state setter in a timer is standard."], ["The cleanup clears the timer too early", "Fails: cleanup runs only on unmount."], ["`[]` prevents the effect from running", "Fails: [] runs it once after mount."]],
    },
  ),

  /* ============================== TIER 4 ============================== */
  k.po(
    { id: "js-t4-null-eq", tier: 4, title: "Null loosely equals nothing", concept: "null coercion", card: "js-nullish", hint: "Loose equality treats null and undefined as a pair.", explanation: "`null == undefined` is true; `null === undefined` is false because their types differ." },
    {
      code: "console.log(null == undefined, null === undefined);",
      input: "null and undefined",
      accept: ["true false"],
      answer: 1,
      choices: [["false false", "Fails: loose == treats null and undefined as equal."], ["true false"], ["true true", "Fails: === checks type and both types differ."], ["false true", "Fails: the two operators are reversed."]],
    },
  ),
  k.line(
    { id: "js-t4-or-zero", tier: 4, title: "Zero items becomes twenty", concept: "|| eats zero", card: "js-nullish", hint: "0 is falsy, so `limit || 20` chooses 20.", explanation: "A limit of 0 is valid but falsy. `|| 20` replaces it with 20. Use `?? 20` to fall back only on null or undefined." },
    {
      code: "const limit = 0;\nconst pageSize = limit || 20;\nconsole.log(pageSize);",
      bugLine: 1,
      answer: 0,
      causes: [["`||` treats the valid value 0 as missing and picks 20", "Fails: pageSize prints 20 when limit is 0."], ["const cannot hold 0", "Fails: const holds 0 fine."], ["console.log rounds zero", "Fails: it prints 0 if the value is 0."], ["`limit` is undefined", "Fails: limit is explicitly 0."]],
    },
  ),
  k.bug(
    { id: "js-t4-number-parse", tier: 4, title: "Twelve pixels times two", concept: "NaN from Number()", card: "js-equality-type", hint: "Number() parses the entire string or returns NaN.", explanation: "`Number(\"12px\")` is NaN because of trailing text. parseFloat would read 12, or better reject invalid input explicitly." },
    {
      code: 'const price = Number("12px");\nconst total = price * 2;\nconsole.log(total);',
      bugLine: 0,
      causeAnswer: 0,
      fixAnswer: 0,
      causes: [["`Number(\"12px\")` returns NaN because the whole string is not numeric", "Fails: NaN * 2 prints NaN."], ["Multiplication cannot use numbers", "Fails: price would be a number if parsing succeeded."], ["`console.log` hides NaN", "Fails: it prints NaN."], ["`const` blocks arithmetic", "Fails: const is not the issue."]],
      fixes: [["Validate or use `parseFloat`, then check `Number.isFinite`", "Fails: leaving `Number(\"12px\")` still yields NaN."], ["Wrap total in `Math.round`", "Fails: Math.round(NaN) is still NaN."], ["Add 0 to price", "Fails: NaN + 0 is NaN."], ["Change const to let", "Fails: the parse result is unchanged."]],
    },
  ),
  k.po(
    { id: "js-t4-typeof-three", tier: 4, title: "Three typeofs", concept: "typeof quirks", card: "js-equality-type", hint: "typeof null is object. NaN is a number.", explanation: "`typeof null` is \"object\", `typeof undefined` is \"undefined\", and NaN's type is \"number\"." },
    {
      code: "console.log(typeof null, typeof undefined, typeof NaN);",
      input: "typeof null, undefined, NaN",
      accept: ["object undefined number"],
      answer: 1,
      choices: [["null undefined number", "Fails: typeof null is object."], ["object undefined number"], ["object undefined NaN", "Fails: typeof NaN is number."], ["object null number", "Fails: typeof undefined is undefined."]],
    },
  ),
  k.multi(
    { id: "js-t4-zero-qty", tier: 4, title: "The free item that became one", concept: "|| default across files", card: "js-nullish", hint: "payload.json sets qty to 0. checkout.js uses `req.body.qty || 1`.", explanation: "0 is valid but falsy, so `|| 1` turns it into 1 and the free item is billed as one. Use `?? 1`." },
    {
      files: [
        { name: "payload.json", lang: "plain", code: '{"item": "mug", "qty": 0}' },
        { name: "checkout.js", code: 'export function buildLine(body) {\n  const qty = body.qty || 1;\n  return { item: body.item, qty };\n}' },
      ],
      causeAnswer: 0,
      fixAnswer: 0,
      causes: [["`body.qty || 1` replaces the valid quantity 0 with 1", "Fails: a qty 0 line is billed as qty 1."], ["JSON treats 0 as false", "Fails: JSON has a real number 0."], ["buildLine returns a string", "Fails: it returns an object."], ["item is missing from the body", "Fails: item is present as mug."]],
      fixes: [["Use `body.qty ?? 1` and validate the number", "Fails: `|| 1` still overwrites 0."], ["Use `parseInt(body.qty) + 1`", "Fails: that changes the quantity for every input."], ["Default qty to 0", "Fails: missing qty would then silently order zero."], ["Remove qty from the payload", "Fails: the order needs a quantity."]],
    },
  ),
  k.line(
    { id: "js-t4-boss", tier: 4, title: "Every object is an admin", concept: "Prototype pollution", card: "js-prototype-mutation", mode: "boss", hint: "Which object inherits from Object.prototype?", explanation: "Setting `Object.prototype.isAdmin` makes every ordinary object inherit isAdmin = true. Never write to Object.prototype; keep flags on the specific object." },
    {
      code: 'const base = { role: "viewer" };\nObject.prototype.isAdmin = true;\nconsole.log(base.isAdmin);',
      bugLine: 1,
      answer: 0,
      causes: [["`Object.prototype` is the shared parent of ordinary objects, so every object inherits isAdmin", "Fails: base.isAdmin prints true without ever being set on base."], ["`base` has no role", "Fails: role is set on line 1."], ["`console.log` cannot read inherited fields", "Fails: property lookup walks the prototype chain."], ["`true` must be quoted", "Fails: a boolean is valid."]],
    },
  ),

  /* ============================== TIER 5 ============================== */
  k.po(
    { id: "js-t5-spread", tier: 5, title: "The copied object shares its list", concept: "Shallow spread", card: "js-shallow-spread", hint: "Spread copies only the outer object.", explanation: "`{ ...a }` makes a new top-level object, but b.tags still points to a's array. push changes both, so a.tags.length is 2." },
    {
      code: 'const a = { tags: ["x"] };\nconst b = { ...a };\nb.tags.push("y");\nconsole.log(a.tags.length);',
      input: "a.tags = ['x']",
      accept: ["2"],
      answer: 1,
      choices: [["1", "Fails: the nested array is shared, so push changed a.tags too."], ["2"], ["0", "Fails: the original array had one item."], ["TypeError", "Fails: push is valid."]],
    },
  ),
  k.bug(
    { id: "js-t5-var-loop", tier: 5, title: "Three buttons log undefined", concept: "Closure capture fix", card: "js-closure-stale", hint: "Which keyword gives each loop lap its own i?", explanation: "`var i` is shared, so by the time timers run i is 3 and buttons[3] is undefined. `let i` creates a new binding per lap." },
    {
      code: "const buttons = [1, 2, 3];\nfor (var i = 0; i < buttons.length; i++) {\n  setTimeout(() => console.log(buttons[i]), 0);\n}",
      bugLine: 1,
      causeAnswer: 0,
      fixAnswer: 0,
      causes: [["`var i` is shared by all callbacks and ends at 3", "Fails: every timer reads buttons[3], which is undefined."], ["`buttons` is too short", "Fails: the loop runs three times correctly."], ["setTimeout runs inside the loop synchronously", "Fails: it queues callbacks."], ["Arrow functions cannot use i", "Fails: they close over it."]],
      fixes: [["Change `var i` to `let i`", "Fails: var keeps one binding and still ends at 3."], ["Change `<` to `<=`", "Fails: that adds one more undefined read."], ["Remove setTimeout", "Fails: that avoids the async case instead of fixing the closure."], ["Use `buttons[i + 1]`", "Fails: it still reads the final i."]],
    },
  ),
  k.line(
    { id: "js-t5-shared-config", tier: 5, title: "The config that changed everywhere", concept: "Shared object mutation", card: "js-shallow-spread", hint: "The helper edits the imported module object directly.", explanation: "`setRetries` mutates the shared imported config object, so every consumer sees the new value. Return a new object with spread instead." },
    {
      code: 'export const config = { retries: 3 };\nexport function setRetries(c, n) {\n  c.retries = n;\n  return c;\n}\nconst custom = setRetries(config, 9);',
      bugLine: 2,
      answer: 0,
      causes: [["`c.retries = n` mutates the shared config object for every consumer", "Fails: after the call, config.retries is 9 too."], ["export const cannot be changed", "Fails: const blocks reassignment, not property mutation."], ["retries must be a string", "Fails: retries is a number."], ["setRetries returns undefined", "Fails: it returns c."]],
    },
  ),
  k.multi(
    { id: "js-t5-field-name", tier: 5, title: "The body field that is not there", concept: "Field-name contract", card: "js-boundary-contract", hint: "client.js sends userId. route.js reads user_id.", explanation: "The client sends `userId` but the server reads `req.body.user_id`, so it gets undefined and loads the wrong row. Agree on one field name and validate the body." },
    {
      files: [
        { name: "client.js", code: 'await fetch("/api/orders", {\n  method: "POST",\n  body: JSON.stringify({ userId: 7, total: 1200 }),\n});' },
        { name: "route.js", code: "app.post(\"/api/orders\", (req, res) => {\n  const userId = req.body.user_id;\n  return db.orders.findByUser(userId);\n});" },
      ],
      causeAnswer: 0,
      fixAnswer: 0,
      causes: [["Client sends `userId` but route reads `user_id`, so it passes undefined", "Fails: findByUser(undefined) returns no rows or the wrong rows."], ["JSON cannot send numbers", "Fails: 7 and 1200 are valid JSON numbers."], ["POST routes must return HTML", "Fails: returning data is valid."], ["fetch needs three arguments", "Fails: two fields are enough."]],
      fixes: [["Use one field name and validate the body schema at the route", "Fails: leaving the two names different still yields undefined."], ["Rename both fields to data", "Fails: agreeing on a vague name works only if both change; schema validation is still needed."], ["Convert userId to a string on the server", "Fails: the field is missing, not the type."], ["Remove the body from the POST", "Fails: the order then has no user or total."]],
    },
  ),
  k.golf(
    { id: "js-t5-golf", tier: 5, title: "Golf the JS fix prompt", concept: "Precise JS fix prompt", card: "js-closure-stale", hint: "Keep the file, the public API, one failing test and no new packages.", explanation: "A useful fix prompt scopes the edit, protects the API, asks for a regression test and forbids new dependencies." },
    {
      base: "You are a brilliant world-class JavaScript ninja with ten years of experience, please look at this code and make it super clean, modern and elegant and fix all the bugs you can find in the async function for us.",
      budget: 74,
      pills: [
        ["file", "Touch only the async handler in routes/cart.js"],
        ["api", "Keep the exported handler name and response shape"],
        ["test", "Add one failing test for a rejected promise"],
        ["deps", "Do not add new dependencies"],
        ["rewrite", "Rewrite the app with a new framework"],
        ["polish", "Convert every file to TypeScript"],
      ],
      required: ["file", "api", "test", "deps"],
      tests: [
        ["Does it stay in one file?", "It edits payments and auth as well.", "Only routes/cart.js changes."],
        ["Does the API stay stable?", "The response shape becomes { data: ... }.", "Handler name and response shape are unchanged."],
        ["Is the rejection covered?", "No test for a rejected promise.", "One failing test covers the rejection."],
        ["Any new packages?", "It installs p-limit and zod.", "No new dependencies are used."],
      ],
    },
  ),
  k.line(
    { id: "js-t5-boss", tier: 5, title: "forEach says done too early", concept: "Async inside forEach", card: "js-event-loop", mode: "boss", hint: "forEach ignores promises returned by its callback.", explanation: "forEach does not await async callbacks. `saveAll` returns done before any save finishes. Use `for...of` with await or `await Promise.all(items.map(...))`." },
    {
      code: 'async function saveAll(items) {\n  items.forEach(async (item) => {\n    await save(item);\n  });\n  return "done";\n}',
      bugLine: 1,
      answer: 0,
      causes: [["`forEach` ignores the promise from an async callback, so the function returns before saves finish", "Fails: callers see done while saves are still running."], ["`save` must be synchronous", "Fails: save can return a Promise; the problem is forEach."], ["async functions cannot use forEach", "Fails: syntax is legal, semantics are wrong."], ["return must be inside the callback", "Fails: the outer function is the one returning early."]],
    },
  ),

  /* ============================== TIER 6 ============================== */
  k.pick(
    { id: "js-t6-rejection", tier: 6, title: "The error nobody caught", concept: "Unhandled rejection", card: "js-event-loop", hint: "A rejected promise with no handler does not throw where you expect.", explanation: "A rejected promise with no `.catch` or `await` in try/catch becomes an unhandled rejection. The error surfaces through runtime events, not a normal try/catch at the call site." },
    {
      choices: [["It becomes an unhandled rejection that is reported through runtime events and can crash Node, not caught by the caller", "Fails: a missing .catch lets the rejection go unhandled."], ["It is converted into a synchronous throw at the next line", "Fails: promises never rethrow synchronously."], ["The promise silently resolves to undefined", "Fails: rejections do not turn into resolved undefined values."], ["fetch retries the request automatically", "Fails: fetch never retries by itself."]],
      answer: 0,
    },
  ),
  k.line(
    { id: "js-t6-fake-test", tier: 6, title: "The test with an empty catch", concept: "Swallowed test failure", card: "unit-test", hint: "The catch block turns a failing assertion into a pass.", explanation: "The catch ignores the error, so the test passes even when the assertion fails. Remove the try/catch so the test runner sees the failure." },
    {
      code: 'test("total", async () => {\n  try {\n    await expect(total([])).resolves.toBe(0);\n  } catch (e) {\n    console.log("skip");\n  }\n});',
      bugLine: 3,
      answer: 0,
      causes: [["The catch swallows the failure, so the test always passes", "Fails: total([]) returns NaN but the test still reports green."], ["expect cannot check async values", "Fails: resolves supports promises."], ["test cannot be async", "Fails: async tests are standard."], ["console.log breaks the test", "Fails: logging does not fail it; the catch does."]],
    },
  ),
  k.line(
    { id: "js-t6-route-throw", tier: 6, title: "The request that hangs forever", concept: "Unhandled async route error", card: "js-event-loop", hint: "If loadUser rejects, who sends a response?", explanation: "An async Express handler that rejects without try/catch leaves the request open and produces an unhandled rejection. Catch the error and send a 500 (or use an async wrapper)." },
    {
      code: 'app.get("/user", async (req, res) => {\n  const user = await loadUser(req.query.id);\n  res.json({ name: user.name });\n});',
      bugLine: 1,
      answer: 0,
      causes: [["The awaited loadUser is outside try/catch, so a rejection skips res.json and is unhandled", "Fails: a failed lookup leaves the request hanging and logs an unhandled rejection."], ["req.query.id is always a number", "Fails: query values are strings and can be missing."], ["res.json cannot send objects", "Fails: it serialises objects."], ["GET routes cannot be async", "Fails: async handlers work with proper error handling."]],
    },
  ),
  k.multi(
    { id: "js-t6-field-mismatch", tier: 6, title: "The column with two names", concept: "DB/API name mismatch", card: "js-boundary-contract", hint: "db.js returns user_name. route.js reads row.userName.", explanation: "SQL returns `user_name`, but the route maps `row.userName`, which is undefined. Alias the column or map the row to the API shape explicitly." },
    {
      files: [
        { name: "db.js", code: 'export async function findUser(pool, id) {\n  const { rows } = await pool.query("SELECT id, user_name FROM users WHERE id = $1", [id]);\n  return rows[0];\n}' },
        { name: "route.js", code: 'export async function getUser(req, res) {\n  const row = await findUser(req.pool, req.params.id);\n  res.json({ id: row.id, name: row.userName });\n}' },
      ],
      causeAnswer: 0,
      fixAnswer: 0,
      causes: [["The SQL column is `user_name`, but the route reads `row.userName`, so name is undefined", "Fails: the JSON response has id but no name."], ["pool.query cannot use $1 parameters", "Fails: $1 is the correct placeholder for PostgreSQL."], ["rows[0] is always undefined", "Fails: it is the first row when one exists."], ["res.json needs a string", "Fails: it accepts objects."]],
      fixes: [["Alias the column `AS \"userName\"` or map `name: row.user_name` explicitly", "Fails: reading row.userName still misses the snake_case column."], ["Return every row instead of rows[0]", "Fails: the field name is still wrong."], ["Rename the id field too", "Fails: id is not the mismatch."], ["Use SELECT * and hope", "Fails: SELECT * still returns user_name."]],
    },
  ),
  k.po(
    { id: "js-t6-json-drop", tier: 6, title: "Undefined vanishes in JSON", concept: "JSON serialisation", card: "json", hint: "JSON has no undefined value.", explanation: "Object properties with undefined are omitted by JSON.stringify, while null is kept, so the string is `{\"b\":null}`." },
    {
      code: 'console.log(JSON.stringify({ a: undefined, b: null }));',
      input: "{ a: undefined, b: null }",
      accept: ['{"b":null}', "{ b: null }"],
      answer: 0,
      choices: [['{"b":null}'], ['{"a":null,"b":null}', "Fails: undefined is omitted, not converted to null."], ['{"a":"undefined","b":null}', "Fails: undefined is not stringified."], ['{}', "Fails: b with null is kept."]],
    },
  ),
  k.line(
    { id: "js-t6-boss", tier: 6, title: "The user who was null", concept: "Swallowed error then dereference", card: "js-nullish", mode: "boss", hint: "load catches the error and returns null. main reads user.name.", explanation: "load turns a failure into null, then main dereferences it and throws a second TypeError. Either let load throw or check for null at the call site." },
    {
      code: "async function load(id) {\n  try {\n    return await fetchUser(id);\n  } catch (e) {\n    return null;\n  }\n}\nasync function main() {\n  const user = await load(7);\n  return user.name;\n}",
      bugLine: 8,
      answer: 0,
      causes: [["`load` returns null on failure and `main` reads `user.name` without checking", "Fails: when fetchUser rejects, line 9 throws TypeError."], ["await cannot be used in main", "Fails: main is async."], ["catch must return a string", "Fails: catch can return anything."], ["fetchUser takes no id", "Fails: the id is passed correctly."]],
    },
  ),

  /* ============================== TIER 7 ============================== */
  k.bug(
    { id: "js-t7-xss", tier: 7, title: "The comment that runs", concept: "XSS sink", card: "js-xss-sink", hint: "innerHTML parses text as HTML.", explanation: "Untrusted query text goes into innerHTML, so `<img src=x onerror=...>` runs script. Use textContent so the comment stays text." },
    {
      code: 'const box = document.getElementById("comments");\nconst comment = new URLSearchParams(location.search).get("text");\nbox.innerHTML = comment;',
      bugLine: 2,
      causeAnswer: 0,
      fixAnswer: 0,
      causes: [["Untrusted text is assigned to `innerHTML`, so browsers parse and run embedded markup", "Fails: `?text=<img src=x onerror=alert(1)>` executes script."], ["URLSearchParams returns a number", "Fails: it returns a string."], ["getElementById needs a class selector", "Fails: IDs are correct."], ["Comments cannot be rendered in a div", "Fails: they render fine as text."]],
      fixes: [["Assign to `box.textContent = comment`", "Fails: innerHTML still parses the markup."], ["Strip only angle brackets by hand", "Fails: hand-written sanitising misses encodings and attributes."], ["Use `eval(comment)`", "Fails: that executes even more directly."], ["Move the script to the bottom of the page", "Fails: script placement does not stop XSS."]],
    },
  ),
  k.line(
    { id: "js-t7-pollute", tier: 7, title: "The merge that spread everywhere", concept: "Prototype pollution", card: "js-prototype-mutation", hint: "What happens when source has a __proto__ key?", explanation: "Assigning every key lets a JSON payload with `__proto__` or `constructor` change Object.prototype. Allowlist keys and skip dangerous names." },
    {
      code: "function merge(target, source) {\n  for (const key in source) {\n    target[key] = source[key];\n  }\n  return target;\n}\nmerge({}, JSON.parse('{\"__proto__\":{\"isAdmin\":true}}'));",
      bugLine: 2,
      answer: 0,
      causes: [["The loop copies the `__proto__` key and pollutes the prototype of ordinary objects", "Fails: after merge, ({}).isAdmin is true."], ["JSON.parse cannot read __proto__", "Fails: JSON.parse keeps it as an own key."], ["for...in skips inherited keys", "Fails: it visits inherited enumerable keys too."], ["merge mutates target only", "Fails: assigning __proto__ changes the prototype."]],
    },
  ),
  k.bug(
    { id: "js-t7-waterfall", tier: 7, title: "Three waits in a row", concept: "Request waterfall", card: "js-waterfall", hint: "Do orders and recs both need only user.id?", explanation: "The orders and recs calls are independent but awaited one after another, so delays add up. Run them together with Promise.all after the user loads." },
    {
      code: 'async function loadDashboard() {\n  const user = await fetch("/api/user").then((r) => r.json());\n  const orders = await fetch("/api/orders?user=" + user.id).then((r) => r.json());\n  const recs = await fetch("/api/recs?user=" + user.id).then((r) => r.json());\n  return { user, orders, recs };\n}',
      bugLine: 3,
      causeAnswer: 0,
      fixAnswer: 0,
      causes: [["The independent orders and recs fetches run sequentially instead of in parallel", "Fails: with 300 ms each, the dashboard takes about 900 ms instead of 600 ms."], ["fetch cannot use query strings", "Fails: query strings work."], ["User data must load after orders", "Fails: orders only need user.id, not the other way round."], ["r.json returns a string", "Fails: it returns parsed data."]],
      fixes: [["After user loads, run both with `await Promise.all([...])`", "Fails: awaiting one call before starting the next keeps the waterfall."], ["Start all three fetches before awaiting any", "Fails: orders and recs need user.id, so they cannot start before user loads."], ["Add a 100 ms delay before each fetch", "Fails: that makes the waterfall longer."], ["Fetch only orders", "Fails: that removes a feature instead of fixing the wait."]],
    },
  ),
  k.multi(
    { id: "js-t7-bundle", tier: 7, title: "The barrel that ships a chart", concept: "Barrel import bundle bloat", card: "js-bundle-bloat", hint: "index.js imports one helper from ui/index.js, which re-exports Chart statically.", explanation: "Importing from a barrel that re-exports a heavy chart pulls the chart into every route's main bundle. Import the helper directly or lazy-load the chart." },
    {
      files: [
        { name: "ui/index.js", code: 'export { formatPrice } from "./format.js";\nexport { default as Chart } from "./heavyChart.js";' },
        { name: "pages/home.js", code: 'import { formatPrice } from "../ui/index.js";\nconsole.log(formatPrice(1999));' },
        { name: "ui/heavyChart.js", code: "import { Chart } from \"charting-lib\";\nexport default function HeavyChart() { return new Chart(...); }" },
      ],
      causeAnswer: 0,
      fixAnswer: 0,
      causes: [["The barrel re-exports a heavy module, so importing one helper drags charting-lib into every bundle", "Fails: the home route bundle includes charting-lib even though it never draws a chart."], ["formatPrice must be async", "Fails: formatting is synchronous and tiny."], ["Home page cannot import from ui", "Fails: imports work; the issue is bundle cost."], ["charting-lib has no default export", "Fails: heavyChart handles that internally."]],
      fixes: [["Import `./format.js` directly for formatPrice and lazy-load the chart where used", "Fails: keeping the barrel import still bundles the chart."], ["Move all heavyChart code into home.js", "Fails: that keeps and spreads the heavy code."], ["Bundle every route into one giant file", "Fails: that increases shared payload."], ["Add a second barrel file", "Fails: the static re-export still pulls the chart."]],
    },
  ),
  k.pick(
    { id: "js-t7-nested", tier: 7, title: "One million comparisons", concept: "Nested loop cost", card: "nested-loop", hint: "Loops multiply: 1,000 x 1,000.", explanation: "A full scan of 1,000 orders for each of 1,000 users does 1,000,000 comparisons. Group orders by userId in a Map first, then look up each user in O(1)." },
    {
      code: "for (const user of users) {            // 1,000 users\n  for (const order of orders) {         // 1,000 orders\n    if (order.userId === user.id) attach(order);\n  }\n}",
      answer: 0,
      choices: [["About 1,000,000 comparisons; build a Map of orders by userId to make it linear", "Fails: the loops still multiply to a million."], ["About 2,000 comparisons; add a faster CPU", "Fails: more CPU does not change O(n²)."], ["About 1,000 comparisons; JavaScript ignores the outer loop", "Fails: the inner loop runs once per user."], ["About 1,000,000 comparisons; add more servers only", "Fails: that scales the symptom, not the algorithm."]],
    },
  ),
  k.line(
    { id: "js-t7-boss", tier: 7, title: "The filename with two dots", concept: "Path traversal", card: "secret", mode: "boss", hint: "What happens when name is ../../etc/passwd?", explanation: "The handler concatenates an untrusted path onto /data/, so `../` climbs out of the intended directory. Resolve the path, confirm it stays under the root, or allowlist file names." },
    {
      code: 'app.get("/files/:name", (req, res) => {\n  const file = req.params.name;\n  res.sendFile("/data/" + file);\n});',
      bugLine: 2,
      answer: 0,
      causes: [["The untrusted name is concatenated into a filesystem path, so ../ reads files outside /data", "Fails: request /files/..%2f..%2fetc%2fpasswd escapes the data folder."], ["res.sendFile only supports images", "Fails: it sends any file type."], ["Express params cannot contain dots", "Fails: params can contain dots and slashes when encoded."], ["The route must be POST", "Fails: the HTTP method does not stop traversal."]],
    },
  ),

  /* ============================== TIER 8 ============================== */
  k.pick(
    { id: "js-t8-double-set", tier: 8, title: "Two sets, one increment", concept: "Stale state batch", card: "js-closure-stale", hint: "Both lines read the same count value from this render.", explanation: "Both `setCount(count + 1)` calls use the same captured count 0 and both schedule 1, so the result is 1. Use a functional update twice." },
    {
      code: "function addTwice() {\n  setCount(count + 1);\n  setCount(count + 1);\n}",
      answer: 0,
      choices: [["1, because both lines use the same captured count", "Fails: both updates set the same next value, not count + 2."], ["2, because React adds both updates", "Fails: both calls pass count + 1 from the same render."], ["0, because updates cancel", "Fails: the two identical updates still set 1."], ["A syntax error", "Fails: both calls are valid."]],
    },
  ),
  k.line(
    { id: "js-t8-async-log", tier: 8, title: "The count printed through zero", concept: "Sync log before microtasks", card: "js-event-loop", hint: "Promises settle after the current synchronous block finishes.", explanation: "The three fetch callbacks cannot run until the synchronous loop finishes, so console.log(count) sees 0. Move logging into Promise.all(...).then(...)." },
    {
      code: 'let count = 0;\nfor (var i = 0; i < 3; i++) {\n  fetch("/api/hit?id=" + i).then(() => count++);\n}\nconsole.log(count);',
      bugLine: 4,
      answer: 0,
      causes: [["The synchronous log runs before any fetch callback resolves", "Fails: it always prints 0 even when all three requests succeed."], ["fetch cannot send query strings", "Fails: query strings work."], ["count++ is not allowed in an arrow", "Fails: it is valid."], ["The loop must start at 1", "Fails: that changes request ids, not the timing."]],
    },
  ),
  k.multi(
    { id: "js-t8-string-sum", tier: 8, title: "The refund that grew", concept: "String + across boundary", card: "types", hint: "payload.json sends amount and fee as strings.", explanation: "`amount + fee` joins \"20\" and \"5\" into \"205\", then `* 100` produces 20500 cents. Parse and validate numbers before adding." },
    {
      files: [
        { name: "payload.json", lang: "plain", code: '{"amount": "20", "fee": "5"}' },
        { name: "refund.js", code: "export function refundCents(payload) {\n  const total = payload.amount + payload.fee;\n  return total * 100;\n}" },
      ],
      causeAnswer: 0,
      fixAnswer: 0,
      causes: [["`+` joins the two string fields before multiplying, giving 20500 instead of 2500", "Fails: refundCents({ amount: \"20\", fee: \"5\" }) returns 20500."], ["JSON stores numbers as text by design", "Fails: JSON has numbers; the client chose strings."], ["Fee should be subtracted", "Fails: the contract says amount plus fee."], ["Math.round is missing", "Fails: rounding does not fix string concatenation."]],
      fixes: [["Parse both with `Number(...)`, reject non-finite values, then add and multiply", "Fails: adding raw strings still concatenates."], ["Use `parseInt(payload.amount + payload.fee)`", "Fails: concatenation happens first."], ["Multiply each field by 100 and then add as strings", "Fails: that creates another concatenation bug."], ["Use `Number(payload.amount) + payload.fee`", "Fails: number + string still concatenates to text."]],
    },
  ),
  k.golf(
    { id: "js-t8-golf", tier: 8, title: "Golf the client audit prompt", concept: "Frontend security audit prompt", card: "js-xss-sink", hint: "Require sink mapping, schema validation, a probe test and no rewrites.", explanation: "A testable frontend audit prompt asks for each untrusted source to sink path, schema validation at the boundary, one concrete probe and a no-rewrite rule." },
    {
      base: "You are a brilliant, world-class frontend security rockstar, please review this browser code as carefully as you can and tell us everything that feels risky or old-fashioned in a friendly, detailed and inspiring report.",
      budget: 80,
      pills: [
        ["sinks", "List each source-to-sink path such as URL param to innerHTML"],
        ["schema", "Validate every request body and JSON payload at the boundary"],
        ["probe", "Include one concrete failing input for each finding"],
        ["scope", "Do not rewrite the app; propose minimal patches"],
        ["style", "Suggest a new colour palette and nicer fonts"],
        ["story", "Write an inspiring closing paragraph"],
      ],
      required: ["sinks", "schema", "probe", "scope"],
      tests: [
        ["Are XSS paths named?", "It says 'sanitise everything' with no path.", "Each source-to-sink path is listed."],
        ["Are payloads validated?", "It trusts JSON from the server without checks.", "Bodies and JSON are validated at the boundary."],
        ["Is there a proof for each finding?", "No input is provided.", "One concrete failing input per finding."],
        ["Is the patch minimal?", "It proposes a full framework rewrite.", "Minimal patches only, no rewrite."],
      ],
    },
  ),
  k.bug(
    { id: "js-t8-defaults", tier: 8, title: "The defaults everyone shares", concept: "Object.assign target mutation", card: "js-shallow-spread", hint: "Which object is the first argument of Object.assign?", explanation: "Object.assign writes into the first argument, so passing shared `defaults` as target mutates it for every user. Use `Object.assign({}, defaults, user)` or spread." },
    {
      code: 'const defaults = { theme: "dark" };\nfunction makeSettings(user) {\n  return Object.assign(defaults, user);\n}\nmakeSettings({ theme: "light" });\nmakeSettings({ theme: "light", font: "large" });',
      bugLine: 2,
      causeAnswer: 0,
      fixAnswer: 0,
      causes: [["`Object.assign` mutates its first argument, so shared `defaults` picks up every user's fields", "Fails: after both calls, defaults.font is large."], ["Object.assign returns a string", "Fails: it returns the target object."], ["theme cannot be changed per user", "Fails: per-user overrides are fine; the target is wrong."], ["user has too many fields", "Fails: extra fields are allowed by the contract."]],
      fixes: [["Return `{ ...defaults, ...user }` or `Object.assign({}, defaults, user)`", "Fails: using defaults as the target keeps mutating it."], ["Freeze defaults only", "Fails: strict-mode assignment then throws instead of returning a per-user copy."], ["Reverse the arguments", "Fails: that mutates the user object and changes the precedence."], ["Delete defaults after reading", "Fails: the second call then loses its base settings."]],
    },
  ),
  k.multi(
    {
      id: "js-t8-boss", tier: 8, title: "The capstone: the id that was never read", concept: "Tier 8 cross-boundary capstone", card: "js-boundary-contract", mode: "boss", capstone: true, auditLens: "JavaScript payload-contract & async failure audit", hint: "Read payload.json, then service.js, then ledger.js. Check field names, parsing and what reaches the ledger.", explanation: "Upstream sends `orderId` in camelCase and amount as a string. service.js reads `payload.order_id`, so id becomes undefined, and multiplies the raw value without parsing. ledger.js then stores a charge with no order id. Fix the boundary: validate the payload, read `payload.orderId`, parse `Number(payload.amount)` to cents with rounding, and reject invalid rows before ledger.record runs.",
    },
    {
      files: [
        { name: "payload.json", lang: "plain", code: '{"orderId": 42, "amount": "19.99", "currency": "usd"}' },
        { name: "service.js", code: 'export function buildCharge(payload) {\n  const id = payload.order_id;\n  const cents = Math.round(payload.amount * 100);\n  return { id, cents, currency: payload.currency.toUpperCase() };\n}' },
        { name: "ledger.js", code: 'export async function recordCharge(db, charge) {\n  if (!charge.id) throw new Error("missing order id");\n  return db.charges.insert({ order_id: charge.id, cents: charge.cents });\n}' },
      ],
      causeAnswer: 0,
      fixAnswer: 0,
      causes: [["Upstream sends `orderId` but service.js reads `order_id`, so id is undefined and ledger rejects the charge after the provider ran", "Fails: payload.json -> buildCharge gives { id: undefined, cents: 1999 }, then ledger throws missing order id."], ["`Number` parsing is the only bug; the field name is fine", "Fails: payload.order_id is undefined even when amount parses."], ["ledger.js should not check for an id", "Fails: removing the guard hides a money write with no order."], ["currency must stay lowercase in the ledger", "Fails: currency casing is not why the charge fails."]],
      fixes: [["Validate the schema, map `orderId` -> id, parse `Number(amount)` and round to cents before calling ledger; reject missing fields before any side effect", "Fails: leaving order_id or unparsed amount still breaks the contract."], ["Remove the id guard in ledger.js", "Fails: that records an orphan charge with no order id."], ["Send both orderId and order_id from the client", "Fails: duplicated fields hide the contract instead of validating it."], ["Convert amount to uppercase", "Fails: uppercasing text breaks the number."]],
    },
  ),
];

const tierMeta: Omit<CurriculumTier, "rank">[] = [
  { id: 1, name: "JavaScript: values, coercion & output", title: "Know what the engine really does", goal: "Trace == vs ===, typeof quirks, coercion and hoisting without guessing.", idioms: ["== vs ===", "undefined & null basics"], skills: ["strict equality", "typeof quirks", "string + number", "var hoisting"], accent: "amber", icon: "sprout", bossId: "js-t1-boss" },
  { id: 2, name: "JavaScript: objects, arrays & async", title: "Own the object graph", goal: "Use nullish coalescing, array methods, closures and await across modules.", idioms: ["closures & stale state", "prototype & object mutation"], skills: ["?? vs ||", "array methods", "missing await", "shared bindings"], accent: "amber", icon: "boxes", bossId: "js-t2-boss" },
  { id: 3, name: "JavaScript bugs: bounds, undefined & events", title: "Name the failure before it runs", goal: "Spot off-by-one loops, undefined chains, event-loop order and stale closures.", idioms: ["closures & stale state", "undefined coercion"], skills: ["loop bounds", "optional chaining", "microtask order", "id types"], accent: "coral", icon: "search", bossId: "js-t3-boss" },
  { id: 4, name: "JavaScript traps: null, zero & NaN", title: "Zero is not nothing", goal: "Separate null, undefined, 0 and NaN, and stop || from eating valid zero values.", idioms: ["undefined & null coercion", "NaN parsing"], skills: ["nullish checks", "Number parsing", "prototype safety", "|| vs ??"], accent: "coral", icon: "ghost", bossId: "js-t4-boss" },
  { id: 5, name: "JavaScript refactors & fix specs", title: "Small patches, stable contracts", goal: "Fix closures, shallow copies and shared configs, and golf precise fix prompts.", idioms: ["shallow spread & mutation", "closure capture"], skills: ["spread copies", "field contracts", "minimal fixes", "prompt golf"], accent: "amber", icon: "wrench", bossId: "js-t5-boss" },
  { id: 6, name: "JavaScript tests, rejections & observability", title: "Prove the failure path", goal: "Catch swallowed tests, unhandled rejections, async route errors and DB/API mismatches.", idioms: ["event loop & unhandled rejections", "swallowed test failures"], skills: ["try/catch", "fake test detection", "field mapping", "JSON rules"], accent: "amber", icon: "shield", bossId: "js-t6-boss" },
  { id: 7, name: "JavaScript security & scale audit", title: "Find the flaws tests miss", goal: "Audit XSS sinks, prototype pollution, path traversal, request waterfalls, bundle bloat and nested loops.", idioms: ["XSS sinks", "bundle & waterfall bottlenecks"], skills: ["sink mapping", "query maps", "path validation", "payload splitting"], accent: "coral", icon: "shield-alert", bossId: "js-t7-boss" },
  { id: 8, name: "JavaScript incident review & capstone", title: "Sign off across browser and server", goal: "Trace stale state, async ordering, string money and payload contracts across the wire.", idioms: ["payload contracts", "async failure paths"], skills: ["batched state updates", "microtask timing", "money parsing", "client/server sign-off"], accent: "amber", icon: "crown", bossId: "js-t8-boss", capstoneId: "js-t8-boss", auditLens: "JavaScript payload-contract & async failure audit" },
];

const calibration = [
  k.po(
    { id: "js-cal-1", tier: 0, title: "Calibration: strict equality", concept: "Calibration", hint: "=== compares value and type.", explanation: "1 === \"1\" is false because a number and a string differ in type." },
    { code: 'console.log(1 === "1")', input: "1 === \"1\"", accept: ["false"], answer: 1, choices: [["true", "Fails: === does not coerce the string."], ["false"], ["undefined", "Fails: === always returns a boolean."], ["TypeError", "Fails: === works across types."]] },
  ),
  k.po(
    { id: "js-cal-2", tier: 0, title: "Calibration: array length", concept: "Calibration", hint: "push adds one item.", explanation: "The array starts with two items and push adds a third, so length is 3." },
    { code: "const a = [1, 2];\na.push(3);\nconsole.log(a.length);", input: "[1, 2].push(3)", accept: ["3"], answer: 1, choices: [["2", "Fails: push added a third item."], ["3"], ["4", "Fails: there are three items, not four."], ["undefined", "Fails: length is a number."]] },
  ),
  k.po(
    { id: "js-cal-3", tier: 0, title: "Calibration: nullish fallback", concept: "Calibration", hint: "?? falls back when the left side is null or undefined.", explanation: "null is nullish, so `null ?? 'guest'` gives guest." },
    { code: 'console.log(null ?? "guest")', input: "null ?? \"guest\"", accept: ["guest"], answer: 0, choices: [["guest"], ["null", "Fails: ?? replaces null."], ["undefined", "Fails: ?? replaces undefined as well."], ["empty string", "Fails: the fallback is guest."]] },
  ),
];

export const JAVASCRIPT_CURRICULUM: LanguageCurriculum = {
  id: "javascript",
  label: "JavaScript / TypeScript",
  short: "js",
  track: "coding",
  tierCount: 8,
  primaryLens: "payload-contract & async failure audit",
  accent: "amber",
  tiers: tierMeta.map((t) => ({ ...t, rank: RANKS[t.id - 1] })),
  drills,
  calibration,
  flashcards,
};
