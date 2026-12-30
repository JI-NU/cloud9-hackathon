// LEAVE A TRAP rules. Every hazard is a pure function of the tick, so a room can be searched and proven. No DOM.
(function (root) {
  'use strict';
  var L = 40, R = 1560, TOP = 366, BOT = 886, MID = 626, START = { x: 110, y: MID }, GOAL = { x: 1490, y: MID }, SPEED = 5, BODY = 17, CYCLE = 600;
  var MAX = 12, KEEP = 8, GAP = 100, FIRST = 400, LAST = 1150;   // FIRST, LAST: traps stand between these, so the start and the loot have a quiet place in front of them. traps in the room; the newest KEEP visitor traps are safe; distance between two traps
  var KINDS = {   // every period divides CYCLE
    saw: { name: 'SAW', period: 200 }, spinner: { name: 'SPINNER', period: 200 }, cannon: { name: 'CANNON', period: 75 },
    crusher: { name: 'CRUSHER', period: 150 }, laser: { name: 'LASER', period: 150 }
  };
  var SAW = 125, BLADE = 42, ARM = 104, BALL = 7, BALL_END = 215, WOB = 44, BEAM = 175, BEAM_ON = 58, DOWN = 70, PLATE = 62;   // set so that all five kinds catch about the same
  var SOLID = { cannon: 32, laser: 24 };   // you bump into these, they do not hurt

  function rng(seed) { var a = seed >>> 0; return function () { a = (a + 0x6D2B79F5) | 0; var t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function mod(a, b) { return ((a % b) + b) % b; }
  function phase(p) { return Math.round(p.x * 7 + p.y * 3); }
  function clock(p, t) { return mod(t + phase(p), KINDS[p.k].period); }
  function sawY(p, t) { return p.y + SAW * Math.sin(clock(p, t) / 200 * Math.PI * 2); }
  function angle(p, t) { return clock(p, t) / 200 * Math.PI * 2; }
  function ballY(p, x) { return p.y + WOB * Math.sin((p.x - 40 - x) / 88); }   // the balls are drunk: they wobble up and down on their way
  function balls(p, t) { var out = [], a = clock(p, t), x; for (; ; a += KINDS.cannon.period) { x = p.x - 40 - a * BALL; if (x < BALL_END) return out; out.push(x); } }

  function hit(p, t, x, y, pad) {
    var b = BODY + (pad || 0), dx = x - p.x, dy = y - p.y;
    if (p.k === 'saw') return Math.hypot(dx, y - sawY(p, t)) < BLADE + b;
    if (p.k === 'spinner') { var a = angle(p, t), u = Math.max(0, Math.min(ARM, dx * Math.cos(a) + dy * Math.sin(a))); return Math.hypot(dx - u * Math.cos(a), dy - u * Math.sin(a)) < 13 + b; }
    if (p.k === 'cannon') return Math.abs(dy) < WOB + 17 + b && balls(p, t).some(function (bx) { return Math.hypot(x - bx, y - ballY(p, bx)) < 17 + b; });
    if (p.k === 'laser') return clock(p, t) < BEAM_ON && Math.abs(dx) < 8 + b && Math.abs(dy) < BEAM + b;
    return clock(p, t) < DOWN && Math.abs(dx) < PLATE + b && Math.abs(dy) < PLATE + b;
  }
  function solid(p, x, y, pad) { var r = SOLID[p.k]; return !!r && Math.hypot(x - p.x, y - p.y) < r + BODY + (pad || 0); }
  function killer(traps, t, x, y) { for (var i = 0; i < traps.length; i++) if (hit(traps[i], t, x, y)) return i; return -1; }

  // The thief runs towards a point, slides along walls and around solid bodies.
  function clampY(y) { return Math.max(TOP + 20, Math.min(BOT - 20, y)); }
  function follow(p, m, traps) {
    var dx = m.x - p.x, dy = m.y - p.y, d = Math.hypot(dx, dy); if (d < 1e-6) return;
    var s = Math.min(SPEED, d); p.x = Math.max(L + 20, Math.min(R - 20, p.x + dx / d * s)); p.y = clampY(p.y + dy / d * s);
    (traps || []).forEach(function (o) {
      if (!solid(o, p.x, p.y)) return; var ex = p.x - o.x, ey = p.y - o.y, e = Math.hypot(ex, ey), r = SOLID[o.k] + BODY + .01;
      if (e < 1) { ex = 0; ey = 1; e = 1; } p.x = o.x + ex / e * r; p.y = clampY(o.y + ey / e * r);
    });
  }
  function reached(p, to) { return Math.hypot(p.x - to.x, p.y - to.y) < 45; }

  // ---------- the inspector: finds a safe way through space and time.
  // Cells are 20 px, one move takes 4 ticks (exactly the thief's speed), waiting is a move too.
  var C = 20, OX = 70, OY = TOP + 40, NX = 73, NY = Math.floor((BOT - 20 - OY) / C) + 1, SLACK = 2;   // SLACK: how far a shape can bulge between two neighbouring cells
  var LONGEST = 150;   // steps. A room that takes more than ten seconds of waiting and running is not worth proving.
  function reach(p, b) {
    var r = { saw: [BLADE, BLADE, SAW + BLADE], spinner: [ARM + 13, ARM + 13, ARM + 13], cannon: [p.x - BALL_END + 17, 32, WOB + 17], crusher: [PLATE, PLATE, PLATE], laser: [24, 24, BEAM] }[p.k];
    return [p.x - r[0] - b, p.x + r[1] + b, p.y - r[2] - b, p.y + r[2] + b];
  }
  // base: a nav of the same padding whose traps are in the room too (saves painting them again).
  function nav(traps, pad, base) {
    var maps = {}, b = pad + SLACK;
    function deadly(t) {   // cells that cannot be used during the ticks t..t+4
      var key = mod(t, CYCLE), m = maps[key]; if (m) return m; m = maps[key] = base ? new Uint8Array(base.deadly(t)) : new Uint8Array(NX * NY);
      traps.forEach(function (p) {
        var r = reach(p, BODY + b), i0 = Math.max(0, Math.ceil((r[0] - OX) / C)), i1 = Math.min(NX - 1, Math.floor((r[1] - OX) / C)), j0 = Math.max(0, Math.ceil((r[2] - OY) / C)), j1 = Math.min(NY - 1, Math.floor((r[3] - OY) / C));
        for (var j = j0; j <= j1; j++) for (var i = i0; i <= i1; i++) {
          var n = i + j * NX, x = OX + i * C, y = OY + j * C; if (m[n]) continue; if (solid(p, x, y, b)) { m[n] = 1; continue; }
          for (var k = 0; k <= 4 && !m[n]; k++) if (hit(p, key + k, x, y, b)) m[n] = 1;
        }
      });
      return m;
    }
    // One point per 4 ticks from tick t on, or null when there is no way within maxSteps.
    function find(t, from, to, maxSteps) {
      var N = NX * NY, i0 = Math.max(0, Math.min(NX - 1, Math.round((from.x - OX) / C))), j0 = Math.max(0, Math.min(NY - 1, Math.round((from.y - OY) / C))), goal = Math.round((to.x - OX) / C) + Math.round((to.y - OY) / C) * NX;
      var cur = [i0 + j0 * NX], layers = [], MV = [0, 1, -1, NX, -NX]; if (deadly(t)[cur[0]]) return null;
      for (var s = 0; s < (maxSteps || 300); s++) {
        var bad = deadly(t + s * 4), from2 = new Int16Array(N).fill(-1), next = [];
        for (var q = 0; q < cur.length; q++) {
          var c = cur[q], ci = c % NX; if (bad[c]) continue;
          for (var m = 0; m < 5; m++) { var n = c + MV[m]; if (n < 0 || n >= N || from2[n] !== -1 || bad[n] || (m === 1 && ci === NX - 1) || (m === 2 && ci === 0)) continue; from2[n] = c; next.push(n); }
        }
        layers.push(from2); if (!next.length) return null;
        if (from2[goal] !== -1) { var path = [], at = goal; for (var z = layers.length - 1; z >= 0; z--) { path.unshift({ x: OX + at % NX * C, y: OY + Math.floor(at / NX) * C }); at = layers[z][at]; } path.from = { x: OX + i0 * C, y: OY + j0 * C }; return path; }
        cur = next;
      }
      return null;
    }
    return { find: find, deadly: deadly };
  }
  var PAD = 6, WAYS = [[START, GOAL], [GOAL, START]];   // PAD: room to spare around every hazard
  function fair(traps) { var n = nav(traps, PAD); return WAYS.every(function (e) { return !!n.find(0, e[0], e[1], LONGEST); }); }   // a way in and a way out exist

  // ---------- where one more trap may go
  function legal(traps, x, y) { return x >= FIRST && x <= LAST && y >= TOP + 45 && y <= BOT - 45 && traps.every(function (o) { return Math.hypot(o.x - x, o.y - y) >= GAP; }); }
  // The planner remembers ways through the room. A spot that leaves one of them open is fine at once; only the others need a new search.
  function planner(room) {
    var base = nav(room, PAD), b = PAD + SLACK, ways = [], warm = 0;
    // Getting ready is cut into small steps, so the game can do it while somebody is playing. Answers true when done.
    function step() {
      if (warm < CYCLE / 4) base.deadly(warm++ * 4);
      else if (ways.length < WAYS.length) { var e = WAYS[ways.length], w = base.find(0, e[0], e[1], LONGEST); ways.push(w ? [w] : []); }
      return ways.length === WAYS.length;
    }
    function open(w, p) {
      var a = w.from;
      for (var s = 0; s < w.length; s++) { var z = w[s]; if (solid(p, z.x, z.y, b)) return false; for (var k = 0; k <= 4; k++) if (hit(p, s * 4 + k, a.x, a.y, b) || hit(p, s * 4 + k, z.x, z.y, b)) return false; a = z; }
      return true;
    }
    function kept(p, i) { return ways[i].some(function (w) { return open(w, p); }); }
    function quick(p) { if (!legal(room, p.x, p.y)) return false; while (!step()); return WAYS.every(function (e, i) { return kept(p, i); }) ? true : null; }   // null: only a search can tell
    function ok(p) {
      var a = quick(p), n; if (a !== null) return a; n = nav([p], PAD, base);
      return WAYS.every(function (e, i) { if (kept(p, i)) return true; var w = n.find(0, e[0], e[1], LONGEST); if (w) { ways[i].unshift(w); if (ways[i].length > 8) ways[i].pop(); } return !!w; });
    }
    return { step: step, quick: quick, ok: ok };
  }
  var GRID = []; (function () { for (var y = TOP + 45; y <= BOT - 45; y += 43) for (var x = FIRST; x <= LAST; x += 50) GRID.push({ x: x, y: y }); })();
  function byDistance(x, y) { return GRID.map(function (g, i) { return [Math.hypot(g.x - x, g.y - y), i]; }).sort(function (a, b) { return a[0] - b[0]; }).map(function (o) { return o[1]; }); }
  // The floor plan: which cells are free for which trap. The game works it out bit by bit while the thief is still on the way in.
  function survey(room, kinds) {
    var P = planner(room), known = {}; kinds.forEach(function (k) { known[k] = new Int8Array(GRID.length); });   // 0 not looked at, 1 free, -1 not free, 2 needs a search
    function open(k, i, search) { var v = known[k][i]; return !v || (search && v === 2); }
    function look(k, i, search) { if (open(k, i, search)) { var p = { k: k, x: GRID[i].x, y: GRID[i].y }, a = search ? P.ok(p) : P.quick(p); known[k][i] = a ? 1 : a === null ? 2 : -1; } return known[k][i] === 1; }
    return {
      known: known,
      // more(): false when the time is up. search: also do the slow ones. x, y: start around here. Answers true when nothing is left to do.
      work: function (first, more, search, x, y) {
        while (!P.step()) if (!more()) return false; var order = byDistance(x || 800, y || MID);
        return [first].concat(kinds).every(function (k) { return order.every(function (i) { if (!open(k, i, search)) return true; if (!more()) return false; look(k, i, search); return true; }); });
      },
      near: function (k, x, y, sure) {   // the free cell closest to a point, or null. sure: only cells already known to be free
        var o = byDistance(x, y); for (var n = 0; n < o.length; n++) if (sure ? known[k][o[n]] === 1 : look(k, o[n], true)) return GRID[o[n]]; return null;
      }
    };
  }

  // After three falls the traps feel sorry for you and slow down. After five they are asleep (0) and catch nobody any more, so everybody
  // gets to the loot. Slowing them down even further did not help: a beam that hardly moves is a wall. Your own trap never feels anything.
  function pity(falls) { return falls >= 5 ? 0 : falls >= 3 ? .6 : 1; }

  // ---------- the collection. n: who left it (visitor number, or -1..-4 for the house). seen: thieves who met it.
  // kills: how many of them it caught, each counted once. h: the last KEEP thieves, 1 for caught.
  function fresh(k, x, y, n) { return { k: k, x: x, y: y, n: n, kills: 0, seen: 0, h: '', t: 0, e: 0, w: 0, f: 0 }; }   // t: caught in its test, e: caught of the first eight real thieves, w: 1 if the owner got away, f: falls of the owner
  function house() { return [fresh('laser', 450, 669, -1), fresh('spinner', 900, 411, -2), fresh('saw', 1000, 798, -3), fresh('cannon', 1100, 583, -4)]; }   // placed so that no wall and no straight line is a free way
  function offers(r) { var a = Object.keys(KINDS), out = []; while (out.length < 3) out.push(a.splice(Math.floor(r() * a.length), 1)[0]); return out; }
  function meet(p) { p.seen++; p.h = (p.h + '0').slice(-KEEP); }
  function caught(p) { if (p.h.slice(-1) !== '0') return false; p.h = p.h.slice(0, -1) + '1'; p.kills++; if (p.seen <= KEEP) p.e++; return true; }   // false: it had this thief already
  function recent(p) { return p.h.split('1').length - 1; }
  // Who makes room when all places are taken? First the house's own traps. Then the visitor trap that caught the fewest of its last
  // eight thieves, but only one that has met eight: that is what every owner is promised. crew: the numbers of somebody who plays again
  // and again. They do not count for their own traps, so they may fill the room alone: then the oldest of their own goes.
  function makeRoom(room, crew) {
    if (room.length < MAX) return { room: room.slice(), leaving: null };
    var out = null;
    room.forEach(function (p) { if (p.n < 0 && (!out || p.n > out.n)) out = p; });
    if (!out) room.forEach(function (p) { if (p.seen >= KEEP && (!out || recent(p) < recent(out) || (recent(p) === recent(out) && p.n < out.n))) out = p; });
    if (!out && crew) room.forEach(function (p) { if (crew.indexOf(p.n) >= 0 && (!out || p.n < out.n)) out = p; });
    if (!out) room.forEach(function (p) { if (!out || p.seen > out.seen || (p.seen === out.seen && p.n < out.n)) out = p; });
    return { room: room.filter(function (p) { return p !== out; }), leaving: out };
  }
  // Three thieves in a row did not get away: the trap that caught most of its last eight is too good for this room.
  // It moves to the hall of fame, and the room can be won again.
  var TOO_GOOD = 3;
  function best(room) { var out = null; room.forEach(function (p) { if (!out || recent(p) > recent(out) || (recent(p) === recent(out) && p.n < out.n)) out = p; }); return out; }

  // ---------- walks: the way in that a thief really took. One point every STRIDE ticks, written as four letters.
  var STRIDE = 4, LAG = 6, NEAR = 24;   // LAG: ticks from one thief of the crowd to the next
  function two(v) { var n = Math.max(0, Math.min(1295, Math.round(v / 2))); return (n < 36 ? '0' : '') + n.toString(36); }
  function pack(w) { return w.map(function (p) { return two(p.x) + two(p.y); }).join(''); }
  function unpack(s) { var w = [], i; for (i = 0; i + 3 < s.length; i += 4) w.push({ x: parseInt(s.slice(i, i + 2), 36) * 2, y: parseInt(s.slice(i + 2, i + 4), 36) * 2 }); return w; }
  function note(w, x, y) { w.t = (w.t || 0) + 1; if (w.t % STRIDE === 1 || !w.length) w.push({ x: x, y: y }); }   // called every tick of a walk
  // The same way without waiting and without going round in circles.
  function direct(w) { var out = w.slice(0, 1), i = 0, j; while (i < w.length - 1) { for (j = w.length - 1; j > i + 1; j--) if (Math.hypot(w[j].x - w[i].x, w[j].y - w[i].y) < NEAR) break; i = j; out.push(w[i]); } return out; }

  // ---------- the test of a new trap: the last thieves run in once more, close together, and its owner pulls the string.
  // One pull is one strike. A strike that catches nobody does not count, the trap is set again. The first one that catches somebody was it.
  var PULL = { saw: [30, 6, 0], spinner: [32, 7, 100], cannon: [46, 2, 0], crusher: [38, 1, 0], laser: [18, 1, 0] }, RESET = 60, BIG = 42;   // ticks a strike takes, how much faster than usual, where the clock of the trap starts. RESET: ticks until it can strike again. BIG: size of the one ball
  function tick(p, u) { return PULL[p.k][2] + u * PULL[p.k][1] - phase(p); }   // u ticks after the pull the trap looks like this
  function shot(p, u) { return p.x - 40 - u * BALL * PULL.cannon[1]; }   // the one ball of a pulled cannon: big, fast, and it does not fly far
  function struck(p, u, x, y) {
    if (u < 0 || u >= PULL[p.k][0]) return false; if (p.k !== 'cannon') return hit(p, tick(p, u), x, y);
    var bx = shot(p, u); return Math.hypot(x - bx, y - ballY(p, bx)) < BIG + BODY;
  }
  function zone(p, x, y) { for (var u = 0; u < PULL[p.k][0]; u++) if (struck(p, u, x, y)) return true; return false; }   // can a strike get anybody who stands here?
  // They come through the door side by side and find their own ways further in. Otherwise the best place would always be right behind the door.
  var ROW = 46, MERGE = 180;   // ROW: distance between two of them at the door, MERGE: ticks until everybody is on the own way
  function crowd(walks) {
    return walks.map(function (w, i) {
      var a = unpack(w.a).map(function (q, j) { var f = Math.max(0, 1 - j * STRIDE / MERGE); return { x: q.x + (i % 2 * 46 - 30) * f, y: clampY(q.y + (i - (walks.length - 1) / 2) * ROW * f) }; });
      return { n: w.n, a: a, from: i * LAG, end: i * LAG + (a.length - 1) * STRIDE, hit: -1 };
    });
  }
  function where(g, t, p) {   // p: a trap whose body stands in the way
    var u = Math.max(0, (t - g.from) / STRIDE), i = Math.min(g.a.length - 1, Math.floor(u)), a = g.a[i], b = g.a[Math.min(g.a.length - 1, i + 1)], f = Math.min(1, u - i), q = { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f };
    if (p && solid(p, q.x, q.y)) { var r = SOLID[p.k] + BODY, dx = q.x - p.x; q.y = clampY(p.y + (q.y < p.y ? -1 : 1) * Math.sqrt(Math.max(0, r * r - dx * dx))); } return q;
  }
  function passers(p, them) { return them.filter(function (g) { return g.a.some(function (q) { return zone(p, q.x, q.y); }); }); }
  // Pulled at tick t: who is caught, and when? Answers how many. try_: only look, change nothing.
  function strike(p, them, t, try_) {
    var n = 0; them.forEach(function (g) { var h = -1, i, q; for (i = Math.max(t, g.from); i < t + PULL[p.k][0] && i <= g.end && h < 0; i++) { q = where(g, i, p); if (struck(p, i - t, q.x, q.y)) h = i; } if (h >= 0) n++; if (!try_) g.hit = h; }); return n;
  }
  // A click that comes a moment too late still counts: of the last GRACE ticks it is the one at which most are caught, the latest of those.
  // So the number on the screen stands still long enough to be read, and it is always what the click gets. since: the trap was not ready before. seen: the numbers looked up so far, to look only once.
  var GRACE = 15;
  function aim(p, them, t, since, seen) {
    seen = seen || {}; function get(i) { return seen[i] === undefined ? seen[i] = strike(p, them, i, true) : seen[i]; }
    var out = { t: t, n: get(t) }; for (var i = t - 1; i >= Math.max(1, since || 1, t - GRACE); i--) if (get(i) > out.n) out = { t: i, n: get(i) }; return out;
  }
  function last(p, them) { for (var t = Math.max.apply(null, them.map(function (g) { return g.end; })); t >= 0; t -= 2) if (strike(p, them, t, true)) return t; return -1; }   // the last moment at which a pull still gets anybody
  function peak(p, them) { var out = { t: -1, n: 0 }, e = Math.max.apply(null, them.map(function (g) { return g.end; })); for (var t = 0; t <= e; t += 3) { var n = strike(p, them, t, true); if (n > out.n) out = { t: t, n: n }; } return out; }

  // ---------- the reward on the poster. Everybody starts with a purse and every fall costs a piece of it. Then the same price for every thief:
  // the last eight in the test, and the next eight, who are real. Every trap is promised those eight, so everybody has the same chances.
  var PURSE = 6000, FINE = 1000, PRICE = 1000;   // a fall costs as much as one thief brings: the way in and out, the click and the trap count about the same
  function purse(f) { return Math.max(0, PURSE - f * FINE); }
  function reward(p) { return purse(p.f) + (p.t + p.e) * PRICE; }
  root.LT = {
    L: L, R: R, TOP: TOP, BOT: BOT, MID: MID, START: START, GOAL: GOAL, SPEED: SPEED, BODY: BODY, CYCLE: CYCLE, MAX: MAX, KEEP: KEEP, GAP: GAP, KINDS: KINDS, FIRST: FIRST, LAST: LAST, TOO_GOOD: TOO_GOOD, STRIDE: STRIDE, SAW: SAW, ARM: ARM, BEAM: BEAM, BEAM_ON: BEAM_ON, DOWN: DOWN, PLATE: PLATE, BLADE: BLADE, BALL_END: BALL_END, PULL: PULL, RESET: RESET, GRACE: GRACE, BIG: BIG, PURSE: PURSE, FINE: FINE, PRICE: PRICE, LAG: LAG, SOLID: SOLID, GRID: GRID, LONGEST: LONGEST,
    rng: rng, clock: clock, sawY: sawY, angle: angle, balls: balls, ballY: ballY, hit: hit, solid: solid, killer: killer, follow: follow, reached: reached,
    nav: nav, fair: fair, legal: legal, planner: planner, survey: survey, pity: pity,
    fresh: fresh, house: house, offers: offers, meet: meet, caught: caught, recent: recent, makeRoom: makeRoom, best: best,
    pack: pack, unpack: unpack, note: note, direct: direct, crowd: crowd, where: where, tick: tick, shot: shot, struck: struck, zone: zone, passers: passers, strike: strike, aim: aim, last: last, peak: peak, purse: purse, reward: reward
  };
  if (typeof module !== 'undefined') module.exports = root.LT;
})(typeof window !== 'undefined' ? window : globalThis);
