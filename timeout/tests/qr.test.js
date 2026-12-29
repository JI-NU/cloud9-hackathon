// The reader in here is written from the standard on its own: own tables, and it calls nothing of js/qr.js but encode.
'use strict';
var test = require('node:test'), assert = require('node:assert');
var QR = require('../js/qr.js');

// Per version, for L|M|Q|H: check codewords in each block, then blocks x data codewords.
var TABLE = [
  '7 1x19|10 1x16|13 1x13|17 1x9', '10 1x34|16 1x28|22 1x22|28 1x16', '15 1x55|26 1x44|18 2x17|22 2x13',
  '20 1x80|18 2x32|26 2x24|16 4x9', '26 1x108|24 2x43|18 2x15 2x16|22 2x11 2x12', '18 2x68|16 4x27|24 4x19|28 4x15',
  '20 2x78|18 4x31|18 2x14 4x15|26 4x13 1x14', '24 2x97|22 2x38 2x39|22 4x18 2x19|26 4x14 2x15',
  '30 2x116|22 3x36 2x37|20 4x16 4x17|24 4x12 4x13', '18 2x68 2x69|26 4x43 1x44|24 6x19 2x20|28 6x15 2x16',
  '20 4x81|30 1x50 4x51|28 4x22 4x23|24 3x12 8x13', '24 2x92 2x93|22 6x36 2x37|26 4x20 6x21|28 7x14 4x15',
  '26 4x107|22 8x37 1x38|24 8x20 4x21|22 12x11 4x12', '30 3x115 1x116|24 4x40 5x41|20 11x16 5x17|24 11x12 5x13',
  '22 5x87 1x88|24 5x41 5x42|30 5x24 7x25|24 11x12 7x13', '24 5x98 1x99|28 7x45 3x46|24 15x19 2x20|30 3x15 13x16',
  '28 1x107 5x108|28 10x46 1x47|28 1x22 15x23|28 2x14 17x15', '30 5x120 1x121|26 9x43 4x44|28 17x22 1x23|28 2x14 19x15',
  '28 3x113 4x114|26 3x44 11x45|26 17x21 4x22|26 9x13 16x14',
  '28 3x107 5x108|26 3x41 13x42|30 15x24 5x25|28 15x15 10x16'];
var ALIGN = [[], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34], [6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50],
  [6, 30, 54], [6, 32, 58], [6, 34, 62], [6, 26, 46, 66], [6, 26, 48, 70], [6, 26, 50, 74], [6, 30, 54, 78],
  [6, 30, 56, 82], [6, 30, 58, 86], [6, 34, 62, 90]];
var VERSION_INFO = [0x07C94, 0x085BC, 0x09A99, 0x0A4D3, 0x0BBF6, 0x0C762, 0x0D847,   // versions 7 to 20
  0x0E60D, 0x0F928, 0x10B78, 0x1145D, 0x12A17, 0x13532, 0x149A6];
var LEVELS = ['L', 'M', 'Q', 'H'], FORMAT_LEVELS = ['M', 'L', 'H', 'Q'];
var MASK = [   // i is the row, j the column
  function (i, j) { return (i + j) % 2 === 0; }, function (i) { return i % 2 === 0; },
  function (i, j) { return j % 3 === 0; }, function (i, j) { return (i + j) % 3 === 0; },
  function (i, j) { return (Math.floor(i / 2) + Math.floor(j / 3)) % 2 === 0; },
  function (i, j) { return i * j % 2 + i * j % 3 === 0; },
  function (i, j) { return (i * j % 2 + i * j % 3) % 2 === 0; },
  function (i, j) { return ((i + j) % 2 + i * j % 3) % 2 === 0; }];
// Where the format bits are, as [row, column], from bit 14 down to bit 0.
var FIRST = [[8, 0], [8, 1], [8, 2], [8, 3], [8, 4], [8, 5], [8, 7], [8, 8],
  [7, 8], [5, 8], [4, 8], [3, 8], [2, 8], [1, 8], [0, 8]];
