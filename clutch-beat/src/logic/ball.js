// The beach ball of KEEP IT UP: where it is at any moment, and what the pumping at the end is worth.
// A ball flies in arcs from place to place and is there exactly on the beat. All of it follows from
// the places and from the moments at which they were hit. Positions are 0..1 inside the play field.
(function (root) {
  const CB = (root.CB = root.CB || {});

  // The dance of the balls. `thrown`: when the crowd throws one, from x = `from`. `lands`: the beats on
  // which it comes down, and about where; the chart takes the letter point next to that. All of them are
  // in the lower half of the letters, so that there is room above. The first ball flies from one side of
  // the stage to the other, with two quick hops in between; the two of them pass without touching.
  const BALLS = [
    {
      thrown: 115.5,
      from: 0.28,
      lands: [
        [120, 0.78, 0.63], [124, 0.32, 0.7], [126, 0.18, 0.55], [128, 0.42, 0.6], [132, 0.82, 0.53], [134, 0.58, 0.61],
        [136, 0.73, 0.69], [140, 0.34, 0.7], [144, 0.81, 0.57], [148, 0.56, 0.53], [152, 0.65, 0.69]
      ]
    },
    { thrown: 138, from: 0.92, lands: [[142, 0.57, 0.57], [146, 0.67, 0.7], [150, 0.8, 0.6], [154, 0.41, 0.63]] }
  ];
  // Then both become one. Every click pumps it up; the first `paid` ones are worth something, and then it
  // is full. How many there were decides what happens on the beat `to`.
  const PUMP = { from: 156, to: 164, value: 100, paid: 20, perfect: 8, good: 3 };

  const RADIUS = 0.075; // of the short screen side, like all radii
  const GIANT = { from: 0.17, to: 0.3 };
  const HIGHEST = 0.125; // just below the score
  const HIDDEN = 1.23; // behind the front row of the crowd
  const EDGE = 0.05;
  const RISE = { height: 0.57, seconds: 1.6, power: 1.4 }; // the longer in the air, the higher
  const FLOAT = 0.25; // it leaves the hand fast and comes down slowly: a ball full of air
  const FALL = 4; // gravity for a ball that nobody has hit
  const LOST = 0.45; // seconds after the beat: it has fallen into the crowd and is thrown back
  const TURN = 5.5; // radians per second

  const inside = (x) => Math.min(1 - EDGE, Math.max(EDGE, x));

  // On the way `from` -> `to` ({x, y, time}). The height is a parabola whose top depends on the time
  // the ball has. After `to.time` it falls on.
  function onTheWay(from, to, time) {
    const seconds = to.time - from.time;
    const top = Math.max(HIGHEST, Math.min(from.y, to.y) - RISE.height * Math.pow(seconds / RISE.seconds, RISE.power));
    const up = Math.sqrt(Math.max(0, from.y - top));
    const down = Math.sqrt(Math.max(0, to.y - top));
    if (time > to.time) {
      const late = time - to.time;
      const slope = (1 - FLOAT) / seconds;
      return {
        x: inside(to.x + (to.x - from.x) * slope * late * 0.5),
        y: Math.min(HIDDEN, to.y + 2 * down * (up + down) * slope * late + (FALL * late * late) / 2)
      };
    }
    const part = (time - from.time) / seconds;
    const way = part + FLOAT * part * (1 - part);
    const across = to.id === undefined ? way * way * way : way; // both are pulled into the middle at the end
    return { x: from.x + (to.x - from.x) * across, y: top + Math.pow(way * (up + down) - up, 2) };
  }

  // Where a ball is at `time`: { x, y, from, to, turn }, or null while the crowd has it and after it
  // has become part of the big one. `hitAt[id]`: the moment at which the place with this id was hit;
  // empty when it was not. Whoever hits early meets the ball in the air: from there it flies on.
  // `from.hit`: it comes from a hand that has hit it, not out of the crowd.
  function ballAt(ball, hitAt, time) {
    if (time < ball.time || time > ball.places[ball.places.length - 1].time + LOST) return null;
    let from = { x: ball.x, y: HIDDEN, time: ball.time, hit: false };
    let turn = 0;
    for (const to of ball.places) {
      const hit = hitAt[to.id];
      const end = hit === null || hit === undefined ? to.time + LOST : hit;
      if (end <= from.time) continue; // its place was hit while the crowd still had it
      const spin = to.x < from.x ? -TURN : TURN;
      if (time < end) return to.id === undefined && time >= to.time ? null : { ...onTheWay(from, to, time), from, to, turn: turn + spin * (time - from.time) };
      turn += spin * (end - from.time);
      from = { ...onTheWay(from, to, end), time: end, hit: end === hit };
    }
    return null;
  }

  // The balls of a chart: from where they are thrown, and the targets they come down on. The last place
  // of both is `middle` ({x, y, time}).
  function makeBalls(notes, middle, beatTime) {
    return BALLS.map(({ thrown, from }, i) => ({ time: beatTime(thrown), x: from, places: notes.filter((n) => n.ball === i).concat(middle) }));
  }

  function popResult(pumps) {
    return pumps >= PUMP.perfect ? 'PERFECT' : pumps >= PUMP.good ? 'GOOD' : 'MISS';
  }

  const api = { BALLS, PUMP, RADIUS, GIANT, HIDDEN, LOST, onTheWay, ballAt, makeBalls, popResult };
  CB.ball = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
