# Junie at work: 01_ghost

23 December 2026, 11:43:09 to 11:45:29 (Japan time). The prompt: [01_ghost.md](../junie-prompts/01_ghost.md)  
Model: claude-sonnet-5-6, with small side jobs for claude-haiku-5-5. 0.31 million tokens, 0.40 US dollars.

This is the record that Junie CLI kept of its run, put in order by a script. The words, the numbers and the times are untouched.

- A time in a heading is the moment at which Junie had decided on a step. The results came seconds or minutes later.
- **On the screen** is what Junie told us while it worked. **Notes** are what it writes down for itself while it thinks.
- *Terminal:* is the one-sentence summary that the terminal prints after a step. A small side model writes these, and they are not always right.
- A ☞ marks a passage that [AI_SHOWCASE.md](../../AI_SHOWCASE.md) links to. These marks are ours.
- Junie often writes the same thought down several times. We left that as it was.
- Left out are the contents of the files that it opened and wrote, what the terminal said about opened files, and remarks about the form of its own messages.
- `[...]` marks a cut in a long command or a long output. The paths and the user name of our computer are replaced.

## 11:43:14

- opened `docs/DESIGN.md`
- listed the files of `.`

## 11:43:18

**On the screen**

> I'm checking the project's package.json and Node version, since my work is limited to js/core/ghost.js and tests/ghost.test.js and I need to confirm the environment before writing anything.

**Notes**

> I'm checking the guidelines file at .junie/guidelines.md, which is already provided. The docs/junie-prompts/01_ghost.md file is likely the task itself, so I don't need to open it. Next I'll look at package.json and any existing JS files.

**Notes**

> The spec and task limit me to `js/core/ghost.js` and `tests/ghost.test.js`, so before writing anything I'm checking `package.json` and the Node version.

```sh
$ cat package.json; node --version; git status --short; ls js js/core tests assets
```

```
{"name":"hold-the-angle","private":true,"scripts":{"test":"node --test tests/"}}
v20.19.1
?? .junie/
?? docs/
?? package.json
assets:

js:
core

js/core:

tests:
```

