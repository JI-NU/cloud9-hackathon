'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const file = (name) => path.join(__dirname, '..', 'js', name);
const Site = require(file('core/site.js'));

// A canvas that draws nothing but knows where each word would be. wide: width of one letter, in font sizes.
function paper(wide) {
  let m = [1, 0, 0]; const stack = [], words = [];   // m: scale, x, y (words are never far from upright)
  const g = {
    setTransform: (a, b, c, d, x, y) => { m = [a, x, y]; }, save: () => { stack.push(m.slice()); }, restore: () => { m = stack.pop(); },
    translate: (x, y) => { m = [m[0], m[1] + x * m[0], m[2] + y * m[0]]; }, scale: (a) => { m = [m[0] * a, m[1], m[2]]; },
    measureText: (s) => ({ width: s.length * wide * parseFloat(/([\d.]+)px/.exec(g.font)[1]) }),
    strokeText: (s, x, y) => { const half = (g.measureText(s).width + g.lineWidth) / 2; words.push({ s, l: m[1] + (x - half) * m[0], r: m[1] + (x + half) * m[0], y: m[2] + y * m[0] }); },
  };
  return { words, canvas: { width: 0, height: 0, getContext: () => new Proxy(g, { get: (o, k) => (k in o ? o[k] : () => ({ addColorStop() {} })), set: (o, k, v) => { o[k] = v; return true; } }) } };
}
function painter(wide) {
  const w = { HTA: { Site, Scenery: { create: () => new Proxy({}, { get: () => () => undefined }) } } }, p = paper(wide);
  for (const name of ['ghostart.js', 'paint.js']) new Function('window', fs.readFileSync(file(name), 'utf8'))(w);
  const paint = w.HTA.Paint.create(p.canvas); paint.resize(1);
  return { paint, words: p.words };
}

test('no word at a target is cut off at the edge of the screen, however wide the letters of a computer are', () => {
  const said = [['HELD! +500', true], ['TEAM-MATE! -200', true], ['HEAD +450', false], ['HELD FIRE +100', false], ['ESCAPED', false], ['GHOST +450', false], ['GHOST SHOT A TEAM-MATE', false]];
  for (const wide of [0.6, 0.72, 0.85]) for (const [text, big] of said) {
    const { paint, words } = painter(wide);
    const places = Object.values(Site.spots).flatMap((s) => [s.x, s.swingTo]).filter((x) => typeof x === 'number').concat(0, Site.W);
    for (const x of places) {
      paint.clear(); words.length = 0; paint.pop(text, x, 300, '#f70', big); if (big) paint.punch(x, 300);
      for (let t = 0; t < 48; t++) { paint.draw({ duel: null, time: t / 60 }); paint.tick(); }
      assert.ok(words.length >= 48, 'it was drawn');
      for (const b of words) assert.ok(b.l >= 0 && b.r <= Site.W, `${text} at x ${x}, letters ${wide}: from ${b.l.toFixed(0)} to ${b.r.toFixed(0)}`);
    }
  }
});

test('a word stays right above its target where there is room', () => {
  const { paint, words } = painter(0.72);
  paint.pop('HELD! +224', 800, 300, '#f70', true); paint.draw({ duel: null, time: 0 });
  assert.ok(Math.abs((words[0].l + words[0].r) / 2 - 800) < 1);
});
