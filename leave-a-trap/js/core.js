// LEAVE A TRAP rules. Every hazard is a pure function of the tick, so a room can be searched and proven. No DOM.
(function (root) {
  'use strict';
  var L = 40, R = 1560, TOP = 366, BOT = 886, MID = 626, START = { x: 110, y: MID }, GOAL = { x: 1490, y: MID }, SPEED = 5, BODY = 17, CYCLE = 600;
  var MAX = 8, KEEP = 8, GAP = 100, FIRST = 400, LAST = 1150;   // MAX: traps of others in the room of the day, KEEP: thieves that every visitor's trap is promised, GAP: distance between two traps, FIRST, LAST: traps stand between these, so the start and the loot have a quiet place in front of them
  // The three nights. loot: what there is to steal, traps: how many of the eight are up, thieves: how many come, stars: caught for one star, two, three (three is always everybody),
  // pace: how fast time runs in the finale while a click would get somebody. The first time there has to be time to understand that. dark: the lights are out on the way in
  var NIGHTS = [{ loot: 'donut', traps: 4, thieves: 4, stars: [1, 2, 4], pace: .5 }, { loot: 'mouse', traps: 6, thieves: 6, stars: [3, 5, 6], pace: .75 }, { loot: 'cup', traps: 8, thieves: 8, stars: [4, 7, 8], pace: 1, dark: true }];
  var KINDS = {   // every period divides CYCLE
    saw: { name: 'SAW', period: 200 }, spinner: { name: 'SPINNER', period: 200 }, cannon: { name: 'CANNON', period: 75 },
    crusher: { name: 'CRUSHER', period: 150 }, laser: { name: 'LASER', period: 150 }
  };
  var SAW = 125, BLADE = 42, ARM = 104, BALL = 7, BALL_END = 215, WOB = 44, BEAM = 175, BEAM_ON = 58, DOWN = 70, PLATE = 62;   // set so that all five kinds catch about the same
  var SOLID = { cannon: 32, laser: 24 };   // you bump into these, they do not hurt
  var SLIP = 2;   // px a tick: how fast the thief gets round a body at the very least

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
  function clampX(x) { return Math.max(L + 20, Math.min(R - 20, x)); }
  function clampY(y) { return Math.max(TOP + 20, Math.min(BOT - 20, y)); }
  // A body that reaches over an edge of the floor leaves only one way round it. 1: underneath, -1: above, 0: both.
  function openSide(o) { var r = SOLID[o.k] + BODY; return o.y - r < TOP + 20 ? 1 : o.y + r > BOT - 20 ? -1 : 0; }
  function wrap(a) { return mod(a + Math.PI, 2 * Math.PI) - Math.PI; }
  // Where on the rim of a body this step ends, as an angle. from: where the thief was, to: where the light is,
  // slid: where plain sliding would put him. That alone stands still with the light straight behind the body.
  // most: the widest angle that is not faster than he runs.
  function rim(o, r, from, to, slid, most) {
    var side = openSide(o), by;
    if (side) {   // counted from the open side, so that the way round never leads through the wall
      var mid = side * Math.PI / 2, half = Math.acos(-(side > 0 ? o.y - TOP - 20 : BOT - 20 - o.y) / r);
      by = Math.max(-half, Math.min(half, wrap(to - mid))) - wrap(from - mid);
    } else {
      by = wrap(to - from);   // straight behind: round by the side that leads to the middle of the floor
      if (Math.abs(by) > Math.PI - .001) by = (Math.cos(from) >= 0) === (o.y <= MID) ? Math.PI : -Math.PI;
    }
    var way = by < 0 ? -1 : 1;
    return from + way * Math.min(Math.abs(by), most, Math.max(way * wrap(slid - from), SLIP / r));
  }
  function follow(p, m, traps, speed) {
    // Close to a body he steers for the floor under the light: a light up on the wall would push him into the corner.
    if (traps && traps.some(function (o) { return solid(o, p.x, p.y, 2 * SPEED); })) m = { x: clampX(m.x), y: clampY(m.y) };
    var x = p.x, y = p.y, dx = m.x - x, dy = m.y - y, d = Math.hypot(dx, dy); if (d < 1e-6) return;
    var s = Math.min(speed || SPEED, d); p.x = clampX(x + dx / d * s); p.y = clampY(y + dy / d * s);
    (traps || []).forEach(function (o) {
      if (!solid(o, p.x, p.y)) return; var r = SOLID[o.k] + BODY + .01;
      var far = Math.hypot(x - o.x, y - o.y), most = Math.acos(Math.max(-1, Math.min(1, (far * far + r * r - s * s) / (2 * far * r))));
      var a = rim(o, r, Math.atan2(y - o.y, x - o.x), Math.atan2(m.y - o.y, m.x - o.x), Math.atan2(p.y - o.y, p.x - o.x), most);
      p.x = o.x + Math.cos(a) * r; p.y = clampY(o.y + Math.sin(a) * r);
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
  var PAD = 6;   // room to spare around every hazard
  function fair(traps) { return !!nav(traps, PAD).find(0, START, GOAL, LONGEST); }   // a way in exists

  // ---------- where one more trap may go
  function legal(traps, x, y) { return x >= FIRST && x <= LAST && y >= TOP + 45 && y <= BOT - 45 && traps.every(function (o) { return Math.hypot(o.x - x, o.y - y) >= GAP; }); }
  // The planner remembers ways to the loot. A spot that leaves one of them open is fine at once; only the others need a new search.
  function planner(room) {
    var base = nav(room, PAD), b = PAD + SLACK, ways = null, warm = 0;
    // Getting ready is cut into small steps, so the game can do it while somebody is playing. Answers true when done.
    function step() {
      if (warm < CYCLE / 4) base.deadly(warm++ * 4);
      else if (!ways) { var w = base.find(0, START, GOAL, LONGEST); ways = w ? [w] : []; }
      return !!ways;
    }
    function open(w, p) {
      var a = w.from;
      for (var s = 0; s < w.length; s++) { var z = w[s]; if (solid(p, z.x, z.y, b)) return false; for (var k = 0; k <= 4; k++) if (hit(p, s * 4 + k, a.x, a.y, b) || hit(p, s * 4 + k, z.x, z.y, b)) return false; a = z; }
      return true;
    }
    function quick(p) { if (!legal(room, p.x, p.y)) return false; while (!step()); return ways.some(function (w) { return open(w, p); }) ? true : null; }   // null: only a search can tell
    function ok(p) {
      var a = quick(p), w; if (a !== null) return a; w = nav([p], PAD, base).find(0, START, GOAL, LONGEST);
      if (w) { ways.unshift(w); if (ways.length > 8) ways.pop(); } return !!w;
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

  // After three falls the traps feel sorry for you and slow down, in the dark after two. After five they are asleep (0) and catch nobody any more, so everybody
  // gets to the loot. Slowing them down even further did not help: a beam that hardly moves is a wall.
  function pity(falls, dark) { return falls >= 5 ? 0 : falls >= (dark ? 2 : 3) ? .6 : 1; }

  // ---------- the collection. n: who left it (visitor number, or -1..-8 for the house). seen: thieves who met it.
  // kills: how many of them it caught, each counted once. h: the last KEEP thieves, 1 for caught.
  // Its owner's game: t: caught in the three finales, w: treasures stolen in time, f: falls, m: money, s: stars. e: caught of the first eight real thieves.
  function fresh(k, x, y, n) { return { k: k, x: x, y: y, n: n, kills: 0, seen: 0, h: '', t: 0, e: 0, w: 0, f: 0, m: 0, s: 0 }; }
  // The traps of the house, in the order in which they go up. No wall and no straight line is a free way, not past the first four and not past all eight.
  var HOUSE = [['laser', 450, 669], ['spinner', 900, 411], ['saw', 1000, 798], ['cannon', 1100, 583], ['crusher', 850, 669], ['laser', 850, 798], ['crusher', 650, 712], ['saw', 650, 540]];
  function house(n) { return HOUSE.slice(0, n || 4).map(function (h, i) { return fresh(h[0], h[1], h[2], -1 - i); }); }
  // Which of the eight are up tonight? The traps of visitors first, the newest first, then the house in its order. But nobody should get past without looking at anything, along a wall or straight
  // down the carpet: when such a lane would be free in more than half of all moments, a trap that stands in it comes earlier. Whatever was up last night stays up.
  var TIMES = 30, LANES = [MID, TOP + 20, BOT - 20].map(function (y) { var p = { x: START.x, y: START.y }, a = []; while (!reached(p, GOAL)) { a.push({ x: p.x, y: p.y }); follow(p, p.x > 1180 ? GOAL : { x: p.x + 50, y: y }); } return a; });
  function stops(p) {   // for every lane the starting moments at which this trap gets him, as bits
    var r = reach(p, BODY); return LANES.map(function (way) { var m = 0, s, i; for (s = 0; s < TIMES; s++) for (i = 0; i < way.length; i++) if (way[i].x > r[0] && way[i].x < r[1] && hit(p, s * CYCLE / TIMES + i, way[i].x, way[i].y)) { m |= 1 << s; break; } return m; });
  }
  function tonight(room, n) {
    var all = room.slice().sort(function (a, b) { return b.n - a.n; }), S = all.map(stops), up = [];   // up: places in all
    function open(list) { return Math.max.apply(null, LANES.map(function (w, l) { return TIMES - bits(list.reduce(function (m, i) { return m | S[i][l]; }, 0)); })); }   // the lane that is free most often
    NIGHTS.forEach(function (N) {
      if (up.length >= n) return; var left = all.map(function (p, i) { return i; }).filter(function (i) { return up.indexOf(i) < 0; }), many = Math.min(N.traps - up.length, left.length), best = null;
      (function go(from, list) {   // the first set that will do, or else the one with the smallest gap
        if (best && best.gap <= TIMES / 2) return; if (list.length === many) { var gap = open(up.concat(list)); if (!best || gap < best.gap) best = { gap: gap, list: list }; return; }
        for (var j = from; j <= left.length - many + list.length; j++) go(j + 1, list.concat([left[j]]));
      })(0, []); up = up.concat(best.list);
    });
    return up.slice(0, n).map(function (i) { return all[i]; });
  }
  // Three different kinds to choose from. before: what was on offer last night, one of the others is always among them.
  function offers(r, before) {
    var a = Object.keys(KINDS), out = [], other = a.filter(function (k) { return before && before.indexOf(k) < 0; }); function take(k) { out.push(a.splice(a.indexOf(k), 1)[0]); }
    if (other.length) take(other[Math.floor(r() * other.length)]); while (out.length < 3) take(a[Math.floor(r() * a.length)]); out.splice(Math.floor(r() * 3), 0, out.shift()); return out;
  }
  function meet(p) { p.seen++; p.h = (p.h + '0').slice(-KEEP); }
  function caught(p) { if (p.h.slice(-1) !== '0') return false; p.h = p.h.slice(0, -1) + '1'; p.kills++; if (p.seen <= KEEP) p.e++; return true; }   // false: it had this thief already
  function recent(p) { return p.h.split('1').length - 1; }
  // Who makes room for the trap that stays? First the house, the last one that went up. Then a visitor's trap that has met its eight thieves: that is what every owner is promised.
  function makeRoom(room) {
    if (room.length < MAX) return { room: room.slice(), leaving: null };
    var out = null;
    room.forEach(function (p) { if (p.n < 0 && (!out || p.n < out.n)) out = p; });
    if (!out) room.forEach(function (p) { if (p.seen >= KEEP && (!out || recent(p) < recent(out) || (recent(p) === recent(out) && p.n < out.n))) out = p; });
    if (!out) room.forEach(function (p) { if (!out || p.seen > out.seen || (p.seen === out.seen && p.n < out.n)) out = p; });
    return { room: room.filter(function (p) { return p !== out; }), leaving: out };
  }
  function finest(own) { return own.reduce(function (a, p) { return !a || p.c >= a.c ? p : a; }, null); }   // the one of your traps that stays. c: how many it caught in your finales

  // ---------- walks: the way in that a thief really took. One point every STRIDE ticks, written as four letters.
  var STRIDE = 4, LAG = 6, NEAR = 24;   // LAG: ticks from one thief of the crowd to the next
  function two(v) { var n = Math.max(0, Math.min(1295, Math.round(v / 2))); return (n < 36 ? '0' : '') + n.toString(36); }
  function pack(w) { return w.map(function (p) { return two(p.x) + two(p.y); }).join(''); }
  function unpack(s) { var w = [], i; for (i = 0; i + 3 < s.length; i += 4) w.push({ x: parseInt(s.slice(i, i + 2), 36) * 2, y: parseInt(s.slice(i + 2, i + 4), 36) * 2 }); return w; }
  function note(w, x, y) { w.t = (w.t || 0) + 1; if (w.t % STRIDE === 1 || !w.length) w.push({ x: x, y: y }); }   // called every tick of a walk
  // The same way without waiting and without going round in circles.
  function direct(w) { var out = w.slice(0, 1), i = 0, j; while (i < w.length - 1) { for (j = w.length - 1; j > i + 1; j--) if (Math.hypot(w[j].x - w[i].x, w[j].y - w[i].y) < NEAR) break; i = j; out.push(w[i]); } return out; }

  // ---------- the finale: tonight's thieves run in together, and you hold a rope to every one of your traps.
  // One pull is one strike. A strike that catches nobody does not count, the trap is set again. The first one that catches somebody was it.
  var PULL = { saw: [30, 6, 0], spinner: [32, 7, 100], cannon: [46, 2, 0], crusher: [38, 1, 0], laser: [18, 1, 0] }, RESET = 60, BIG = 42;   // ticks a strike takes, how much faster than usual, where the clock of the trap starts. RESET: ticks until it can strike again. BIG: size of the one ball
  function tick(p, u) { return PULL[p.k][2] + u * PULL[p.k][1] - phase(p); }   // u ticks after the pull the trap looks like this
  function shot(p, u) { return p.x - 40 - u * BALL * PULL.cannon[1]; }   // the one ball of a pulled cannon: big, fast, and it does not fly far
  function struck(p, u, x, y) {
    if (u < 0 || u >= PULL[p.k][0]) return false; if (p.k !== 'cannon') return Math.abs(x - p.x) < 140 && hit(p, tick(p, u), x, y);
    var bx = shot(p, u); return Math.abs(x - bx) < BIG + BODY && Math.hypot(x - bx, y - ballY(p, bx)) < BIG + BODY;
  }
  function zone(p, x, y) { for (var u = 0; u < PULL[p.k][0]; u++) if (struck(p, u, x, y)) return true; return false; }   // can a strike get anybody who stands here?
  // Who comes tonight. ways: how you ran on the nights before, null when you were too late. For each of them a copycat comes and runs the same way, and knows of which night it is. The others are the last visitors, the newest first.
  function guests(night, walks, ways) { var cats = ways.map(function (a, i) { return a && { n: 0, a: a, cat: true, night: i }; }).filter(Boolean); return walks.slice(cats.length - NIGHTS[night].thieves).reverse().concat(cats); }
  // They come through the door side by side and find their own ways further in. Otherwise the best place would always be right behind the door.
  var ROW = 46, MERGE = 180;   // ROW: distance between two of them at the door, MERGE: ticks until everybody is on the own way
  function crowd(walks) {
    return walks.map(function (w, i) {
      var a = unpack(w.a).map(function (q, j) { var f = Math.max(0, 1 - j * STRIDE / MERGE); return { x: q.x + (i % 2 * 46 - 30) * f, y: clampY(q.y + (i - (walks.length - 1) / 2) * ROW * f) }; });
      return { n: w.n, cat: !!w.cat, night: w.night, a: a, from: i * LAG, end: i * LAG + (a.length - 1) * STRIDE, hit: -1 };
    });
  }
  function raw(g, t) { var u = Math.max(0, (t - g.from) / STRIDE), i = Math.min(g.a.length - 1, Math.floor(u)), a = g.a[i], b = g.a[Math.min(g.a.length - 1, i + 1)], f = Math.min(1, u - i); return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f }; }
  // The bodies of your cannons and lasers were not there when they walked. So everybody runs after the own old way, goes around whatever stands in it and hurries to
  // catch up. Answers one place per tick, worked out once for every thief, or null when nothing is in the way. o: the bodies
  var HURRY = 8.5;   // px a tick, the most
  function track(g, o) {
    var q = raw(g, g.from), out = [{ x: q.x, y: q.y }], met = false, t, m; if (!o.length) return null;
    for (t = g.from + 1; t <= g.end; t++) {
      m = raw(g, t); if (Math.hypot(m.x - q.x, m.y - q.y) <= HURRY && !o.some(function (b) { return solid(b, m.x, m.y); })) q = m; else { met = true; q = { x: q.x, y: q.y }; follow(q, m, o, HURRY); } out.push(q);
    }
    return met ? out : null;
  }
  function where(g, t, p) {   // p: one trap or a list of them whose bodies stand in the way
    if (!p) return raw(g, t); if (!g.track || g.track.of !== p) { var o = [].concat(p).filter(function (b) { return SOLID[b.k]; }); g.track = { of: p, o: o, way: track(g, o) }; } var w = g.track.way; if (!w) return raw(g, t);
    var u = Math.max(0, Math.min(w.length - 1, t - g.from)), i = Math.floor(u), f = u - i, q = { x: w[i].x, y: w[i].y }; if (!f) return q; q.x += (w[i + 1].x - q.x) * f; q.y += (w[i + 1].y - q.y) * f;
    g.track.o.forEach(function (b) { if (solid(b, q.x, q.y)) { var r = SOLID[b.k] + BODY, d = Math.hypot(q.x - b.x, q.y - b.y); q.x = b.x + (q.x - b.x) / d * r; q.y = clampY(b.y + (q.y - b.y) / d * r); } }); return q;   // between two ticks: along the rim, not through it
  }
  function passers(p, them) { return them.filter(function (g) { return g.a.some(function (q) { return zone(p, q.x, q.y); }); }); }
  // Pulled at tick t: when does this trap get this thief? -1: not at all. all: every trap of yours, their bodies stand in the way
  function when(p, g, t, all) { for (var i = Math.max(t, g.from), q; i < t + PULL[p.k][0] && i <= g.end; i++) { q = where(g, i, all || p); if (struck(p, i - t, q.x, q.y)) return i; } return -1; }
  function strike(p, them, t, try_, all) { var n = 0; them.forEach(function (g) { var h = when(p, g, t, all); if (h >= 0) n++; if (!try_) g.hit = h; }); return n; }   // answers how many. try_: only look, change nothing
  // A click that comes a moment too late still counts: of the last GRACE ticks it is the one at which most are caught, the latest of those.
  // So the number on the screen stands still long enough to be read, and it is always what the click gets. since: not before this tick. seen: the numbers looked up so far, to look only once.
  var GRACE = 15;
  function aim(p, them, t, since, seen, all) {
    seen = seen || {}; function get(i) { return seen[i] === undefined ? seen[i] = strike(p, them, i, true, all) : seen[i]; }
    var out = { t: t, n: get(t) }; for (var i = t - 1; i >= Math.max(1, since || 1, t - GRACE); i--) if (get(i) > out.n) out = { t: i, n: get(i) }; return out;
  }
  function last(p, them) { for (var t = Math.max.apply(null, them.map(function (g) { return g.end; })); t >= 0; t -= 2) if (strike(p, them, t, true)) return t; return -1; }   // the last moment at which a pull still gets anybody
  function peak(p, them) { var out = { t: -1, n: 0 }, e = Math.max.apply(null, them.map(function (g) { return g.end; })); for (var t = 0; t <= e; t += 3) { var n = strike(p, them, t, true); if (n > out.n) out = { t: t, n: n }; } return out; }

  // ---------- your hand with the ropes. own: your traps, them: the crowd. Every rope can catch once a night.
  // at: when it was pulled last, due: how many that gets, floor: the last pull of all, time is never rolled back before it. on: the rope with the bright number, self: when a trap went off by itself, mine: the rope of the last click, calm: until then no other one goes off by itself
  function hand(own, them) { return { own: own, them: them, floor: 1, on: null, self: -99, mine: null, calm: 0, end: Math.max.apply(null, them.map(function (g) { return g.end; })), ropes: own.map(function (p) { return { p: p, at: -1, due: 0, seen: {}, net: [] }; }) }; }
  function running(z) { return z.them.filter(function (g) { return g.hit < 0; }); }
  function since(r) { return r.at < 0 ? 1 : r.at + PULL[r.p.k][0] + RESET; }   // from when on it is set
  function far(p) { return Math.hypot(GOAL.x - p.x, GOAL.y - p.y); }
  // What every rope that is set gets at this tick, a moment late or not: { r, t, n }, the best one first: the most thieves, and when that is equal the trap closer to the loot.
  function look(z, t) {
    var them = running(z); return z.ropes.filter(function (r) { return !r.due && t >= since(r); }).map(function (r) { var a = aim(r.p, them, t, Math.max(z.floor, since(r)), r.seen, z.own); a.r = r; return a; }).sort(function (a, b) { return b.n - a.n || far(a.r.p) - far(b.r.p); });
  }
  // The same list as it stands on the screen: first the bright number, that is the rope that a click pulls. It stays with its trap until it falls or until another trap has had more for HOLD ticks.
  // Without that every tenth click on the last night pulled a trap that had lit up only after the finger was on its way. To be asked on every tick.
  var HOLD = 18;
  function show(z, t) {
    var list = look(z, t), top = list[0], on = z.on, is = on && list.filter(function (a) { return a.r === on.r; })[0];
    if (is && is.n && top.n > is.n) { if (on.since < 0) on.since = t; if (is.n < on.n || t - on.since > HOLD) is = null; } else if (is) on.since = -1;
    if (!is || !is.n) { is = top; on = z.on = top && top.n ? { r: top.r, since: -1 } : null; } if (on) on.n = is.n; return list.sort(function (a, b) { return (b === is) - (a === is); });
  }
  // One click, one rope. With nobody in reach anywhere it is the trap that somebody is closest to. go: { r, t } this rope at this moment, it goes off by itself. Answers { r, t, n } or null.
  function pull(z, t, go) {
    var a = go || show(z, t)[0], them = running(z); if (!a) return null; if (go) z.self = t;
    if (!go && !a.n) { var near = 1e9; look(z, t).forEach(function (o) { them.forEach(function (g) { var q = where(g, t, z.own), d = t < g.end ? Math.hypot(q.x - o.r.p.x, q.y - o.r.p.y) : 1e8; if (d < near) { near = d; a = o; } }); }); }
    a.r.at = a.t; a.n = a.r.due = strike(a.r.p, them, a.t, false, z.own); them.forEach(function (g) { if (g.hit >= 0) g.by = a.r; }); z.floor = Math.max(z.floor, a.t); if (z.on && z.on.r === a.r) z.on = null; z.ropes.forEach(function (r) { r.seen = {}; }); return a;   // whoever is caught is gone for the other ropes
  }
  // A click of the player. One that comes a blink after a trap went off by itself was meant for that one: nobody is that quick. A little later it still does not send the next trap into nothing.
  // And one click is one trap: for QUIET ticks no other one goes off by itself, not even for the last thief. Whoever wants him clicks once more.
  var MEANT = 12, QUIET = 45;
  function click(z, t) { var a = show(z, t)[0], late = t - z.self; if (!a || late < MEANT || (late < 2 * MEANT && !a.n)) return null; a = pull(z, t); z.mine = a.r; z.calm = t + QUIET; return a; }
  // The thieves that a rope gets when it is pulled at tick t, as bits: it does not matter who is caught already.
  function net(z, r, t) { if (r.net[t] === undefined) { var m = 0; z.them.forEach(function (g, i) { if (when(r.p, g, t, z.own) >= 0) m |= 1 << i; }); r.net[t] = m; } return r.net[t]; }
  function warm(z, more) { return z.ropes.every(function (r) { for (var t = z.end; t >= 1; t--) if (r.net[t] === undefined) { if (!more()) return false; net(z, r, t); } return true; }); }   // looks all of them up in small bites, true when done
  function bits(m) { for (var n = 0; m; m &= m - 1) n++; return n; }
  // The moments of a rope that differ, the latest first. free: who is still running
  function moments(z, r, free, from) { var out = [], was = 0, t, m; for (t = z.end; t >= from; t--) { m = net(z, r, t) & free; if (m && m !== was) out.push([t, m]); was = m; } return out; }
  function free(z) { var m = 0; z.them.forEach(function (g, i) { if (g.hit < 0) m |= 1 << i; }); return m; }
  // Can this rope get anybody at all from tick t on? Worked out once for every pull.
  function hope(z, r, t) { var m = free(z); if (r.free !== m) { r.free = m; r.end = (moments(z, r, m, 1)[0] || [-99])[0]; } return !r.due && t <= r.end; }
  // Whoever does not click sees the ropes go off by themselves: as late as possible, but so that every one of them still gets somebody, if there is any way to do that.
  // A trap does not have to be set again for that, only a strike that missed has to be over. Right after a click the others wait, see click(). Answers the ropes in the order in which they go: { r, t }.
  function plan(z, now) {
    var left = z.ropes.filter(function (r) { return !r.due; }), ways = left.map(function (r) { return moments(z, r, free(z), Math.max(now, r.at < 0 ? 1 : r.at + PULL[r.p.k][0], r === z.mine ? 0 : z.calm)); });
    function go(list, m, from) {
      var best = []; list.forEach(function (i) {
        for (var c = 0, w = ways[i], more; c < w.length && w[c][0] >= from && !(best.length === list.length && w[c][0] <= best[0].t); c++) if (w[c][1] & m) { more = go(list.filter(function (j) { return j !== i; }), m & ~w[c][1], w[c][0]); if (more.length + 1 > best.length || (more.length + 1 === best.length && w[c][0] > best[0].t)) best = [{ r: left[i], t: w[c][0] }].concat(more); }
      }); return best;
    }
    return go(left.map(function (r, i) { return i; }), free(z), 0);
  }
  // The best that can be done with all the ropes: { r, t } for each one that gets somebody, and n: how many that is. When it can be done in several ways, one that uses the most ropes.
  // For the thief who plays by himself, and for measuring.
  function dream(z) {
    var best = { n: 0, list: [] }, all = free(z), ways = z.ropes.map(function (r) { var seen = {}; return moments(z, r, all, 1).filter(function (w) { var old = seen[w[1]]; seen[w[1]] = true; return !old; }).concat([[-1, 0]]); });
    (function go(i, m, list) {
      if (i < ways.length) { ways[i].forEach(function (w) { go(i + 1, m | w[1], w[1] ? list.concat([{ r: z.ropes[i], t: w[0] }]) : list); }); return; }
      var n = bits(m), got = 0, use; if (n < best.n || (n === best.n && best.list.length === ways.length)) return;
      use = list.sort(function (a, b) { return a.t - b.t; }).filter(function (o) { var more = net(z, o.r, o.t) & all & ~got; got |= more; return more; });   // a rope that would find nobody left is not pulled
      if (n > best.n || use.length > best.list.length) best = { n: n, list: use };
    })(0, 0, []); return best;
  }

  // ---------- the money. Every treasure is worth the same, and every fall of that night eats a piece of it. A thief in your trap is worth as much as a fall costs.
  // The trap that stays goes on earning: every trap is promised eight real visitors, so everybody has the same chances.
  var WORTH = 5000, FINE = 1000, PRICE = 1000;
  function prize(falls) { return Math.max(0, WORTH - falls * FINE); }
  function reward(p) { return p.m + p.e * PRICE; }
  function stars(night, n) { return NIGHTS[night].stars.filter(function (least) { return n >= least; }).length; }
  root.LT = {
    L: L, R: R, TOP: TOP, BOT: BOT, MID: MID, START: START, GOAL: GOAL, SPEED: SPEED, HURRY: HURRY, BODY: BODY, CYCLE: CYCLE, MAX: MAX, KEEP: KEEP, GAP: GAP, KINDS: KINDS, NIGHTS: NIGHTS, FIRST: FIRST, LAST: LAST, STRIDE: STRIDE, SAW: SAW, ARM: ARM, BEAM: BEAM, BEAM_ON: BEAM_ON, DOWN: DOWN, PLATE: PLATE, BLADE: BLADE, BALL_END: BALL_END, PULL: PULL, RESET: RESET, GRACE: GRACE, HOLD: HOLD, MEANT: MEANT, QUIET: QUIET, BIG: BIG, WORTH: WORTH, FINE: FINE, PRICE: PRICE, SOLID: SOLID, GRID: GRID,
    rng: rng, clock: clock, sawY: sawY, angle: angle, balls: balls, ballY: ballY, hit: hit, solid: solid, killer: killer, follow: follow, reached: reached,
    nav: nav, fair: fair, legal: legal, planner: planner, survey: survey, pity: pity,
    fresh: fresh, house: house, tonight: tonight, offers: offers, meet: meet, caught: caught, recent: recent, makeRoom: makeRoom, finest: finest,
    pack: pack, unpack: unpack, note: note, direct: direct, guests: guests, crowd: crowd, where: where, tick: tick, shot: shot, struck: struck, zone: zone, passers: passers, strike: strike, aim: aim, last: last, peak: peak,
    hand: hand, look: look, show: show, pull: pull, click: click, hope: hope, warm: warm, plan: plan, dream: dream, prize: prize, reward: reward, stars: stars
  };
  if (typeof module !== 'undefined') module.exports = root.LT;
})(typeof window !== 'undefined' ? window : globalThis);
