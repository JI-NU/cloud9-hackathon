# Leave a Trap guidelines

`docs/DESIGN.md` explains the game and why it is the way it is.

- Vanilla JavaScript as classic `<script src>` scripts that run on `file://`. No ES modules, no `fetch`, no dependencies, no build step, no network.
- `js/core.js` holds the rules. Every trap is a pure function of the tick (60 per second), so a room can be searched and proven. No `Date`, no `Math.random`, no DOM in there.
- Every logic file attaches itself to the global (`root.NAME = ...`, see the last lines of `js/names.js`), loads the core like `js/store.js` does, and also sets `module.exports`, so that `node --test` can load it.
- Tests: `node --test` (`node:test`, `node:assert`). Keep them green and fast (the whole suite under a minute). When a number matters, the test prints what it measured.
- Mouse only. English UI, short imperative phrases.
- Original names, shapes and sounds only: no third-party names, logos, characters or audio. Sound is synthesised.
- Whatever comes from `localStorage` is checked when it is read. A damaged value must never break a page.
- The machine runs unattended all day: nothing may grow without a limit.
- Style: ES5 (`var`, `function`), comments say why. New files: readable lines, 120 characters at most.
- Work in small steps: never write more than about 80 lines in one edit, and run the tests after each step.