function second(s) { return FIRST.map(function (x, k) { return k < 7 ? [s - 1 - k, 8] : [8, s - 15 + k]; }); }
function blocks(v, l) {
  var part = TABLE[v - 1].split('|')[l].split(' '), data = [];
  part.slice(1).forEach(function (p) { var n = p.split('x'), i; for (i = 0; i < +n[0]; i++) data.push(+n[1]); });
  return { check: +part[0], data: data };
}
function capacity(v, l) {
  var codewords = blocks(v, l).data.reduce(function (a, b) { return a + b; });
  return Math.floor((8 * codewords - 4 - (v < 10 ? 8 : 16)) / 8);
}
function reserved(v, row, col) {
  var s = 17 + 4 * v, a = ALIGN[v - 1], last = a[a.length - 1];
  if (row < 9 && (col < 9 || col >= s - 8) || row >= s - 8 && col < 9 || row === 6 || col === 6) return true;
  if (v >= 7 && (row < 6 && col >= s - 11 || col < 6 && row >= s - 11)) return true;
  return a.some(function (y) {
    return a.some(function (x) {
      var corner = y === 6 && (x === 6 || x === last) || y === last && x === 6;
      return !corner && Math.abs(row - y) < 3 && Math.abs(col - x) < 3;
    });
  });
}
// The remainder of a division of bit polynomials: 0 means a valid format word.
function mod(x, poly) {
  function len(n) { return n.toString(2).length; }
  while (x && len(x) >= len(poly)) x ^= poly << (len(x) - len(poly));
  return x;
}
function times(a, b) {
  var p = 0;
  while (b) { if (b & 1) p ^= a; a <<= 1; if (a & 256) a ^= 0x11D; b >>= 1; }
  return p;
}
function read(r) {
  var v = r.version, s = r.size, m = r.modules, bits = [], words = [], up = true, raw, level, mask, right, k, row;
  assert.ok(m instanceof Uint8Array && s === 17 + 4 * v && m.length === s * s);
  assert.ok(m.every(function (x) { return x < 2; }));
  function at(p) { return m[p[0] * s + p[1]]; }
  function word(places) { return places.reduce(function (a, p) { return a * 2 + at(p); }, 0); }
  assert.strictEqual(word(FIRST), word(second(s)), 'the two format copies differ');
  raw = word(FIRST) ^ 0x5412;
  assert.strictEqual(mod(raw, 0x537), 0, 'format check bits');
  level = FORMAT_LEVELS[raw >> 13]; mask = raw >> 10 & 7;
  if (v >= 7) for (k = 0; k < 18; k++) {
    assert.strictEqual(at([Math.floor(k / 3), s - 11 + k % 3]), VERSION_INFO[v - 7] >> k & 1, 'version top right');
    assert.strictEqual(at([s - 11 + k % 3, Math.floor(k / 3)]), VERSION_INFO[v - 7] >> k & 1, 'version bottom left');
  }
  function collect(col) { if (!reserved(v, row, col)) bits.push(at([row, col]) ^ (MASK[mask](row, col) ? 1 : 0)); }
  for (right = s - 1; right > 0; right -= 2, up = !up) {
    if (right === 6) right--;
    for (k = 0; k < s; k++) { row = up ? s - 1 - k : k; collect(right); collect(right - 1); }
  }
  for (k = 0; k + 8 <= bits.length; k += 8) words.push(parseInt(bits.slice(k, k + 8).join(''), 2));
  assert.ok(bits.slice(k).every(function (b) { return b === 0; }), 'remainder bits');
  return { level: level, mask: mask, bytes: segment(v, unweave(v, LEVELS.indexOf(level), words)) };
}
// Undoes the interleaving, checks every block and gives the data codewords back in order.
function unweave(v, l, words) {
  var t = blocks(v, l), data = t.data.map(function () { return []; }), check = t.data.map(function () { return []; });
  var k = 0, i, j;
  for (j = 0; j < Math.max.apply(null, t.data); j++) {
    for (i = 0; i < data.length; i++) if (j < t.data[i]) data[i].push(words[k++]);
  }
  for (j = 0; j < t.check; j++) for (i = 0; i < data.length; i++) check[i].push(words[k++]);
  assert.strictEqual(k, words.length, 'number of codewords');
  data.forEach(function (d, n) {
    var block = d.concat(check[n]), root = 1, e;
    function horner(sum, c) { return times(sum, root) ^ c; }
    for (e = 0; e < t.check; e++, root = times(root, 2)) {
      assert.strictEqual(block.reduce(horner, 0), 0, 'syndrome ' + e + ' of block ' + n);
    }
  });
  return [].concat.apply([], data);
}
function segment(v, data) {
  var bits = data.map(function (d) { return (256 + d).toString(2).slice(1); }).join(''), p = 0, out = [], n, i, end;
  function take(len) { var x = parseInt(bits.substr(p, len), 2); p += len; return x; }
  assert.strictEqual(take(4), 4, 'byte mode');
  n = take(v < 10 ? 8 : 16);
  for (i = 0; i < n; i++) out.push(take(8));
  assert.ok(p <= bits.length, 'count runs over the data');
  end = Math.ceil(Math.min(bits.length, p + 4) / 8) * 8;
  assert.ok(/^0*$/.test(bits.slice(p, end)), 'terminator');
  data.slice(end / 8).forEach(function (d, k) { assert.strictEqual(d, k % 2 ? 0x11 : 0xEC, 'padding'); });
  return out;
}
// Encodes, reads back, and checks that version and level are the ones the rules ask for.
function check(text, opts) {
  var r = QR.encode(text, opts), got = read(r), bytes = Array.from(Buffer.from(text, 'utf8'));
  var least = opts && opts.level === 'L' ? 0 : 1, v = 1, l;
  while (capacity(v, least) < bytes.length) v++;
  for (l = least; l < 3 && capacity(v, l + 1) >= bytes.length; l++);
  assert.deepStrictEqual([r.version, r.level, got.level, got.mask], [v, LEVELS[l], r.level, r.mask]);
  assert.deepStrictEqual(got.bytes, bytes);
  return r;
}
function filler(n, seed) {
  var s = '', i;
  for (i = 0; i < n; i++) s += String.fromCharCode(32 + (i * 31 + seed * 7 + (i >> 5)) % 95);
  return s;
}