*Terminal:* The bash command ran successfully, showing a private package.json with a test script, Node.js v20.19.1, untracked \`.junie/\`, \`docs/\`, and \`package.json\` entries in git, and empty \`assets\`, \`js/core\`, and \`tests\` directories.

## 11:45:06

**On the screen**

> I've settled on a length-prefixed, checksummed ghost format with validation rules and recorder limits, and confirmed Node's test runner will pick up the test file. I'm now writing the test file, starting with the rejection cases and the seeded random generator for fuzzing.

**Notes**

> I've confirmed that Node 20's `node --test tests/` will pick up `ghost.test.js`, so that part is settled. Next I'm deciding on the encoded format, a pipe-delimited string with a name field that needs escaping, and I'm weighing whether encodeURIComponent is the right tool for it.
>
> I'm weighing how to make the name field safe: encodeURIComponent would throw on lone surrogates, so I'm leaning toward a length-prefixed name instead. For truncation, <a name="checksum"></a>☞ I'm planning a terminator plus a checksum over the body so that a cut-off string gets rejected.
>
> <a name="fresh-checksum"></a>☞ I'm now weighing whether the fuzz test should recompute the checksum on mutated strings, so the parser's structural checks actually get exercised rather than being masked by checksum rejections. I'm also wondering what encode should do with an invalid ghost: whether it should write it through so decode can reject it, or refuse it outright.
>
> Now I'm checking how the recorder should handle out-of-range values, so that finish() always gives a valid, decodable ghost. I'm planning to clamp the name to 24 characters, bound the coordinates, and cap the path and the shots per slot, since wild shots can only fire so often over a capped path.
>
> I'm setting the validity rules for the ghost fields: name at most 24 characters, seed as a safe integer with a fallback to 0, and points as an integer within ±1,000,000, with total required to equal their sum.
>
> I'm settling the per-field limits now: rt and appear as integers within 0 to 99,999 ticks, held as a boolean, and the ax, ay and path coordinates within ±1,600. The path has to hold an even number of values and at most 2,000 samples, and each shot is a tick paired with an outcome.
>
> I'm weighing whether the player should sort shots by tick for robustness, or just keep the stored order, since the recorder already writes them chronologically.
>
> I'm sorting the shots in the player as a precaution, since a hand-written default ghost might not be in time order. I'll filter and sort there, then move on to the negative zero case.
>
> I'm checking how -0 behaves, since Math.round(-0.3) gives -0 and deepStrictEqual treats it as different from 0. The recorder should normalize it to 0, and I'll document that.
>
> I'm settling the edge cases for the caller's inputs: a NaN coordinate becomes 0, while an infinite one clamps to the ±1600 bound. Object key order doesn't matter for the comparison, and extra keys on a ghost simply get dropped on encode, so those don't affect round-tripping. I'm also sketching the string layout, a header with the version and name, then the seed, total, and slot count, and finally the checksum, with each slot's fields separated by commas.
>
> Now I'm working out the path encoding, storing each sample as a delta from the previous one and packing the integers into variable-length characters.
>
> I'm settling the encoding details now: the path deltas get packed into variable-length characters from a URL-safe alphabet, with `;`, `,`, `|` and `~` kept out of it so they can serve as delimiters. I'm also considering whether to reject non-canonical numbers during decode, which would keep the strings unambiguous.
>
> I'm checking the checksum scheme now: FNV-1a over the body with 8 hex digits, parsed from a fixed `~` position at the end, so a truncated string fails the match.
>
> I'm settling a maximum text length of about 1,000,000 characters, since a worst-case ghost with 64 slots and 2,000 samples per slot still fits under 900k, so decode can reject oversized strings early. I'm also checking the header next, starting with a version tag.
>
> I'm settling on a header that starts with a version tag, so the format can change later, and I'm checking that the version field is validated on decode.
>
> Now I'm settling how the player handles a missing or invalid ghost, leaning toward a small guard that falls back to zero slots rather than building a validator into createPlayer.
>
> I'm now deciding what encode should do with an invalid ghost, leaning toward writing it out anyway so that decode can reject it, since a non-integer path value would otherwise get silently truncated by the bit operations.
>
> I'm working through how the recorder handles slot ordering and whether an out-of-order index needs special treatment.
>
> I'm settling on the rule for out-of-order slots: a slot gets recorded only when its index matches the next free position, so positions always equal indices and nothing shifts.
>
> I'm settling the slot rule: a begin is accepted only when its index matches the next free position, and I'm treating a re-begin of the same index after an unfinished slot as a valid restart. Sampling keeps every other tick of the path, stopping at 4,000 entries, and shots are capped at 256 per slot with ticks clamped to the valid range.
>
> I'm settling what `finish()` returns: a deep copy, so later calls can't change it, with any unfinished slot left out and the total set to the sum of the points. Then for the player, I'm checking how `info(index)` handles a non-integer or odd index, since `slots[1.5]` or `slots["length"]` would not give a real slot.
>
> I'm settling the player's lookups: an index is only used if it's a real integer, and `at` interpolates between neighbouring samples without rounding, with out-of-range ticks clamped to the first or last sample. Next I'm writing the validation check for a ghost, covering the version, the name length, the seed, and the total.
>
> Now I'm writing the decode function, starting with the checksum check and the header parse that pulls out the name length.
>
> Still writing the decode function...
>
> Still writing the decode function...
>
> Still writing the module wrapper and the test setup...
>
> Now I'm writing the test for the rejection cases, starting with the non-string inputs like undefined, null, numbers, and plain objects and arrays.
>
> I'm now writing the rejection tests: non-string inputs, truncated strings, a wrong version tag, too many slots or path samples, boundary values that should still be accepted, and out-of-range fields. Then I'll add fuzzing with random edits, some of which re-sign the checksum, and a check that recording the same input twice gives identical output.
>
> Writing the seeded random generator next, then the test file.

**Notes**

> The project is nearly empty with no existing core style to follow, so I'll write the module first using a length-prefixed format with zigzag path deltas and a checksum, plus a recorder that sanitizes input.

- wrote `js/core/ghost.js` (303 lines). *Terminal:* A new file implementing the ghost recording, encoding, decoding, and playback core was created in the project's core JavaScript directory.
- wrote `tests/ghost.test.js` (350 lines). *Terminal:* A new test file containing 351 lines of tests for the ghost encoding, decoding, recording, and playback module was created.

## 11:45:12

**Notes**

> I'm flagging a redundant `+ ''` in the test's encode call to drop, and I want to confirm the round-trip limit test stays within the maximum text size. I also think the null value slot in decode is fine as written. Next I'll run the tests.

**Notes**

> I created js/core/ghost.js and its tests, including re-signed damaged strings so the fuzz test reaches the parser; I'm dropping a redundant `+ ''` and then running the suite.

- changed `tests/ghost.test.js`. *Terminal:* The search-and-replace in the ghost test file removed the trailing string concatenation from the \`Ghost.encode(handMade())\` call, and the file was updated.

```sh
$ node --test tests/ghost.test.js; git status --short --untracked-files=all
```

```
TAP version 13
# Subtest: classic script defines only HTA
ok 1 - classic script defines only HTA
  ---
  duration_ms: 1.594194
  ...
