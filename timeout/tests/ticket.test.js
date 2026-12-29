'use strict';
var test = require('node:test'), assert = require('node:assert');
var TICKET = require('../js/ticket.js'), QR = require('../js/qr.js');

function random(seed) {   // mulberry32: the same tickets on every run
  return function () {
    var t = seed = (seed + 0x6D2B79F5) >>> 0;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function make(rnd, figures, entries, extras) {
  function real(lo, hi) { var r = rnd(); return r < 0.05 ? lo : r > 0.95 ? hi : lo + rnd() * (hi - lo); }
  function int(lo, hi) { return Math.round(real(lo, hi)); }
  function list(n, f) { var out = [], i; for (i = 0; i < n; i++) out.push(f()); return out; }
  var total = int(0, 15), of = int(0, 1023), m = int(1, 12), y = int(2020, 2083);
  return {
    date: { y: y, m: m, d: int(1, new Date(Date.UTC(y, m, 0)).getUTCDate()) },
    who: int(0, 1023), score: int(0, 16383), home: int(0, total), total: total, story: int(0, 31),
    rank: int(0, of), of: of,
    top: list(entries, function () { return { who: int(0, 1023), score: int(0, 16383) }; }),
    view: { x: real(-40, 1640), y: real(0, 900), z: real(1, 2.5) },
    lane: extras ? { x: real(0, 1600), y: real(0, 900) } : null,
    leash: extras ? { x: real(0, 1600), y: real(0, 900), r: real(0, 400) } : null,
    cast: list(figures, function () {
      return { k: int(0, 15), f: int(0, 15), x: real(-80, 640), y: real(-80, 430), rot: real(-20, 20),
        size: real(0.3, 4), flip: rnd() < 0.5, run: rnd() < 0.5, ph: real(0, 1) };
    })
  };
}
var worst = {};
function near(name, got, want, limit, off) {
  off = off === undefined ? Math.abs(got - want) : off;
  worst[name] = Math.max(worst[name] || 0, off);
  assert.ok(off <= limit, name + ': ' + got + ' for ' + want);
}
function compare(got, d) {
  ['date', 'who', 'score', 'home', 'total', 'story', 'rank', 'of', 'top'].forEach(function (k) {
    assert.deepStrictEqual(got[k], d[k], k);
  });
  near('view.x', got.view.x, d.view.x, 5); near('view.y', got.view.y, d.view.y, 5);
  near('view.z', got.view.z, d.view.z, 0.03);
  ['lane', 'leash'].forEach(function (k) {
    assert.strictEqual(got[k] === null, d[k] === null, k);
    if (d[k]) Object.keys(d[k]).forEach(function (p) { near(k, got[k][p], d[k][p], 5); });
  });
  assert.strictEqual(got.cast.length, d.cast.length);
  d.cast.forEach(function (f, i) {
    var g = got.cast[i], turn = g.rot - f.rot, ph = Math.abs(g.ph - f.ph) % 1;
    assert.deepStrictEqual([g.k, g.f, g.flip, g.run], [f.k, f.f, f.flip, f.run]);
    near('x', g.x, f.x, 2); near('y', g.y, f.y, 2);
    near('rot', g.rot, f.rot, 0.12, Math.abs(Math.atan2(Math.sin(turn), Math.cos(turn))));
    near('size', g.size, f.size, 0.06, Math.abs(g.size / f.size - 1));
    near('ph', g.ph, f.ph, 0.04, Math.min(ph, 1 - ph));
  });
}

test('2,000 random tickets come back within the limits', function () {
  var rnd = random(1), i, d, s;
  for (i = 0; i < 2000; i++) {
    d = make(rnd, Math.floor(rnd() * 17), Math.floor(rnd() * 6), rnd() < 0.5);
    if (rnd() < 0.5) d.leash = null;
    s = TICKET.pack(d);
    assert.ok(/^[A-Za-z0-9_-]{1,160}$/.test(s), s);
    compare(TICKET.unpack(s), d);
    assert.strictEqual(TICKET.pack(TICKET.unpack(s)), s);
  }
  var table = Object.keys(worst).map(function (k) { return k + ' ' + worst[k].toFixed(3); });
  console.log('worst errors:', table.join(', '));
});
test('length of a typical and of the largest ticket, and the QR version each needs', function () {
  var typical = TICKET.pack(make(random(2), 8, 5, true)), largest = TICKET.pack(make(random(3), 16, 5, true));
  var address = 'https://example.org/timeout/front/page.html?from=#';
  assert.strictEqual(address.length, 50);
  [['typical', typical], ['largest', largest]].forEach(function (t) {
    var code = QR.encode(address + t[1], { level: 'M' });
    console.log(t[0] + ' ticket: ' + t[1].length + ' characters, QR version ' + code.version + '-' + code.level);
  });
  assert.strictEqual(largest.length, 153);
  assert.ok(QR.encode(address + largest).version <= 10);
});
test('out of range goes to the nearest allowed value, long lists are cut, optional parts may be missing', function () {
  var d = make(random(4), 0, 0, false), got;
  var f = { k: 99, f: -3, x: 1e308, y: -1e308, rot: 1e308, size: -1, flip: 1, run: 0, ph: -1e308 };
  d.date = { y: 1999, m: 2, d: 40 }; d.who = 5000; d.score = -1; d.story = 1e300;
  d.total = 99; d.home = 99; d.of = -5; d.rank = 7;
  d.view = { x: -1e9, y: 1e9, z: 0 }; d.lane = { x: -1, y: 1e9 }; d.leash = { x: 1e9, y: -1, r: 1e9 };
  d.top = []; d.cast = [];
  while (d.top.length < 9) d.top.push({ who: d.top.length, score: 1e9 });
  while (d.cast.length < 20) d.cast.push(f);
  got = TICKET.unpack(TICKET.pack(d));
  assert.deepStrictEqual([got.date, got.who, got.score, got.home, got.total, got.story, got.rank, got.of],
    [{ y: 2020, m: 2, d: 29 }, 1023, 0, 15, 15, 31, 0, 0]);
  assert.deepStrictEqual(got.top.map(function (t) { return t.who + ':' + t.score; }),
    ['0:16383', '1:16383', '2:16383', '3:16383', '4:16383']);
  assert.deepStrictEqual([got.view, got.lane, got.leash],
    [{ x: -40, y: 900, z: 1 }, { x: 0, y: 900 }, { x: 1600, y: 0, r: 400 }]);
  assert.strictEqual(got.cast.length, 16);
  var g = got.cast[0];
  assert.deepStrictEqual([g.k, g.f, g.x, g.y, g.flip], [15, 0, 640, -80, true]);
  assert.ok(Math.abs(got.cast[0].size - 0.3) < 1e-9);
  delete d.top; delete d.cast; delete d.lane; delete d.leash;
  got = TICKET.unpack(TICKET.pack(d));
  assert.deepStrictEqual([got.top, got.cast, got.lane, got.leash], [[], [], null, null]);
});
var ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
test('every single-character change, cut and addition is refused', function () {
  var tickets = [make(random(5), 0, 0, false), make(random(6), 8, 5, true),
    make(random(7), 16, 5, true), make(random(8), 1, 1, false)];
  var tried = 0;
  tickets.map(TICKET.pack).forEach(function (s) {
    var i, k;
    assert.ok(TICKET.unpack(s));
    for (i = 0; i < s.length; i++) for (k = 0; k < 64; k++) {
      if (ABC[k] === s[i]) continue;
      tried++;
      assert.strictEqual(TICKET.unpack(s.slice(0, i) + ABC[k] + s.slice(i + 1)), null);
    }
    for (i = 0; i < s.length; i++) assert.strictEqual(TICKET.unpack(s.slice(0, i)), null);
    for (k = 0; k < 64; k++) {
      assert.deepStrictEqual([TICKET.unpack(s + ABC[k]), TICKET.unpack(ABC[k] + s)], [null, null]);
    }
    [' ', '=', '\n', '#'].forEach(function (c) { assert.strictEqual(TICKET.unpack(s + c), null); });
  });
  console.log('single changes refused:', tried);
});
// Writes fields ([first bit, length, value]) into a ticket and signs it again, so that only the values are wrong.
function forge(s, fields) {
  var bits = [], c = 0xFFFF, out = '', i;
  s.split('').forEach(function (ch) {
    (64 + ABC.indexOf(ch)).toString(2).slice(1).split('').forEach(function (b) { bits.push(+b); });
  });
  fields.forEach(function (f) { for (i = 0; i < f[1]; i++) bits[f[0] + i] = (f[2] >> (f[1] - 1 - i)) & 1; });
  bits.length -= 16;
  bits.forEach(function (b) { c = ((c << 1) ^ (((c >> 15) ^ b) ? 0x1021 : 0)) & 0xFFFF; });
  for (i = 15; i >= 0; i--) bits.push((c >> i) & 1);
  for (i = 0; i < bits.length; i += 6) out += ABC[parseInt(bits.slice(i, i + 6).join(''), 2)];
  return out;
}
test('a wrong version or an impossible value is refused even with a correct checksum', function () {
  var d = make(random(11), 0, 0, false);
  d.date = { y: 2024, m: 2, d: 29 }; d.home = 3; d.total = 4; d.rank = 2; d.of = 10; d.leash = null;
  var s = TICKET.pack(d), y = [4, 6], m = [10, 4], day = [14, 5];
  function set(at, value) { return [at[0], at[1], value]; }
  assert.strictEqual(forge(s, []), s);
  assert.ok(TICKET.unpack(forge(s, [set(y, 8)])), '29 February 2028');
  [[[0, 4, 0]], [[0, 4, 2]], [set(m, 0)], [set(m, 13)], [set(day, 0)], [set(day, 30)], [set(y, 5)],
    [set(m, 4), set(day, 31)], [[43, 4, 5]], [[56, 10, 11]], [[66, 10, 0]], [[76, 3, 6]], [[76, 3, 1]]
  ].forEach(function (fields) {
    assert.strictEqual(TICKET.unpack(forge(s, fields)), null, JSON.stringify(fields));
  });
});
test('20,000 random strings and other junk are refused without an exception', function () {
  var rnd = random(9), odd = ABC + ' =+/.#%\u00e9\ud800\u0000', i, s, n, from;
  for (i = 0; i < 20000; i++) {
    from = i % 4 ? ABC : odd;
    n = i % 2 ? Math.floor(rnd() * 200) : [20, 100, 153, 160][i % 8 >> 1];
    for (s = ''; s.length < n;) s += from[Math.floor(rnd() * from.length)];
    assert.strictEqual(TICKET.unpack(s), null, s);
  }
  [undefined, null, 0, 12345, NaN, true, {}, [], ['A'], function () {}, '', 'A', new Array(100001).join('A'),
    { length: 100, charAt: null }, new String(TICKET.pack(make(random(10), 2, 2, true)))].forEach(function (x) {
    assert.strictEqual(TICKET.unpack(x), null);
  });
});