test('every version from 1 to 20 at L and M, filled to the last byte and one over the one before', function () {
  // the capacities the standard prints for byte mode, as a guard for the table above
  var known = [[17, 32, 53, 78, 106, 134, 154, 192, 230, 271, 321, 367, 425, 458, 520, 586, 644, 718, 792, 858],
    [14, 26, 42, 62, 84, 106, 122, 152, 180, 213, 251, 287, 331, 362, 412, 450, 504, 560, 624, 666]];
  ['L', 'M'].forEach(function (level, l) {
    var v;
    for (v = 1; v <= 20; v++) {
      assert.strictEqual(capacity(v, l), known[l][v - 1]);
      assert.strictEqual(check(filler(known[l][v - 1], v), { level: level }).version, v);
      if (v > 1) assert.strictEqual(check(filler(known[l][v - 2] + 1, v), { level: level }).version, v);
    }
  });
});
test('non-ASCII texts, the empty text and halves of a surrogate pair', function () {
  ['', 'A', '\u0000', 'Gr\u00fc\u00dfe \u00e0 \u00f1', '\u65e5\u672c\u8a9e\u306e\u30c6\u30ad\u30b9\u30c8',
    '\ud83c\udf69 DONUT 1, GAME PLAN 0', '\ud800', 'a\udc00b', '\udc00\ud800', '\u07ff\u0800\uffff\udbff\udfff',
    new Array(100).join('\u20ac\u00e9')].forEach(function (t) {
    check(t);
    check(t, { level: 'L' });
  });
  assert.strictEqual(QR.encode('').version, 1);
});
test('a higher level is used when it costs nothing, and M is the default', function () {
  function of(n, level) { var r = check(filler(n, 1), level && { level: level }); return r.version + r.level; }
  assert.deepStrictEqual([of(7), of(8), of(12), of(15), of(15, 'L'), of(213), of(214, 'L')],
    ['1H', '1Q', '1M', '2Q', '1L', '10M', '9L']);
});
test('a text that does not fit is a RangeError', function () {
  var tooBig = [[filler(667, 0)], [filler(859, 0), { level: 'L' }], [new Array(100001).join('x')],
    [new Array(224).join('\u65e5')]];
  tooBig.forEach(function (a) {
    assert.throws(function () { QR.encode(a[0], a[1]); }, RangeError);
  });
});
test('finders, separators, timing, alignment and the dark module are where they belong', function () {
  var finder = ['11111110', '10000010', '10111010', '10111010', '10111010', '10000010', '11111110', '00000000'];
  var small = ['11111', '10001', '10101', '10001', '11111'], v;
  for (v = 1; v <= 20; v++) {
    var r = check(filler(capacity(v, 1), 3)), s = r.size, a = ALIGN[v - 1], last = a[a.length - 1], i;
    function dark(row, col) { return r.modules[row * s + col]; }
    finder.forEach(function (line, y) {
      for (var x = 0; x < 8; x++) {
        assert.deepStrictEqual([dark(y, x), dark(y, s - 1 - x), dark(s - 1 - y, x)], [+line[x], +line[x], +line[x]]);
      }
    });
    for (i = 8; i < s - 8; i++) assert.deepStrictEqual([dark(6, i), dark(i, 6)], [1 - i % 2, 1 - i % 2], 'timing');
    a.forEach(function (cy) {
      a.forEach(function (cx) {
        if (cy === 6 && (cx === 6 || cx === last) || cy === last && cx === 6) return;
        small.forEach(function (line, y) {
          for (var x = 0; x < 5; x++) assert.strictEqual(dark(cy - 2 + y, cx - 2 + x), +line[x], 'alignment');
        });
      });
    });
    assert.strictEqual(dark(s - 8, 8), 1);
  }
});
// The four penalty rules once more, on lines of text.
function penalty(m, s) {
  var rows = [], cols = [], score = 0, dark = 0, y, x, i;
  for (y = 0; y < s; y++) {
    rows.push(m.slice(y * s, y * s + s).join(''));
    for (cols.push(''), x = 0; x < s; x++) { cols[y] += m[x * s + y]; dark += m[y * s + x]; }
  }
  rows.concat(cols).forEach(function (line) {
    var p = '0000' + line + '0000';
    (line.match(/0{5,}|1{5,}/g) || []).forEach(function (run) { score += run.length - 2; });
    for (i = 0; i + 15 <= p.length; i++) {
      var light = p.substr(i, 4) === '0000' || p.substr(i + 11, 4) === '0000';
      if (light && p.substr(i + 4, 7) === '1011101') score += 40;
    }
  });
  for (y = 1; y < s; y++) for (x = 1; x < s; x++) {
    if (/^(0000|1111)$/.test(rows[y - 1].substr(x - 1, 2) + rows[y].substr(x - 1, 2))) score += 3;
  }
  return score + 10 * Math.floor(Math.abs(100 * dark / (s * s) - 50) / 5);
}
// The same symbol under another mask: data modules turned over, format information rewritten.
function remask(r, k) {
  var s = r.size, out = Array.from(r.modules), data = { L: 1, M: 0, Q: 3, H: 2 }[r.level] << 3 | k;
  var word = (data << 10 | mod(data << 10, 0x537)) ^ 0x5412, row, col;
  for (row = 0; row < s; row++) for (col = 0; col < s; col++) {
    if (!reserved(r.version, row, col)) out[row * s + col] ^= MASK[r.mask](row, col) !== MASK[k](row, col) ? 1 : 0;
  }
  [FIRST, second(s)].forEach(function (places) {
    places.forEach(function (p, n) { out[p[0] * s + p[1]] = word >> (14 - n) & 1; });
  });
  return out;
}
test('the mask with the lowest penalty of the eight is the one used', function () {
  var seen = {}, i, r, scores;
  function score(k) { return penalty(remask(r, k), r.size); }
  for (i = 0; i < 60; i++) {
    r = QR.encode(filler(1 + i * 7, i)); scores = [0, 1, 2, 3, 4, 5, 6, 7].map(score);
    assert.strictEqual(r.mask, scores.indexOf(Math.min.apply(null, scores)), 'text ' + i + ': ' + scores.join(' '));
    seen[r.mask] = 1;
  }
  console.log('masks chosen:', Object.keys(seen).join(' '));
  assert.ok(Object.keys(seen).length >= 6);
});
test('version 10 is ready within a click', function () {
  var text = filler(213, 5), times = [], i, t, r;
  for (i = 0; i < 9; i++) {
    t = process.hrtime.bigint(); r = QR.encode(text); times.push(Number(process.hrtime.bigint() - t) / 1e6);
    assert.strictEqual(r.version, 10);
  }
  times.sort(function (a, b) { return a - b; });
  console.log('version 10: median ' + times[4].toFixed(1) + ' ms, slowest ' + times[8].toFixed(1) + ' ms');
  assert.ok(times[4] < 30);
});
