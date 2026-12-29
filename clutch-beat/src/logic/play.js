// One run through the chart: which notes are alive, what a click or a moment in time does
// to them, and what the bot does. Positions are 0..1 inside the play field, times in seconds.
(function (root) {
  const CB = (root.CB = root.CB || {});
  const isNode = typeof module !== 'undefined' && !!module.exports;
  const rng = isNode ? require('./rng.js') : CB.rng;
  const shape = isNode ? require('./shape.js') : CB.shape;
  const judge = isNode ? require('./judge.js') : CB.judge;
  const chartApi = isNode ? require('./chart.js') : CB.chart;
  const ball = isNode ? require('./ball.js') : CB.ball;

  const BOT_SEED = 90;
  const EPSILON = 1e-9;
  const GHOST_TRAVEL = 0.35; // seconds the bot takes to move to the next target
  const GHOST_HOME = { x: 0.5, y: 0.5 };
  const CLICK_REACH = 1.15; // a click just outside the edge still counts
  // A ball in the air is caught with some room around it, and also where it was a moment ago: the hand is
  // always a little behind the eye. One that has just been hit is still under the hand: for `again` seconds
  // it cannot be caught, so that the second click of a double click means nothing.
  const CATCH = { reach: 1.6, ago: [0, 0.07], again: 0.35 };
  const PUMP_SHOT = { ...shape.MIDDLE, kind: 'pump', value: ball.PUMP.value };
  const PUMP_SINGS = 0.45; // seconds of melody for every click on the big ball
  const PUMP_STARTS = 2; // beats: nobody clicks at once, so the hit before the big ball sings on for that long

  function beatAt(song, time) {
    return (time - song.firstBeat) / song.beatPeriod;
  }

  function sectionAt(song, beat) {
    const sections = song.sections;
    for (let i = sections.length - 1; i > 0; i--) {
      if (beat >= sections[i].from) return sections[i];
    }
    return sections[0];
  }

  function appearTime(song, note) {
    return note.time - note.approachBeats * song.beatPeriod;
  }

  function radiusOf(note) {
    return note.radiusScale * chartApi.BASE_RADIUS;
  }

  function contains(note, point, reach = 1) {
    return shape.distance(note, point) <= radiusOf(note) * reach + EPSILON;
  }

  // Which notes and gold the bot gets right, exactly round(rate * total) of each, and how often it
  // clicks on the big ball: enough for a PERFECT when it is to burst, not at all when it is not.
  function botPlan(chart, rate, seed = BOT_SEED) {
    const random = rng.createRng(seed);
    const pick = (total) => {
      const hits = Math.round(Math.min(1, Math.max(0, rate)) * total);
      const all = Array.from({ length: total }, (_, i) => i < hits);
      for (let i = total - 1; i > 0; i--) {
        const j = Math.floor(random() * (i + 1));
        [all[i], all[j]] = [all[j], all[i]];
      }
      return all;
    };
    const notes = pick(chart.notes.length);
    const bursts = chart.notes.some((note, i) => note.kind === 'pop' && notes[i]);
    return { notes, golds: pick(chart.golds.length), pumps: bursts ? Math.max(ball.PUMP.perfect, Math.round(rate * ball.PUMP.paid)) : 0 };
  }

  // `botRate` (0..1) makes the run play itself; leave it out for a human.
  // `botSeed` picks which notes a partial bot misses.
  function createRun(song, chart, opts = {}) {
    const bot = opts.botRate !== undefined && opts.botRate !== null;
    return {
      song,
      notes: chart.notes,
      balls: chart.balls,
      golds: chart.golds,
      maxApproach: chart.notes.reduce((max, n) => Math.max(max, n.approachBeats), 0) * song.beatPeriod,
      plan: bot ? botPlan(chart, opts.botRate, opts.botSeed) : null,
      results: chart.notes.map(() => null),
      hitAt: chart.notes.map(() => null), // when each note was hit: from there and then a ball flies on
      next: 0, // first note without a result
      goldResults: chart.golds.map(() => null), // 'SKIP': it did not come, the player was not hot enough
      goldUp: 0, // the gold before this one has come, or been skipped
      goldNext: 0, // first gold without a result
      pumps: [], // the times of the clicks on the big ball
      tally: judge.initialState()
    };
  }

  // Is the player doing well enough for gold?
  const isHot = (run, level = 1) => run.tally.heat >= judge.HEAT.levels[level - 1];

  function score(run, note, result) {
    const before = run.tally;
    run.tally = judge.applyResult(before, note, result);
    return {
      type: result === 'MISS' ? 'miss' : 'hit',
      note,
      result,
      points: run.tally.score - before.score,
      combo: run.tally.combo,
      lost: result === 'MISS' ? before.combo - run.tally.combo : 0
    };
  }

  // The ball that is on its way to this place, or falls past it.
  function ballFor(run, note, time) {
    const at = note.kind === 'ball' ? ball.ballAt(run.balls[note.ball], run.hitAt, time) : null;
    return at && at.to === note ? at : null;
  }

  // `event.ball`: where the ball was when it was hit.
  function resolve(run, index, result, time) {
    const note = run.notes[index];
    const at = ballFor(run, note, time);
    run.results[index] = result;
    if (result !== 'MISS') run.hitAt[index] = time;
    while (run.next < run.notes.length && run.results[run.next] !== null) run.next++;
    return { ...score(run, note, result), ball: at };
  }

  // Is the big ball there, to be pumped up?
  function isPumping(song, time) {
    const beat = beatAt(song, time) + EPSILON;
    return beat >= ball.PUMP.from && beat < ball.PUMP.to;
  }

  // So far the melody sounds after click number `count` on the big ball: once that is full, until it bursts.
  function pumpSings(song, count, time) {
    return count >= ball.PUMP.paid ? chartApi.beatTime(song, ball.PUMP.to) : time + PUMP_SINGS;
  }

  // A click anywhere on the big ball or beside it. Only the first ones are worth something.
  function pump(run, time) {
    run.pumps.push(time);
    const count = run.pumps.length;
    const paid = count <= ball.PUMP.paid ? score(run, PUMP_SHOT, 'PERFECT') : { note: PUMP_SHOT, points: 0, combo: run.tally.combo };
    return { ...paid, type: 'pump', count, sings: pumpSings(run.song, count, time) };
  }

  function resolveGold(run, index, result) {
    run.goldResults[index] = result;
    while (run.goldNext < run.goldUp && run.goldResults[run.goldNext] !== null) run.goldNext++;
    return result === 'SKIP' ? null : score(run, run.golds[index], result);
  }

  // A burst member has to wait for the lower numbers of its burst.
  function outOfOrder(run, index) {
    const note = run.notes[index];
    if (note.kind !== 'burst') return false;
    for (let i = index - 1; i > index - note.order; i--) {
      if (run.results[i] === null) return true;
    }
    return false;
  }

  // A click counts on the place of a ball and on the ball itself, wherever that is.
  function onBall(run, note, point, time) {
    return CATCH.ago.some((ago) => {
      const at = ballFor(run, note, time - ago);
      if (!at || (at.from.hit && time - at.from.time < CATCH.again)) return false;
      return shape.distance(at, point) <= ball.RADIUS * CATCH.reach;
    });
  }

  // Everything on the screen that a click at this point could mean, in the order of the song.
  function aimedAt(run, point, time) {
    const found = [];
    for (let i = run.next; i < run.notes.length && run.notes[i].time - run.maxApproach <= time; i++) {
      const note = run.notes[i];
      if (run.results[i] !== null || appearTime(run.song, note) > time) continue;
      if (contains(note, point, CLICK_REACH) || onBall(run, note, point, time)) found.push({ note, index: i });
    }
    for (let i = run.goldNext; i < run.goldUp; i++) {
      if (run.goldResults[i] === null && contains(run.golds[i], point, CLICK_REACH)) found.push({ note: run.golds[i], index: i });
    }
    return found.sort((a, b) => a.note.time - b.note.time);
  }

  // Returns a 'hit' event, a 'pump' event, an 'early' event (nothing scored) or null (empty space). An
  // early one says where the ball was, if it was the ball that was clicked and not its place.
  function click(run, point, time) {
    if (isPumping(run.song, time)) return pump(run, time);
    let early = null;
    for (const { note, index } of aimedAt(run, point, time)) {
      const gold = note.kind === 'gold';
      const wrongNumber = !gold && outOfOrder(run, index);
      const result = wrongNumber ? 'EARLY' : judge.judgeTap(time - note.time);
      if (result === 'EARLY') {
        const chased = contains(note, point, CLICK_REACH) ? null : ballFor(run, note, time);
        early = early || { type: 'early', note, wrongNumber, ball: chased };
      } else if (result !== 'MISS') return gold ? resolveGold(run, index, result) : resolve(run, index, result, time);
    }
    return early;
  }

  // Applies everything that became due up to `time`, oldest first: hits and pumps of the bot, expired
  // notes, gold that comes or goes, and the burst of the big ball.
  function update(run, time, emit) {
    const { song, notes, golds, plan } = run;
    const tell = (event) => emit && event && emit(event);
    // when a target is settled: the bot hits on the beat, all others wait for a click. The big ball
    // needs no timing, it bursts by itself.
    const settled = (note, botHit) => (botHit || note.kind === 'pop' ? note.time : note.time + judge.WINDOWS.GOOD + 2 * EPSILON);
    const { from, to } = ball.PUMP;
    for (;;) {
      const note = notes[run.next];
      const noteHit = !!(note && plan && plan.notes[run.next]);
      const noteDue = note ? settled(note, noteHit) : Infinity;
      const gold = run.goldNext < run.goldUp ? golds[run.goldNext] : null;
      const goldHit = !!(gold && plan && plan.golds[run.goldNext]);
      const goldDue = gold ? settled(gold, goldHit) : Infinity;
      const coming = golds[run.goldUp];
      const comingDue = coming ? appearTime(song, coming) : Infinity;
      const pumped = run.pumps.length;
      const pumpDue = plan && pumped < plan.pumps ? chartApi.beatTime(song, from + ((to - from) * pumped) / plan.pumps) : Infinity;

      const due = Math.min(noteDue, goldDue, comingDue, pumpDue);
      if (due > time) return;
      if (due === pumpDue) {
        tell(pump(run, due));
      } else if (due === noteDue) {
        const result = note.kind === 'pop' ? ball.popResult(pumped) : noteHit ? 'PERFECT' : 'MISS';
        tell(resolve(run, run.next, result, due));
      } else if (due === goldDue) {
        tell(resolveGold(run, run.goldNext, goldHit ? 'PERFECT' : 'MISS'));
      } else {
        run.goldUp++;
        if (!isHot(run, coming.level)) resolveGold(run, run.goldUp - 1, 'SKIP');
        else tell({ type: 'gold', note: coming });
      }
    }
  }

  // Every target owns the melody from its own note to the next target. Only while the big ball is there
  // the melody belongs to the clicks, as soon as they have begun. `index` counts among the notes.
  function phrases(song, chart) {
    const { notes } = chart;
    const pumping = chartApi.beatTime(song, ball.PUMP.from + PUMP_STARTS);
    return notes.map((target, index) => {
      const next = notes[index + 1];
      return { target, index, from: target.time, to: !next ? song.duration : next.kind === 'pop' ? pumping : next.time };
    });
  }

  // The stretches of the song, up to `time`, in which the melody did not sound: behind every target that was
  // missed, and between the clicks on the big ball where they did not follow each other. `owned`: phrases().
  function gaps(run, owned, time) {
    const [from, to] = [ball.PUMP.from, ball.PUMP.to].map((beat) => chartApi.beatTime(run.song, beat));
    const found = [];
    let sungTo = from;
    for (const phrase of owned) {
      const result = run.results[phrase.index];
      if (result === 'MISS') found.push({ from: phrase.from, to: phrase.from < from ? Math.min(phrase.to, from) : phrase.to });
      else if (result && phrase.from < from) sungTo = Math.max(sungTo, phrase.to);
    }
    run.pumps.concat(Math.min(time, to)).forEach((clicked, i) => {
      if (clicked > sungTo) found.push({ from: sungTo, to: clicked });
      sungTo = Math.max(sungTo, pumpSings(run.song, i + 1, clicked));
    });
    return found.filter((gap) => gap.from < time);
  }

  // Index of the first item later than `time`.
  function firstAfter(items, time) {
    let low = 0;
    let high = items.length;
    while (low < high) {
      const mid = (low + high) >> 1;
      if (items[mid].time > time) high = mid;
      else low = mid + 1;
    }
    return low;
  }

  // Where the bot's cursor is at `time`. Writes into `out` and returns it.
  function ghostCursor(run, time, out) {
    const { notes, song } = run;
    // gold that did not come, or that the bot leaves alone, is none of its stops
    if (!run.stops) run.stops = notes.concat(run.golds).sort((a, b) => a.time - b.time);
    const { stops } = run;
    const goesTo = (stop) => stop.kind !== 'gold' || (stop.id < run.goldUp && run.goldResults[stop.id] !== 'SKIP' && !(run.plan && !run.plan.golds[stop.id]));
    let i = firstAfter(stops, time);
    let k = i - 1;
    while (i < stops.length && !goesTo(stops[i])) i++;
    while (k >= 0 && !goesTo(stops[k])) k--;
    const from = stops[k] || GHOST_HOME;
    const fromTime = stops[k] ? stops[k].time : 0;
    const to = stops[i] || from;
    // at the big ball it stays until that bursts
    const toTime = !stops[i] ? time : to.kind === 'pop' ? appearTime(song, to) : to.time;
    const travel = Math.min(GHOST_TRAVEL, toTime - fromTime);
    const t = travel > 0 ? Math.min(1, Math.max(0, (time - (toTime - travel)) / travel)) : 1;
    const eased = t * t * (3 - 2 * t);
    out.x = from.x + (to.x - from.x) * eased;
    out.y = from.y + (to.y - from.y) * eased;
    return out;
  }

  const api = { beatAt, sectionAt, appearTime, radiusOf, contains, isHot, botPlan, createRun, click, update, isPumping, phrases, gaps, ghostCursor, PUMP_SINGS };
  CB.play = api;
  if (isNode) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
