'use strict';
// The screen makes promises to the player. One test for each of them, on the fields that are really played.
const test = require('node:test'), assert = require('node:assert');
const T = require('../js/core.js'), F = require('../js/fields.js');
const LAST = [[2, 0, 2], [1, 2, 1], [3, 1, 0], [0, 1, 3]];   // where the squad ran before: that is where the dog sits
const OUT_BY = ['bonk', 'trade', 'friendly', 'payback'];   // how a rival goes down
let games = 0;   // every run to the end, forecasts included
const since = () => { const was = games; return () => games - was; };
const finish = g => { games++; while (!g.done) T.step(g); return g; };
const copy = g => JSON.parse(JSON.stringify(g));
const board = (runners, rivals, more) => ({
  runners: runners.map(r => ({ kind: r[0], x: r[1], y: r[2] })),
  rivals: rivals.map(v => ({ kind: v[0], x: v[1], y: v[2] })), donuts: [], dog: null, ...more
});
const height = r => T.TOP + 20 + r() * (T.BOT - T.TOP - 40);
const across = y => [[430, y], [1000, y]];
// Lines as coaches draw them: straight ahead, everybody somewhere, or two and two.
function draw(s, r) {
  const how = r(), y = [height(r), height(r), height(r)];
  return s.runners.map((u, i) => across(how < .25 ? u.y : how < .6 ? height(r) : y[i >> 1] + (i % 2 ? 22 : -22)));
}

// Promise 1. The plan the game teaches: a pair and the third one straight ahead; two pairs beside the ball's lane;
// the same, and HUNGRY over his donut. A trick changes the way they run. Both sides get the same number of tries.
const pick = (list, r) => list[Math.floor(r() * list.length)];
function free(s) {   // heights with room beside the ball's lane and the dog
  const b = s.rivals.find(v => v.kind === 'bowler'), ok = [];
  for (let y = T.TOP + 30; y <= T.BOT - 30; y += 10) if (T.safeY(y, b, s.dog)) ok.push(y);
  return ok;
}
function lines(s, r, route, opt = {}) {
  const h = s.runners.findIndex(u => u.kind === 'hungry'), o = s.runners.map((u, i) => i).filter(i => i !== h);
  let pairs = r() < .5 ? [[o[0], o[1]], [o[2], o[3]]] : [[o[0], o[2]], [o[1], o[3]]], y;
  if (s.round === 0) { pairs = r() < .5 ? [[0, 1], [2]] : [[1, 2], [0]]; y = [height(r), height(r)]; }
  else do y = [pick(free(s), r), pick(free(s), r)]; while (y[1] - y[0] < 200);
  if (opt.together) pairs = [pairs[0].concat(pairs[1])];
  const p = [];
  pairs.forEach((m, j) => m.forEach((i, k) => {
    const d = (k - (m.length - 1) / 2) * 44, way = m.length > 1 ? route(j, y[j]) : across(s.runners[i].y);
    p[i] = opt.bare && m.length === 1 ? [] : way.map(q => on(q[0], q[1] + d));
  }));
  if (h >= 0) {
    const d = s.donuts[0], e = free(s).sort((a, b) => Math.abs(a - d.y) - Math.abs(b - d.y))[0];
    const then = opt.sweep ? s.rivals.map(v => [v.x, v.y]).sort(() => r() - .5).concat([[1300, e]]) : [[1000, e]];
    p[h] = [[d.x - 60, d.y], [d.x, d.y], [d.x + 80, e]].concat(then);
  }
  return p;
}
const taught = (s, r) => lines(s, r, (j, y) => across(y));
const TRICKS = {
  'all together (round 1)': (s, r) => lines(s, r, (j, y) => across(y), { together: true }),
  'through the guards': (s, r) => {   // one pair takes the upper half of the rivals, the other the lower half
    const up = s.rivals.slice().sort((a, b) => a.y - b.y), half = Math.ceil(up.length / 2), back = r() < .5 ? -1 : 1;
    const mine = j => up.slice(j ? half : 0, j ? up.length : half).sort((a, b) => (a.x - b.x) * back);
    return lines(s, r, j => mine(j).map(v => [v.x, v.y]).concat([[1300, height(r)]]));
  },
  'running in circles': (s, r) => {
    const x = 700 + r() * 400, size = 90 + r() * 120, turns = r() < .5 ? 8 : 16;
    const ring = (y, a) => [x - size * Math.cos(a * Math.PI / 4), y + size * Math.sin(a * Math.PI / 4)];
    return lines(s, r, (j, y) => Array.from({ length: turns + 1 }, (_, a) => ring(y, a)).concat([[1300, y]]));
  },
  'waiting by the exit': (s, r) => {
    const x = 1200 + r() * 180, times = 1 + Math.floor(r() * 4);
    return lines(s, r, (j, y) => {
      const way = [[430, y], [x, y]];
      for (let i = 0; i < times; i++) way.push([x - 120, y], [x, y]);
      return way;
    });
  },
  'the big one sweeps (round 3)': (s, r) => lines(s, r, (j, y) => across(y), { sweep: true })
};

