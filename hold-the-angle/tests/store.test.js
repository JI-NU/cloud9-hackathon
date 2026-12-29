// The store must survive damaged, missing or blocked localStorage.
const test = require('node:test');
const assert = require('node:assert');

function fakeStorage(init) {
  const m = new Map(Object.entries(init || {}));
  return {
    getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => { m.set(k, String(v)); }, removeItem: (k) => { m.delete(k); },
    key: (i) => Array.from(m.keys())[i] || null, get length() { return m.size; }, _m: m
  };
}
function load(storage) {
  for (const f of ['../js/core/ghost.js', '../assets/default_ghost.js', '../js/store.js']) delete require.cache[require.resolve(f)];
  delete globalThis.HTA;
  if (storage === 'blocked') Object.defineProperty(globalThis, 'localStorage', { configurable: true, get() { throw new Error('blocked'); } });
  else Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: storage, writable: true });
  require('../js/core/ghost.js'); require('../assets/default_ghost.js');
  return require('../js/store.js');
}

test('no stored ghost: the bundled house ghost is used', () => {
  const S = load(fakeStorage());
  const g = S.loadGhost();
  assert.strictEqual(g.house, true);
  assert.strictEqual(g.ghost.slots.length, 26);
});

test('a damaged ghost string falls back to the house ghost', () => {
  for (const bad of ['', 'x', 'HTAG|1|garbage', '{"v":1}', 'HTAG|2|0:|1|0|~00000000']) {
    const S = load(fakeStorage({ 'hta.ghost.v2': bad }));
    assert.strictEqual(S.loadGhost().house, true, bad);
  }
});

test('a saved ghost comes back; a ghost with the wrong slot count is refused', () => {
  const S = load(fakeStorage());
  const house = S.loadGhost().ghost;
  const mine = JSON.parse(JSON.stringify(house)); mine.name = 'PLAYER 007';
  S.saveGhost(mine);
  const back = S.loadGhost();
  assert.strictEqual(back.house, false);
  assert.deepStrictEqual(back.ghost, mine);
  const short = JSON.parse(JSON.stringify(house)); short.slots = short.slots.slice(0, 3); short.total = short.slots.reduce((a, s) => a + s.points, 0);
  S.saveGhost(short);
  assert.strictEqual(S.loadGhost().house, true);
});

test('the daily board keeps the top 5, numbers players, counts wins', () => {
  const S = load(fakeStorage());
  const scores = [1200, 3400, 800, 5000, 2600, 4100, 100];
  let last;
  scores.forEach((sc, i) => { last = S.addPlay(sc, 'B', i % 2 === 0); });
  const d = S.loadDay();
  assert.strictEqual(d.players, 7);
  assert.strictEqual(d.beat, 4);
  assert.strictEqual(d.held, 3);
  assert.deepStrictEqual(d.top.map((e) => e.score), [5000, 4100, 3400, 2600, 1200]);
  assert.strictEqual(last.no, 7);
  assert.strictEqual(last.place, 0);
  assert.strictEqual(S.label(7), 'PLAYER 007');
});

test('a damaged board is replaced by an empty one, and bad rows are dropped', () => {
  const st = fakeStorage();
  let S = load(st);
  S.addPlay(1000, 'C', false);
  const key = Array.from(st._m.keys()).find((k) => k.indexOf('hta.day') === 0);
  st.setItem(key, '{"players":"x"');
  assert.deepStrictEqual(S.loadDay(), { players: 0, beat: 0, held: 0, top: [], last: null });
  st.setItem(key, JSON.stringify({ players: 2, beat: 1, held: 1, top: [{ no: 1, score: 10, rank: 'C' }, { no: 'a', score: 5, rank: 'C' }, { no: 2, score: 1e99, rank: 'C' }, null, { no: 3, score: 5, rank: '<b>' }] }));
  assert.deepStrictEqual(S.loadDay().top, [{ no: 1, score: 10, rank: 'C' }]);
});

test('boards of other days are pruned', () => {
  const st = fakeStorage({ 'hta.day.v2.2001-01-01': '{}', 'hta.day.v2.2001-01-02': '{}', 'other': 'keep' });
  const S = load(st);
  S.addPlay(500, 'D', false);
  const keys = Array.from(st._m.keys());
  assert.strictEqual(keys.filter((k) => k.indexOf('hta.day') === 0).length, 1);
  assert.ok(keys.includes('other'));
});

test('what was stored before the runners became slower is removed and never used', () => {
  const mine = JSON.parse(JSON.stringify(load(fakeStorage()).loadGhost().ghost)); mine.name = 'PLAYER 007';
  const old = globalThis.HTA.Ghost.encode(mine);
  const st = fakeStorage({ 'hta.ghost.v1': old, 'hta.day.v1.2001-01-01': '{}', 'hta.day.v1.2001-01-02': '{}', 'other': 'keep' });
  const S = load(st);
  assert.deepStrictEqual(Array.from(st._m.keys()), ['other']);
  assert.strictEqual(S.loadGhost().house, true);
  S.saveGhost(mine); S.addPlay(1000, 'C', true);
  const again = load(st);
  assert.strictEqual(again.loadGhost().ghost.name, 'PLAYER 007', 'the new keys are left alone');
  assert.strictEqual(again.loadDay().players, 1);
});

test('blocked storage: everything still works from memory', () => {
  const S = load('blocked');
  assert.strictEqual(S.loadGhost().house, true);
  S.addPlay(900, 'C', true);
  assert.strictEqual(S.loadDay().players, 1);
  const g = JSON.parse(JSON.stringify(S.loadGhost().ghost)); g.name = 'PLAYER 001';
  S.saveGhost(g);
  assert.strictEqual(S.loadGhost().ghost.name, 'PLAYER 001');
});
