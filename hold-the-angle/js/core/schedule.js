// Builds the 26-slot schedule of one play from a seed (DESIGN section 4).
// Kinds and exposure per slot index are fixed (so a ghost recorded on one layout is fair on
// another); the spot, the cue length and the gap are drawn from the seed.
// Which peeks come upward (crate, window: head only) and which sideways is fixed too: a recorded
// body shot, or a shot during the slide, would not fit the other sort of target.
// So are the lane and the speed of every runner; only the end he starts from is drawn.
(function (root) {
  var HTA = root.HTA = root.HTA || {};
  var Rng = HTA.Rng || require('./rng.js');
  var Site = HTA.Site || require('./site.js');

  var BANNER = 132; // ticks a round banner stays before the first cue
  var ROUNDS = [
    { name: 'HOLD THE ANGLE', hint: 'AIM WHERE THE HEAD WILL BE. CLICK WHEN IT SHOWS.', kinds: 'pppp', expose: 78, cue: [66, 78], gap: [50, 66], mult: 1,
      spots: ['L-stand', 'PR-stand', 'R-stand', 'PL-stand'] },
    { name: 'HEAD HEIGHT', hint: 'STANDING? CROUCHING? WATCH BOTH', kinds: 'pupup', expose: 66, cue: [54, 72], gap: [46, 60], mult: 1,
      spots: ['L-crouch', 'crate', 'window', 'PR-crouch', 'R-crouch', 'PL-crouch', 'L-stand', 'R-stand'] },
    { name: 'CHECK YOUR FIRE', hint: 'HOLLOW = TEAM-MATE. HOLD FIRE', kinds: 'ppfufp', expose: 60, cue: [48, 66], gap: [44, 58], mult: 1,
      spots: ['L-stand', 'L-crouch', 'PL-stand', 'PR-stand', 'PR-crouch', 'R-stand', 'R-crouch', 'crate', 'window'] },
    { name: 'WIDE SWING', hint: 'THEY RUN. AIM AHEAD OF THE COVER', kinds: 'uspss', runs: [['short', 4.5], ['long', 5], ['short', 5.5]], expose: 54, cue: [48, 60], gap: [44, 56], mult: 1,
      spots: ['L-stand', 'PL-crouch', 'PR-stand', 'R-crouch', 'crate', 'window'] },
    { name: 'CLUTCH x2', hint: 'DOUBLE POINTS', kinds: 'puspfp', runs: [['long', 6]], expose: 45, cue: [30, 42], gap: [36, 48], mult: 2,
      spots: ['L-stand', 'L-crouch', 'PL-stand', 'PL-crouch', 'PR-stand', 'PR-crouch', 'crate', 'R-stand', 'R-crouch', 'window'] }
  ];
  var KIND = { p: 'peek', u: 'peek', s: 'swing', f: 'friendly' };   // u = a peek that comes upward
  var LANES = { short: ['L-stand', 'PL-stand'], long: ['PR-stand', 'R-stand'] };   // left or right of the pillar

  function build(seed) {
    var rng = Rng.create(seed), slots = [], rounds = [], t = 0, last = -1, runners = 0;
    ROUNDS.forEach(function (R, ri) {
      rounds.push({ index: ri, name: R.name, hint: R.hint, start: t, first: slots.length, mult: R.mult });
      t += BANNER;
      var nextRun = 0;
      for (var i = 0; i < R.kinds.length; i++) {
        var kind = KIND[R.kinds[i]];
        var up = R.kinds[i] === 'u', id, guard = 0, run = kind === 'swing' ? R.runs[nextRun++] : null;
        var pool = run ? LANES[run[0]] : R.spots.filter(function (name) { return (Site.byId[name].dir === 0) === up; });
        do { id = rng.pick(pool); guard++; } while (Site.byId[id].index === last && guard < 20);
        // Round 1 teaches: fixed order, no surprises.
        if (ri === 0) id = R.spots[i];
        last = Site.byId[id].index;
        var expose = run ? Site.runTicks(Site.byId[id], run[1]) : R.expose;
        var cue = rng.int(R.cue[0], R.cue[1]), gap = rng.int(R.gap[0], R.gap[1]);
        var s = { index: slots.length, round: ri, kind: kind, spot: last, cue: cue, expose: expose, gap: gap, mult: R.mult,
          teach: ri === 0 && i < 2 || !!run && runners++ === 0,   // the painter shows where to wait
          start: t, appear: t + cue, end: t + cue + expose + gap };
        slots.push(s);
        t = s.end;
      }
      rounds[ri].end = t;
    });
    return { seed: seed, slots: slots, rounds: rounds, length: t + 30 };
  }

  // The best score a slot can give (used for the rank).
  function maxPoints(slot) { return (slot.kind === 'friendly' ? 50 : 250) * slot.mult; }
  function maxTotal(sch) { return sch.slots.reduce(function (a, s) { return a + maxPoints(s); }, 0); }

  HTA.Schedule = { build: build, ROUNDS: ROUNDS, BANNER: BANNER, maxPoints: maxPoints, maxTotal: maxTotal };
  if (typeof module !== 'undefined' && module.exports) module.exports = HTA.Schedule;
})(typeof window !== 'undefined' ? window : globalThis);
