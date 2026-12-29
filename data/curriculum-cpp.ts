import type { CurriculumTier, LanguageCurriculum } from "@/lib/types";
import { card, languageKit, RANKS } from "./curriculum-builder";

const k = languageKit("cpp");

const flashcards = [
  card(
    "cpp-uninitialized", "cpp", 1, "Uninitialised Local", "ghost",
    "A local int starts at zero like a global",
    "An uninitialised local holds an indeterminate value; reading it is undefined behavior",
    "Local variables of built-in types are not zeroed. Initialise with `{}` or `= 0` before reading.",
    "You wrote `int total{};` and the random sums stopped.",
    "A reused whiteboard with yesterday's numbers still faintly visible.",
  ),
  card(
    "cpp-vector-realloc", "cpp", 2, "Iterator Invalidation", "repeat",
    "push_back just adds a slot and references keep working",
    "push_back can reallocate storage, invalidating every pointer, reference and iterator into the vector",
    "Changing a vector's size may move its buffer. Reserve first or work with indexes.",
    "You called `reserve(n)` before the loop so references stayed valid.",
    "Moving to a bigger office while clients still hold the old address.",
  ),
  card(
    "cpp-format-string", "cpp", 7, "Format String Risk", "alert-triangle",
    "`printf(msg)` prints msg as safely as `printf(\"%s\", msg)`",
    "The first argument is a format string, so a `%s` inside msg reads the stack",
    "Never pass untrusted text as the format argument. Use `printf(\"%s\", msg)` or `std::cout << msg`.",
    "You changed the call to `printf(\"%s\", msg)` and the crash stopped.",
    "An announcer who reads any placeholder in the note as a request to fetch something from the back room.",
  ),
  card(
    "cpp-comparator-ub", "cpp", 7, "Invalid Comparator", "alert-triangle",
    "A sort comparator with `<=` is just a tiny extra tie-break",
    "`<=` breaks strict weak ordering, so std::sort has undefined behavior",
    "A comparator must return true only when a comes strictly before b. Use `<`, never `<=`.",
    "You changed the comparator to `a < b` and the crash in sort disappeared.",
    "A ranking rule saying every player is ahead of themselves, so the scheduler loops forever.",
  ),
];