test('no free points: no trick beats the taught plan by more than a quarter on most fields', () => {
  const played = since(), some = F.filter((f, k) => k % 3 === 0), tries = 6;
  let bare = 0;   // round 1 as the hand shows it: the pair alone, the third one has no line
  for (let round = 0; round < 3; round++) {
    const names = Object.keys(TRICKS).filter(n => !n.includes('(round') || n.includes('(round ' + (round + 1)));
    const res = names.map(name => ({ name, sum: 0, far: 0, more: 0, best: 0 }));
    let base = 0;
    some.forEach((f, k) => {
      const s = T.setup(f, round, LAST[k % 4]), r = T.rng(f * 19 + round);
      const best = plan => {
        let top = 0;
        for (let n = 0; n < tries; n++) top = Math.max(top, T.score(finish(T.create(s, plan(s, r)))));
        return top;
      };
      const game = best(taught);
      base += game;
      const shown = round ? 0 : best((s, r) => lines(s, r, (j, y) => across(y), { bare: true }));
      res.forEach(t => {
        const got = best(TRICKS[t.name]);
        t.sum += got; t.best = Math.max(t.best, got / game);
        if (got > game) t.more++;
        if (got > game * 1.25) t.far++;
        if (t.name === 'all together (round 1)' && got > shown * 1.25) bare++;
      });
    });
    console.log('round %d, taught plan: %d points on average', round + 1, Math.round(base / some.length));
    res.forEach(t => console.log('  %s: %d, more on %d of %d fields, over a quarter more on %d, at most %s times',
      t.name, Math.round(t.sum / some.length), t.more, some.length, t.far, t.best.toFixed(2)));
    res.forEach(t => assert.ok(t.far <= some.length / 2, 'round ' + (round + 1) + ': ' + t.name + ' ' + t.far));
  }
  console.log('  round 1, all together against the bare pair: over a quarter more on %d of %d; %d games',
    bare, some.length, played());
  // True today and meant to be: in round 1 three in one bunch are safe, so leaving the third one behind wastes him.
  // The bowler of round 2 is the answer to it. A change here would change the balance, not mend a rule.
  assert.ok(bare > some.length / 2);
});

test('the whistle never hurts: blown at any moment, with nothing new drawn', () => {
  const played = since();
  let tried = 0, kept = 0, worse = 0, better = 0;
  F.forEach((f, k) => {
    for (let round = 0; round < 3; round++) {
      const r = T.rng(f * 7 + round), s = T.setup(f, round, LAST[k % 4]);
      for (let n = 0; n < 3; n++) {
        const g = T.create(s, draw(s, r)), at = 1 + Math.floor(r() * 400);
        while (!g.done && g.tick < at) T.step(g);
        if (g.done) continue;
        const quiet = finish(copy(g)), blown = T.listen(copy(g));
        tried++; if (blown.unheard) kept++;
        const home = finish(blown).home;
        if (home < quiet.home) worse++; else if (home > quiet.home) better++;
      }
    }
  });
  console.log('whistle: %d moments, %d games; %d times more lost, %d times fewer, %d times kept back until a line',
    tried, played(), worse, better, kept);
  assert.strictEqual(worse, 0);
  savedByHabit();
});
// The case in small: it has to wait for a new line when a habit was about to save somebody.
function savedByHabit() {
  // HUNGRY alone is on his way to a donut beside his line. Listening, he would walk past it and into the guard.
  const s = board([['hungry', 170, 500]], [['guard', 950, 500]], { donuts: [{ x: 600, y: 750 }] });
  const g = T.create(s, [across(500)]);
  while (!g.runners[0].smell) T.step(g);
  assert.strictEqual(finish(copy(g)).home, 1);
  T.listen(g);
  assert.ok(g.unheard);
  assert.strictEqual(finish(copy(g)).home, 1, 'nothing drawn');
  const drawn = copy(g), later = copy(g);
  T.redraw(drawn, 0, across(300));
  assert.ok(drawn.listen > 0, 'with a new line he has heard the whistle');
  T.step(later); T.redraw(later, 0, across(300));
  assert.strictEqual(later.listen, 0, 'once time runs on, the whistle is over');
}


