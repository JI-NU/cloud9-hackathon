const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');

test('index.html uses classic scripts only', () => {
  assert.doesNotMatch(html, /type=["']module["']/);
});

test('logic scripts attach to window.CB without a module system', () => {
  const sources = [...html.matchAll(/<script src="([^"]+)"/g)]
    .map((m) => m[1])
    .filter((src) => src.startsWith('assets/') || src.startsWith('src/logic/'));
  const window = {};
  const context = vm.createContext({ window });
  for (const src of sources) vm.runInContext(fs.readFileSync(path.join(root, src), 'utf8'), context);

  assert.deepStrictEqual(Object.keys(window.CB).sort(), ['ball', 'board', 'chart', 'gallery', 'judge', 'play', 'rng', 'shape']);
  const inBrowser = window.CB.chart.buildChart(window.CB_SONG);
  const inNode = require('../src/logic/chart.js').buildChart(require('../assets/song.js'));
  assert.strictEqual(JSON.stringify(inBrowser), JSON.stringify(inNode));
});