const drills = [
  /* ============================== TIER 1 ============================== */
  k.po(
    { id: "cpp-t1-intdiv", tier: 1, title: "Half is not kept", concept: "Integer division", card: "types", hint: "Both operands are int, so the result is int.", explanation: "7 / 2 truncates toward zero to 3. To keep the fraction, make at least one operand double." },
    {
      code: "int a = 7;\nint b = 2;\nstd::cout << a / b;",
      input: "a = 7, b = 2",
      accept: ["3"],
      answer: 1,
      choices: [["3.5", "Fails: both operands are int, so the division is integer division."], ["3"], ["4", "Fails: integer division truncates toward zero, not rounds up."], ["0", "Fails: 7 / 2 is 3."]],
    },
  ),
  k.line(
    { id: "cpp-t1-oob", tier: 1, title: "One slot past the vector", concept: "Loop bound and size_t", card: "cpp-signed-unsigned", hint: "v.size() is 3. Which indexes are valid?", explanation: "`i <= v.size()` lets i equal 3, which is out of bounds. Use `i < v.size()`." },
    {
      code: "std::vector<int> v{1, 2, 3};\nfor (size_t i = 0; i <= v.size(); ++i) {\n  std::cout << v[i];\n}",
      bugLine: 1,
      answer: 0,
      causes: [["`i <= v.size()` includes index 3, which is past the last valid index 2", "Fails: v[3] reads memory outside the vector."], ["v.size() returns 2", "Fails: the vector has three elements."], ["size_t cannot index a vector", "Fails: size_t is the normal index type."], ["cout cannot print ints", "Fails: it prints ints."]],
    },
  ),
  k.po(
    { id: "cpp-t1-char", tier: 1, title: "The letter plus one", concept: "Character promotion", card: "types", hint: "char is a small integer type promoted to int in arithmetic.", explanation: "'A' has code 65, so `'A' + 1` is 66 and cout prints the int 66." },
    {
      code: "char c = 'A';\nstd::cout << c + 1;",
      input: "c = 'A'",
      accept: ["66"],
      answer: 1,
      choices: [["B", "Fails: c + 1 promotes to int, so cout prints a number."], ["66"], ["65", "Fails: the +1 adds one."], ["Error", "Fails: char arithmetic is valid."]],
    },
  ),
  k.pick(
    { id: "cpp-t1-uninit", tier: 1, title: "The box with no start", concept: "Uninitialised local", card: "cpp-uninitialized", hint: "Locals of built-in type are not zeroed automatically.", explanation: "Reading an uninitialised int is undefined behavior; it may print garbage or anything else. Always initialise." },
    {
      code: "int x;\nstd::cout << x;",
      answer: 1,
      choices: [["It always prints 0", "Fails: only globals and statics are zero-initialised."], ["It is undefined behavior; the value is indeterminate", "Fails: not reading is the only safe choice; reading is UB."], ["It always fails to compile", "Fails: compiles with a warning that x is uninitialised."], ["It prints -1", "Fails: there is no fixed value."]],
    },
  ),
  k.po(
    { id: "cpp-t1-muldiv", tier: 1, title: "Division before multiplication", concept: "Operator precedence", card: "number", hint: "Left to right: 10 / 3 first.", explanation: "10 / 3 is 3 in integer division, then 3 * 3 is 9. The order loses the remainder." },
    {
      code: "std::cout << (10 / 3) * 3;",
      input: "(10 / 3) * 3",
      accept: ["9"],
      answer: 0,
      choices: [["9"], ["10", "Fails: 10 / 3 truncates before multiplying."], ["3", "Fails: the result is multiplied by 3."], ["3.33", "Fails: this is integer arithmetic."]],
    },
  ),
  k.line(
    { id: "cpp-t1-boss", tier: 1, title: "The dump that read past the end", concept: "Boundary boss", card: "cpp-signed-unsigned", mode: "boss", hint: "Which index does i reach at the end of the loop?", explanation: "With `<=`, the last lap uses i == v.size(), which is out of bounds. Use `<` and size_t consistently." },
    {
      code: "void dump(const std::vector<int>& v) {\n  for (size_t i = 0; i <= v.size(); ++i) {\n    std::cout << v[i] << \" \";\n  }\n}",
      bugLine: 1,
      answer: 0,
      causes: [["`<=` lets i reach size(), one past the last valid index", "Fails: for {1,2,3}, the fourth read is v[3], which is OOB."], ["size_t cannot be incremented", "Fails: ++i is valid."], ["cout cannot print a vector element", "Fails: v[i] is an int."], ["The function must take v by value", "Fails: const reference is correct."]],
    },
  ),

  /* ============================== TIER 2 ============================== */
  k.po(
    { id: "cpp-t2-wrap", tier: 2, title: "The unsigned wrap", concept: "Unsigned modulo wrap", card: "cpp-signed-overflow", hint: "unsigned char holds 0..255 and wraps modulo 256.", explanation: "250 + 10 = 260, which wraps in unsigned arithmetic to 4. Unsigned wrap is defined; signed overflow is not." },
    {
      code: "unsigned char x = 250;\nx += 10;\nstd::cout << static_cast<int>(x);",
      input: "x = 250, x += 10",
      accept: ["4"],
      answer: 0,
      choices: [["4"], ["260", "Fails: unsigned char cannot hold 260."], ["-6", "Fails: unsigned arithmetic never goes negative."], ["undefined behavior", "Fails: unsigned overflow is defined modulo 2^N."]],
    },
  ),
  k.line(
    { id: "cpp-t2-signed-ovf", tier: 2, title: "One past the largest int", concept: "Signed overflow UB", card: "cpp-signed-overflow", hint: "INT_MAX is 2147483647 on a 32-bit int.", explanation: "Adding 1 to INT_MAX overflows a signed int, which is undefined behavior. Use long long or check before adding." },
    {
      code: "int total = 2147483647;\ntotal += 1;\nstd::cout << total;",
      bugLine: 1,
      answer: 0,
      causes: [["Signed int overflow is undefined behavior", "Fails: total cannot be 2147483648 in an int."], ["int holds only 16 bits", "Fails: a 32-bit int still cannot hold 2147483648."], ["operator+= does not exist for int", "Fails: += is valid."], ["cout prints an error for big numbers", "Fails: the problem happens at the addition."]],
    },
  ),
  k.bug(
    { id: "cpp-t2-realloc", tier: 2, title: "The growing vector broke the reference", concept: "Iterator invalidation", card: "cpp-vector-realloc", hint: "push_back may move the vector's storage.", explanation: "push_back can reallocate and invalidate the reference x, so the next loop step reads freed memory. Reserve enough space or use an index loop." },
    {
      code: "std::vector<int> v{1, 2, 3};\nfor (int& x : v) {\n  if (x == 2) v.push_back(4);\n}",
      bugLine: 2,
      causeAnswer: 0,
      fixAnswer: 0,
      causes: [["push_back can reallocate the vector and invalidate the range-for reference", "Fails: after the push, the loop's reference points into freed storage."], ["Range-for cannot read ints", "Fails: it can."], ["The vector starts empty", "Fails: it has three items."], ["if cannot compare to 2", "Fails: x is an int."]],
      fixes: [["Reserve first or loop by index and re-check size", "Fails: pushing inside the range-for still invalidates it."], ["Use `const int& x`", "Fails: const reference does not stop invalidation."], ["Call `v.shrink_to_fit()` in the loop", "Fails: that reallocates even more."], ["Change the vector to std::array", "Fails: std::array has no push_back and fixed size."]],
    },
  ),
  k.multi(
    { id: "cpp-t2-signature", tier: 2, title: "The declaration and the twin", concept: "Header/definition mismatch", card: "function", hint: "Compare square(int) in the header with square(int&) in the source.", explanation: "The header promises `int square(int)` but the .cpp defines `int square(int&)`. They are different overloads, so the linker finds no body for the declared signature." },
    {
      files: [
        { name: "math.hpp", code: "#pragma once\nint square(int x);" },
        { name: "math.cpp", code: '#include "math.hpp"\nint square(int& x) { return x * x; }' },
        { name: "main.cpp", code: '#include "math.hpp"\nint main() { return square(4); }' },
      ],
      causeAnswer: 0,
      fixAnswer: 0,
      causes: [["The header declares `square(int)` but the definition is `square(int&)`, so the declared function has no body", "Fails: linking main fails with undefined reference to square(int)."], ["main.cpp should not include math.hpp", "Fails: removing the include breaks compilation."], ["int is not a valid return type", "Fails: int return is fine."], ["The header needs a semicolon after #pragma", "Fails: #pragma once takes no semicolon."]],
      fixes: [["Make the definition match the declaration: `int square(int x)`", "Fails: keeping int& defines a different function."], ["Remove the header file", "Fails: callers then lack the declaration."], ["Change main to pass a const int", "Fails: the declared signature still has no definition."], ["Mark square inline in main.cpp", "Fails: the header still promises an external symbol."]],
    },
  ),
  k.po(
    { id: "cpp-t2-array", tier: 2, title: "How many ints fit?", concept: "sizeof array", card: "array", hint: "sizeof(arr) is the whole array in bytes.", explanation: "The array is 3 ints; sizeof(arr) / sizeof(arr[0]) computes the element count 3." },
    {
      code: "int arr[3] = {1, 2, 3};\nstd::cout << sizeof(arr) / sizeof(arr[0]);",
      input: "int arr[3]",
      accept: ["3"],
      answer: 1,
      choices: [["12", "Fails: divided by sizeof(int) gives 3."], ["3"], ["4", "Fails: there are three elements."], ["1", "Fails: the ratio is 12/4."]],
    },
  ),
  k.po(
    { id: "cpp-t2-boss", tier: 2, title: "How many above one?", concept: "Loop count boss", card: "cpp-signed-overflow", mode: "boss", hint: "2 and 3 are greater than 1.", explanation: "The loop visits all three items and increments count for 2 and 3, so count is 2." },
    {
      code: "std::vector<int> v{1, 2, 3};\nint count = 0;\nfor (size_t i = 0; i < v.size(); ++i) {\n  if (v[i] > 1) ++count;\n}\nstd::cout << count;",
      input: "v = {1, 2, 3}",
      accept: ["2"],
      answer: 2,
      choices: [["1", "Fails: 2 and 3 both pass the test."], ["3", "Fails: 1 is not greater than 1."], ["2"], ["0", "Fails: count starts at 0 but two items pass."]],
    },
  ),

  /* ============================== TIER 3 ============================== */
  k.line(
    { id: "cpp-t3-const", tier: 3, title: "Writing to a constant", concept: "Compile-time const", card: "types", hint: "limit is declared const.", explanation: "`limit` is const, so assigning to it is a compile error. Use a new variable or remove const if mutation is intended." },
    {
      code: "const int limit = 5;\nlimit = 6;\nstd::cout << limit;",
      bugLine: 1,
      answer: 0,
      causes: [["Assigning to a const object is rejected at compile time", "Fails: limit is const and cannot be assigned after init."], ["cout cannot print const ints", "Fails: printing const ints is valid."], ["int cannot hold 6", "Fails: 6 fits in int."], ["Semicolons are optional", "Fails: semicolons are required."]],
    },
  ),
  k.line(
    { id: "cpp-t3-uninit", tier: 3, title: "The sum from nowhere", concept: "Uninitialised accumulator", card: "cpp-uninitialized", hint: "sum has no initial value before sum += i.", explanation: "`int sum;` leaves sum indeterminate; `sum += i` reads that garbage, which is UB. Initialise `int sum = 0;`." },
    {
      code: "int sum;\nfor (int i = 0; i < 3; ++i) {\n  sum += i;\n}\nstd::cout << sum;",
      bugLine: 0,
      answer: 0,
      causes: [["The accumulator `sum` is uninitialised before `+=` reads it", "Fails: the printed value is not a fixed number."], ["i should start at 1", "Fails: that changes the range but sum is still garbage."], ["cout hides errors", "Fails: reading garbage is UB before printing."], ["for loops need a return", "Fails: not inside a function here."]],
    },
  ),
  k.bug(
    { id: "cpp-t3-null", tier: 3, title: "The empty address", concept: "Null dereference", card: "cpp-dangling-ref", hint: "p points to nullptr, and *p reads through it.", explanation: "Dereferencing nullptr is undefined behavior and usually crashes. Check p before dereferencing or use a reference/value." },
    {
      code: "int* p = nullptr;\nstd::cout << *p;\nreturn 0;",
      bugLine: 1,
      causeAnswer: 0,
      fixAnswer: 0,
      causes: [["Dereferencing nullptr is undefined behavior", "Fails: *p reads address 0 and usually segfaults."], ["nullptr cannot be assigned to a pointer", "Fails: pointers can hold nullptr."], ["cout cannot print ints", "Fails: it can."], ["return 0 is invalid", "Fails: return 0 is valid in main."]],
      fixes: [["Check `if (p != nullptr)` before dereferencing or use a value variable", "Fails: still dereferencing nullptr crashes."], ["Print `p` instead of `*p`", "Fails: that prints an address, not the value, and hides the bug."], ["Set p to 0 first", "Fails: 0 is the same null pointer."], ["Add `delete p` before reading", "Fails: deleting nullptr does nothing; *p still crashes."]],
    },
  ),
  k.multi(
    { id: "cpp-t3-neg-size", tier: 3, title: "The missing index that became huge", concept: "Signed/unsigned across layers", card: "cpp-signed-unsigned", hint: "findIndex returns -1 on failure. main stores it in size_t.", explanation: "Assigning -1 to size_t produces SIZE_MAX. Comparing `idx == -1` converts -1 to size_t too, or the index is used out of bounds. Keep the signed result and check `< 0`." },
    {
      files: [
        { name: "store.hpp", code: "#pragma once\n#include <vector>\nint findIndex(const std::vector<int>& rows, int id);" },
        { name: "main.cpp", code: '#include "store.hpp"\nstd::vector<int> rows{4, 5};\nsize_t idx = findIndex(rows, 9);\nif (idx != -1) std::cout << rows[idx];' },
      ],
      causeAnswer: 0,
      fixAnswer: 0,
      causes: [["The signed -1 sentinel becomes SIZE_MAX when stored in size_t, so the failure check and index are wrong", "Fails: idx != -1 is true and rows[huge] is out of bounds."], ["findIndex should return a string", "Fails: the contract is an index or -1."], ["std::vector cannot return size_t", "Fails: vector itself is fine."], ["The header needs iostream", "Fails: the header only needs vector."]],
      fixes: [["Store the result in `int idx` and test `idx >= 0` before indexing", "Fails: assigning -1 to size_t still wraps."], ["Compare `idx == static_cast<size_t>(-1)` and then index", "Fails: that catches missing but indexing with the huge value is still a trap if misused; keeping int is cleaner."], ["Make findIndex return 0 instead of -1", "Fails: 0 is a valid index and hides failure."], ["Cast rows to int", "Fails: the issue is the sentinel type."]],
    },
  ),
  k.po(
    { id: "cpp-t3-uchar", tier: 3, title: "Minus one as a byte", concept: "Signed to unsigned char", card: "types", hint: "unsigned char interprets the same 8 bits as 0..255.", explanation: "char c = -1 stores 0xFF on common platforms; converting to unsigned char gives 255, and int(u) prints 255." },
    {
      code: "char c = -1;\nunsigned char u = c;\nstd::cout << static_cast<int>(u);",
      input: "c = -1",
      accept: ["255"],
      answer: 1,
      choices: [["-1", "Fails: unsigned char cannot hold -1."], ["255"], ["0", "Fails: the bits are all ones."], ["256", "Fails: unsigned char max is 255."]],
    },
  ),
  k.line(
    { id: "cpp-t3-boss", tier: 3, title: "Ten divided by zero", concept: "Division by zero boss", card: "number", mode: "boss", hint: "n is 0 before the division runs.", explanation: "Integer division by zero is undefined behavior and usually crashes. Check `n != 0` before dividing." },
    {
      code: "int n = 0;\nint q = 10 / n;\nstd::cout << q;",
      bugLine: 1,
      answer: 0,
      causes: [["Integer division by zero is undefined behavior", "Fails: n is 0, so 10 / n has no valid result."], ["10 cannot be divided by an int", "Fails: it can when n is non-zero."], ["q must be double", "Fails: the type is not the crash."], ["cout cannot print q", "Fails: the crash happens before printing."]],
    },
  ),

  /* ============================== TIER 4 ============================== */
  k.po(
    { id: "cpp-t4-at", tier: 4, title: "Checked access", concept: "vector::at", card: "cpp-ub-out-of-bounds", hint: "at(2) is the last valid index of a 3-item vector.", explanation: "`v.at(2)` returns the third element, 3. Unlike operator[], at() checks bounds and would throw only on an invalid index." },
    {
      code: "std::vector<int> v{1, 2, 3};\nstd::cout << v.at(2);",
      input: "v = {1, 2, 3}, index 2",
      accept: ["3"],
      answer: 1,
      choices: [["2", "Fails: indexes start at 0, so index 2 is the third item."], ["3"], ["throws out_of_range", "Fails: index 2 is valid."], ["undefined behavior", "Fails: at() checks bounds and 2 is valid."]],
    },
  ),
  k.line(
    { id: "cpp-t4-oob", tier: 4, title: "The unchecked bracket", concept: "operator[] does not check", card: "cpp-ub-out-of-bounds", hint: "v has indexes 0, 1, 2. What is v[v.size()]?", explanation: "`v[v.size()]` is index 3 on a 3-item vector, which is out of bounds and undefined behavior. Use `.at()` for a checked throw or check the index." },
    {
      code: "std::vector<int> v{1, 2, 3};\nint x = v[v.size()];\nstd::cout << x;",
      bugLine: 1,
      answer: 0,
      causes: [["`operator[]` does no bounds check, so index size() is undefined behavior", "Fails: v[3] reads past the end of the vector."], ["v.size() returns 2", "Fails: size is 3, so v[3] is OOB."], ["x must be size_t", "Fails: the type of the local does not make the read safe."], ["The vector must be sorted first", "Fails: sorting does not add an element."]],
    },
  ),
  k.pick(
    { id: "cpp-t4-dangling-ref", tier: 4, title: "The reference to a gone local", concept: "Dangling reference", card: "cpp-dangling-ref", hint: "local stops living when makeRef returns.", explanation: "Returning a reference to a local variable leaves a dangling reference; using it is undefined behavior. Return by value instead." },
    {
      code: "int& makeRef() {\n  int local = 5;\n  return local;\n}",
      answer: 1,
      choices: [["Fine: local lives until main ends", "Fails: local is destroyed when makeRef returns."], ["Undefined behavior: the returned reference outlives the local object", "Fails: any use of the reference after return is UB."], ["It always returns a reference to 0", "Fails: the value is indeterminate after destruction."], ["Compile error: references cannot be returned", "Fails: returning references is legal, just unsafe here."]],
    },
  ),
  k.line(
    { id: "cpp-t4-dangling-ptr", tier: 4, title: "The address of a gone local", concept: "Dangling pointer", card: "cpp-dangling-ref", hint: "&x points to a local that dies at return.", explanation: "`return &x;` returns the address of a destroyed local. Dereferencing it in main is undefined behavior. Return by value." },
    {
      code: "int* make() {\n  int x = 7;\n  return &x;\n}\nint main() {\n  int* p = make();\n  std::cout << *p;\n}",
      bugLine: 2,
      answer: 0,
      causes: [["Returning the address of a local leaves a dangling pointer after the function returns", "Fails: *p reads memory whose lifetime ended."], ["int cannot be returned by pointer", "Fails: pointers to int are valid types."], ["main cannot call make", "Fails: calling is legal; the result is unsafe."], ["cout cannot print through a pointer", "Fails: *p is an int."]],
    },
  ),
  k.multi(
    { id: "cpp-t4-lifetime", tier: 4, title: "The buffer that left the room", concept: "Returned local buffer", card: "cpp-dangling-ref", hint: "buffer.hpp returns &data[0] from an array local to fill().", explanation: "fill() returns a pointer to its local array, which is destroyed when fill returns. main then reads freed stack memory. Return a std::vector or std::array by value instead." },
    {
      files: [
        { name: "buffer.hpp", code: "#pragma once\nint* fill(int n);" },
        { name: "buffer.cpp", code: 'int* fill(int n) {\n  int data[4] = {1, 2, 3, 4};\n  return data;\n}' },
        { name: "main.cpp", code: 'int* p = fill(4);\nstd::cout << p[0];' },
      ],
      causeAnswer: 0,
      fixAnswer: 0,
      causes: [["`fill` returns the address of its local array, which is destroyed on return", "Fails: p points to dead stack memory when main reads p[0]."], ["fill should take a pointer", "Fails: the parameter type does not fix the local lifetime."], ["main cannot print p[0]", "Fails: the syntax is valid; the lifetime is wrong."], ["The array needs a fifth element", "Fails: the problem is lifetime, not size."]],
      fixes: [["Return `std::vector<int>` or `std::array<int, 4>` by value", "Fails: returning a pointer to the local still dangles."], ["Make the local array static", "Fails: static avoids the crash but shares mutable state across calls; returning a container is the clean fix."], ["Add `const` to the pointer", "Fails: const does not extend lifetime."], ["Copy the pointer in main", "Fails: copying a dangling pointer is still dangling."]],
    },
  ),
  k.bug(
    { id: "cpp-t4-boss", tier: 4, title: "The writer past the last slot", concept: "Out-of-bounds write boss", card: "cpp-ub-out-of-bounds", mode: "boss", hint: "n elements live at data[0]..data[n-1].", explanation: "`i <= n` writes data[n], one past the last valid slot, corrupting memory. Use `i < n`." },
    {
      code: "void fill(int* data, size_t n) {\n  for (size_t i = 0; i <= n; ++i) {\n    data[i - 1] = static_cast<int>(i);\n  }\n}",
      bugLine: 1,
      causeAnswer: 0,
      fixAnswer: 0,
      causes: [["The `<=` condition lets i reach n + 1 after starting at 0, so the last write hits data[n], one past the last valid slot", "Fails: the loop runs n + 1 times and writes data[n], which is out of bounds."], ["static_cast<int> is unsafe here", "Fails: the cast is fine; the loop runs too far."], ["data should be const", "Fails: the function writes to data."], ["n must be int", "Fails: size_t is the right count type."]],
      fixes: [["Loop with `i < n` and write `data[i] = static_cast<int>(i) + 1`", "Fails: the `<=` bound still writes past the array."], ["Allocate one extra slot", "Fails: that hides the off-by-one and still breaks callers who pass exact size."], ["Change `data[i - 1]` to `data[i + 1]`", "Fails: that is even further out of bounds."], ["Start i at -1", "Fails: size_t wraps to a huge value."]],
    },
  ),

  /* ============================== TIER 5 ============================== */
  k.po(
    { id: "cpp-t5-unique", tier: 5, title: "The smart box", concept: "unique_ptr ownership", card: "cpp-raii", hint: "unique_ptr owns its int and deletes it at scope end.", explanation: "`make_unique<int>(7)` allocates an int holding 7; `*p` prints 7 and cleanup is automatic." },
    {
      code: "auto p = std::make_unique<int>(7);\nstd::cout << *p;",
      input: "make_unique<int>(7)",
      accept: ["7"],
      answer: 1,
      choices: [["0", "Fails: the value is initialised to 7."], ["7"], ["an address", "Fails: *p dereferences to the int value."], ["compile error", "Fails: make_unique is valid C++14 and later."]],
    },
  ),
  k.bug(
    { id: "cpp-t5-leak", tier: 5, title: "The early return leak", concept: "Raw owning pointer leak", card: "cpp-raii", hint: "Who deletes buf when !ok returns early?", explanation: "buf is an owning raw pointer. The early return skips delete[], leaking the allocation. Use std::vector or unique_ptr so cleanup is automatic." },
    {
      code: "void save(bool ok) {\n  int* buf = new int[100];\n  if (!ok) return;\n  delete[] buf;\n}",
      bugLine: 1,
      causeAnswer: 0,
      fixAnswer: 0,
      causes: [["Raw `new[]` ownership is skipped by the early return, so every failed save leaks", "Fails: calling save(false) a million times leaks memory each time."], ["`new int[100]` is too small", "Fails: 100 ints are allocated; the leak is the issue."], ["delete[] must come first", "Fails: deleting before the early return would still miss the normal path unless restructured."], ["bool cannot be a parameter", "Fails: bool parameters are valid."]],
      fixes: [["Use `std::vector<int> buf(100)` or `std::make_unique<int[]>(100)`", "Fails: keeping raw new/delete skips cleanup on the early return."], ["Call delete[] before the if", "Fails: then the normal path uses a deleted buffer."], ["Remove the early return", "Fails: it changes behavior and still fails on exceptions."], ["Increase the buffer to 1000 ints", "Fails: a larger allocation leaks more."]],
    },
  ),
  k.line(
    { id: "cpp-t5-double-free", tier: 5, title: "Freed twice", concept: "Double free", card: "cpp-raii", hint: "After the first delete, p still holds the old address.", explanation: "Deleting the same pointer twice is undefined behavior and corrupts the allocator. Use unique_ptr or set p to nullptr after delete." },
    {
      code: "int* p = new int(5);\ndelete p;\ndelete p;",
      bugLine: 2,
      answer: 0,
      causes: [["The second delete frees the same allocation again, which is undefined behavior", "Fails: pointer p is not reset by delete."], ["delete cannot delete an int", "Fails: p points to a heap int."], ["The first delete is invalid", "Fails: the first delete is correct."], ["p must be const", "Fails: const would make assignment impossible, not fix the double free."]],
    },
  ),
  k.multi(
    { id: "cpp-t5-ownership", tier: 5, title: "The factory gift", concept: "Unclear ownership across files", card: "cpp-raii", hint: "factory.cpp returns new Node. Does caller.cpp ever delete it?", explanation: "The factory hands out a raw owning pointer and the caller never frees it, so every request leaks. Return `std::unique_ptr<Node>` so ownership is explicit and moved." },
    {
      files: [
        { name: "factory.hpp", code: "#pragma once\nNode* makeNode(int id);" },
        { name: "factory.cpp", code: "Node* makeNode(int id) {\n  return new Node{id};\n}" },
        { name: "caller.cpp", code: "void handle(int id) {\n  Node* n = makeNode(id);\n  use(n);\n}" },
      ],
      causeAnswer: 0,
      fixAnswer: 0,
      causes: [["A raw owning pointer crosses files with no owner deleting it, so each call leaks", "Fails: handle(1) allocates Node and never calls delete."], ["Node cannot be allocated on the heap", "Fails: new Node is valid."], ["factory.hpp must include caller.cpp", "Fails: headers should not include source files."], ["use() takes the wrong argument", "Fails: use(n) is the intended call."]],
      fixes: [["Return `std::unique_ptr<Node>` from the factory and let the caller own it", "Fails: returning Node* again leaves ownership ambiguous."], ["Document 'caller must delete' in a comment", "Fails: comments do not free memory."], ["Make Node a global object", "Fails: that avoids the factory but leaks or shares state badly."], ["Add delete at the end of handle only", "Fails: exceptions and early returns still leak, and unique_ptr is the clean guardrail."]],
    },
  ),
  k.golf(
    { id: "cpp-t5-golf", tier: 5, title: "Golf the C++ patch prompt", concept: "Memory fix prompt golf", card: "cpp-raii", hint: "Require one file, same signature, a failing sanitizer test and no raw owning new.", explanation: "A tight C++ fix prompt limits scope, keeps the ABI, asks for a regression test that runs under ASan, and bans raw owning new/delete." },
    {
      base: "You are an amazing world-class C++ grandmaster with decades of experience, please inspect this code carefully and rewrite anything that feels unsafe or old-fashioned in a clean, modern, elegant and thorough way for us.",
      budget: 76,
      pills: [
        ["file", "Touch only save() in storage.cpp"],
        ["sig", "Keep the function signature unchanged"],
        ["test", "Add one failing test that triggers the early return"],
        ["ownership", "No raw owning new or delete"],
        ["rewrite", "Rewrite the module with coroutines"],
        ["style", "Apply a new naming style everywhere"],
      ],
      required: ["file", "sig", "test", "ownership"],
      tests: [
        ["Does the AI stay scoped?", "It edits six headers and the build system.", "Only save() in storage.cpp changes."],
        ["Do callers still link?", "The signature changes and callers break.", "The signature stays identical."],
        ["Is the leak covered?", "No test for the !ok path.", "One test fails before the fix on !ok."],
        ["Did it remove raw ownership?", "It adds another new[] with manual delete.", "No raw owning new or delete remains."],
      ],
    },
  ),
  k.line(
    { id: "cpp-t5-boss", tier: 5, title: "The copied unique_ptr", concept: "unique_ptr move-only boss", card: "cpp-raii", mode: "boss", hint: "unique_ptr cannot be copied; it can only be moved.", explanation: "`unique_ptr` has a deleted copy constructor. `q = p` is a compile error. Use `std::move(p)` to transfer ownership or make a new object." },
    {
      code: "auto p = std::make_unique<int>(5);\nstd::unique_ptr<int> q = p;\nstd::cout << *q;",
      bugLine: 1,
      answer: 0,
      causes: [["`unique_ptr` is move-only; copying it is deleted at compile time", "Fails: q = p fails with use of deleted copy constructor."], ["make_unique returns a raw pointer", "Fails: it returns unique_ptr<int>."], ["int cannot be heap allocated", "Fails: int is fine on the heap."], ["cout cannot print through q", "Fails: *q is valid once ownership exists."]],
    },
  ),

  /* ============================== TIER 6 ============================== */
  k.po(
    { id: "cpp-t6-mod", tier: 6, title: "Negative remainder", concept: "Remainder sign", card: "number", hint: "C++ remainder keeps the sign of the dividend.", explanation: "-7 % 3 is -1, because the quotient truncates toward zero and the remainder keeps the sign of -7." },
    {
      code: "std::cout << (-7 % 3);",
      input: "-7 % 3",
      accept: ["-1"],
      answer: 1,
      choices: [["2", "Fails: that is Python's modulo floor behavior, not C++ remainder."], ["-1"], ["1", "Fails: the sign follows the dividend -7."], ["0", "Fails: 7 is not divisible by 3."]],
    },
  ),
  k.line(
    { id: "cpp-t6-swallow", tier: 6, title: "The test with an empty catch-all", concept: "Swallowed assertion", card: "unit-test", hint: "The catch (...) block turns any failure into a pass.", explanation: "`catch (...)` swallows the failed assertion, so runTest passes even when total({}) is wrong. Remove the catch so the failure surfaces." },
    {
      code: "void runTest() {\n  try {\n    assert(total({}) == 0);\n  } catch (...) {\n  }\n}",
      bugLine: 3,
      answer: 0,
      causes: [["`catch (...)` swallows the assertion failure, so the test always passes", "Fails: total({}) returns a wrong value and runTest still reports green."], ["assert cannot compare numbers", "Fails: assert compares values."], ["try blocks are not allowed in tests", "Fails: they are legal, just harmful here."], ["{} is not a valid vector", "Fails: `{}` builds an empty vector."]],
    },
  ),
  k.line(
    { id: "cpp-t6-oob-test", tier: 6, title: "The test that writes past its vector", concept: "Test triggers UB", card: "cpp-ub-out-of-bounds", hint: "A vector of size 3 has indexes 0, 1, 2.", explanation: "`v[3] = 1` writes one past the end of the vector, which is undefined behavior even inside a test. Use push_back or at()." },
    {
      code: "std::vector<int> v(3, 0);\nv[3] = 1;\nassert(v.size() == 3);",
      bugLine: 1,
      answer: 0,
      causes: [["`v[3]` is out of bounds for a 3-element vector and writes outside its storage", "Fails: the vector only owns indexes 0..2."], ["assert cannot check size()", "Fails: size() returns a number."], ["v(3, 0) creates four elements", "Fails: the constructor makes three elements valued 0."], ["Tests cannot use vectors", "Fails: tests can use vectors."]],
    },
  ),
  k.multi(
    { id: "cpp-t6-helper", tier: 6, title: "The helper that trusted n", concept: "Missing bounds check across files", card: "cpp-ub-out-of-bounds", hint: "test.cpp asks sumFirst for 3 items from a 2-item vector.", explanation: "sumFirst trusts its n parameter and reads v[2] on a 2-item vector. Clamp n to v.size() or check bounds in the helper." },
    {
      files: [
        { name: "array_utils.hpp", code: "#pragma once\n#include <vector>\nint sumFirst(const std::vector<int>& v, size_t n);" },
        { name: "array_utils.cpp", code: '#include "array_utils.hpp"\nint sumFirst(const std::vector<int>& v, size_t n) {\n  int s = 0;\n  for (size_t i = 0; i < n; ++i) s += v[i];\n  return s;\n}' },
        { name: "test.cpp", code: '#include "array_utils.hpp"\nstd::vector<int> v{1, 2};\nint s = sumFirst(v, 3);' },
      ],
      causeAnswer: 0,
      fixAnswer: 0,
      causes: [["The helper trusts n and reads v[i] up to n without checking against v.size()", "Fails: sumFirst(v, 3) reads v[2], which is out of bounds."], ["test.cpp has the wrong include", "Fails: the include is correct."], ["vector<int> cannot hold two values", "Fails: it holds them."], ["The sum must be double", "Fails: an int sum is fine."]],
      fixes: [["Clamp `n = std::min(n, v.size())` or bounds-check each access and return failure", "Fails: trusting n still reads past the end."], ["Pass n as an int", "Fails: the type does not validate the value."], ["Reserve v before the call", "Fails: reserve changes capacity, not size."], ["Remove the test", "Fails: the unsafe helper remains."]],
    },
  ),
  k.po(
    { id: "cpp-t6-reverse", tier: 6, title: "The reverse loop that works", concept: "Reverse iteration idiom", card: "cpp-signed-unsigned", hint: "i-- > 0 runs while the old i is greater than 0.", explanation: "The loop visits indexes 2, 1, 0 and sums 3 + 2 + 1 = 6. `i-- > 0` avoids unsigned underflow." },
    {
      code: "std::vector<int> v{1, 2, 3};\nint count = 0;\nfor (size_t i = v.size(); i-- > 0;) {\n  count += v[i];\n}\nstd::cout << count;",
      input: "v = {1, 2, 3}",
      accept: ["6"],
      answer: 1,
      choices: [["3", "Fails: it adds every element, not only the last."], ["6"], ["0", "Fails: the loop visits all three indexes."], ["infinite loop", "Fails: i-- > 0 stops after index 0."]],
    },
  ),
  k.line(
    { id: "cpp-t6-boss", tier: 6, title: "The unsigned loop that never ends", concept: "Unsigned underflow boss", card: "cpp-signed-unsigned", mode: "boss", hint: "For size_t, i >= 0 is always true.", explanation: "size_t is unsigned, so `i >= 0` never becomes false. After i == 0, --i wraps to SIZE_MAX and v[i] reads out of bounds forever." },
    {
      code: "void dump(const std::vector<int>& v) {\n  for (size_t i = v.size() - 1; i >= 0; --i) {\n    std::cout << v[i];\n  }\n}",
      bugLine: 1,
      answer: 0,
      causes: [["`size_t` is unsigned, so `i >= 0` is always true and --i underflows after 0", "Fails: for {1,2,3}, after printing v[0] the loop wraps i to SIZE_MAX."], ["vector size cannot be 3", "Fails: size 3 is fine."], ["cout cannot print in reverse", "Fails: printing order is not the issue."], ["v.size() - 1 is always negative", "Fails: for non-empty vectors it is 2 here."]],
    },
  ),

  /* ============================== TIER 7 ============================== */
  k.bug(
    { id: "cpp-t7-strcpy", tier: 7, title: "Eight bytes and a long name", concept: "Buffer overflow", card: "cpp-ub-out-of-bounds", hint: "buf holds 8 bytes. strcpy copies until the NUL byte with no limit.", explanation: "strcpy writes past buf for any name longer than 7 characters, corrupting adjacent memory. Use std::string or bounded copy that checks length." },
    {
      code: "void greet(const char* name) {\n  char buf[8];\n  strcpy(buf, name);\n  std::cout << buf;\n}",
      bugLine: 2,
      causeAnswer: 0,
      fixAnswer: 0,
      causes: [["`strcpy` copies without checking the destination size, so a long name overflows buf", "Fails: greet(\"Alexander\") writes 10 bytes including NUL into an 8-byte buffer."], ["char arrays cannot hold text", "Fails: they can hold text up to their size."], ["cout cannot print char arrays", "Fails: it prints them as strings."], ["const char* cannot be read", "Fails: reading is fine."]],
      fixes: [["Use `std::string` or check length before copying", "Fails: strcpy still overflows for long names."], ["Use snprintf with %s and sizeof(buf)", "Fails: truncation is safe only if the return value is checked; std::string is simpler and correct."], ["Change buf to 16 bytes", "Fails: a 40-character name still overflows."], ["Add a comment about max length", "Fails: comments do not bound the write."]],
    },
  ),
  k.line(
    { id: "cpp-t7-format", tier: 7, title: "The message that became a format", concept: "Format string vulnerability", card: "cpp-format-string", hint: "Which argument of printf is treated as the template?", explanation: "`printf(msg)` uses msg as the format string, so a message with %x or %s reads stack values. Use `printf(\"%s\", msg)`." },
    {
      code: "void logLine(const char* msg) {\n  printf(msg);\n}",
      bugLine: 1,
      answer: 0,
      causes: [["Untrusted msg becomes the format string, so percent specifiers read memory", "Fails: logLine(\"%x %x\") prints stack values."], ["printf cannot print const char*", "Fails: it takes const char*."], ["logLine must return a value", "Fails: void is fine."], ["printf needs a newline", "Fails: missing newline is only formatting."]],
    },
  ),
  k.line(
    { id: "cpp-t7-shell", tier: 7, title: "The log name that added a command", concept: "Command injection", card: "command-injection", hint: "system() passes the string to a shell.", explanation: "Building a shell command with the untrusted name lets `../x; rm -rf /` run as a second command. Validate the name and use filesystem APIs, not system()." },
    {
      code: 'void showLog(const std::string& name) {\n  std::string cmd = "cat /logs/" + name;\n  system(cmd.c_str());\n}',
      bugLine: 2,
      answer: 0,
      causes: [["`system` runs the string through a shell, so shell syntax in name executes extra commands", "Fails: name `x; id` runs id after cat."], ["std::string cannot be concatenated", "Fails: + on std::string works."], ["c_str returns a copy", "Fails: c_str returns a pointer to the buffer."], ["cat cannot read /logs", "Fails: the command runs with app permissions."]],
    },
  ),
  k.multi(
    { id: "cpp-t7-copy", tier: 7, title: "The vector copied on every call", concept: "Pass-by-value cost", card: "cpp-cache-locality", hint: "processor.hpp takes std::vector<int> by value. main.cpp calls it in a tight loop.", explanation: "Taking the vector by value copies its whole buffer on every call. In a hot loop that dominates runtime. Pass by const reference." },
    {
      files: [
        { name: "processor.hpp", code: "#pragma once\n#include <vector>\nlong long sum(std::vector<int> rows);" },
        { name: "processor.cpp", code: '#include "processor.hpp"\nlong long sum(std::vector<int> rows) {\n  long long total = 0;\n  for (int x : rows) total += x;\n  return total;\n}' },
        { name: "main.cpp", code: "for (int i = 0; i < 100000; ++i) {\n  total += sum(rows);\n}" },
      ],
      causeAnswer: 0,
      fixAnswer: 0,
      causes: [["The function takes the vector by value, so every call copies the whole buffer", "Fails: 100,000 calls copy 100,000 buffers for a read-only sum."], ["long long is slower than int", "Fails: the copy is the dominant cost."], ["range-for always copies", "Fails: x is copied, but that is tiny; the vector parameter is the problem."], ["main.cpp calls sum too often", "Fails: the call count is intended; the per-call copy is the bug."]],
      fixes: [["Take `const std::vector<int>& rows` in the header and source", "Fails: by value keeps copying on every call."], ["Call sum only once", "Fails: that changes the workload instead of the function."], ["Reserve rows before the loop", "Fails: reserve does not stop by-value copies."], ["Return int instead of long long", "Fails: narrowing the result does not fix the copies."]],
    },
  ),
  k.bug(
    { id: "cpp-t7-sort", tier: 7, title: "The sort that compares both ways", concept: "Invalid comparator", card: "cpp-comparator-ub", hint: "A comparator must return false when a equals b.", explanation: "`a <= b` returns true for equal elements, breaking strict weak ordering. std::sort then has undefined behavior. Use `a < b`." },
    {
      code: "std::sort(v.begin(), v.end(), [](int a, int b) {\n  return a <= b;\n});",
      bugLine: 1,
      causeAnswer: 0,
      fixAnswer: 0,
      causes: [["`a <= b` breaks strict weak ordering, so std::sort has undefined behavior", "Fails: with duplicates the comparator says each equal element precedes the other."], ["Lambda comparators are not allowed", "Fails: std::sort accepts lambdas."], ["sort must receive pointers", "Fails: iterators are correct."], ["int cannot be compared with <=", "Fails: <= works; the ordering rule is the problem."]],
      fixes: [["Use `return a < b;`", "Fails: <= still violates strict weak ordering."], ["Reverse to `return a >= b;`", "Fails: >= also returns true for equals."], ["Remove the comparator", "Fails: that sorts ascending only and does not fix the stated intent if custom order is needed."], ["Cast a and b to long long", "Fails: the comparison rule is still wrong."]],
    },
  ),
  k.bug(
    { id: "cpp-t7-boss", tier: 7, title: "The pointer that lived too long", concept: "Use after free boss", card: "cpp-dangling-ref", mode: "boss", hint: "delete p ends the int's lifetime. What does line 3 read?", explanation: "After `delete p`, p is a dangling pointer. `*p` is use-after-free and undefined behavior. Use unique_ptr or do not read after delete." },
    {
      code: "int* p = new int(42);\ndelete p;\nstd::cout << *p;",
      bugLine: 2,
      causeAnswer: 0,
      fixAnswer: 0,
      causes: [["`*p` reads memory after `delete p` freed it, which is use-after-free", "Fails: the read happens after the object's lifetime ended."], ["delete p must come after cout", "Fails: moving delete later would fix this tiny program but is not a general ownership fix."], ["new int(42) is invalid", "Fails: that allocates an int with value 42."], ["cout cannot print pointers", "Fails: *p is an int."]],
      fixes: [["Use `auto p = std::make_unique<int>(42)` and print `*p` before scope end", "Fails: raw delete followed by a read remains use-after-free."], ["Set p = nullptr before the read", "Fails: dereferencing nullptr is still UB and now crashes for sure."], ["Print `p` instead of `*p`", "Fails: it prints the dangling address instead of fixing use-after-free."], ["Delete p twice", "Fails: double free is another UB."]],
    },
  ),

  /* ============================== TIER 8 ============================== */
  k.multi(
    { id: "cpp-t8-upstream", tier: 8, title: "The upstream cents that got divided", concept: "Upstream money contract", card: "types", hint: "payload.json gives amount_cents 1999. api.cpp divides by 100 into an int.", explanation: "The upstream contract is integer cents (1999). api.cpp divides by 100 as if converting to dollars, truncates to 19, and ledger records 19 cents. Keep money in integer cents end to end." },
    {
      files: [
        { name: "payload.json", lang: "plain", code: '{"order_id": 42, "amount_cents": 1999, "currency": "USD"}' },
        { name: "api.cpp", code: "int toCents(const Payload& p) {\n  double amount = p.amount_cents;\n  return static_cast<int>(amount / 100);\n}" },
        { name: "ledger.cpp", code: "void record(const Payload& p) {\n  writeLedger(p.order_id, toCents(p));\n}" },
      ],
      causeAnswer: 0,
      fixAnswer: 0,
      causes: [["api.cpp divides already-cent values by 100 and truncates, so 1999 cents becomes 19", "Fails: the ledger receives 19 cents for a $19.99 order."], ["payload.json stores currency as text", "Fails: USD is fine; the amount unit is the bug."], ["ledger.cpp should multiply by 100", "Fails: that would turn 19 into 1900, still wrong."], ["writeLedger takes an int", "Fails: the value passed to it is wrong."]],
      fixes: [["Keep cents in an integer type: `return p.amount_cents;` as int64_t", "Fails: dividing by 100 loses 99 cents and the unit."], ["Use double dollars everywhere", "Fails: float money loses precision."], ["Round after dividing by 100", "Fails: 19.99 rounded to 20, then stored as cents is still wrong."], ["Multiply by 100 before reading", "Fails: 1999 * 100 is a 100x overcharge."]],
    },
  ),
  k.line(
    { id: "cpp-t8-race", tier: 8, title: "Two threads, one counter", concept: "Data race", card: "cpp-race", hint: "counter++ is read, add, write; two threads can interleave.", explanation: "Unsynchronised `counter++` from two threads is a data race and undefined behavior, losing updates. Use `std::atomic<int>` or a mutex." },
    {
      code: "int counter = 0;\nvoid worker() {\n  for (int i = 0; i < 10000; ++i) {\n    counter++;\n  }\n}\nstd::thread a(worker), b(worker);",
      bugLine: 3,
      answer: 0,
      causes: [["Two threads increment the same plain int with no synchronisation, so the result is a data race and updates are lost", "Fails: the final counter is often below 20000."], ["std::thread cannot run a free function", "Fails: it can."], ["10000 is too large for a loop", "Fails: the loop size is fine."], ["counter must be const", "Fails: a const counter cannot be incremented."]],
    },
  ),
  k.pick(
    { id: "cpp-t8-smart", tier: 8, title: "The safest return for a new object", concept: "Ownership design", card: "cpp-raii", hint: "Which return type makes ownership explicit and leak-free?", explanation: "Returning `std::unique_ptr<Node>` states that the caller owns the node, moves it with zero extra cost, and frees it automatically. Raw new returns leave ownership unclear." },
    {
      choices: [["Return std::unique_ptr<Node> by value and create it with std::make_unique", "Fails: returning raw Node* leaves ownership unclear and leaks unless callers guess."], ["Return Node* and document that callers must delete", "Fails: comment-based ownership leaks on early return and exceptions."], ["Return Node by reference to a static local", "Fails: shared mutable state and surprising lifetimes."], ["Return void and set a global pointer", "Fails: globals hide ownership and break with concurrency."]],
      answer: 0,
    },
  ),
  k.golf(
    { id: "cpp-t8-golf", tier: 8, title: "Golf the sanitizer incident prompt", concept: "Memory audit prompt golf", card: "cpp-raii", hint: "Require ASan proof, one root cause, a minimal patch and a regression test.", explanation: "A testable memory-audit prompt asks for the sanitizer trace line, one root cause, a minimal patch that removes the unsafe ownership, and a regression test." },
    {
      base: "You are a brilliant, world-class C++ systems wizard, please look at this crash report with great care and write a very thorough, friendly and inspiring analysis of everything that could possibly go wrong in this codebase for us.",
      budget: 80,
      pills: [
        ["trace", "Quote the exact ASan line that names the broken address"],
        ["rca", "Name one root cause and the object lifetime it violates"],
        ["patch", "Give a minimal patch with no new raw owning pointers"],
        ["test", "Add one regression test that fails before the patch"],
        ["rewrite", "Rewrite the service in Rust"],
        ["style", "Reformat every file with a new style guide"],
      ],
      required: ["trace", "rca", "patch", "test"],
      tests: [
        ["Is the sanitizer evidence quoted?", "It guesses without reading the ASan output.", "The exact ASan line is quoted."],
        ["Is the lifetime bug named?", "It says 'memory issue' vaguely.", "One root cause names the violated lifetime."],
        ["Is the patch safe?", "It adds another raw new and delete.", "Minimal patch with no new raw owning pointers."],
        ["Can the fix be proven?", "No regression test is added.", "One regression test fails before the patch."],
      ],
    },
  ),
  k.po(
    { id: "cpp-t8-ref", tier: 8, title: "Reference writes through", concept: "Reference aliasing", card: "cpp-dangling-ref", hint: "r is another name for x, not a copy.", explanation: "`r = 9` assigns through the reference to x, so x becomes 9." },
    {
      code: "int x = 5;\nint& r = x;\nr = 9;\nstd::cout << x;",
      input: "x = 5, r aliases x",
      accept: ["9"],
      answer: 1,
      choices: [["5", "Fails: r refers to x, so assigning r changes x."], ["9"], ["compile error", "Fails: a non-const reference to an lvalue is valid."], ["0", "Fails: no zero appears here."]],
    },
  ),
  k.multi(
    {
      id: "cpp-t8-boss", tier: 8, title: "The capstone: cents multiplied twice", concept: "Tier 8 cross-boundary capstone", card: "cpp-signed-overflow", mode: "boss", capstone: true, auditLens: "C++ unit, overflow & ownership audit", hint: "payload.json says amount_cents. Trace billing.cpp and ledger.cpp: what unit does makeCharge expect, and what does it return?", explanation: "Upstream sends `amount_cents: 1999` (already cents). billing.cpp's `makeCharge` multiplies `amountCents` by 100 as if it were dollars, so the charge becomes 199900 cents ($1,999 for a $19.99 order). ledger.cpp trusts the struct and writes it. Fix the unit contract at the boundary: accept cents as `int64_t`, do not multiply by 100, validate the range before calling ledger, and let ledger read the already-cent value.",
    },
    {
      files: [
        { name: "payload.json", lang: "plain", code: '{"order_id": 42, "amount_cents": 1999, "currency": "USD"}' },
        { name: "billing.cpp", code: "struct Charge { int id; long long cents; };\n\nCharge makeCharge(int orderId, int amountCents) {\n  return {orderId, static_cast<long long>(amountCents) * 100};\n}" },
        { name: "ledger.cpp", code: "bool record(const Payload& p) {\n  Charge c = makeCharge(p.order_id, p.amount_cents);\n  return writeLedger(c.id, c.cents);\n}" },
      ],
      causeAnswer: 0,
      fixAnswer: 0,
      causes: [["Upstream sends cents but makeCharge multiplies by 100 again, so 1999 cents becomes 199900 cents", "Fails: a $19.99 order writes $1,999 to the ledger."], ["ledger.cpp uses the wrong field name order_id", "Fails: payload.json has order_id, so the id matches."], ["long long cannot hold cents", "Fails: long long holds far more than 1999."], ["currency must be lowercase in C++", "Fails: currency is unrelated to the 100x error."]],
      fixes: [["Treat amountCents as cents: `return {orderId, amountCents};`, validate non-negative and use int64_t without multiplying", "Fails: keeping * 100 repeats the 100x overcharge."], ["Change ledger to divide by 100", "Fails: that turns 199900 into 1999 only if it is also changed everywhere, but the bug is in makeCharge's contract."], ["Store dollars as double instead", "Fails: float money loses precision and still crosses the boundary wrong."], ["Send amount in dollars from payload.json", "Fails: that breaks the upstream cents contract; fix the parser instead."]],
    },
  ),
];

