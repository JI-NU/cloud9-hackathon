Read `.junie/guidelines.md`, `js/news.js` and `js/store.js` first (nothing else is needed).

Feature: **the visitor takes the front page home.** After the game the screen shows a QR code. The phone opens a static page that draws this very front page again, photo included. There is no server, no upload and no account: the whole front page is inside the code, behind the `#` of the address. You build the two pure modules for it. The page itself and the screens are made by somebody else at the same time.

You own exactly these files: `js/qr.js`, `js/ticket.js`, `tests/qr.test.js`, `tests/ticket.test.js`. Read whatever you need, but do not edit anything else.

## 1. `js/qr.js` (global `QR`)

`QR.encode(text, opts)` returns `{ version, size, level, mask, modules }`; `modules` is a `Uint8Array` of `size * size`, row by row, 1 = dark, without the quiet zone.

- QR Code Model 2 (ISO/IEC 18004), byte mode, UTF-8. Smallest version from 1 to 20 that holds the text. `opts.level` is `'L'` or `'M'` (default `'M'`). If the text also fits at a higher level (L, M, Q, H) in the same version, use the higher level: it costs nothing and reads better.
- All function patterns, format information, version information (from version 7), Reed-Solomon blocks with interleaving, all eight masks scored with the four penalty rules of the standard, lowest score wins.
- Text that does not fit: `RangeError`. No other way to fail for any string.
- Fast enough for a click: under 30 ms for version 10 in Node.

Tests: write a small **independent reader** in the test file (it must not call helpers of `js/qr.js`): read and check the format information (both copies) and the version information, take the mask off, walk the zigzag, undo the interleaving, check that all Reed-Solomon syndromes are zero, read the byte segment. Round-trip texts for every version from 1 to 20 at both levels, texts with non-ASCII characters, and the empty text. Check the fixed patterns too.

## 2. `js/ticket.js` (global `TICKET`)

`TICKET.pack(d)` returns a string with only `A-Z a-z 0-9 - _`. `TICKET.unpack(s)` returns the object again, or `null`.

```
d = {
  date: { y, m, d },          // 2020..2083, 1..12, 1..31
  who,                        // 0..1023   number of the coach name
  score,                      // 0..16383
  home, total,                // 0..15, home <= total
  story,                      // 0..31     index in NEWS.STORIES
  rank, of,                   // 0..1023   rank <= of, 0 = not known
  top: [{ who, score }],      // 0..5 entries, best first
  view: { x, y, z },          // camera: left -40..1640, top 0..900, zoom 1..2.5
  lane: null | { x, y },      // 0..1600, 0..900
  leash: null | { x, y, r },  // 0..1600, 0..900, 0..400
  cast: [{ k, f, x, y, rot, size, flip, run, ph }]   // 0..16 figures in the photo, in the order they are painted
}
k, f: 0..15   x: -80..640   y: -80..430   rot: any angle in radians   size: 0.3..4   flip, run: boolean   ph: 0..1, wraps around
```

- Fixed-width bit fields with a version number in front and a checksum of at least 16 bits at the end, base64url without padding.
- Largest possible ticket: at most 160 characters. Precision after a round trip: `x`, `y` of a figure within 2, `rot` within 0.12 rad, `size` within 6 %, `ph` within 0.04, `view` within 5 (zoom within 0.03), `lane` and `leash` within 5, everything else exact.
- `pack` never throws when the numbers are finite: values out of range go to the nearest allowed one, lists are cut to their limit, missing optional parts (`top`, `lane`, `leash`, `cast`) count as empty.
- `unpack` never throws, whatever it gets (also `undefined`, numbers, 100,000 characters). It returns `null` for everything that is not exactly a string made by `pack`: wrong characters, wrong length, wrong version, wrong checksum, a date that does not exist, `home > total`, `rank > of`.
- `pack(unpack(s)) === s` for every valid `s`.

Tests: the limits above on 2,000 random tickets (seeded generator inside the test), the largest ticket, every single-character change of a few tickets is refused, 20,000 random strings are refused without an exception.

Finish with a short summary: the length of a typical ticket (8 figures, 5 top entries) and of the largest one, the QR version each needs behind an address of 50 characters at level M, the time for version 10, and every limit you had to choose yourself.
