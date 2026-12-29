const test = require('node:test');
const assert = require('node:assert');
const Rival = require('../js/core/rival.js');
const GhostArt = require('../js/ghostart.js');
const Duel = require('../js/core/duel.js');
const Bot = require('../js/core/bot.js');
const Ghost = require('../js/core/ghost.js');

const MOODS = ['calm', 'smug', 'laugh', 'shock', 'angry', 'worried', 'oops'];
const end = (winner, you = 100, ghost = 50) => ({ type: 'slotEnd', slot: {}, winner, you, ghost });

test('streaks count wins in a row, a draw does not break them', () => {
  const r = Rival.create({ seed: 1 }), t = { you: 0, ghost: 0 };
  assert.strictEqual(r.event(end('you'), t).callout, null);
  assert.strictEqual(r.event(end('you'), t).callout, null);
  assert.deepStrictEqual(r.event(end('you'), t).callout, { who: 'you', n: 3 });
  assert.strictEqual(r.event(end('draw', 50, 50), t).callout, null);
  assert.deepStrictEqual(r.event(end('you'), t).callout, { who: 'you', n: 4 });
  assert.strictEqual(r.event(end('ghost', 0, 100), t).callout, null);
  assert.deepStrictEqual(r.streak, { who: 'ghost', n: 1 });
});

test('the face fits what happened and calms down again', () => {
  const r = Rival.create({ seed: 3 });
  r.event({ type: 'cue' }, { you: 0, ghost: 0 });
  r.event({ type: 'shot', held: true, outcome: 'head' }, { you: 200, ghost: 0 });
  r.event(end('you', 200, 0), { you: 200, ghost: 0 });
  assert.strictEqual(r.mood, 'shock');
  assert.ok(Rival.LINES.held.includes(r.line));
  for (let i = 0; i < 200; i++) r.tick({ you: 900, ghost: 100 });
  assert.strictEqual(r.mood, 'worried');
  assert.strictEqual(r.line, '');
  for (let i = 0; i < 5; i++) r.tick({ you: 0, ghost: 900 });
  assert.strictEqual(r.mood, 'smug');
});

test('hitting a team-mate is laughed at, whoever wins the peek', () => {
  const r = Rival.create({ seed: 2 });
  r.event({ type: 'cue' }, { you: 0, ghost: 0 });
  r.event({ type: 'shot', outcome: 'friendly' }, { you: -150, ghost: 0 });
  r.event(end('ghost', -150, 50), { you: -150, ghost: 50 });
  assert.strictEqual(r.mood, 'laugh');
  assert.ok(Rival.LINES.friendly.includes(r.line));
});

test('whole duels: every face can be drawn, no line repeats at once, the duel is not changed', () => {
  for (let seed = 1; seed <= 25; seed++) {
    const recorder = Ghost.createRecorder({ name: 'PLAYER 001', seed });
    const first = Duel.create({ seed, recorder });
    const b0 = Bot.create({ skill: 0.7, seed, persona: 'human' });
    while (!first.done) first.step(b0.input(first));
    const play = (withRival) => {
      const d = Duel.create({ seed: seed + 50, ghost: Ghost.createPlayer(first.result.recording) });
      const bot = Bot.create({ skill: 0.8, seed: seed + 50, persona: 'human' }), r = Rival.create({ seed });
      let last = null, said = 0;
      while (!d.done) {
        d.step(bot.input(d));
        if (!withRival) continue;
        const totals = { you: d.you.total, ghost: d.ghost.total };
        for (const e of d.events) {
          const out = r.event(e, totals);
          assert.ok(MOODS.includes(r.mood), r.mood);
          if (out.said) { assert.notStrictEqual(r.line, last); last = r.line; said++; }
        }
        r.tick(totals);
      }
      if (withRival) assert.ok(said >= 8 && said <= 32, `said ${said}`);
      return JSON.stringify(d.result);
    };
    assert.strictEqual(play(true), play(false));
  }
});

test('every round is announced with its own line, even right after a peek', () => {
  for (const [you, ghost, list] of [[900, 100, Rival.LINES.roundBehind], [100, 900, Rival.LINES.round]]) {
    for (let index = 0; index < 5; index++) {
      const r = Rival.create({ seed: 4 }), t = { you, ghost };
      r.event({ type: 'round', round: { index } }, t);
      r.event(end('you'), t);   // same tick, after the round event
      assert.strictEqual(r.line, list[index]);
      assert.deepStrictEqual(r.streak, { who: 'you', n: 1 });
    }
  }
});

test('a player keeps their look, neighbours look different', () => {
  assert.deepStrictEqual(GhostArt.look('PLAYER 012'), GhostArt.look('PLAYER 012'));
  for (let n = 1; n < 200; n++) {
    const a = GhostArt.look(`PLAYER ${n}`), b = GhostArt.look(`PLAYER ${n + 1}`);
    assert.notStrictEqual(a.hat, b.hat);
    assert.notStrictEqual(a.col, b.col);
  }
  assert.strictEqual(GhostArt.look('THE HOUSE').hat, 'tophat');
});
