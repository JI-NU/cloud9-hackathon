(function (root) {
  const CB = (root.CB = root.CB || {});

  // The play field is the screen minus the HUD bands; all points are 0..1 inside it.
  const FIELD = { top: 0.12, bottom: 0.14, aspect: 16 / 9 };

  const LETTER_CENTERS_X = [0.31, 0.69];
  const CENTER_Y = 0.42;
  const MIDDLE = { x: 0.5, y: CENTER_Y }; // between the letters
  const RADIUS_X = 0.146;
  const RADIUS_Y = 0.28;
  const ARC_START = -40;
  const ARC_END = -360;
  const ARC_SEGMENTS = 160;
  const CROSSBAR_END = 0.1;

  // Distance in short screen sides on a 16:9 screen (the unit of the target radius).
  function distance(a, b) {
    const dx = (a.x - b.x) * FIELD.aspect;
    const dy = (a.y - b.y) * (1 - FIELD.top - FIELD.bottom);
    return Math.sqrt(dx * dx + dy * dy); // much faster than Math.hypot, and the chart asks a million times
  }

  // "G" as one stroke: from the upper right over the top, left and bottom to the
  // middle right, then inwards along the crossbar.
  function letterG(cx) {
    const line = [];
    for (let i = 0; i <= ARC_SEGMENTS; i++) {
      const angle = ((ARC_START + ((ARC_END - ARC_START) * i) / ARC_SEGMENTS) * Math.PI) / 180;
      line.push({ x: cx + RADIUS_X * Math.cos(angle), y: CENTER_Y + RADIUS_Y * Math.sin(angle) });
    }
    line.push({ x: cx + RADIUS_X * CROSSBAR_END, y: CENTER_Y });
    return line;
  }

  function lineLength(line) {
    let total = 0;
    for (let i = 1; i < line.length; i++) total += distance(line[i - 1], line[i]);
    return total;
  }

  // `count` points at equal arc length, including both ends of the stroke.
  function sampleLine(line, count) {
    const length = lineLength(line);
    const points = [];
    let segment = 1;
    let walked = 0;
    for (let i = 0; i < count; i++) {
      const target = count === 1 ? length / 2 : (length * i) / (count - 1);
      let step = distance(line[segment - 1], line[segment]);
      while (walked + step < target && segment < line.length - 1) {
        walked += step;
        segment++;
        step = distance(line[segment - 1], line[segment]);
      }
      const a = line[segment - 1];
      const b = line[segment];
      const t = Math.min(1, (target - walked) / step);
      points.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
    }
    return points;
  }

  // `spacing` is the arc length between neighbouring points. Evenly spaced samples keep
  // every pair at least spacing / sqrt(2) apart (the worst case is the crossbar corner).
  function makeShape(count) {
    const strokes = LETTER_CENTERS_X.map(letterG);
    const counts = [Math.ceil(count / 2), Math.floor(count / 2)];
    const points = [];
    strokes.forEach((line, i) => points.push(...sampleLine(line, counts[i])));
    const spacing = lineLength(strokes[0]) / Math.max(1, counts[0] - 1);
    return { points, spacing };
  }

  const api = { FIELD, MIDDLE, distance, makeShape };
  CB.shape = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