const tierMeta: Omit<CurriculumTier, "rank">[] = [
  { id: 1, name: "C++: types, characters & first bounds", title: "Know what the machine stores", goal: "Trace integer division, character promotion, uninitialised locals and loop bounds.", idioms: ["int vs size_t", "uninitialised locals"], skills: ["integer division", "char promotion", "vector indexing", "loop bounds"], accent: "amber", icon: "sprout", bossId: "cpp-t1-boss" },
  { id: 2, name: "C++: overflow, arrays & the header contract", title: "Wrap, copy and link correctly", goal: "Separate unsigned wrapping from signed UB and match declarations with definitions.", idioms: ["signed overflow is UB", "vector reallocation"], skills: ["unsigned wrap", "signed overflow", "range-for invalidation", "header/definition matching"], accent: "amber", icon: "boxes", bossId: "cpp-t2-boss" },
  { id: 3, name: "C++ bugs: types, nulls & compile errors", title: "Catch it at compile or crash time", goal: "Spot const errors, uninitialised reads, null dereferences and signed/unsigned sentinel bugs.", idioms: ["int vs size_t", "null dereference"], skills: ["const correctness", "zero-initialisation", "signed sentinels", "division by zero"], accent: "coral", icon: "search", bossId: "cpp-t3-boss" },
  { id: 4, name: "C++ traps: bounds, UB & dangling handles", title: "No bounds check, no promise", goal: "Recognise out-of-bounds access, dangling pointers/references and unchecked operator[].", idioms: ["UB on out-of-bounds indexing", "dangling pointers & references"], skills: ["operator[] vs at()", "lifetime ends", "return by value", "memory reads"], accent: "coral", icon: "alert-triangle", bossId: "cpp-t4-boss" },
  { id: 5, name: "C++ ownership, RAII & fix specs", title: "Let destructors clean up", goal: "Replace raw new/delete with RAII and write minimal, testable fix prompts.", idioms: ["RAII & smart pointers", "raw new/delete leaks"], skills: ["unique_ptr", "early-return leaks", "double free", "ownership transfer"], accent: "amber", icon: "wrench", bossId: "cpp-t5-boss" },
  { id: 6, name: "C++ tests, unsigned loops & failure proofs", title: "Prove the edge case", goal: "Catch swallowed assertions, test-triggered UB, unchecked helper bounds and unsigned underflow loops.", idioms: ["unsigned underflow", "test assertions"], skills: ["swallowed checks", "bounds checking", "reverse loops", "regression tests"], accent: "amber", icon: "shield", bossId: "cpp-t6-boss" },
  { id: 7, name: "C++ security, memory & locality audit", title: "Find the flaws sanitizers miss", goal: "Audit buffer overflow, format strings, command injection, pass-by-value copies, invalid comparators and use-after-free.", idioms: ["allocator & cache locality", "use-after-free"], skills: ["bounded copies", "format arguments", "strict weak ordering", "const references"], accent: "coral", icon: "shield-alert", bossId: "cpp-t7-boss" },
  { id: 8, name: "C++ incident review & capstone", title: "Sign off the machine contract", goal: "Trace integer cents across boundaries, data races, ownership and sanitizer evidence.", idioms: ["data races", "cross-boundary unit contracts"], skills: ["thread safety", "std::atomic", "ASan reasoning", "upstream/downstream sign-off"], accent: "amber", icon: "crown", bossId: "cpp-t8-boss", capstoneId: "cpp-t8-boss", auditLens: "C++ unit, overflow & ownership audit" },
];