const on = (x, y) => [Math.max(90, Math.min(T.GOAL_X, x)), Math.max(T.TOP, Math.min(T.BOT, y))];
const way = (x, y) => [on(x, y), on(1000, y), on(T.GOAL_X, y)];
// What a coach would try for the one who calls. Each answer: its name, then [player, new line] once or twice.
function answers(g, id) {
  const rest = T.rest(g), me = g.runners[id], out = [], add = (name, ...lines) => out.push({ name, lines });
  const far = o => Math.hypot(o.x - me.x, o.y - me.y);
  const pals = g.runners.filter(o => o !== me && T.onField(o) && !o.power).sort((a, b) => far(a) - far(b));
  const later = (o, turns) => {   // back and forth first, then on as before
    const wait = [];
    for (let i = 0; i < turns; i++) wait.push(on(o.x - 90, o.y), on(o.x + 10, o.y));
    return wait.concat(rest[o.id].length ? rest[o.id] : [[T.GOAL_X, o.y]]);
  };
  for (const b of pals.slice(0, 2)) {
    const d = me.y < b.y ? -22 : 22;
    for (const lead of [60, 220]) {
      const x = Math.max(me.x, b.x) + lead, y = (me.y + b.y) / 2;
      add('to the buddy', [id, way(b.x + lead, b.y + d)]);
      add('buddy comes', [b.id, way(me.x + lead, me.y - d)]);
      add('meet halfway', [id, way(x, y + d)], [b.id, way(x, y - d)]);
    }
  }
  const up = g.rivals.filter(v => v.st !== 'out'), busy = y => up.filter(v => Math.abs(v.y - y) < 200).length;
  const edges = [T.TOP + 15, T.BOT - 15].sort((a, b) => busy(a) - busy(b));   // the emptier one first
  for (const y of edges) add('to the edge', [id, way(me.x + 60, y)]);
  for (const turns of [1, 3]) add('later', [id, later(me, turns)]);
  if (pals[0]) for (const turns of [1, 3]) add('buddy later', [pals[0].id, later(pals[0], turns)]);
  return out;
}
// 'home', 'past' (lost later and further on, for whatever reason) or '' with these new lines.
function outcome(g, lines, fate) {
  const c = copy(g);
  lines.forEach(([i, line]) => T.redraw(c, i, line));
  games++;
  const l = T.ahead(c).lost.find(o => o.r === fate.r);
  return !l ? 'home' : l.why !== 'late' && l.tick > fate.tick + 60 && l.x > fate.x + 60 ? 'past' : '';
}
// When none of those works: is there any line at all? Random ones for him, for him and one more, or for everybody.
function anyLine(g, fate, r) {
  const ids = g.runners.filter(T.onField).map(o => o.id);
  for (let n = 0; n < 1500; n++) {
    const two = [fate.r, ids[Math.floor(r() * ids.length)]], who = n % 3 === 2 ? ids : n % 3 ? two : [fate.r];
    const y = height(r), lines = who.map((i, j) => {
      const o = g.runners[i], v = n % 2 ? y + j * 30 : height(r);
      return [i, [on(o.x + r() * 500 - 200, height(r)), on(o.x + r() * 600, v), on(T.GOAL_X, v)]];
    });
    if (outcome(g, lines, fate)) return true;
  }
  return false;
}

