// The museum's security camera: it records runs, judges falls and replays the best of the day. No DOM, no clock.
// A clip: { id, v, own, times, min, why, w, num, s, path, t, r, traps }. num: the number in the line, s: recorded
// steps, path: LT.pack of the points, traps: { k, x, y, n }, the one that did it first. t, r: its tick and clock;
// another trap carries its own t or r only where it differs (CCTV.traps(clip) fills them all in).
(function (root) {
  'use strict';
  var T = root.LT || (typeof require !== 'undefined' ? require('./core.js') : null);
  var KEEP = 12, STEPS = 180, OTHERS = 4, LONG = 520, VIEW = { w: 640, h: 360 }, EDGE = 100;
  // The longest leg of a play is 45 seconds, so a minute of memory holds any run and never grows.
  var MEMORY = 3600;
  var ORDER = ['own', 'close', 'dodge', 'waited', 'back', 'again', 'quick', 'plain'];
  var VALUE = { own: 100, close: 90, dodge: 80, waited: 70, back: 60, again: 50, quick: 40, plain: 20 };

  function dist(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }

  function recorder() {
    var xs = [], ys = [], n = -1, to = null, anchor = null, still = 0, waited = 0, off = 0;
    function put(x, y) { n++; xs[n % MEMORY] = x; ys[n % MEMORY] = y; }
    function start(from, goal) {
      xs = []; ys = []; n = -1; still = waited = off = 0;
      to = goal ? { x: goal.x, y: goal.y } : null; anchor = { x: from.x, y: from.y }; put(from.x, from.y);
    }
    function note(x, y) {
      if (n < 0) { start({ x: x, y: y }, null); }
      put(x, y);
      if (Math.hypot(x - anchor.x, y - anchor.y) <= 14) { still++; return; }
      if (still >= 60) { waited = still; off = n; }
      anchor = { x: x, y: y }; still = 0;
    }
    // Everything still remembered, oldest first. The last one is where the thief is now.
    function run() {
      var out = [], i;
      for (i = Math.max(0, n - MEMORY + 1); i <= n; i++) out.push({ x: xs[i % MEMORY], y: ys[i % MEMORY] });
      return out;
    }
    function fall(e) {
      if (n < 0) return null;
      return film(e, { run: run(), steps: n, to: to, waited: waited && n - off <= 75 ? waited : 0 });
    }
    return { start: start, note: note, fall: fall };
  }

  // ---------- judging

  // Is there any moment at which this trap would get somebody standing here? The box only saves time.
  function inReach(p, q) {
    if (Math.abs(q.y - p.y) > 250 || q.x > p.x + 140 || q.x < (p.k === 'cannon' ? T.BALL_END - 40 : p.x - 140)) return false;
    for (var t = 0; t < T.KINDS[p.k].period; t++) if (T.hit(p, t, q.x, q.y)) return true;
    return false;
  }
  // The other awake traps the thief was in reach of and left again before the fall.
  function dodged(e, seen) {
    var end = seen[seen.length - 1];
    return e.traps.filter(function (p, i) {
      return i !== e.by && p.r > 0 && !inReach(p, end) && seen.some(function (q) { return inReach(p, q); });
    });
  }
  // Got away from the trap once and came back to it.
  function cameBack(p, run) {
    var low = Infinity, high = 0, away = false, i, d;
    for (i = 0; i < run.length; i++) {
      d = dist(run[i], p);
      if (away) { high = Math.max(high, d); if (high - d >= 50) return true; }
      else if (d < low) low = d;
      else if (low < 170 && d - low >= 70) { away = true; high = d; }
    }
    return false;
  }
  function judge(e, r, gone) {
    var end = r.run[r.run.length - 1], facts = {
      own: !!e.own, close: !!r.to && dist(end, r.to) < 130, dodge: gone >= 2, waited: r.waited > 0,
      back: cameBack(e.traps[e.by], r.run), again: e.times > 0, quick: r.steps <= 100, plain: true
    };
    var all = ORDER.filter(function (k) { return facts[k]; }), why = all[0];
    var num = { dodge: gone, waited: Math.floor(r.waited / 60), again: e.times + 1, quick: Math.floor(r.steps / 60) };
    return { why: why, w: VALUE[why] + 3 * (all.length - 1), num: num[why] || 0 };
  }

  // ---------- replaying. The last point is the fall, the others are STRIDE steps apart, counted back from it.

  function traps(clip) {
    return clip.traps.map(function (p) {
      return { k: p.k, x: p.x, y: p.y, n: p.n, t: p.t === undefined ? clip.t : p.t, r: p.r === undefined ? clip.r : p.r };
    });
  }
  function steps(clip) { return clip.s; }
  function stepOf(i, count, s) { return Math.max(0, s - (count - 1 - i) * T.STRIDE); }
  function place(pts, s, u) {
    var last = pts.length - 1;
    if (u >= s) return { x: pts[last].x, y: pts[last].y, lx: 0, ly: 0, mv: false, down: true };
    var i = Math.max(0, last - Math.ceil((s - u) / T.STRIDE)), a = pts[i], b = pts[i + 1];
    var from = stepOf(i, pts.length, s), f = (u - from) / (stepOf(i + 1, pts.length, s) - from);
    var dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
    return { x: a.x + dx * f, y: a.y + dy * f, lx: d ? dx / d : 0, ly: d ? dy / d : 0, mv: d > 3, down: false };
  }
  // Rounded, so that 0.6 added up never lands a hair below a whole tick.
  function tickAt(t, r, s, u) { return Math.round((t + (u - s) * r) * 1e6) / 1e6; }
  function at(clip, u) {
    u = u > 0 ? u : 0;
    var q = place(T.unpack(clip.path), clip.s, u);
    q.ticks = traps(clip).map(function (p) { return tickAt(p.t, p.r, clip.s, u); });
    return q;
  }
  function span(f, size, low, high) {
    var lo = Math.max(low, f - size + EDGE), hi = Math.min(high - size, f - EDGE);
    if (lo > hi) lo = hi = f < (low + high) / 2 ? low : high - size;   // the stage ends here
    return [lo, hi];
  }
  // A best window can always be pushed on until it starts at a point or at its limit, so only those are tried.
  function frame(pts) {
    var end = pts[pts.length - 1], sx = span(end.x, VIEW.w, 0, 1600), sy = span(end.y, VIEW.h, 330, 900);
    function tries(range, key) {
      return range.concat(pts.map(function (p) { return p[key]; }).filter(function (v) {
        return v > range[0] && v < range[1];
      }));
    }
    var best = null, ys = tries(sy, 'y');
    tries(sx, 'x').forEach(function (x) {
      var column = pts.filter(function (p) { return p.x >= x && p.x <= x + VIEW.w; });
      ys.forEach(function (y) {
        var n = column.filter(function (p) { return p.y >= y && p.y <= y + VIEW.h; }).length;
        var off = Math.hypot(x + VIEW.w / 2 - end.x, y + VIEW.h / 2 - end.y);   // if equal, the fall in the middle
        if (!best || n > best.n || (n === best.n && off < best.off)) best = { x: x, y: y, n: n, off: off };
      });
    });
    return { x: best.x, y: best.y, w: VIEW.w, h: VIEW.h };
  }
  function view(clip) { return frame(T.unpack(clip.path)); }

  // ---------- making the replay true. Points every few steps cut corners, and a slowed clock has lost its fraction.
  // So the camera checks its own tape: where a trap would hit too early, it moves a point by a few pixels.

  var NUDGE = [];
  [2, 4, 6, 8, 10, 12, 14, 16].forEach(function (d) {
    [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]].forEach(function (v) {
      NUDGE.push({ x: v[0] * d, y: v[1] * d });
    });
  });
  function lies(pts, s, list, u) {
    var q = place(pts, s, u);
    return list.some(function (p) { return p.r > 0 && T.hit(p, Math.floor(tickAt(p.t, p.r, s, u)), q.x, q.y, -5); });
  }
  function count(pts, s, list, from, to) {
    var n = 0, u;
    for (u = Math.max(0, from); u < Math.min(s, to); u++) if (lies(pts, s, list, u)) n++;
    return n;
  }
  // Move the points j (never the last one) by the smallest step that leaves fewer false hits around them.
  function nudge(pts, s, list, j) {
    var from = stepOf(j[0] - 1, pts.length, s), to = stepOf(j[j.length - 1] + 1, pts.length, s);
    var was = j.map(function (i) { return pts[i]; }), best = count(pts, s, list, from, to), pick = null;
    function set(d) { j.forEach(function (i, k) { pts[i] = d ? { x: was[k].x + d.x, y: was[k].y + d.y } : was[k]; }); }
    for (var m = 0; m < NUDGE.length && best > 0; m++) {
      set(NUDGE[m]);
      var n = count(pts, s, list, from, to);
      if (n < best) { best = n; pick = NUDGE[m]; }
    }
    set(pick);
    return !!pick;
  }
  function repair(pts, s, list) {
    var u, i, moved = true, pass;
    for (pass = 0; pass < 4 && moved; pass++) {
      moved = false;
      for (u = 0; u < s; u++) {
        if (!lies(pts, s, list, u)) continue;
        i = Math.max(0, pts.length - 1 - Math.ceil((s - u) / T.STRIDE));
        var sets = i + 1 < pts.length - 1 ? [[i], [i + 1], [i, i + 1]] : [[i]];
        if (sets.some(function (j) { return nudge(pts, s, list, j); })) moved = true;
      }
    }
    // Last resort, so that the camera never lies: the tape starts after the last moment it cannot show right.
    for (u = s - 1; u >= 0; u--) {
      if (!lies(pts, s, list, u)) continue;
      for (i = 0; stepOf(i, pts.length, s) <= u;) i++;
      return { pts: pts.slice(i), s: s - stepOf(i, pts.length, s) };
    }
    return { pts: pts, s: s };
  }

  // ---------- making a clip

  // How far a trap can be seen: left, right, above and below its place.
  function body(p) {
    if (p.k === 'saw') return [T.BLADE, T.BLADE, T.SAW + T.BLADE, T.SAW + T.BLADE];
    if (p.k === 'spinner') return [T.ARM, T.ARM, T.ARM, T.ARM];
    if (p.k === 'cannon') return [p.x - T.BALL_END, T.SOLID.cannon, 60, 60];
    if (p.k === 'laser') return [T.SOLID.laser, T.SOLID.laser, T.BEAM, T.BEAM];
    return [T.PLATE, T.PLATE, T.PLATE, T.PLATE];
  }
  function visible(p, v) {
    var b = body(p);
    return p.x + b[1] > v.x && p.x - b[0] < v.x + v.w && p.y + b[3] > v.y && p.y - b[2] < v.y + v.h;
  }
  // The one that did it, then the visible others: the dodged ones first, then those closest to the way.
  function cast(e, pts, gone) {
    var v = frame(pts);
    var others = e.traps.filter(function (p, i) { return i !== e.by && visible(p, v); }).map(function (p) {
      var d = Math.min.apply(null, pts.map(function (q) { return dist(p, q); }));
      return { p: p, rank: (gone.indexOf(p) >= 0 ? 0 : 1e5) + d };
    }).sort(function (a, b) { return a.rank - b.rank; });
    return [e.traps[e.by]].concat(others.slice(0, OTHERS).map(function (o) { return o.p; }));
  }
  // Short to write, and the clock of the trap, which depends on its place, stays the same.
  function short(p) {
    var off = [0, .1, -.1], out = { k: p.k, x: p.x, y: p.y, n: p.n, t: Math.floor(p.t), r: Math.round(p.r * 1000) / 1000 };
    function tenth(v) { return Math.round(v * 10) / 10; }
    for (var i = 0; i < 9; i++) {
      var q = { k: p.k, x: tenth(tenth(p.x) + off[i % 3]), y: tenth(tenth(p.y) + off[Math.floor(i / 3)]) };
      if (T.clock(q, 0) === T.clock(p, 0)) { out.x = q.x; out.y = q.y; break; }
    }
    return out;
  }
  function film(e, run) {
    var all = run.run, s = Math.min(STEPS, all.length - 1), n = Math.ceil(s / T.STRIDE) + 1, raw = [], i;
    for (i = 0; i < n; i++) raw.push(all[all.length - 1 - s + stepOf(i, n, s)]);
    var gone = dodged(e, all.slice(-s - 1));
    var pts = T.unpack(T.pack(raw)), rows = cast(e, pts, gone).map(short), j = judge(e, run, gone.length);
    var tape = repair(pts, s, rows);   // checked with exactly what will be replayed
    var t = rows[0].t, r = rows[0].r;
    rows.forEach(function (p) { if (p.t === t) delete p.t; if (p.r === r) delete p.r; });
    var clip = {
      id: e.id, v: e.v, own: !!e.own, times: e.times, min: e.min, why: j.why, w: j.w, num: j.num,
      s: tape.s, path: T.pack(tape.pts), t: t, r: r, traps: rows
    };
    // Long numbers in a full picture: then the least important trap stays out.
    while (rows.length > 1 && JSON.stringify(clip).length > LONG) rows.pop();
    return clip;
  }

  // ---------- the line

  var WORDS = 'NIL ONE TWO THREE FOUR FIVE SIX SEVEN EIGHT NINE TEN ELEVEN TWELVE'.split(' ');
  var NTH = '. FIRST SECOND THIRD FOURTH FIFTH SIXTH SEVENTH EIGHTH NINTH TENTH ELEVENTH TWELFTH THIRTEENTH'.split(' ');
  function word(n) { return WORDS[n] || String(n); }
  function seconds(n) { return n + (n === 1 ? ' SECOND' : ' SECONDS'); }
  var LINES = {
    own: function () { return ['LEFT IT THERE. FORGOT ABOUT IT.', 'TESTED IT PERSONALLY.']; },
    close: function () { return ['ONE STEP TO GO.', 'COULD ALREADY SMELL IT.']; },
    dodge: function (n) { return ['DODGED ' + word(n) + '. MET THE ' + (NTH[n + 1] || 'NEXT') + '.']; },
    waited: function (n) { return ['WAITED ' + seconds(n) + '. FOR THIS.']; },
    back: function () { return ['WAS ALREADY PAST IT.', 'FORGOT SOMETHING. FOUND IT.']; },
    again: function (n) { return ['SAME THIEF. SAME TRAP.', 'TRAP ' + word(n) + ', THIEF NIL.']; },
    // under a second there is no number to boast about
    quick: function (n) { return n ? ['THAT WAS QUICK.', seconds(n) + '. NEW RECORD?'] : ['THAT WAS QUICK.']; },
    plain: function () { return ['IT LOOKED SAFE.', 'NOTHING TO SEE HERE.', 'THE PLAN HAD ONE FLAW.']; }
  };
  function caption(clip) {
    var l = LINES[clip.why](clip.num);
    return l[Math.abs(clip.id + clip.v) % l.length];
  }

  // ---------- the programme

  function entries(list) {
    return (Array.isArray(list) ? list : []).filter(function (c) {
      return !!c && typeof c === 'object' && typeof c.id === 'number';
    });
  }
  function keep(list, clip) {
    var out = entries(list).filter(function (c) { return c.id !== clip.id; });
    // the new one counts, but is never the one to go
    function trim(most, same) {
      var group;
      while ((group = out.filter(same)).length && group.length + (same(clip) ? 1 : 0) > most) {
        group.sort(function (a, b) { return a.w - b.w || a.id - b.id; });
        out.splice(out.indexOf(group[0]), 1);
      }
    }
    trim(2, function (c) { return c.v === clip.v; });
    trim(3, function (c) { return c.why === clip.why; });
    trim(KEEP, function () { return true; });
    return out.concat([clip]).sort(function (a, b) { return b.id - a.id; });
  }
  function next(list, shown) {
    var all = entries(list), seen = Array.isArray(shown) ? shown : [];
    function first(some, order) { return some.length ? some.slice().sort(order)[0] : null; }
    var top = seen.reduce(function (m, id) { return Math.max(m, id); }, -Infinity);
    var fresh = seen.length ? all.filter(function (c) { return c.id > top; }) : [];
    if (fresh.length) return first(fresh, function (a, b) { return b.id - a.id; });
    var never = all.filter(function (c) { return seen.indexOf(c.id) < 0; });
    if (never.length) return first(never, function (a, b) { return b.w - a.w || b.id - a.id; });
    return first(all, function (a, b) { return seen.lastIndexOf(a.id) - seen.lastIndexOf(b.id); });
  }

  // ---------- what comes out of the storage is checked

  var FIELDS = 'id,min,num,own,path,r,s,t,times,traps,v,w,why';   // sorted
  function num(v) { return typeof v === 'number' && isFinite(v); }
  function whole(v) { return num(v) && Math.floor(v) === v; }
  function rate(v) { return num(v) && v >= 0 && v <= 1; }
  function row(p) {
    return !!p && typeof p.k === 'string' && Object.prototype.hasOwnProperty.call(T.KINDS, p.k) &&
      num(p.x) && num(p.y) && whole(p.n) && (p.t === undefined || whole(p.t)) && (p.r === undefined || rate(p.r)) &&
      Object.keys(p).every(function (key) { return /^[kxyntr]$/.test(key); });
  }
  // why, w and num must fit each other: w counts the later reasons that are true too, and 'plain' always is.
  function story(c) {
    var i = ORDER.indexOf(c.why), n = c.num;
    if (i < 0 || (c.why === 'own') !== c.own) return false;
    var more = (c.w - VALUE[c.why]) / 3;
    if (!whole(more) || !whole(n) || (c.why === 'plain' ? more !== 0 : more < 1 || more > ORDER.length - 1 - i)) return false;
    if (c.times > 0 && i > ORDER.indexOf('again')) return false;
    if (c.why === 'dodge') return n >= 2 && n <= 12;
    if (c.why === 'waited') return n >= 1;
    if (c.why === 'again') return c.times > 0 && n === c.times + 1;
    if (c.why === 'quick') return n === 0 || n === 1;
    return n === 0;
  }
  function valid(c) {
    try {
      if (!c || typeof c !== 'object' || Object.keys(c).sort().join() !== FIELDS) return false;
      if (![c.id, c.v, c.times, c.min, c.s, c.t].every(whole) || typeof c.own !== 'boolean' || !rate(c.r)) return false;
      if (c.times < 0 || c.min < 0 || c.min >= 1440 || c.s < 0 || c.s > STEPS) return false;
      if (typeof c.path !== 'string' || !/^[0-9a-z]*$/.test(c.path)) return false;
      if (c.path.length !== 4 * (Math.ceil(c.s / T.STRIDE) + 1)) return false;
      if (!Array.isArray(c.traps) || !c.traps.length || c.traps.length > OTHERS + 1 || !c.traps.every(row)) return false;
      return story(c) && JSON.stringify(c).length <= LONG;
    } catch (e) { return false; }
  }

  root.CCTV = {
    KEEP: KEEP, recorder: recorder, caption: caption, keep: keep, next: next,
    steps: steps, at: at, view: view, traps: traps, valid: valid
  };
  if (typeof module !== 'undefined') module.exports = root.CCTV;
})(typeof window !== 'undefined' ? window : globalThis);