# Subtest: round trip of a hand-made ghost
ok 2 - round trip of a hand-made ghost
  ---
  duration_ms: 0.814625
  ...
# Subtest: round trip of 200 pseudo-random ghosts
ok 3 - round trip of 200 pseudo-random ghosts
  ---
  duration_ms: 54.065781
  ...
# Subtest: round trip at the limits
ok 4 - round trip at the limits
  ---
  duration_ms: 33.932344
  ...
# Subtest: a realistic 26-slot run is under 40,000 characters
ok 5 - a realistic 26-slot run is under 40,000 characters
  ---
  duration_ms: 5.147908
  ...
# 90-200 ticks per slot: 4606 characters
# 200 ticks per slot: 6236 characters
# Subtest: recorder keeps every 2nd sample, clamps and rounds
ok 6 - recorder keeps every 2nd sample, clamps and rounds
  ---
  duration_ms: 0.146609
  ...
# Subtest: recorder computes the total and drops an unfinished slot
ok 7 - recorder computes the total and drops an unfinished slot
  ---
  duration_ms: 0.136829
  ...
# Subtest: recorder output is bounded and always decodes
ok 8 - recorder output is bounded and always decodes
  ---
  duration_ms: 1.336194
  ...
# Subtest: recorder ignores an out-of-order slot and finish returns a copy
ok 9 - recorder ignores an out-of-order slot and finish returns a copy
  ---
  duration_ms: 0.231982
  ...
# Subtest: player reports slots and info
ok 10 - player reports slots and info
  ---
  duration_ms: 0.223275
  ...
# Subtest: player interpolates and clamps
ok 11 - player interpolates and clamps
  ---
  duration_ms: 0.155958
  ...
# Subtest: player returns shots in a half-open window
ok 12 - player returns shots in a half-open window
  ---
  duration_ms: 0.123182
  ...
# Subtest: decode rejects non-strings and the empty string
ok 13 - decode rejects non-strings and the empty string
  ---
  duration_ms: 0.095139
  ...
[... 21 lines]
ok 18 - recording the same input twice gives identical strings
  ---
  duration_ms: 1.417804
  ...