const pc = (n, of) => Math.round(n / of * 100) + '%';
test('a call can be answered: there is a new line that gets him home, or past this danger', () => {
  const rounds = [0, 1, 2].map(() => ({ calls: 0, home: 0, past: 0, hard: 0, none: 0 })), why = {}, by = {};
  const played = since();
  let full = 0, silent = 0;
  F.forEach((f, k) => {
    for (let round = 0; round < 3; round++) {
      const r = T.rng(f * 17 + round), s = T.setup(f, round, LAST[k % 4]);
      const g = T.create(s, draw(s, r));
      games++;
      const fate = T.ahead(g).lost.sort((a, b) => a.tick - b.tick)[0];
      if (!fate) continue;
      const call = Math.max(60, fate.tick - T.LEAD);   // the screen takes no click in the first second
      while (!g.done && g.tick < call + 10) T.step(g);   // and the coach needs a moment to click
      if (g.done || g.tick >= fate.tick || !T.onField(g.runners[fate.r])) { silent++; continue; }
      T.listen(g);
      const c = rounds[round], w = why[fate.why] || (why[fate.why] = { calls: 0, home: 0, past: 0 });
      let best = '';
      for (const a of answers(g, fate.r)) {
        const o = outcome(g, a.lines, fate);
        if (o) best = o;
        if (o === 'home') { by[a.name] = (by[a.name] || 0) + 1; break; }
      }
      c.calls++; w.calls++; if (fate.tick - call >= T.LEAD) full++;
      if (best) { c[best]++; w[best]++; } else { c.hard++; if (!anyLine(g, fate, r)) c.none++; }
    }
  });
  rounds.forEach((c, i) => console.log('calls, round %d: %d, home %s, past it %s, %d needed another line, %d had none',
    i + 1, c.calls, pc(c.home, c.calls), pc(c.past, c.calls), c.hard, c.none));
  Object.keys(why).forEach(k => console.log('  %s: %d calls, home %s, home or past %s', k, why[k].calls,
    pc(why[k].home, why[k].calls), pc(why[k].home + why[k].past, why[k].calls)));
  console.log('  first answer that got him home: %j', by);
  const calls = rounds.reduce((a, c) => a + c.calls, 0);
  // Short warnings are not mended here: the first second without clicks is in app.js, and the speeds are the balance.
  console.log('  full 2.5 s of warning in %s of the calls, %d lost too early for any; %d games',
    pc(full, calls), silent, played());
  rounds.forEach((c, i) => {
    assert.strictEqual(c.none, 0, 'round ' + (i + 1));
    assert.ok(c.hard <= c.calls * .05, 'round ' + (i + 1) + ': the usual answers fail ' + c.hard);
  });
});

// One run step by step: who got home and when the last one did, how many rivals went down, and no points taken back.
function counted(s, plans) {
  const g = T.create(s, plans);
  let home = 0, out = 0, last = 0, was = 0;
  games++;
  while (!g.done) {
    T.step(g).forEach(e => { if (e.t === 'home') { home++; last = g.tick; } if (OUT_BY.includes(e.t)) out++; });
    if (g.home === s.runners.length) { assert.ok(T.score(g) >= was, 'points drop'); was = T.score(g); }
  }
  assert.strictEqual(out, g.rivals.filter(v => v.st === 'out').length);
  return { g, home, out, last, all: home === s.runners.length };
}
test('points add up: 100 each, 20 40 60 for guards, a full squad and its time on top', () => {
  const played = since();
  let full = 0, rolling = 0;
  F.forEach((f, k) => {
    for (let round = 0; round < 3; round++) {
      const r = T.rng(f * 13 + round), s = T.setup(f, round, LAST[k % 4]);
      for (let n = 0; n < 2; n++) {
        const { g, home, out, last, all } = counted(s, draw(s, r));
        if (all) { full++; if (g.tick > last) rolling++; }
        const time = all ? 200 + Math.round((T.LIMIT - last) / 4) : 0;
        assert.strictEqual(T.score(g), home * 100 + 10 * out * (out + 1) + time, 'field ' + f);
      }
    }
  });
  console.log('points: %d games, %d full squads, %d of them with a ball still rolling', played(), full, rolling);
  // One more at home is never less, however long it took, and the faster squad never gets less.
  const at = (home, of, bonks, tick) => T.score({ home, bonks, tick, runners: new Array(of) });
  for (const of of [3, 4, 5]) for (let bonks = 0; bonks <= 5; bonks++) {
    for (let home = 0; home < of; home++) assert.ok(at(home + 1, of, bonks, T.LIMIT) > at(home, of, bonks, 100));
    for (let tick = 200; tick + 4 <= T.LIMIT; tick++) {
      assert.ok(at(of, of, bonks, tick) >= at(of, of, bonks, tick + 1));
      assert.ok(at(of, of, bonks, tick) > at(of, of, bonks, tick + 4));
    }
  }
});

test.after(() => console.log('games played: %d', games));
