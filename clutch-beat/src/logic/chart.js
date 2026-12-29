// The chart: which targets come when and where. Everybody gets the same targets, about one every
// 0.8 s. Gold comes on top, in between, and only while the player is doing well (judge.js, HEAT).
(function (root) {
  const CB = (root.CB = root.CB || {});
  const isNode = typeof module !== 'undefined' && !!module.exports;
  const rng = isNode ? require('./rng.js') : CB.rng;
  const shape = isNode ? require('./shape.js') : CB.shape;
  const judge = isNode ? require('./judge.js') : CB.judge;
  const ball = isNode ? require('./ball.js') : CB.ball;

  const SEED = 501085; // no jump is longer than 0.44, but for the long flights of the ball, and nothing lies on anything else
  const BASE_RADIUS = 0.095; // of the short screen side
  const BEATS_PER_BAR = 4;
  // From one target to the next. `long`: a ball is in the air for four beats. `middle`: from the big ball
  // to the target after it. That one is not where the big ball was: whoever clicks once too often hits nothing.
  const JUMPS = { short: [0.2, 0.34], medium: [0.24, 0.44], long: [0.45, 0.85], middle: [0.32, 0.44] };
  const TAP_VALUE = 300;

  // A target every STEP beats. `slowUntil`: only one a bar before this beat. `nearUntil`: the ways are
  // short up to this beat. `groups`: beats at which GROUP_SIZE numbered targets begin; all of them are on
  // the screen from the start.
  const STEP = 2;
  const APPROACH = 4; // beats
  const GROUP_SIZE = 4;
  const RULES = {
    ready: { beats: [4, 8], jump: 'short' },
    warmup: { slowUntil: 20, jump: 'short' },
    build: { groups: [60], jump: 'medium' },
    rush: { groups: [76, 92, 108], jump: 'medium' },
    ball: { beats: ball.BALLS.flatMap(({ lands }) => lands.map(([beat]) => beat)).sort((a, b) => a - b), kind: 'ball', jump: 'medium' },
    // the first bar is only for the burst, and there is an easy way back into the song after it
    clutch: { slowUntil: 168, nearUntil: 172, groups: [172, 188, 204], value: 600, jump: 'medium' },
    last: { beats: [212], kind: 'last', radius: 0.13, value: 1500, jump: 'medium' }
  };
  const GROUP_STEP = [0.2, 0.25]; // from one number of a group to the next
  const LAST_Y = [0.24, 0.6]; // the big one needs room above and below
  const REPAIR = { turns: 100000, heat: 0.015 };

  // Gold fills the gaps, a little more on every level: 1 one a bar, 2 every beat, 3 the strong
  // off-beats. It appears just after the beat before the target it follows, close to the way that
  // leads from that one to the next. There is less of it while the balls fly, none when the first one is
  // thrown, and none from the big one to the first numbers after it: something else is to be seen then.
  const GOLD = { fromBeat: 28, approach: 1.9, radius: 0.066, offBeatsPerBar: 2, offBeatStrength: 0.5 };
  const HOOK_BARS = [68, 84, 100, 180, 196]; // open with one note three times: the gold of level 1 is the second of them
  const GOLD_GAP = 0.01; // between gold and everything around it
  const GOLD_GRID = 0.02;
  const GOLD_WATCH = 0.05; // seconds between two looks at the balls that fly past

  function beatTime(song, beat) {
    return song.firstBeat + beat * song.beatPeriod;
  }

  // ---------- the targets everybody gets

  function sectionNotes(song, section) {
    const rule = RULES[section.id];
    const make = (beat) => {
      const note = {
        beat,
        time: beatTime(song, beat),
        kind: rule.kind || 'tap',
        section: section.id,
        radiusScale: (rule.radius || BASE_RADIUS) / BASE_RADIUS,
        approachBeats: APPROACH,
        value: rule.value || TAP_VALUE
      };
      if (note.kind === 'ball') return { ...note, ball: ball.BALLS.findIndex(({ lands }) => lands.some(([on]) => on === beat)) };
      // the big ball bursts on the first beat of the last chorus
      if (beat === ball.PUMP.to) return { ...note, kind: 'pop', radiusScale: ball.GIANT.to / BASE_RADIUS, approachBeats: beat - ball.PUMP.from };
      const start = (rule.groups || []).find((from) => beat >= from && beat < from + GROUP_SIZE * STEP);
      // the longer approach makes all the members appear together
      return start === undefined ? note : { ...note, kind: 'burst', order: (beat - start) / STEP + 1, approachBeats: APPROACH + beat - start };
    };
    if (rule.beats) return rule.beats.map(make);
    const notes = [];
    for (let beat = section.from; beat < section.to; beat += beat < rule.slowUntil ? BEATS_PER_BAR : STEP) notes.push(make(beat));
    return notes;
  }

  const appearsAt = (song, note) => note.time - note.approachBeats * song.beatPeriod;
  const goneAt = (note) => note.time + (note.kind === 'pop' ? 0 : judge.WINDOWS.GOOD);
  const togetherOnScreen = (song, a, b) => appearsAt(song, a) < goneAt(b) && appearsAt(song, b) < goneAt(a);

  // For each note, the others that are on screen at the same time.
  function onScreenTogether(song, notes) {
    return notes.map((a) => notes.filter((b) => b !== a && togetherOnScreen(song, a, b)));
  }

  // The big ball belongs to a point of a letter like every target, but it is pumped up in the middle.
  const seenAt = (note) => (note.kind === 'pop' ? shape.MIDDLE : note);

  const clearance = (a, b) => (a.radiusScale + b.radiusScale) * BASE_RADIUS;
  const covers = (note, point, other, gap = 0) => shape.distance(point, seenAt(other)) < clearance(note, other) + gap;

  function jumpTo(note, before) {
    if (before.kind === 'pop') return JUMPS.middle;
    if (note.order > 1) return GROUP_STEP;
    if (before.kind === 'ball' && note.kind === 'ball' && note.beat - before.beat > STEP) return JUMPS.long;
    const rule = RULES[note.section];
    return JUMPS[note.beat <= rule.nearUntil ? 'short' : rule.jump];
  }

  // How far the jump from the previous note is outside the range that it should have.
  function jumpMiss(notes, i, point) {
    if (i === 0 || notes[i].kind === 'pop') return 0; // the big one can be clicked anywhere
    const range = jumpTo(notes[i], notes[i - 1]);
    const d = shape.distance(seenAt(notes[i - 1]), point);
    return Math.max(0, range[0] - d, d - range[1]);
  }

  // Greedy placement leaves poor points for the last notes; swapping pairs repairs that. At first a swap
  // may also make it a little worse, or it would get stuck too early. It looks at millions of distances
  // and therefore works on plain numbers: `at[i]` is the place of note i, `far` what is between two places.
  function repair(notes, together, movable, random) {
    const places = notes.map((n) => ({ x: seenAt(n).x, y: seenAt(n).y }));
    const far = places.map((a) => places.map((b) => shape.distance(a, b)));
    const at = notes.map((n, i) => i);
    const ranges = notes.map((n, i) => (i > 0 && n.kind !== 'pop' ? jumpTo(n, notes[i - 1]) : [0, Infinity]));
    const near = together.map((list, i) => list.map((o) => ({ index: notes.indexOf(o), least: clearance(notes[i], o) })));
    const jump = (i) => {
      if (i === 0 || i === notes.length) return 0;
      const d = far[at[i - 1]][at[i]];
      return Math.max(0, ranges[i][0] - d, d - ranges[i][1]) ** 2;
    };
    const cost = (i) => jump(i) + jump(i + 1) + (near[i].some((o) => far[at[i]][at[o.index]] < o.least) ? 10 : 0);
    const both = (i, j) => cost(i) + cost(j) - (Math.abs(i - j) === 1 ? jump(Math.max(i, j)) : 0);
    // swaps the places of two notes, unless that makes it worse by `limit` or more
    const trySwap = (i, j, limit) => {
      const [before, a, b] = [both(i, j), at[i], at[j]];
      at[i] = b;
      at[j] = a;
      if (both(i, j) - before < limit) return true;
      at[i] = a;
      at[j] = b;
      return false;
    };
    const any = () => movable[Math.floor(random() * movable.length)];
    for (let left = REPAIR.turns; left > 0; left--) {
      const i = any();
      if (cost(i) > 0) trySwap(i, any(), (-Math.log(1 - random()) * REPAIR.heat * left) / REPAIR.turns);
    }
    let improved = true;
    while (improved) {
      improved = false;
      for (const i of movable) for (const j of movable) if (cost(i) > 0 && trySwap(i, j, -1e-9)) improved = true;
    }
    movable.forEach((i) => Object.assign(notes[i], places[at[i]]));
  }

  // Free points for a numbered group, one after the other along the pen stroke of a letter. `fitsNext`
  // says whether the target after it can be reached from there.
  function strokeOf(points, free, clear, fitsNext, random) {
    const found = [];
    const fits = (a, b) => {
      const d = shape.distance(a, b);
      return d >= GROUP_STEP[0] && d <= GROUP_STEP[1];
    };
    for (let start = 0; start < points.length; start++) {
      for (const step of [-8, -7, -6, 6, 7, 8]) {
        const way = Array.from({ length: GROUP_SIZE }, (_, i) => points[start + i * step]);
        if (way.some((p) => !p || !free.includes(p) || !clear(p)) || !fitsNext(way[GROUP_SIZE - 1])) continue;
        if (way.every((p, i) => way.every((q, j) => j >= i || (i - j === 1 ? fits(p, q) : shape.distance(p, q) >= 2 * BASE_RADIUS)))) found.push(way);
      }
    }
    return found[Math.floor(random() * found.length)];
  }

  function placeNotes(song, notes, random) {
    const { points } = shape.makeShape(notes.length);
    const free = points.slice();
    const together = onScreenTogether(song, notes);
    const place = (note, point) => {
      note.x = point.x;
      note.y = point.y;
      free.splice(free.indexOf(point), 1);
    };
    const any = (list) => list[Math.floor(random() * list.length)];
    const placed = (i) => i >= 0 && i < notes.length && notes[i].x !== undefined;

    // Those of the points to which the jump from the previous note fits best.
    const nearest = (pool, i) => {
      if (!placed(i - 1)) return pool;
      const least = pool.reduce((m, p) => Math.min(m, jumpMiss(notes, i, p)), Infinity);
      return pool.filter((p) => jumpMiss(notes, i, p) <= least);
    };

    // The balls have their own places, the big one that of the middle.
    const closest = (wish) => free.reduce((a, b) => (shape.distance(b, wish) < shape.distance(a, wish) ? b : a));
    place(notes.find((n) => n.kind === 'pop'), closest(shape.MIDDLE));
    for (const [beat, x, y] of ball.BALLS.flatMap(({ lands }) => lands)) place(notes.find((n) => n.beat === beat), closest({ x, y }));

    // Then the groups and the big last target: they never get a crowded leftover.
    notes.forEach((note, i) => {
      const clear = (p) => !together[i].some((o) => o.x !== undefined && covers(note, p, o));
      if (note.kind === 'last') place(note, any(nearest(free.filter((p) => p.y >= LAST_Y[0] && p.y <= LAST_Y[1] && clear(p)), i)));
      if (note.order !== 1) return;
      const members = notes.slice(i, i + GROUP_SIZE);
      const after = i + GROUP_SIZE;
      const fitsNext = (p) => {
        const [min, max] = jumpTo(notes[after], members[0]);
        const d = placed(after) ? shape.distance(p, notes[after]) : min;
        return d >= min && d <= max;
      };
      strokeOf(points, free, clear, fitsNext, random).forEach((point, k) => place(members[k], point));
    });

    const movable = notes.map((n, i) => i).filter((i) => !placed(i));
    movable.forEach((i) => {
      const note = notes[i];
      const clear = free.filter((p) => !together[i].some((o) => o.x !== undefined && covers(note, p, o)));
      place(note, any(nearest(clear.length ? clear : free, i)));
    });
    repair(notes, together, movable, random);
  }

  // ---------- gold

  // The beats of one bar that get gold, with their level.
  function goldBeats(song, bar, taken) {
    const found = [];
    const main = HOOK_BARS.includes(bar) ? bar + 1 : bar + 3;
    for (let beat = bar; beat < bar + BEATS_PER_BAR; beat++) {
      if (!taken.has(beat) && song.pitches[beat * 2]) found.push({ beat, level: beat === main ? 1 : 2 });
    }
    const off = [];
    for (let beat = bar + 0.5; beat < bar + BEATS_PER_BAR; beat++) {
      if (song.halfBeatStrength[beat * 2] >= GOLD.offBeatStrength) off.push({ beat, level: 3 });
    }
    off.sort((a, b) => song.halfBeatStrength[b.beat * 2] - song.halfBeatStrength[a.beat * 2] || a.beat - b.beat);
    return found.concat(off.slice(0, GOLD.offBeatsPerBar)).sort((a, b) => a.beat - b.beat);
  }

  // One while a single ball is high up, on level 2 also one a bar between the two balls. Always where
  // the melody has a note, and never between two quick hops.
  function ballGoldBeats(song, notes) {
    const landings = notes.filter((n) => n.kind === 'ball');
    return landings.slice(1).flatMap((next, i) => {
      const before = landings[i];
      const beat = next.beat - 1;
      const level = next.ball !== before.ball ? 2 : next.beat - before.beat > STEP ? 1 : 0;
      return level && song.pitches[beat * 2] ? [{ beat, level }] : [];
    });
  }

  // How close the balls of a perfect run come to a point while the gold is there.
  function nearestBall(song, gold, balls, hitAt) {
    const seen = [];
    for (let time = appearsAt(song, gold); time < goneAt(gold); time += GOLD_WATCH) {
      for (const one of balls) {
        const at = ball.ballAt(one, hitAt, time);
        if (at) seen.push(at);
      }
    }
    return (point) => seen.reduce((least, at) => Math.min(least, shape.distance(at, point)), Infinity);
  }

  // The point closest to the way between the targets before and after, clear of everything that is
  // on the screen at the same time.
  function goldPoint(song, gold, others, balls, hitAt) {
    const near = others.filter((o) => togetherOnScreen(song, gold, o));
    const before = others.filter((o) => o.time < gold.time).pop();
    const after = others.find((o) => o.time > gold.time);
    const radius = gold.radiusScale * BASE_RADIUS;
    const rx = radius / shape.FIELD.aspect;
    const ry = radius / (1 - shape.FIELD.top - shape.FIELD.bottom);
    const flyBy = nearestBall(song, gold, balls, hitAt);
    const free = (point) => !near.some((o) => covers(gold, point, o, GOLD_GAP)) && flyBy(point) >= radius + ball.RADIUS;
    const point = {};
    let best = null;
    let least = Infinity;
    for (point.x = rx; point.x <= 1 - rx; point.x += GOLD_GRID / shape.FIELD.aspect) {
      for (point.y = ry; point.y <= 1 - ry; point.y += GOLD_GRID) {
        const a = shape.distance(before, point);
        const b = shape.distance(point, after);
        const cost = a + b + Math.abs(a - b) * 0.5;
        if (cost >= least || !free(point)) continue;
        least = cost;
        best = { ...point };
      }
    }
    return best;
  }

  // Only gold that a perfect run gets to see: it needs heat, and heat takes time.
  function reachable(song, notes, golds) {
    const kept = [];
    for (const gold of golds) {
      const hits = notes.concat(kept).filter((n) => n.time <= appearsAt(song, gold)).length;
      if (hits * judge.HEAT.PERFECT >= judge.HEAT.levels[gold.level - 1]) kept.push(gold);
    }
    return kept;
  }

  function goldNotes(song, notes, balls) {
    const taken = new Set(notes.map((n) => n.beat));
    const { from, to } = ball.PUMP;
    const comes = ball.BALLS[0].thrown - 1;
    const watching = (beat) => (beat > comes && beat < ball.BALLS[0].lands[0][0]) || (beat >= from && beat < RULES.clutch.nearUntil);
    let golds = [];
    song.sections.filter((s) => s.id !== 'last').forEach((section) => {
      const { value } = notes.filter((n) => n.section === section.id && n.kind !== 'pop')[0];
      const beats = [];
      if (section.id === 'ball') beats.push(...ballGoldBeats(song, notes));
      else for (let bar = section.from; bar < section.to; bar += BEATS_PER_BAR) beats.push(...goldBeats(song, bar, taken));
      golds = golds.concat(beats.filter(({ beat }) => beat >= GOLD.fromBeat && !watching(beat)).map(({ beat, level }) => ({
        beat,
        time: beatTime(song, beat),
        kind: 'gold',
        section: section.id,
        level,
        radiusScale: GOLD.radius / BASE_RADIUS,
        approachBeats: GOLD.approach,
        value
      })));
    });
    const hitAt = notes.map((n) => n.time);
    const placed = [];
    for (const gold of reachable(song, notes, golds)) {
      const others = notes.concat(placed).sort((a, b) => a.time - b.time);
      const point = goldPoint(song, gold, others, balls, hitAt);
      if (point) placed.push({ id: placed.length, ...gold, ...point });
    }
    return placed;
  }

  // ---------- all of it

  function perfectScore(events) {
    return events
      .slice()
      .sort((a, b) => a.time - b.time)
      .reduce((state, note) => judge.applyResult(state, note, 'PERFECT'), judge.initialState()).score;
  }

  // `notes`: the targets everybody gets, `balls`: how some of them are reached, `golds`: what may come
  // on top, `maxScore`: all of it, with every click on the big ball that is worth something.
  function buildChart(song, opts = {}) {
    const random = rng.createRng(opts.seed === undefined ? SEED : opts.seed);
    const notes = song.sections
      .flatMap((s) => sectionNotes(song, s))
      .map((note, id) => ({ id, ...note }));
    placeNotes(song, notes, random);
    const at = (beat) => beatTime(song, beat);
    const balls = ball.makeBalls(notes, { ...shape.MIDDLE, time: at(ball.PUMP.from) }, at);
    const golds = goldNotes(song, notes, balls);
    const pumps = Array.from({ length: ball.PUMP.paid }, () => ({ kind: 'pump', value: ball.PUMP.value, time: at(ball.PUMP.from) }));
    return { notes, balls, golds, maxScore: perfectScore(notes.concat(golds, pumps)) };
  }

  const api = { BASE_RADIUS, GOLD, JUMPS, buildChart, beatTime };
  CB.chart = api;
  if (isNode) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