1..18
# tests 18
# suites 0
# pass 18
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 166.441963
?? .junie/guidelines.md
?? docs/DESIGN.md
?? docs/junie-prompts/01_ghost.md
?? js/core/ghost.js
?? js/core/rng.js
?? js/core/schedule.js
?? js/core/site.js
?? package.json
?? tests/ghost.test.js
```

*Terminal:* The ghost test suite ran with exit code 0 and reported passing subtests, and git status lists the new untracked project files, including the ghost module and its test file.

## 11:45:17

**Notes**

> Eighteen tests pass, and the other files, rng.js, schedule.js, and site.js, belong to someone else, so I'm leaving them alone. The open question is whether to run `node --test tests/` across the whole directory. The task documents that exact command, and since only ghost.test.js exists right now, running it would confirm the documented invocation actually works on Node 20.19.
>
> Next I want to check the style of rng.js, since the other core files are being written in parallel, and then run the documented `node --test tests/` command as a read-only confirmation before submitting.

**Notes**

> All 18 ghost tests pass, and the 26-slot run encodes to 4,606 characters. Next I'll check the export convention in rng.js, schedule.js and site.js, which appeared from the parallel work, and then run the project's test command.

```sh
$ head -n 20 js/core/rng.js; tail -n 8 js/core/rng.js; node --test tests/ 2>&1 | tail -n 10
```

```
// Seeded pseudo-random generator (mulberry32). Pure; no Math.random anywhere in js/core.
(function (root) {
  var HTA = root.HTA = root.HTA || {};
  function create(seed) {
    var a = (seed >>> 0) || 1;
    function next() {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    }
    return {
      next: next,
      int: function (lo, hi) { return lo + Math.floor(next() * (hi - lo + 1)); },
      pick: function (arr) { return arr[Math.floor(next() * arr.length)]; }
    };
  }
  HTA.Rng = { create: create };
  if (typeof module !== 'undefined' && module.exports) module.exports = HTA.Rng;
      next: next,
      int: function (lo, hi) { return lo + Math.floor(next() * (hi - lo + 1)); },
      pick: function (arr) { return arr[Math.floor(next() * arr.length)]; }
    };
  }
  HTA.Rng = { create: create };
  if (typeof module !== 'undefined' && module.exports) module.exports = HTA.Rng;
})(typeof window !== 'undefined' ? window : globalThis);
  ...
1..18
# tests 18
# suites 0
# pass 18
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 166.269318
```

*Terminal:* The bash command displayed parts of the seeded random generator file and ran the test suite, which reported 18 tests passing with 0 failures.

## 11:45:26

**Notes**

> I'm working out which limits to document, and I've noticed that the worst-case size stays well under the 40k target. Path data for 26 slots of 200 ticks can't exceed about 15,600 characters, so the total should land around 17,000 with headers.

**Notes**

> `node --test tests/` passes all 18 tests, and rng.js follows the same pattern as ghost.js, so the work is done; I'm submitting the summary now.

**The closing report**

> I wrote the ghost core (recorder, encode/decode and player) with its tests, touching only `js/core/ghost.js` and `tests/ghost.test.js`.
>
> ### Changes
> - **Format:** `HTAG|1|…`, documented at the top of the file, with a length-prefixed name, one `;`-terminated record per slot and a checksum. Paths are stored as variable-length base64url deltas, so small mouse movements take one character per axis, and the checksum catches truncated or damaged strings that would still parse.
> - **Safety:** the recorder rounds, clamps and caps its input so that what it records always decodes. `decode` returns `null` for invalid input.
>
> ### Verification
> - `node --test tests/` passes all 18 tests, including fuzzing with both stale and recomputed checksums, so the parser itself is exercised.
> - **Size:** a realistic 26-slot run is 4,606 characters (6,236 with every slot at 200 ticks), against the 40,000 limit. These are synthetic mouse paths, but path data for 26 such slots can't exceed 15,600 characters however erratic the mouse is.
>
> ### Notes
> - **Slot order:** `beginSlot` with any index other than the next one is ignored, so stored positions always match slot numbers. If a slot is never ended and the caller moves on to the next index, nothing after it is recorded.
> - **My own choices:** the spec didn't set limits for shots per slot (256), ticks (99,999), points (±1,000,000) or seeds (safe integers), so check these against your callers. `encode` and `createPlayer` expect a valid ghost, such as one from `finish()` or a non-null `decode` result.
