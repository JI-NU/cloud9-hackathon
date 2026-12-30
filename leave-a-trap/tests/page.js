// The whole game without a browser: every script of the page runs against a canvas that draws nothing and a clock we turn by hand.
// Not a test itself: the page and the hands that play on it, for smoke, finale and camera.
const assert = require('node:assert'), vm = require('node:vm'), fs = require('node:fs'), path = require('node:path'), DIR = path.join(__dirname, '..');
function open(page, search, store) {
  const said = new Set(), g = { wrote: null };   // said: every word that was on the screen. wrote: is told every word, with its place, if somebody wants to know
  const pen = () => new Proxy({}, { get: (o, k) => k in o ? o[k] : k === 'measureText' ? s => ({ width: String(s).length * 12 }) : k === 'fillText' ? (s, x, y) => { said.add(String(s)); if (g.wrote) g.wrote(String(s), x, y, o.globalAlpha); } : /^create/.test(String(k)) ? () => ({ addColorStop() {} }) : () => {}, set: (o, k, v) => { o[k] = v; return true; } });
  const canvas = () => { const on = {}, p = pen(); return { style: {}, width: 0, height: 0, getContext: () => p, addEventListener: (n, f) => { on[n] = f; }, getBoundingClientRect: () => ({ left: 0, top: 0, width: 1600, height: 900 }), on }; };
  const cv = canvas(), mem = store || {}, w = { innerWidth: 1600, innerHeight: 900, devicePixelRatio: 1, now: 0, frame: null, on: {}, console, URLSearchParams, Math, Date, JSON, Proxy, isFinite, setInterval() {} };
  Object.assign(w, { window: w, location: { search }, performance: { now: () => w.now }, addEventListener: (n, f) => { w.on[n] = f; }, requestAnimationFrame: f => { w.frame = f; }, localStorage: { getItem: k => k in mem ? mem[k] : null, setItem: (k, v) => { mem[k] = String(v); }, removeItem: k => { delete mem[k]; } }, document: { getElementById: () => cv, createElement: canvas, documentElement: { clientWidth: 1600, clientHeight: 900 }, fullscreenElement: null } });
  vm.createContext(w); for (const m of fs.readFileSync(path.join(DIR, page), 'utf8').matchAll(/<script src="([^"]+)"/g)) vm.runInContext(fs.readFileSync(path.join(DIR, m[1]), 'utf8'), w, { filename: m[1] });
  const run = (sec, each, hz = 60) => { for (let i = 0; i < sec * hz; i++) { w.now += 1000 / hz; const f = w.frame; w.frame = null; f(w.now); if (each && each(w.__LT) === false) return w.__LT; } return w.__LT; };
  Object.assign(g, { w, mem, run, said, now: () => w.__LT, key: (n, k) => w.on[n]({ key: k }), at: (n, x, y) => cv.on[n]({ clientX: x, clientY: y, button: 0 }) }); return g;
}
// Everything of one kind that is drawn from now on: the arguments of every call.
const watch = (g, name) => { const list = [], f = g.w.ART[name]; g.w.ART[name] = (...a) => { list.push(a); return f(...a); }; return list; };
const saved = g => JSON.parse(g.mem.leaveatrap9);
const until = (g, scene, sec = 60) => { const s = g.run(sec, z => z.scene !== scene); assert.strictEqual(s.scene, scene); return s; };
const enter = g => { g.run(1.1); g.at('pointerdown', 800, 500); assert.strictEqual(g.now().scene, 'how'); g.run(1.1); g.at('pointerdown', 800, 820); assert.strictEqual(g.now().scene, 'night'); };   // the title, the pictures that show how to play, the card of the first night
const start = (seed, store) => { const g = open('index.html', '?seed=' + seed, store); enter(g); return g; };
// The way in along a path that was found, as often as it takes.
function steal(g) {
  const T = g.w.LT; until(g, 'in');
  for (let n = 0; n < 12 && g.now().scene === 'in'; n++) {
    g.run(3, z => !!z.gag); g.run(.4); g.at('pointermove', T.START.x, T.START.y); g.run(.1); const s = g.now(), t0 = Math.floor(s.tick) + 8, way = T.nav(s.traps, 12).find(t0, T.START, T.GOAL) || T.nav(s.traps, 6).find(t0, T.START, T.GOAL); if (!way) continue; const falls = s.falls;
    g.run(40, z => { const q = way[Math.max(0, Math.min(way.length - 1, Math.floor((z.tick - t0) / 4) + 1))]; if (z.tick >= t0) g.at('pointermove', q.x, q.y); return z.scene === 'in' && z.falls === falls; });
  }
  assert.strictEqual(g.now().scene, 'got');
}
const corner = g => { until(g, 'in'); const s = g.run(75, z => { g.at('pointermove', z.held ? 400 : z.x, z.held ? 870 : z.y); return z.scene === 'in'; }); assert.strictEqual(s.scene, 'trap'); assert.ok(s.late); };   // stands in a corner until time is up
function put(g, x, y, i = 0) { until(g, 'trap'); g.run(1); g.at('pointerdown', 560 + i * 240, 190); g.at('pointermove', x, y); g.run(1.5); g.at('pointerdown', x, y); g.run(.1); assert.strictEqual(g.now().scene, 'test'); }
const SPOTS = [[800, 626], [700, 500], [1000, 700]];
// Plays whole nights without a click in the finale, and stops in the scene that is asked for.
function reach(seed, night, scene, store) { const g = start(seed, store); for (let n = 0; ; n++) { if (n === night && scene === 'in') { until(g, 'in'); break; } steal(g); if (n === night && scene === 'trap') { until(g, 'trap'); break; } put(g, ...SPOTS[n]); if (n === night && scene === 'test') break; until(g, 'over', 30); if (n === night) break; until(g, 'night'); } assert.strictEqual(g.now().night, night); return g; }
const finale = (seed, where) => { const g = start(seed); steal(g); put(g, ...where); return g; };
const mine = g => g.now().own[0], crowd = g => g.w.LT.crowd(g.w.LT.guests(0, g.w.STORE.load().walks, []));
// Into one of the own traps, past all the others: they are walked around like on the way to the loot.
function into(g, p) {
  const T = g.w.LT, spot = { x: p.x + (p.k === 'cannon' ? -120 : p.k === 'spinner' ? 60 : 0), y: p.y + (p.k === 'laser' ? 80 : 0) }, own = () => (g.now().gag && g.said.has('OWN GOAL!')); g.said.clear();
  for (let n = 0; n < 9 && !own() && g.now().scene === 'in'; n++) {
    g.run(3, z => !!z.gag); g.run(.4); g.at('pointermove', T.START.x, T.START.y); g.run(.1); const s = g.now(), t0 = Math.floor(s.tick) + 8, way = T.nav(s.traps.filter(q => q !== p), 6).find(t0, T.START, spot); if (!way) continue; const falls = s.falls;
    g.run(14, z => { const q = way[Math.max(0, Math.min(way.length - 1, Math.floor((z.tick - t0) / 4) + 1))]; if (z.tick >= t0) g.at('pointermove', q.x, q.y); return z.scene === 'in' && z.falls === falls; }); g.run(.1);
  }
  assert.ok(own(), 'the own trap has not hit'); return g.now();
}
module.exports = { open, watch, saved, until, enter, start, steal, corner, put, SPOTS, reach, finale, mine, crowd, into };
