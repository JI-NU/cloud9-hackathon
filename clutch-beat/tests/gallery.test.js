const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const gallery = require('../src/logic/gallery.js');

const DAY = '2027-01-10';
const entry = (player) => ({ player, score: player * 1000, rank: 'B' });

test('a drawing keeps one mark per note and its holes', () => {
  assert.strictEqual(gallery.pack(['PERFECT', 'GOOD', 'MISS', null]), '1100');
});

test('the newest drawing comes first and old ones drop out', () => {
  const storage = {};
  for (let player = 1; player <= 12; player++) gallery.add(storage, DAY, entry(player), ['PERFECT', 'MISS']);
  const list = gallery.list(storage, DAY);
  assert.strictEqual(list.length, gallery.SIZE);
  assert.deepStrictEqual(list.map((e) => e.player), [12, 11, 10, 9, 8, 7, 6]);
  assert.deepStrictEqual(gallery.list(storage, '2027-01-11'), []);
});

test('damaged data gives an empty wall, not an error', () => {
  for (const bad of ['{', 'null', '5', '[1,null]', '[{"player":1}]', '[{"player":1,"score":2,"rank":"A","hits":"<b>"}]']) {
    assert.deepStrictEqual(gallery.list({ [`clutchbeat.gallery3.${DAY}`]: bad }, DAY), [], bad);
  }
});

test('the second screen loads the files it needs, and only local ones', () => {
  const root = path.join(__dirname, '..');
  const html = fs.readFileSync(path.join(root, 'board.html'), 'utf8');
  const files = [...html.matchAll(/<script src="([^"]+)"/g)].map((m) => m[1]);
  assert.ok(files.length > 5);
  for (const file of files) assert.ok(fs.existsSync(path.join(root, file)), file);
  assert.doesNotMatch(html, /https?:\/\//);
});
