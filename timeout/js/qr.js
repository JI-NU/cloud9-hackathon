// QR Code Model 2 (ISO/IEC 18004), byte mode, versions 1 to 20. Pure logic, tested in tests/qr.test.js.
(function (root) {
  'use strict';
  var MAX = 20, LEVELS = 'LMQH', FORMAT = [1, 0, 3, 2];   // FORMAT: the two bits that stand for L, M, Q, H
  // Per level (L, M, Q, H) and version 1..20: error correction codewords in each block, and number of blocks.
  var ECC = [
    [7, 10, 15, 20, 26, 18, 20, 24, 30, 18, 20, 24, 26, 30, 22, 24, 28, 30, 28, 28],
    [10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24, 28, 28, 26, 26, 26],
    [13, 22, 18, 26, 18, 24, 18, 22, 20, 24, 28, 26, 24, 20, 30, 24, 28, 28, 26, 30],
    [17, 28, 22, 16, 22, 28, 26, 26, 24, 28, 24, 28, 22, 24, 24, 30, 28, 28, 26, 28]];
  var BLOCKS = [
    [1, 1, 1, 1, 1, 2, 2, 2, 2, 4, 4, 4, 4, 4, 6, 6, 6, 6, 7, 8],
    [1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10, 10, 11, 13, 14, 16],
    [1, 1, 2, 2, 4, 4, 6, 6, 8, 8, 8, 10, 12, 16, 12, 17, 16, 18, 21, 20],
    [1, 1, 2, 4, 4, 4, 5, 6, 8, 8, 11, 11, 16, 16, 18, 16, 19, 21, 25, 25]];
  // All codewords of a version: the modules that no fixed pattern takes, in whole bytes.
  function total(v) {
    var n = (16 * v + 128) * v + 64, a;
    if (v > 1) { a = Math.floor(v / 7) + 2; n -= (25 * a - 10) * a - 55; }
    if (v > 6) n -= 36;
    return Math.floor(n / 8);
  }
  function room(v, l) { return total(v) - ECC[l][v - 1] * BLOCKS[l][v - 1]; }
  function fits(length, v, l) { return 4 + (v < 10 ? 8 : 16) + 8 * length <= 8 * room(v, l); }
  function utf8(text) {
    var out = [], i, c, d;
    for (i = 0; i < text.length; i++) {
      c = text.charCodeAt(i);
      if (c >= 0xD800 && c <= 0xDFFF) {   // half a pair on its own is no character: it becomes the replacement sign
        d = text.charCodeAt(i + 1);
        if (c < 0xDC00 && d >= 0xDC00 && d <= 0xDFFF) { c = 0x10000 + ((c - 0xD800) << 10) + (d - 0xDC00); i++; }
        else c = 0xFFFD;
      }
      if (c < 0x80) out.push(c);
      else if (c < 0x800) out.push(0xC0 | c >> 6, 0x80 | c & 63);
      else if (c < 0x10000) out.push(0xE0 | c >> 12, 0x80 | c >> 6 & 63, 0x80 | c & 63);
      else out.push(0xF0 | c >> 18, 0x80 | c >> 12 & 63, 0x80 | c >> 6 & 63, 0x80 | c & 63);
    }
    return out;
  }
  // Reed-Solomon over GF(256) with the polynomial of the standard.
  var EXP = [], LOG = [];
  (function () {
    var x = 1, i;
    for (i = 0; i < 255; i++) { EXP[i] = EXP[i + 255] = x; LOG[x] = i; x <<= 1; if (x > 255) x ^= 0x11D; }
  })();
  function mul(a, b) { return a && b ? EXP[LOG[a] + LOG[b]] : 0; }
  function generator(n) {   // highest power first
    var g = [1], i, j;
    for (i = 0; i < n; i++) { g.push(0); for (j = g.length - 1; j > 0; j--) g[j] ^= mul(g[j - 1], EXP[i]); }
    return g;
  }
  function remainder(data, g) {
    var r = [], i, j, f;
    for (i = 1; i < g.length; i++) r.push(0);
    for (i = 0; i < data.length; i++) {
      f = data[i] ^ r.shift(); r.push(0);
      for (j = 0; j < r.length; j++) r[j] ^= mul(g[j + 1], f);
    }
    return r;
  }
  // The text as data codewords, split into blocks, each with its check bytes, interleaved.
  function codewords(bytes, v, l) {
    var bits = [], data = [], out = [], blocks = [], checks = [], space = room(v, l), i, j, at = 0;
    function put(x, n) { for (var k = n - 1; k >= 0; k--) bits.push(x >> k & 1); }
    put(4, 4); put(bytes.length, v < 10 ? 8 : 16); bytes.forEach(function (b) { put(b, 8); });
    for (i = 0; i < 4 && bits.length < 8 * space; i++) bits.push(0);
    while (bits.length % 8) bits.push(0);
    for (i = 0; i < bits.length; i += 8) data.push(parseInt(bits.slice(i, i + 8).join(''), 2));
    for (i = 0; data.length < space; i++) data.push(i % 2 ? 0x11 : 0xEC);
    var count = BLOCKS[l][v - 1], g = generator(ECC[l][v - 1]);
    var size = Math.floor(space / count), longer = space % count;
    for (i = 0; i < count; i++) {   // when the data does not divide evenly, the last blocks take one byte more
      blocks.push(data.slice(at, at += size + (i >= count - longer ? 1 : 0))); checks.push(remainder(blocks[i], g));
    }
    for (j = 0; j <= size; j++) for (i = 0; i < count; i++) if (j < blocks[i].length) out.push(blocks[i][j]);
    for (j = 0; j < g.length - 1; j++) for (i = 0; i < count; i++) out.push(checks[i][j]);
    return out;
  }
  // The check bits of format and version information: x followed by the remainder of its division by poly.
  function bch(x, poly, n) {
    var r = x, i;
    for (i = 0; i < n; i++) r = (r << 1) ^ ((r >> (n - 1)) * poly);
    return x << n | r;
  }
  function centres(v) {   // rows and columns of the alignment patterns
    if (v === 1) return [];
    var n = Math.floor(v / 7) + 2, step = Math.ceil((4 * v + 4) / (2 * n - 2)) * 2, out = [6], i;
    for (i = n - 2; i >= 0; i--) out.push(4 * v + 10 - i * step);
    return out;
  }
  function set(m, x, y, on) { m.dark[y * m.size + x] = on ? 1 : 0; m.fixed[y * m.size + x] = 1; }
  // Finder and alignment patterns are rings around a centre; `light` names the rings that stay white.
  function rings(m, cx, cy, radius, light) {
    var x, y;
    for (y = cy - radius; y <= cy + radius; y++) for (x = cx - radius; x <= cx + radius; x++) {
      var ring = Math.max(Math.abs(x - cx), Math.abs(y - cy));
      if (x >= 0 && y >= 0 && x < m.size && y < m.size) set(m, x, y, light.indexOf(ring) < 0);
    }
  }
  function format(m, l, mask) {
    var bits = bch(FORMAT[l] << 3 | mask, 0x537, 10) ^ 0x5412, s = m.size, i, on;
    for (i = 0; i < 15; i++) {
      on = bits >> i & 1;
      if (i < 8) { set(m, 8, i < 6 ? i : i + 1, on); set(m, s - 1 - i, 8, on); }   // row and column 6 are skipped
      else { set(m, i === 8 ? 7 : 14 - i, 8, on); set(m, 8, s - 15 + i, on); }
    }
    set(m, 8, s - 8, 1);
  }
  // A symbol with everything in it that does not depend on the text.
  function frame(v) {
    var s = 17 + 4 * v, m = { size: s, dark: new Uint8Array(s * s), fixed: new Uint8Array(s * s) };
    var at = centres(v), last = at.length - 1, i, j, bits;
    for (i = 0; i < s; i++) { set(m, 6, i, i % 2 === 0); set(m, i, 6, i % 2 === 0); }
    rings(m, 3, 3, 4, [2, 4]); rings(m, s - 4, 3, 4, [2, 4]); rings(m, 3, s - 4, 4, [2, 4]);
    for (i = 0; i <= last; i++) for (j = 0; j <= last; j++) {   // none where the finders are
      if (!(i === 0 && (j === 0 || j === last) || i === last && j === 0)) rings(m, at[i], at[j], 2, [1]);
    }
    if (v > 6) for (i = 0, bits = bch(v, 0x1F25, 12); i < 18; i++) {
      var near = s - 11 + i % 3, far = Math.floor(i / 3);
      set(m, near, far, bits >> i & 1); set(m, far, near, bits >> i & 1);
    }
    format(m, 0, 0);   // only to keep the modules free; written again for each mask
    return m;
  }
  // Two columns at a time from the right, up and down in turn; the vertical timing column does not count.
  function place(m, words) {
    var s = m.size, n = 0, up = true, x, k, i, at;
    for (x = s - 1; x > 0; x -= 2, up = !up) {
      if (x === 6) x = 5;
      for (k = 0; k < s; k++) for (i = x; i >= x - 1; i--) {
        at = (up ? s - 1 - k : k) * s + i;
        if (!m.fixed[at]) { m.dark[at] = words[n >> 3] >> (7 - (n & 7)) & 1; n++; }   // the remainder bits stay 0
      }
    }
  }
  // A module is turned over where the formula of the mask gives 0; x is the column, y the row.
  var MASKS = [
    function (x, y) { return (x + y) % 2; },
    function (x, y) { return y % 2; },
    function (x) { return x % 3; },
    function (x, y) { return (x + y) % 3; },
    function (x, y) { return (Math.floor(y / 2) + Math.floor(x / 3)) % 2; },
    function (x, y) { return x * y % 2 + x * y % 3; },
    function (x, y) { return (x * y % 2 + x * y % 3) % 2; },
    function (x, y) { return ((x + y) % 2 + x * y % 3) % 2; }];
  function flip(m, mask) {   // twice gives the symbol back
    var s = m.size, f = MASKS[mask], x, y;
    for (y = 0; y < s; y++) for (x = 0; x < s; x++) if (!m.fixed[y * s + x] && f(x, y) === 0) m.dark[y * s + x] ^= 1;
  }
  // The four rules of the standard: long runs, blocks, things that look like a finder, too much of one colour.
  function penalty(dark, s) {
    var score = 0, sum = 0, across, a, b, c, last, run, seen, x, y;
    for (across = 0; across < 2; across++) for (a = 0; a < s; a++) {
      last = -1; run = 0; seen = 0;   // seen: the latest 15 modules; outside the symbol everything is light
      for (b = 0; b < s + 4; b++) {
        c = b < s ? dark[across ? b * s + a : a * s + b] : 0;
        seen = (seen << 1 | c) & 0x7FFF;
        // dark light dark dark dark light dark, with four light modules before or after it
        if ((seen >> 4 & 0x7F) === 0x5D && (seen >> 11 === 0 || (seen & 15) === 0)) score += 40;
        if (b >= s) continue;
        if (c === last) { run++; score += run === 5 ? 3 : run > 5 ? 1 : 0; } else { last = c; run = 1; }
      }
    }
    for (y = 0; y < s; y++) for (x = 0; x < s; x++) {
      c = dark[y * s + x]; sum += c;
      a = y * s + x;
      if (x < s - 1 && y < s - 1 && dark[a + 1] === c && dark[a + s] === c && dark[a + s + 1] === c) score += 3;
    }
    return score + 10 * Math.floor(Math.abs(20 * sum - 10 * s * s) / (s * s));   // every full 5 % away from half
  }
  // opts.level 'L' or 'M' (anything else counts as 'M') is the least wanted; a higher one is used when it is free.
  function encode(text, opts) {
    var l = opts && opts.level === 'L' ? 0 : 1, v = 1, bytes, m, mask, score, best, chosen, least = Infinity;
    text = String(text);
    // a character is at least one byte: an endless string is refused before any work is done on it
    if (text.length <= room(MAX, l)) bytes = utf8(text);
    while (bytes && v <= MAX && !fits(bytes.length, v, l)) v++;
    if (!bytes || v > MAX) throw new RangeError('QR: the text does not fit');
    while (l < 3 && fits(bytes.length, v, l + 1)) l++;
    m = frame(v); place(m, codewords(bytes, v, l));
    for (mask = 0; mask < 8; mask++) {
      flip(m, mask); format(m, l, mask); score = penalty(m.dark, m.size);
      if (score < least) { least = score; chosen = mask; best = new Uint8Array(m.dark); }
      flip(m, mask);
    }
    return { version: v, size: m.size, level: LEVELS.charAt(l), mask: chosen, modules: best };
  }
  root.QR = { encode: encode };
  if (typeof module !== 'undefined') module.exports = root.QR;
})(typeof window !== 'undefined' ? window : globalThis);
