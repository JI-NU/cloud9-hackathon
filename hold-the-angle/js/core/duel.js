// The duel: a deterministic, fixed-tick simulation of one play (DESIGN sections 4-6).
// No DOM. Feed it one input per tick; read state and events back.
//
//   var d = Duel.create({ seed, ghost: Ghost.createPlayer(g) | null, recorder: Ghost.createRecorder(..) | null });
//   d.step({ x, y, fire });   // fire = the trigger was pressed during this tick
//   d.events                  // events of the last step (array reused every step)
(function (root) {
  var HTA = root.HTA = root.HTA || {};
  var Site = HTA.Site || require('./site.js');
  var Schedule = HTA.Schedule || require('./schedule.js');

  var LOCK = 15;        // ticks the trigger is locked after a wild shot
  var FULL_SPEED = 12;  // a hit this fast (ticks) gets the whole speed bonus

  function speedBonus(rt, expose) {
    var k = (expose - rt) / (expose - FULL_SPEED);
    return Math.round(100 * Math.max(0, Math.min(1, k)));
  }
  // Points for a scoring shot on a slot.
  function shotPoints(slot, zone, rt, held) {
    if (slot.kind === 'friendly') return -150 * slot.mult;
    var sp = speedBonus(rt, slot.expose);
    if (zone === 'head') return (100 + sp + (held ? 50 : 0)) * slot.mult;
    return (50 + sp) * slot.mult;
  }
  function rank(total, max) {
    var r = max > 0 ? total / max : 0;
    return r >= 0.80 ? 'S' : r >= 0.65 ? 'A' : r >= 0.50 ? 'B' : r >= 0.30 ? 'C' : 'D';
  }

  function create(opt) {
    var sch = Schedule.build(opt.seed), ghost = opt.ghost || null, rec = opt.recorder || null;
    var d = {
      schedule: sch, tick: 0, done: false, events: [],
      round: -1, slot: -1,            // indices of the current round / slot (-1 = none yet)
      phase: 'banner',                // 'banner' | 'cue' | 'open' | 'gap' | 'done'
      lock: 0,
      you: { total: 0, pips: 0, heads: 0, bodies: 0, held: 0, escaped: 0, friendlyHit: 0, wild: 0, bestRt: -1, points: [], marks: [] },
      ghost: { total: 0, pips: 0, x: 800, y: 450, points: [], marks: [] },
      draws: 0,
      cur: null                       // per-slot working state
    };
    var nextSlot = 0, nextRound = 0, gFrom = { x: 800, y: 450 }, gFromTick = 0;

    function ev(type, a) { a = a || {}; a.type = type; d.events.push(a); }

    function beginSlot(s) {
      d.slot = s.index;
      d.cur = { slot: s, points: 0, hit: null, rt: -1, held: false, ax: 0, ay: 0, heldAtAppear: false, ghostHit: null };
      if (rec) rec.beginSlot(s.index);
      gFrom.x = d.ghost.x; gFrom.y = d.ghost.y; gFromTick = d.tick;
      ev('cue', { slot: s });
    }

    function endSlot() {
      var c = d.cur, s = c.slot;
      if (s.kind === 'friendly' && !c.hit) { c.points += 50 * s.mult; d.you.total += 50 * s.mult; ev('discipline', { slot: s, points: 50 * s.mult }); }
      if (rec) rec.endSlot({ points: c.points, rt: c.rt, held: c.held, appear: s.cue, ax: c.ax, ay: c.ay });
      var gi = ghost ? ghost.info(s.index) : null, gp = gi ? gi.points : 0;
      d.ghost.total += gp;
      d.you.points.push(c.points); d.ghost.points.push(gp);
      d.you.marks.push([c.ax, c.ay]);
      d.ghost.marks.push(gi ? [gi.ax, gi.ay] : null);
      var w = c.points > gp ? 'you' : c.points < gp ? 'ghost' : 'draw';
      if (w === 'you') d.you.pips++; else if (w === 'ghost') d.ghost.pips++; else d.draws++;
      ev('slotEnd', { slot: s, you: c.points, ghost: gp, winner: w });
      d.cur = null;
    }

    function ghostStep(s, ts) {
      // Re-anchor the recorded path to this slot's target, aligned on the appear tick.
      var gi = ghost.info(s.index);
      if (!gi) return;
      var gt = ts - s.cue + gi.appear;
      var o = ghost.at(s.index, gt), ref = Site.refAt(s, ts - s.cue), m = Site.mirror(s);
      // A low body shot on a standing target would land under the floor on a crouching one.
      var tx = ref.x + o.dx * m, ty = Math.min(Site.FLOOR, ref.y + o.dy);
      // Blend from where the ghost stood when the slot began (first 20 ticks) to avoid a jump.
      var k = Math.min(1, (d.tick - gFromTick) / 20); k = k * k * (3 - 2 * k);
      d.ghost.x = k < 1 ? gFrom.x + (tx - gFrom.x) * k : tx; d.ghost.y = k < 1 ? gFrom.y + (ty - gFrom.y) * k : ty;
      // A shorter cue or gap than the recorded one must not swallow shots: the first and last
      // tick of the slot also fire whatever falls outside it.
      var shots = ghost.shots(s.index, ts === 0 ? 0 : gt, ts === s.end - s.start - 1 ? Infinity : gt + 1);
      for (var i = 0; i < shots.length; i++) {
        var oc = shots[i][1];
        if (oc !== 'wild' && !d.cur.ghostHit) d.cur.ghostHit = oc;
        ev('ghostShot', { slot: s, outcome: oc, x: d.ghost.x, y: d.ghost.y, points: oc === 'wild' ? -10 : gi.points, rt: gi.rt, held: gi.held });
      }
    }

    d.step = function (input) {
      d.events.length = 0;
      if (d.done) return d;
      var t = d.tick, px = Math.round(input.x), py = Math.round(input.y);   // the recorder stores whole pixels

      // Round banners.
      if (nextRound < sch.rounds.length && t === sch.rounds[nextRound].start) {
        d.round = nextRound; d.phase = 'banner';
        // a ghost that knows how to wait (tea.js) is told the score before every round
        ev('round', { round: sch.rounds[nextRound], tea: ghost && ghost.round ? ghost.round(nextRound, d.you.total, d.ghost.total) : 0 });
        nextRound++;
      }
      // Slot boundaries.
      if (d.cur && t === d.cur.slot.end) endSlot();
      if (!d.cur && nextSlot < sch.slots.length && t === sch.slots[nextSlot].start) beginSlot(sch.slots[nextSlot++]);

      if (d.lock > 0) d.lock--;
      var c = d.cur;
      if (c) {
        var s = c.slot, ts = t - s.start, ta = ts - s.cue;   // ticks since cue start / since appear
        d.phase = ta < 0 ? 'cue' : ta < s.expose ? 'open' : 'gap';
        var head = Site.headAt(s, ta), ref = Site.refAt(s, ta), m = Site.mirror(s);
        if (ta === 0) {
          c.ax = Math.round((px - ref.x) * m); c.ay = Math.round(py - ref.y);
          if (s.kind === 'swing') {
            // Waiting anywhere on the runner's lane is a good hold: the grouping card measures
            // the distance to the lane, not to the cover.
            var sw = Site.spots[s.spot], along = (px - sw.x) * m, lane = Math.abs(sw.swingTo - sw.x);
            c.ax = Math.round(along < 0 ? along : along > lane ? along - lane : 0);
          }
          c.heldAtAppear = Site.isHeld(s, px, py);
          ev('appear', { slot: s });
        }
        if (rec) rec.sample((px - ref.x) * m, py - ref.y);
        if (ghost) ghostStep(s, ts);

        if (input.fire) {
          if (d.lock > 0) ev('locked', {});
          else {
            var zone = (head.live && !c.hit) ? Site.hitZone(s, head, px, py) : null;
            if (zone) {
              var isF = s.kind === 'friendly', held = !isF && zone === 'head' && c.heldAtAppear;
              var pts = shotPoints(s, zone, ta, held), oc = isF ? 'friendly' : zone;
              c.hit = oc; c.points += pts; d.you.total += pts;
              if (!isF) {
                c.rt = ta; c.held = held;
                if (zone === 'head') d.you.heads++; else d.you.bodies++;
                if (held) d.you.held++;
                if (d.you.bestRt < 0 || ta < d.you.bestRt) d.you.bestRt = ta;
              } else d.you.friendlyHit++;
              if (rec) rec.shot(ts, oc);
              ev('shot', { who: 'you', slot: s, outcome: oc, x: head.x, y: head.y, px: px, py: py, points: pts, rt: ta, held: held });
            } else {
              c.points -= 10; d.you.total -= 10; d.you.wild++; d.lock = LOCK;
              if (rec) rec.shot(ts, 'wild');
              ev('shot', { who: 'you', slot: s, outcome: 'wild', x: px, y: py, px: px, py: py, points: -10, rt: -1, held: false });
            }
          }
        }
        if (ta === s.expose && !c.hit && s.kind !== 'friendly') { d.you.escaped++; ev('escaped', { slot: s }); }
      } else if (input.fire) {
        ev('dryfire', { x: px, y: py });   // between rounds: no penalty
      }

      d.tick++;
      if (d.tick >= sch.length) {
        d.done = true; d.phase = 'done';
        var max = Schedule.maxTotal(sch);
        d.result = {
          you: d.you.total, ghost: d.ghost.total, max: max, rank: rank(d.you.total, max),
          win: d.you.total > d.ghost.total, draw: d.you.total === d.ghost.total,
          recording: rec ? rec.finish() : null
        };
        ev('done', { result: d.result });
      }
      return d;
    };

    // What the renderer needs to draw the current target (null when nothing is on stage).
    d.view = function () {
      var c = d.cur; if (!c) return null;
      var s = c.slot, ta = d.tick - s.start - s.cue;
      return { slot: s, ta: ta, head: Site.headAt(s, ta), hit: c.hit, ghostHit: c.ghostHit };
    };
    return d;
  }

  HTA.Duel = { create: create, shotPoints: shotPoints, speedBonus: speedBonus, rank: rank, LOCK: LOCK };
  if (typeof module !== 'undefined' && module.exports) module.exports = HTA.Duel;
})(typeof window !== 'undefined' ? window : globalThis);
