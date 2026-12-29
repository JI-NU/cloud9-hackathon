'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const core = (name) => require(path.join('..', 'js', 'core', name + '.js'));
const Duel = core('duel'), Ghost = core('ghost'), Schedule = core('schedule'), Tea = core('tea'), Bot = core('bot'), Rival = core('rival'), Site = core('site');

const w = { HTA: {} };
new Function('window', fs.readFileSync(path.join(__dirname, '..', 'assets', 'default_ghost.js'), 'utf8'))(w);
const house = Ghost.decode(w.HTA.DEFAULT_GHOST);
const player = () => Ghost.createPlayer(house);
const wrapped = (seed) => Tea.wrap(player(), Schedule.build(seed));
const idle = { x: 800, y: 450, fire: false };

test('no tea in round 1 and none in a close duel; more tea the further behind', () => {
  const t = wrapped(3);
  assert.strictEqual(t.round(0, 0, 9000), 0);
  assert.strictEqual(t.round(1, 1000, 1000), 0);
  assert.strictEqual(t.round(1, 1500, 1000), 0, 'never when the visitor leads');
  const late = [100, 300, 900].map((gap) => t.round(2, 0, gap));
  assert.ok(late[0] > 0 && late[0] < late[1] && late[1] < late[2], late.join());
  assert.strictEqual(t.cups(), 3);
});

test('without tea the ghost is exactly the recorded one', () => {
  const t = wrapped(5), p = player();
  for (let i = 0; i < 26; i++) {
    assert.deepStrictEqual(t.info(i), p.info(i));
    assert.deepStrictEqual(t.shots(i, 0, 400), p.shots(i, 0, 400));
    for (const tick of [0, 40, 90]) assert.deepStrictEqual(t.at(i, tick), p.at(i, tick));
  }
});

test('with tea every hit is worth what the later moment is worth, and what comes too late gets away', () => {
  let slower = 0, gone = 0;
  for (const cup of Tea.CUPS) {
    const sch = Schedule.build(5), t = Tea.wrap(player(), sch), p = player();
    for (let r = 1; r < 5; r++) t.round(r, 0, cup.behind);
    for (const s of sch.slots) {
      const a = p.info(s.index), b = t.info(s.index), late = s.round === 0 ? 0 : Math.round(cup.late * s.expose / Schedule.ROUNDS[s.round].expose);
      if (!late || s.kind === 'friendly' || a.rt < 0) { assert.deepStrictEqual(b, a); continue; }
      const hits = t.shots(s.index, 0, Infinity).filter((x) => x[1] !== 'wild');
      if (b.rt < 0) { gone++; assert.strictEqual(hits.length, 0); assert.ok(b.points <= 0); continue; }
      slower++;
      const zone = p.shots(s.index, 0, Infinity).find((x) => x[1] === 'head' || x[1] === 'body')[1];
      assert.strictEqual(b.rt, a.rt + late);
      assert.strictEqual(a.points - b.points, Duel.shotPoints(s, zone, a.rt, a.held) - Duel.shotPoints(s, zone, a.rt + late, a.held));
    }
  }
  assert.ok(slower >= 10 && gone >= 10, slower + ' slower, ' + gone + ' gone');
});

test('the shots on screen agree with the points on the board', () => {
  for (const seed of [2, 9, 31]) {
    const d = Duel.create({ seed, ghost: wrapped(seed) });
    let shown = 0;
    const cups = [];
    while (!d.done) {
      d.step(idle);
      for (const e of d.events) {
        if (e.type === 'ghostShot') shown += e.outcome === 'wild' ? 0 : e.points;
        if (e.type === 'round') cups.push(e.tea);
      }
    }
    assert.strictEqual(cups[0], 0);
    assert.ok(cups.slice(1).every((c) => c > 0), 'somebody who does nothing gets tea every round: ' + cups);
    // points of a peek already include its wild shots, which are drawn on their own
    assert.ok(Math.abs(shown - d.result.ghost) <= 60 + 100, shown + ' shown, ' + d.result.ghost + ' counted');
  }
});

test('with tea, every hit is still shown on a target that is out', () => {
  let hits = 0, runners = 0;
  for (const cup of Tea.CUPS) for (let seed = 1; seed <= 12; seed++) for (const persona of ['house', 'perfect', 'human']) {
    const recorder = Ghost.createRecorder({ name: 'PLAYER 001', seed: 90 });
    const g = Bot.run(Duel, { seed: 90, skill: persona === 'human' ? 0.9 : 1, persona, recorder }).result.recording;
    const ghost = Tea.wrap(Ghost.createPlayer(g), Schedule.build(seed)), always = Object.assign({}, ghost, { round: (r) => ghost.round(r, 0, cup.behind) });
    const d = Duel.create({ seed, ghost: always });
    while (!d.done) {
      d.step(idle);
      for (const e of d.events) {
        if (e.type !== 'ghostShot' || e.outcome === 'wild') continue;
        const head = Site.headAt(e.slot, d.tick - 1 - e.slot.appear), where = `${persona}, ${cup.late} late, seed ${seed}, slot ${e.slot.index}`;
        assert.ok(head.live, where);
        if (e.outcome !== 'friendly') assert.strictEqual(Site.hitZone(e.slot, head, e.x, e.y), e.outcome, where);
        hits++; if (e.slot.kind === 'swing') runners++;
      }
    }
  }
  assert.ok(hits > 500 && runners > 50, hits + ' hits, ' + runners + ' on runners');
});

test('the same duel with the same input gives the same result', () => {
  const run = () => Bot.run(Duel, { seed: 12, skill: 0.6, persona: 'human', ghost: wrapped(12) }).result;
  const a = run(), b = run();
  assert.strictEqual(a.ghost, b.ghost);
  assert.strictEqual(a.you, b.you);
});

test('tea helps those who are behind and leaves good players alone', () => {
  const wins = (skill, tea) => {
    let n = 0;
    for (let seed = 1; seed <= 60; seed++) {
      const ghost = tea ? wrapped(seed) : player();
      if (Bot.run(Duel, { seed, skill, persona: 'human', ghost }).result.win) n++;
    }
    return n;
  };
  const weak = [wins(0.5, false), wins(0.5, true)], strong = [wins(0.95, false), wins(0.95, true)];
  assert.ok(weak[1] >= weak[0] + 12, 'weak ' + weak);
  assert.ok(Math.abs(strong[1] - strong[0]) <= 3, 'strong ' + strong);
});

test('the ghost says that it has tea, and when it stops', () => {
  const r = Rival.create({ seed: 1 }), round = (index, tea) => r.event({ type: 'round', round: { index }, tea }, { you: 0, ghost: 500 });
  round(0, 0);
  assert.strictEqual(r.tea, false);
  round(1, 22);
  assert.ok(r.tea && Rival.LINES.tea.includes(r.line), r.line);
  round(2, 0);
  assert.ok(!r.tea && Rival.LINES.teaOver.includes(r.line), r.line);
});
