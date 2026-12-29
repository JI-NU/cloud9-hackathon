const test = require('node:test');
const assert = require('node:assert');
const shape = require('../src/logic/shape.js');

test('returns the requested number of points inside the field', () => {
  for (const count of [1, 2, 40, 171]) {
    const { points } = shape.makeShape(count);
    assert.strictEqual(points.length, count);
    assert.ok(points.every((p) => p.x >= 0 && p.x <= 1 && p.y >= 0 && p.y <= 1));
  }
});

test('points are evenly spread and keep a minimum distance', () => {
  for (const count of [40, 171, 240]) {
    const { points, spacing } = shape.makeShape(count);
    points.forEach((a, i) => {
      const nearest = Math.min(...points.filter((_, j) => j !== i).map((b) => shape.distance(a, b)));
      assert.ok(nearest >= spacing * 0.7, `point ${i} of ${count} is crowded`);
      // With an odd count one letter has one point fewer, so its spacing is slightly wider.
      assert.ok(nearest <= spacing * 1.03, `point ${i} of ${count} is isolated`);
    });
  }
});
