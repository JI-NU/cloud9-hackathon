// The site: cover geometry and the spots where a head can appear (DESIGN section 3).
// Logical canvas 1600 x 900. Pure data + geometry helpers.
(function (root) {
  var HTA = root.HTA = root.HTA || {};
  var W = 1600, H = 900, FLOOR = 760, HEAD_R = 34;
  var STAND = 520, CROUCH = 640;

  // Cover rectangles (drawn in front of targets).
  var cover = [
    { id: 'left',   x: 0,    y: 250, w: 300, h: 510 },
    { id: 'pillar', x: 700,  y: 300, w: 120, h: 460 },
    { id: 'crate',  x: 1040, y: 650, w: 160, h: 110 },
    { id: 'right',  x: 1340, y: 200, w: 260, h: 560, window: { x: 1400, y: 270, w: 100, h: 110 } }
  ];

  // dir: +1 emerges to the right, -1 to the left, 0 upward. edge: x of the cover edge it comes from.
  var spots = [
    { id: 'L-stand',   x: 345,  y: STAND,  dir: 1,  edge: 300,  cueX: 300,  body: true,  swingTo: 655 },
    { id: 'L-crouch',  x: 345,  y: CROUCH, dir: 1,  edge: 300,  cueX: 300,  body: true },
    { id: 'PL-stand',  x: 655,  y: STAND,  dir: -1, edge: 700,  cueX: 700,  body: true,  swingTo: 345 },
    { id: 'PL-crouch', x: 655,  y: CROUCH, dir: -1, edge: 700,  cueX: 700,  body: true },
    { id: 'PR-stand',  x: 865,  y: STAND,  dir: 1,  edge: 820,  cueX: 820,  body: true,  swingTo: 1295 },
    { id: 'PR-crouch', x: 865,  y: CROUCH, dir: 1,  edge: 820,  cueX: 820,  body: true },
    { id: 'crate',     x: 1120, y: 605,  dir: 0,  edge: 650,  cueX: 1120, body: false },
    { id: 'R-stand',   x: 1295, y: STAND,  dir: -1, edge: 1340, cueX: 1340, body: true,  swingTo: 865 },
    { id: 'R-crouch',  x: 1295, y: CROUCH, dir: -1, edge: 1340, cueX: 1340, body: true },
    { id: 'window',    x: 1450, y: 330,  dir: 0,  edge: 380,  cueX: 1450, body: false }
  ];
  var byId = {};
  spots.forEach(function (s, i) { s.index = i; byId[s.id] = s; });

  var SLIDE = 6; // ticks to slide out / back

  // Where the head is, `t` ticks after it appeared. Returns { x, y, out (0..1), live }.
  // `live` = can be hit at this tick.
  function headAt(slot, t) {
    var s = spots[slot.spot], ex = slot.expose;
    if (slot.kind === 'swing') {
      var from = s.x - s.dir * 90, to = s.swingTo + s.dir * 90;
      var k = t <= 0 ? 0 : t >= ex ? 1 : t / ex;
      var x = from + (to - from) * k;
      var lo = Math.min(s.x, s.swingTo) - 10, hi = Math.max(s.x, s.swingTo) + 10;
      var inOpen = x >= lo && x <= hi;
      return { x: x, y: s.y, out: inOpen ? 1 : 0.3, live: t >= 0 && t < ex && inOpen };
    }
    var out;
    if (t < 0) out = 0;
    else if (t < SLIDE) out = t / SLIDE;
    else if (t <= ex - SLIDE) out = 1;
    else if (t < ex) out = (ex - t) / SLIDE;
    else out = 0;
    var hide = 1 - out;
    var hx = s.x - s.dir * 95 * hide;
    var hy = s.y + (s.dir === 0 ? 95 * hide : 0);
    return { x: hx, y: hy, out: out, live: t >= 0 && t < ex && out >= 0.5 };
  }

  // Reference point the ghost path is recorded against: the exposed head position
  // (for a swing: the moving head once it is in the open, clamped to the open lane).
  function refAt(slot, t) {
    var s = spots[slot.spot];
    if (slot.kind === 'swing') {
      var h = headAt(slot, t);
      var lo = Math.min(s.x, s.swingTo), hi = Math.max(s.x, s.swingTo);
      return { x: Math.max(lo, Math.min(hi, h.x)), y: s.y };
    }
    return { x: s.x, y: s.y };
  }
  function mirror(slot) { var d = spots[slot.spot].dir; return d === 0 ? 1 : d; }

  // 'head' | 'body' | null for a point against a head position.
  function hitZone(slot, head, px, py) {
    var dx = px - head.x, dy = py - head.y;
    if (dx * dx + dy * dy <= HEAD_R * HEAD_R) return 'head';
    if (spots[slot.spot].body && Math.abs(dx) <= 30 && dy > 0 && dy <= HEAD_R + 150) return 'body';
    return null;
  }

  // Was the crosshair already waiting where the head will be? (the HELD rule)
  function isHeld(slot, px, py) {
    var s = spots[slot.spot], r = HEAD_R * 1.2;
    if (slot.kind === 'swing') {
      var lo = Math.min(s.x, s.swingTo), hi = Math.max(s.x, s.swingTo);
      return Math.abs(py - s.y) <= r && px >= lo - r && px <= hi + r;
    }
    var dx = px - s.x, dy = py - s.y;
    return dx * dx + dy * dy <= r * r;
  }

  HTA.Site = { W: W, H: H, FLOOR: FLOOR, HEAD_R: HEAD_R, SLIDE: SLIDE, cover: cover, spots: spots, byId: byId,
    headAt: headAt, refAt: refAt, mirror: mirror, hitZone: hitZone, isHeld: isHeld };
  if (typeof module !== 'undefined' && module.exports) module.exports = HTA.Site;
})(typeof window !== 'undefined' ? window : globalThis);
