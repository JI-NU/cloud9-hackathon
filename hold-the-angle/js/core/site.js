// The site: cover geometry and the spots where a head can appear (DESIGN section 3).
// Logical canvas 1600 x 900. Pure data + geometry helpers.
(function (root) {
  var HTA = root.HTA = root.HTA || {};
  var W = 1600, H = 900, FLOOR = 760, HEAD_R = 34;
  var BODY_HALF = 38; // half width of the body as it is drawn; it reaches down to the floor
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

  // A swing runs from behind one cover to behind the next, at the same speed all the way.
  // Like a peek, a runner can be hit as soon as half of the head is out.
  var RUN_IN = 77, RUN_HALF_OUT = 45;   // px before the first spot of the lane, and after the second

  function lane(s) { return Math.abs(s.swingTo - s.x); }
  // Ticks a run takes. Never faster than `speed` (px per tick).
  function runTicks(s, speed) { return Math.ceil((lane(s) + 2 * RUN_IN) / speed); }
  // How far along the lane the head is: 0 = first spot. Whole pixels, so that a recorded offset replays exactly.
  function runAlong(slot, t) {
    var L = lane(spots[slot.spot]), k = Math.max(0, Math.min(1, t / slot.expose));
    return Math.round((L + 2 * RUN_IN) * k) - RUN_IN;
  }

  // The footsteps of the cue: how many ticks apart, and where. A runner's come faster and move up to the corner.
  function stepEvery(slot) { return slot.kind === 'swing' ? 9 : 14; }
  function stepX(slot, t) { var s = spots[slot.spot]; return slot.kind === 'swing' ? s.cueX - s.dir * 100 * Math.min(1, -t / slot.cue) : s.cueX; }

  // The ring that shows where to wait: over the head, on a lane in the middle. It says CLICK! when the head is there. For a
  // runner that is when his head touches the ring: he is under the crosshair 0.18 s later, and a hand needs 0.2 to 0.4 s.
  var RING_R = HEAD_R + 12;
  function ringX(slot) { var s = spots[slot.spot]; return slot.kind === 'swing' ? (s.x + s.swingTo) / 2 : s.x; }
  function sayClick(slot, t) { return t >= 0 && (slot.kind !== 'swing' || (headAt(slot, t).x - ringX(slot)) * spots[slot.spot].dir >= -(HEAD_R + RING_R)); }

  // Where the head is, `t` ticks after it appeared. Returns { x, y, out (0..1), live }.
  // `live` = can be hit at this tick.
  function headAt(slot, t) {
    var s = spots[slot.spot], ex = slot.expose;
    if (slot.kind === 'swing') {
      var a = runAlong(slot, t), inOpen = a >= -RUN_HALF_OUT && a <= lane(s) + RUN_HALF_OUT;
      return { x: s.x + s.dir * a, y: s.y, out: inOpen ? 1 : 0.3, live: t >= 0 && t < ex && inOpen };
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
  // (for a swing: the moving head, clamped to the part of the lane where it can be hit).
  function refAt(slot, t) {
    var s = spots[slot.spot];
    if (slot.kind === 'swing') {
      var a = Math.max(-RUN_HALF_OUT, Math.min(lane(s) + RUN_HALF_OUT, runAlong(slot, t)));
      return { x: s.x + s.dir * a, y: s.y };
    }
    return { x: s.x, y: s.y };
  }
  function mirror(slot) { var d = spots[slot.spot].dir; return d === 0 ? 1 : d; }

  // 'head' | 'body' | null for a point against a head position.
  function hitZone(slot, head, px, py) {
    var dx = px - head.x, dy = py - head.y;
    if (dx * dx + dy * dy <= HEAD_R * HEAD_R) return 'head';
    if (spots[slot.spot].body && Math.abs(dx) <= BODY_HALF && dy > 0 && py <= FLOOR) return 'body';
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
    runTicks: runTicks, stepEvery: stepEvery, stepX: stepX, RING_R: RING_R, ringX: ringX, sayClick: sayClick, headAt: headAt, refAt: refAt, mirror: mirror, hitZone: hitZone, isHeld: isHeld };
  if (typeof module !== 'undefined' && module.exports) module.exports = HTA.Site;
})(typeof window !== 'undefined' ? window : globalThis);
