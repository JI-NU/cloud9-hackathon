# Clutch Beat guidelines

`docs/DESIGN.md` is the spec (see §1 for hard constraints).

- Vanilla JavaScript as classic `<script src>` scripts that work on `file://`: no ES modules, no `fetch`.
- No dependencies, no build step, no network requests at runtime.
- Game logic is pure (no DOM) and lives in `src/logic/`; each file attaches to `window.CB` and also sets `module.exports`.
- Test with `node --test` (`node:test`, `node:assert`).
- Mouse only (pointer events).
- All UI text is in English.
- No third-party names, logos, characters or assets.
