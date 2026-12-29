# Hold the Angle guidelines

`docs/DESIGN.md` is the spec (section 1 lists the hard constraints).

- Vanilla JavaScript as classic `<script src>` scripts that run on `file://`. No ES modules, no `fetch`, no dependencies, no build step, no network.
- Rules are pure and deterministic (fixed 60 Hz tick, seeded RNG, no `Date`, no `Math.random`) and live in `js/core/`. Each core file attaches to `HTA` (`root.HTA = root.HTA || {}`) and also sets `module.exports`.
- Rendering and DOM code live outside `js/core/` and never change the rules.
- Tests: `node --test` (`node:test`, `node:assert`). Keep them green.
- Mouse only (pointer events). English UI, short imperative phrases.
- Original names, shapes and sounds only: no third-party names, logos, characters, maps or audio. Sound is synthesised with WebAudio.
- Anything stored in `localStorage` must be validated when read; a damaged value must never break the game.
- The page must survive running unattended all day: no unbounded arrays, timers or audio nodes.
