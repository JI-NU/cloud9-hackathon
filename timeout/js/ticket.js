// One front page as the text behind the '#' of an address, and back. Pure logic, tested in tests/ticket.test.js.
// Fixed-width fields: version, the data, zeros up to a whole character, 16 check bits. Written as base64url.
(function (root) {
  'use strict';
  var ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
  var VERSION = 1, CHECK = 16, LONGEST = 160, TOP = 5, CAST = 16, TURN = 2 * Math.PI;
  var SMALL = Math.log(0.3), BIG = Math.log(4);   // sizes are stored by ratio: the error is the same for all of them
  // CRC-16: it catches every change within 16 neighbouring bits, so every single wrong character.
  function crc(bits, length) {
    var c = 0xFFFF, i, out;
    for (i = 0; i < length; i++) { out = (c >> 15) ^ bits[i]; c = (c << 1) & 0xFFFF; if (out) c ^= 0x1021; }
    return c;
  }
  // The nearest allowed value; what is not a number at all becomes the lowest.
  function clamp(v, lo, hi) { return v > lo ? Math.min(v, hi) : lo; }
  function whole(v, lo, hi) { return clamp(Math.round(v), lo, hi); }
  function days(y, m) { return m === 2 ? (y % 4 ? 28 : 29) : 30 + ((m + (m >> 3)) & 1); }   // every 4th year leaps here
  function pack(d) {
    var bits = [], out = '', y, m, total, of, top = d.top || [], cast = d.cast || [], i, check;
    function put(v, n) { for (var k = n - 1; k >= 0; k--) bits.push((v >> k) & 1); }
    function int(v, n, hi) { put(whole(v, 0, hi), n); }
    function near(v, n, lo, hi) { put(Math.round((clamp(v, lo, hi) - lo) / (hi - lo) * ((1 << n) - 1)), n); }
    function circle(v, n, full) { put(Math.round((v % full) / full * (1 << n)) & ((1 << n) - 1), n); }
    function point(p) { near(p.x, 8, 0, 1600); near(p.y, 7, 0, 900); }
    y = whole(d.date.y, 2020, 2083); m = whole(d.date.m, 1, 12);
    put(VERSION, 4); put(y - 2020, 6); put(m, 4); put(whole(d.date.d, 1, days(y, m)), 5);
    int(d.who, 10, 1023); int(d.score, 14, 16383);
    total = whole(d.total, 0, 15); of = whole(d.of, 0, 1023);
    int(d.home, 4, total); put(total, 4); int(d.story, 5, 31); int(d.rank, 10, of); put(of, 10);
    put(Math.min(top.length, TOP), 3);
    for (i = 0; i < top.length && i < TOP; i++) { int(top[i].who, 10, 1023); int(top[i].score, 14, 16383); }
    near(d.view.x, 8, -40, 1640); near(d.view.y, 7, 0, 900); near(d.view.z, 5, 1, 2.5);
    put(d.lane ? 1 : 0, 1); if (d.lane) point(d.lane);
    put(d.leash ? 1 : 0, 1); if (d.leash) { point(d.leash); near(d.leash.r, 6, 0, 400); }
    put(Math.min(cast.length, CAST), 5);
    for (i = 0; i < cast.length && i < CAST; i++) {
      var f = cast[i];
      int(f.k, 4, 15); int(f.f, 4, 15); near(f.x, 8, -80, 640); near(f.y, 8, -80, 430); circle(f.rot, 5, TURN);
      put(Math.round((Math.log(clamp(f.size, 0.3, 4)) - SMALL) / (BIG - SMALL) * 31), 5);
      put(f.flip ? 1 : 0, 1); put(f.run ? 1 : 0, 1); circle(f.ph, 4, 1);
    }
    while ((bits.length + CHECK) % 6) bits.push(0);
    check = crc(bits, bits.length); put(check, CHECK);
    for (i = 0; i < bits.length; i += 6) out += ABC.charAt(parseInt(bits.slice(i, i + 6).join(''), 2));
    return out;
  }
  function unpack(s) {
    var bits = [], at = 0, i, k, v, n, d;
    if (typeof s !== 'string' || s.length * 6 < CHECK || s.length > LONGEST) return null;
    for (i = 0; i < s.length; i++) {
      v = ABC.indexOf(s.charAt(i));
      if (v < 0) return null;
      for (k = 5; k >= 0; k--) bits.push((v >> k) & 1);
    }
    function get(length) {   // past the end there are only zeros
      var x = 0, j;
      for (j = 0; j < length; j++) x = x * 2 + (bits[at++] || 0);
      return x;
    }
    function near(length, lo, hi) { return lo + get(length) / ((1 << length) - 1) * (hi - lo); }
    function point() { return { x: near(8, 0, 1600), y: near(7, 0, 900) }; }
    function leash() { var p = point(); p.r = near(6, 0, 400); return p; }
    function figure() {
      return { k: get(4), f: get(4), x: near(8, -80, 640), y: near(8, -80, 430), rot: get(5) / 32 * TURN,
        size: Math.exp(near(5, SMALL, BIG)), flip: !!get(1), run: !!get(1), ph: get(4) / 16 };
    }
    at = bits.length - CHECK;
    if (get(CHECK) !== crc(bits, bits.length - CHECK)) return null;
    at = 0;
    if (get(4) !== VERSION) return null;
    d = { date: { y: 2020 + get(6), m: get(4), d: get(5) }, who: get(10), score: get(14), home: get(4), total: get(4),
      story: get(5), rank: get(10), of: get(10), top: [] };
    for (i = 0, n = get(3); i < n; i++) d.top.push({ who: get(10), score: get(14) });
    d.view = { x: near(8, -40, 1640), y: near(7, 0, 900), z: near(5, 1, 2.5) };
    d.lane = get(1) ? point() : null;
    d.leash = get(1) ? leash() : null;
    for (i = 0, n = get(5), d.cast = []; i < n; i++) d.cast.push(figure());
    // pack alone knows what is allowed. A wrong length, a list too long, a date that does not exist, home > total
    // or rank > of all come out of it as a different string.
    return pack(d) === s ? d : null;
  }
  root.TICKET = { pack: pack, unpack: unpack };
  if (typeof module !== 'undefined') module.exports = root.TICKET;
})(typeof window !== 'undefined' ? window : globalThis);