const calibration = [
  k.po(
    { id: "cpp-cal-1", tier: 0, title: "Calibration: integer division", concept: "Calibration", hint: "Both values are int.", explanation: "5 / 2 truncates to 2." },
    { code: "std::cout << 5 / 2;", input: "5 / 2", accept: ["2"], answer: 1, choices: [["2.5", "Fails: both operands are int."], ["2"], ["3", "Fails: integer division truncates toward zero."], ["1", "Fails: 5 / 2 is 2."]] },
  ),
  k.po(
    { id: "cpp-cal-2", tier: 0, title: "Calibration: vector size", concept: "Calibration", hint: "Count the initializer values.", explanation: "The vector holds three ints." },
    { code: "std::vector<int> v{1, 2, 3};\nstd::cout << v.size();", input: "v = {1, 2, 3}", accept: ["3"], answer: 1, choices: [["2", "Fails: there are three items."], ["3"], ["4", "Fails: size is not capacity and there are three."], ["0", "Fails: v is not empty."]] },
  ),
  k.po(
    { id: "cpp-cal-3", tier: 0, title: "Calibration: initialised sum", concept: "Calibration", hint: "sum starts at 1.", explanation: "sum starts at 1 and adds 2, giving 3." },
    { code: "int sum = 1;\nsum += 2;\nstd::cout << sum;", input: "sum = 1; sum += 2", accept: ["3"], answer: 0, choices: [["3"], ["2", "Fails: the initial 1 is included."], ["1", "Fails: += adds 2."], ["garbage", "Fails: sum is initialised."]] },
  ),
];

export const CPP_CURRICULUM: LanguageCurriculum = {
  id: "cpp",
  label: "C++",
  short: "cpp",
  track: "coding",
  tierCount: 8,
  primaryLens: "unit, overflow & ownership audit",
  accent: "amber",
  tiers: tierMeta.map((t) => ({ ...t, rank: RANKS[t.id - 1] })),
  drills,
  calibration,
  flashcards,
};
