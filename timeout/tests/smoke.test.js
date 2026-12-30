// The whole game without a browser: every script of the page runs against a canvas that draws nothing and a clock we turn by hand.
const test = require('node:test'), assert = require('node:assert'), vm = require('node:vm'), fs = require('node:fs'), path = require('node:path'), DIR = path.join(__dirname, '..'), FIELDS = require('../js/fields.js');
function open(page, search, store) {
  const said = new Set(), opened = [];   // every word on the screen, every window that was opened
  const pen = () => {   // paints nothing, but knows where it is
    let m = [1, 0, 0, 1, 0, 0]; const was = [], to = b => { m = [m[0] * b[0] + m[2] * b[1], m[1] * b[0] + m[3] * b[1], m[0] * b[2] + m[2] * b[3], m[1] * b[2] + m[3] * b[3], m[0] * b[4] + m[2] * b[5] + m[4], m[1] * b[4] + m[3] * b[5] + m[5]]; };
    const own = { save() { was.push(m); }, restore() { m = was.pop() || m; }, translate(x, y) { to([1, 0, 0, 1, x, y]); }, scale(x, y) { to([x, 0, 0, y, 0, 0]); }, rotate(a) { to([Math.cos(a), Math.sin(a), -Math.sin(a), Math.cos(a), 0, 0]); }, setTransform(...a) { m = a; }, getTransform: () => ({ a: m[0], b: m[1], c: m[2], d: m[3], e: m[4], f: m[5] }), measureText: s => ({ width: String(s).length * 12 }), fillText(s) { said.add(String(s)); } };
    return new Proxy({ globalAlpha: 1 }, { get: (o, k) => k in own ? own[k] : k in o ? o[k] : /^create/.test(String(k)) ? () => ({ addColorStop() {} }) : () => {}, set: (o, k, v) => { o[k] = v; return true; } });
  };
  const canvas = () => { const on = {}, p = pen(); return { style: {}, width: 0, height: 0, getContext: () => p, toDataURL: () => 'data:,', addEventListener: (n, f) => { on[n] = f; }, setPointerCapture() {}, getBoundingClientRect: () => ({ left: 0, top: 0, width: 1600, height: 900 }), on }; };
  const cv = canvas(), mem = store || {}, w = { innerWidth: 1600, innerHeight: 900, devicePixelRatio: 1, now: 0, frame: null, on: {}, console, URLSearchParams, Math, Date, JSON, Proxy, isFinite, setInterval() {} };
  Object.assign(w, { window: w, Image: function () {}, location: { search, protocol: 'file:', host: '', href: 'file:///timeout/index.html' + search, hash: '' }, open: u => { opened.push(u); }, performance: { now: () => w.now }, addEventListener: (n, f) => { w.on[n] = f; }, requestAnimationFrame: f => { w.frame = f; }, localStorage: { getItem: k => k in mem ? mem[k] : null, setItem: (k, v) => { mem[k] = String(v); }, removeItem: k => { delete mem[k]; } }, document: { getElementById: () => cv, querySelector: () => ({ content: '' }), createElement: canvas, documentElement: { clientWidth: 1600, clientHeight: 900 }, fullscreenElement: null } });
  vm.createContext(w); for (const m of fs.readFileSync(path.join(DIR, page), 'utf8').matchAll(/<script src="([^"]+)"/g)) vm.runInContext(fs.readFileSync(path.join(DIR, m[1]), 'utf8'), w, { filename: m[1] });
  const run = (sec, each, fps) => { for (let i = 0; i < sec * (fps || 60); i++) { w.now += 1000 / (fps || 60); const f = w.frame; w.frame = null; f(w.now); if (each && each(w.__TO) === false) return w.__TO; } return w.__TO; };
  const at = (n, x, y) => cv.on[n]({ clientX: x, clientY: y, button: 0, pointerId: 1 }), draw = (i, pts) => { const r = w.__TO.runners[i]; at('pointermove', r.x, r.y); at('pointerdown', r.x, r.y); let a = [r.x, r.y]; pts.forEach(p => { for (let k = 1; k <= 12; k++) at('pointermove', a[0] + (p[0] - a[0]) * k / 12, a[1] + (p[1] - a[1]) * k / 12); a = p; }); at('pointerup', a[0], a[1]); };
  return { w, mem, said, opened, run, at, draw, go: () => at('pointerdown', 1400, 50) };
}
const enter = g => { g.at('pointerdown', 800, 800); assert.strictEqual(g.w.__TO.scene, 'how'); g.run(.6); g.at('pointerdown', 800, 800); };   // the title, then the pictures that show how to play
const start = q => { const g = open('index.html', '?seed=5' + (q || '')); g.run(1); enter(g); g.run(1.2); return g; }, lines = (g, ids, y) => ids.forEach((i, k) => g.draw(i, [[440, y + (k - (ids.length - 1) / 2) * 44], [1500, y + (k - (ids.length - 1) / 2) * 44]]));
const over = (g, r) => g.run(40, s => s.scene === 'plan' && s.round > r || s.scene === 'news' ? false : undefined);
test('it plays itself through three rounds to the front page and saves nothing', () => { const g = open('index.html', '?auto=9&start=play&seed=5'), seen = []; g.run(140, s => { const k = s.scene + s.round; if (seen[seen.length - 1] !== k) seen.push(k); return s.scene !== 'news'; }); assert.deepStrictEqual(seen, ['plan0', 'run0', 'intro1', 'plan1', 'run1', 'intro2', 'plan2', 'run2', 'news2']); assert.strictEqual(g.w.__TO.points.length, 3); assert.deepStrictEqual(Object.keys(g.mem), []); g.run(3); });
test('the clock waits for the first line, ten seconds at most', () => {
  const g = start(); g.run(5); assert.strictEqual(g.w.__TO.left, 18); g.draw(0, [[440, 400], [900, 400]]); g.run(3); assert.ok(g.w.__TO.left < 15.2 && g.w.__TO.left > 14.8, String(g.w.__TO.left));
  const h = start(); h.run(12, () => { h.at('pointermove', 600 + Math.random() * 9, 860); }); assert.ok(h.w.__TO.left < 15 && h.w.__TO.left > 13, String(h.w.__TO.left));
});
// The first round as it is meant: two as the hand shows them, the third one alone. He calls, time stops, and a line is tried until the cross is gone.
function firstRound(seed) {
  const g = open('index.html', '?seed=' + seed); g.run(1); enter(g); let s = g.run(3.2); assert.strictEqual(s.hint.length, 2); s.hint.forEach((p, i) => g.draw(s.hintA + i, p)); assert.strictEqual(g.w.__TO.pairs, 2);
  const one = [0, 1, 2].find(i => i !== s.hintA && i !== s.hintA + 1), r = s.runners[one], y = s.hint[0][0][1]; g.draw(one, [[440, r.y], [1000, r.y]]); g.go(); assert.strictEqual(g.w.__TO.scene, 'run'); s = g.run(12, z => !z.alarm && z.scene === 'run'); if (!s.alarm) return { g, call: false };
  const lead = s.fate.tick - s.tick, who = s.fate.r; g.run(.7); for (const d of [66, -44, 22, 120, -100]) { const w = g.w.__TO.who[one]; if (w.st === 'out') break; pull(g, one, [[w.x + Math.max(90, Math.abs(w.y - y - d) * .8), y + d], [1440, y + d]]); if (g.w.__TO.x === 0) break; }
  const x = g.w.__TO.x; assert.strictEqual(g.w.__TO.scene, 'timeout'); g.go(); over(g, 0); return { g, call: true, lead, right: who === one, x, home: g.w.__TO.points[0] >= 500 };
}
test('the first round teaches the timeout: the hand shows a pair, the third one calls for help, and nobody is lost when the crosses are gone', () => {
  const R = FIELDS.slice(0, 16).map(firstRound), c = R.filter(r => r.call); assert.ok(c.length >= 14, 'calls ' + c.length); c.forEach(r => { assert.ok(r.right && r.lead <= 151 && r.lead > 60, 'called too late: ' + r.lead); assert.strictEqual(r.home, r.x === 0, 'the cross told the truth'); }); assert.ok(c.filter(r => r.home).length >= c.length * .8, 'saved ' + c.filter(r => r.home).length + ' of ' + c.length);
});
test('nobody runs without a line: GO asks once, then goes', () => {
  const g = start(); g.run(1); g.go(); assert.strictEqual(g.w.__TO.scene, 'plan'); lines(g, [0, 1], 500); g.go(); assert.strictEqual(g.w.__TO.scene, 'plan'); g.run(.5); g.go(); assert.strictEqual(g.w.__TO.scene, 'run'); let tip = ''; const s = g.run(25, z => { tip = z.tip || tip; return z.scene === 'run'; }); assert.match(tip, /NO LINE, NO RUN/); assert.strictEqual(g.w.__TO.points[0] % 1, 0); assert.ok(s.points[0] < 400);
});
// The timeout is used up without changing anything, so that the reason is told and not the button.
const tip = g => { let t = ''; for (let n = 0; n < 2; n++) { g.run(25, z => { t = z.tip || t; return z.scene === 'run' && !(z.alarm && !z.called); }); if (g.w.__TO.scene !== 'run') break; g.at('pointerdown', 800, 860); g.run(.4); g.go(); } g.run(25, z => { t = z.tip || t; return z.scene === 'run'; }); return t; };
test('the advice fits what happened', () => {
  const count = {};
  for (let seed = 1; seed <= 24; seed++) { const g = open('index.html', '?seed=' + seed); g.run(1); enter(g); g.run(1.2); lines(g, [0, 1], 330); lines(g, [2], 760); g.go(); const t = tip(g); if (t) { assert.doesNotMatch(t, /DRAW TWO LINES|ALONE = CAUGHT/, 'a pair was drawn, seed ' + seed); assert.match(t, /WAS STILL ALONE|LOST THE OTHERS/, t); count.pair = (count.pair || 0) + 1; } }
  assert.ok(count.pair >= 5, JSON.stringify(count)); const g = start(); lines(g, [0], 260); lines(g, [1], 500); lines(g, [2], 760); g.go(); assert.match(tip(g), /ALONE = CAUGHT/);
});
test('three together after the bowler has come: the advice is to split them, and nobody calls them buddies', () => {
  const g = start(); g.run(2); lines(g, [0, 1, 2], 500); g.go(); over(g, 0); g.run(1); assert.strictEqual(g.w.__TO.round, 1); lines(g, [0, 1, 2, 3], 500); assert.strictEqual(g.w.__TO.crowded, true); g.go(); assert.match(tip(g), /3 TOGETHER = PINS/);
});
test('whoever does not answer the first call is told about the button, once', () => {
  const g = start(); lines(g, [0], 260); lines(g, [1], 500); lines(g, [2], 760); g.go(); let t = ''; g.run(25, z => { t = z.tip || t; return z.scene === 'run'; }); assert.match(t, /CLICK = TIMEOUT/); over(g, 0); g.run(1); lines(g, [0], 260); lines(g, [1], 400); lines(g, [2], 600); lines(g, [3], 760); g.go(); t = ''; g.run(25, z => { t = z.tip || t; return z.scene === 'run'; }); assert.ok(t && !/CLICK/.test(t), t);
});
test('nobody at the mouse and no line: back to the title when the clock is over, nothing counted', () => { let t = 0; const g = start(), s = g.run(40, z => { t += 1 / 60; return z.scene !== 'attract'; }); assert.strictEqual(s.scene, 'attract'); assert.ok(t > 26, String(t)); assert.ok(!g.mem.timeout6 || JSON.parse(g.mem.timeout6).plays === 0); });
test('lines drawn, then hands off: the run starts by itself, in every round', () => {
  const g = start(); for (let r = 0; r < 3; r++) { if (r) { const s = over(g, r - 1); assert.strictEqual(s.scene + s.round, 'plan' + r); } lines(g, [0, 1], 330); lines(g, r ? [2, 3] : [2], 690); const s = g.run(45, z => z.scene === 'plan'); assert.strictEqual(s.scene + s.round, 'run' + r); }
  const s = over(g, 2); assert.strictEqual(s.scene, 'news'); assert.strictEqual(s.points.length, 3); assert.strictEqual(JSON.parse(g.mem.timeout6).plays, 1);
});
test('somebody walks away in the middle: the machine asks, counts down and is free again within a minute', () => {
  for (const r of [0, 1, 2]) { const g = start(); for (let k = 0; k <= r; k++) { if (k) { over(g, k - 1); g.run(1); } lines(g, [0, 1], 420); if (k < r) { g.go(); g.run(.4); g.go(); } } let n = 0, asked = 0; const s = g.run(90, z => { n++; if (z.gone) asked++; return z.scene !== 'attract'; }); assert.strictEqual(s.scene, 'attract', 'round ' + r); assert.ok(n < 60 * 60, r + ': ' + n / 60); assert.ok(r === 2 || (asked > 7.5 * 60 && asked < 8.5 * 60), 'asked ' + asked / 60); assert.strictEqual(JSON.parse(g.mem.timeout6 || '{"plays":0}').plays, r === 2 ? 1 : 0); }
});
test('a hand on the mouse is enough to stay, and the next coach can start over in the middle', () => {
  const g = start(); lines(g, [0, 1], 420); g.go(); g.run(.4); g.go(); over(g, 0); let s = g.run(30, z => !z.gone); assert.ok(s.gone, 'asked'); g.at('pointermove', 700, 500); s = g.run(.5); assert.strictEqual(s.gone, 0); assert.strictEqual(s.scene + s.round, 'plan1'); g.at('pointerdown', 1440, 870); s = g.run(4); assert.strictEqual(s.scene + s.round, 'plan1', 'once is not enough'); g.at('pointerdown', 1440, 870); g.run(1); g.at('pointerdown', 1440, 870); s = g.run(.1); assert.strictEqual(s.scene + s.round, 'plan0'); assert.strictEqual(s.points.length, 0);
});
test('hold R: from the middle of a game to the title, and only a second time for a new day', () => {
  const g = start(); lines(g, [0, 1], 420); const mem = () => JSON.parse(g.mem.timeout6 || '{"plays":0}').plays; g.mem.timeout6 = g.mem.timeout6 && g.mem.timeout6.replace(/"plays":\d+/, '"plays":7'); const was = mem(); g.w.on.keydown({ key: 'r' }); g.run(1); assert.strictEqual(g.w.__TO.scene, 'plan'); g.run(1.3); assert.strictEqual(g.w.__TO.scene, 'attract'); g.run(3); assert.strictEqual(mem(), was, 'the day is still there'); g.w.on.keyup({ key: 'r' }); g.w.on.keydown({ key: 'r' }); g.run(2.3); assert.strictEqual(mem(), 0);
});
test('whoever does not answer the first call gets another one, as long as there is time to do something', () => {
  let again = 0, rounds = 0; for (const seed of FIELDS.slice(0, 6)) for (const round of [1, 2]) {
    const g = open('index.html', '?seed=' + seed); g.run(1); enter(g); g.run(1.2); for (let r = 0; r < round; r++) { lines(g, [0, 1], 420); g.go(); g.run(.4); g.go(); over(g, r); g.run(8, z => z.scene !== 'plan'); }
    let s = g.run(.9); for (let i = 0; i < s.squad; i++) g.draw(i, [[440, s.runners[i].y], [1500, s.runners[i].y]]); g.go(); const who = []; rounds++;   // everybody straight ahead and alone, and nobody touches the mouse
    g.run(30, z => { if (z.scene === 'run' && z.alarm && z.fate && !z.fate.hush && who[who.length - 1] !== z.fate.r) { who.push(z.fate.r); assert.ok(z.call); assert.ok(who.length < 2 || z.fate.tick - z.tick >= 42, 'too late to help: ' + (z.fate.tick - z.tick)); } return z.scene === 'run'; });
    assert.ok(who.length > 0, 'nobody called on ' + seed); assert.strictEqual(new Set(who).size, who.length, 'twice the same one'); if (who.length > 1) again++;
  }
  assert.ok(again > rounds * .2, 'only ' + again + ' of ' + rounds); if (process.env.SHOW) console.log('second calls', again, 'of', rounds);
});
test('even the slowest coach is through in less than three minutes', () => {
  let worst = 0; for (const seed of FIELDS.slice(0, 6)) { const g = open('index.html', '?seed=' + seed); g.run(1); enter(g); let n = 0, late = -1; const s = g.run(260, z => {   // takes all the time there is: the lines come in the last seconds, GO is never pressed, and every call is answered with a timeout that runs out
    n++; if (n % 60 === 0) g.at('pointermove', 700 + n % 7, 860); if (z.scene === 'plan' && z.left < 3 && late !== z.round) { late = z.round; lines(g, [0, 1], 330); lines(g, [2], 760); if (z.squad > 3) lines(g, [3], 600); if (z.squad > 4) lines(g, [4], 540); } if (z.scene === 'run' && z.alarm && z.call) g.at('pointerdown', 800, 860); return z.scene !== 'news'; }); assert.strictEqual(s.scene, 'news'); worst = Math.max(worst, n / 60); }
  assert.ok(worst > 120 && worst < 178, String(worst));
});
test('no line but somebody is there: they do what they like', () => { const g = start(), s = g.run(45, z => { if (Math.floor(z.t) % 4 === 0) g.at('pointermove', 600 + z.t, 500); return z.scene === 'plan'; }); assert.strictEqual(s.scene, 'run'); g.run(2); assert.ok(g.w.__TO.who.some(r => r.x > 400)); });
const pull = (g, i, pts) => { const r = g.w.__TO.who[i]; let a = [r.x, r.y]; g.at('pointermove', ...a); g.at('pointerdown', ...a); pts.forEach(p => { for (let k = 1; k <= 12; k++) g.at('pointermove', a[0] + (p[0] - a[0]) * k / 12, a[1] + (p[1] - a[1]) * k / 12); a = p; }); g.at('pointerup', ...a); };
test('the timeout: one press stops everybody and takes hold of a player, GO goes on, and it is there once a round', () => {
  const g = start(); lines(g, [0], 260); lines(g, [1], 500); lines(g, [2], 760); g.go(); g.run(.5); g.at('pointerdown', 800, 500); assert.strictEqual(g.w.__TO.scene, 'run', 'not in the first second'); g.run(1); const x0 = g.w.__TO.who.map(r => r.x); assert.ok(x0[0] > 300);
  pull(g, 0, [[x0[0] + 200, 480], [1440, 480]]); let s = g.w.__TO; assert.strictEqual(s.scene, 'timeout'); assert.ok(s.fresh); g.run(3); s = g.w.__TO; assert.deepStrictEqual(s.who.map(r => r.x), x0, 'nobody moves'); assert.strictEqual(s.pairs, 2); assert.ok(s.left < 7.2);
  g.go(); s = g.run(1); assert.strictEqual(s.scene, 'run'); assert.ok(s.who[0].x > x0[0]); assert.strictEqual(s.call, false); g.at('pointerdown', 800, 500); assert.strictEqual(g.w.__TO.scene, 'run'); s = g.run(2.5, z => z.scene === 'run' && !z.tip); assert.ok(Math.abs(s.who[0].y - 480) < 60, 'he took the new way: ' + s.who[0].y);
  over(g, 0); g.run(1); lines(g, [0, 1], 330); g.go(); g.run(.3); g.go(); g.run(1.4); assert.strictEqual(g.w.__TO.call || g.w.__TO.scene !== 'run', true, 'the next round has one again');
});
test('a timeout ends by itself after ten seconds, and who had no line can be sent on then', () => {
  const g = start(); lines(g, [0, 1], 420); g.go(); g.run(.4); g.go(); g.run(1.5); assert.strictEqual(g.w.__TO.who[2].st, 'stay'); pull(g, 2, [[440, 700], [1440, 700]]); assert.strictEqual(g.w.__TO.who[2].st, 'run'); let n = 0; const s = g.run(15, z => { n++; return z.scene === 'timeout'; }); assert.strictEqual(s.scene, 'run'); assert.ok(n > 9.5 * 60 && n < 10.6 * 60, String(n)); g.run(1); assert.ok(g.w.__TO.who[2].x > 250);
});
test('the slow motion of the first trouble comes once and says so', () => { const g = start(); lines(g, [0], 260); lines(g, [1], 500); lines(g, [2], 760); g.go(); let s = g.run(9, z => !z.alarm); assert.ok(s.alarm); const k = s.tick; s = g.run(1); assert.ok(s.tick - k > 5 && s.tick - k < 22, String(s.tick - k)); });
test('on the front page any click starts the next play after five seconds', () => { const g = start(); for (let r = 0; r < 3; r++) { if (r) { over(g, r - 1); g.run(1); } lines(g, [0, 1], 420); g.go(); g.run(.4); g.go(); assert.strictEqual(g.w.__TO.scene, 'run'); } assert.strictEqual(over(g, 2).scene, 'news'); g.run(2); g.at('pointerdown', 300, 400); assert.strictEqual(g.w.__TO.scene, 'news'); g.run(3.4); g.at('pointerdown', 300, 400); assert.strictEqual(g.w.__TO.scene, 'plan'); assert.strictEqual(g.w.__TO.round, 0); });
test('the title plays on by itself and shows the timeout', () => { const g = open('index.html', '?seed=5'); let n = 0, was = false, stuck = 0, last = -1; g.run(150, z => { if (z.stop && !was) n++; was = z.stop; stuck = z.tick === last && !z.stop ? stuck + 1 : 0; last = z.tick; assert.ok(stuck < 60 * 9, 'the title stands still'); }); assert.ok(n >= 4, 'timeouts shown: ' + n); });
test('the second screen draws, and both screens fit a phone that takes the canvas for its own width, as Android does', () => {
  open('board.html', '').w.frame && open('board.html', '').run(1);
  for (const page of ['index.html', 'board.html']) { const g = open(page, ''); const d = g.w.document.documentElement; Object.assign(d, { clientWidth: 412, clientHeight: 839 }); Object.assign(g.w, { innerWidth: 1601, innerHeight: 3261 }); g.w.on.resize(); assert.strictEqual(g.w.document.getElementById().style.width, '412px'); }
});

// ---------- taking the front page home
const SITE = '&site=https://example.org/timeout/', played = (q, fps) => { const g = open('index.html', '?auto=5&start=play&seed=' + q); g.run(140, s => s.scene !== 'news', fps); assert.strictEqual(g.w.__TO.scene, 'news'); return g; };
test('the code on the front page says what the front page says, with everybody who is on the photo', () => {
  for (const seed of [3, 7, 31]) {
    const g = played(seed + SITE), d = g.w.TICKET.unpack(g.w.__TO.ticket), s = g.w.__TO; assert.ok(d, 'a valid ticket'); assert.strictEqual(g.w.NEWS.STORIES[d.story].head, s.head); assert.strictEqual(d.score, s.points.reduce((a, b) => a + b, 0)); assert.deepStrictEqual([d.total, d.date.y], [12, new Date().getFullYear()]); assert.strictEqual(g.w.STORE.called(d.who), g.w.STORE.name(s.plays + 1));
    assert.ok(d.cast.length >= 1 && d.cast.length <= 10, 'on the photo: ' + d.cast.length); assert.ok(d.cast.some(o => o.x > 60 && o.x < 500 && o.y > 40 && o.y < 330), 'somebody is in the middle of it'); assert.ok(d.view.z > 1); if (/^DOG HIDES/.test(s.head)) assert.ok(d.leash && d.lane, 'his circle and the lane are on it');
    const page = g.w.PRESS.page(s.ticket); assert.deepStrictEqual([page.head, page.score, page.name], [s.head, d.score, g.w.STORE.name(s.plays + 1)]); assert.ok(page.photo); assert.match(page.date, /^\d+ [A-Z]+ \d{4}$/); assert.ok(g.w.QR.encode('https://example.org/timeout/take.html#' + s.ticket).version <= 9);
  }
});
test('the photo is taken at the same moment on a slow and on a fast screen', () => {
  const shots = [30, 60, 144].map(fps => played(31, fps).w.TICKET), casts = [30, 60, 144].map((fps, i) => { const g = played(31, fps); return shots[i].unpack(g.w.__TO.ticket).cast.filter(o => o.k < 9).map(o => [o.k, o.x, o.y]).sort((a, b) => a[0] - b[0] || a[1] - b[1]); });
  assert.deepStrictEqual(casts.map(c => c.map(o => o[0]).join()), Array(3).fill(casts[1].map(o => o[0]).join())); casts.forEach(c => c.forEach((o, i) => assert.ok(Math.hypot(o[1] - casts[1][i][1], o[2] - casts[1][i][2]) < 45, 'moved ' + Math.hypot(o[1] - casts[1][i][1], o[2] - casts[1][i][2]))));
});
test('the coach holds up the code only where a phone can find the page, and the page can always be opened here', () => {
  const g = played('7' + SITE); g.run(4); assert.ok(g.said.has('TAKE IT HOME')); g.at('pointerdown', 1350, 430); assert.deepStrictEqual([g.opened.join(), g.w.__TO.scene], ['take.html#' + g.w.__TO.ticket, 'news']); g.run(36); assert.strictEqual(g.w.__TO.scene, 'news', 'time to get a phone out'); g.run(8); assert.strictEqual(g.w.__TO.scene, 'attract');
  const h = played(7); h.run(6); assert.ok(!h.said.has('TAKE IT HOME') && h.said.has('KEEP THIS PAGE')); h.at('pointerdown', 1350, 864); assert.strictEqual(h.opened.length, 1); h.w.document.fullscreenElement = {}; h.at('pointerdown', 1350, 864); assert.strictEqual(h.opened.length, 1, 'a booth in full screen has no second window'); h.at('pointerdown', 1350, 430); h.run(.1); assert.strictEqual(h.w.__TO.scene, 'plan', 'no card there: a click like any other');
});
test('where the code leads: the address of the folder, the one in the page, never one from the outside', () => {
  const g = open('index.html', ''), at = (l, meta) => { g.w.location = { search: '', host: '', ...l }; g.w.document.querySelector = () => ({ content: meta || '' }); return g.w.PRESS.site(); };
  assert.strictEqual(at({ protocol: 'https:', host: 'a.github.io', href: 'https://a.github.io/timeout/index.html?seed=5#x' }), 'https://a.github.io/timeout/'); assert.strictEqual(at({ protocol: 'https:', host: 'a.github.io', href: 'https://a.github.io/timeout/', search: '?site=https://bad.example/' }), 'https://a.github.io/timeout/');
  assert.strictEqual(at({ protocol: 'file:', href: 'file:///C:/timeout/index.html' }), ''); assert.strictEqual(at({ protocol: 'file:', href: 'file:///C:/timeout/index.html' }, 'https://a.github.io/timeout'), 'https://a.github.io/timeout/'); assert.strictEqual(at({ protocol: 'http:', host: 'localhost:8000', href: 'http://localhost:8000/' }), ''); assert.strictEqual(at({ protocol: 'file:', href: 'file:///x', search: '?site=javascript:alert(1)' }), '');
});
test('the page on the phone: a front page for a good address, a friendly word for a broken one', () => {
  const ticket = played(31).w.__TO.ticket, phone = hash => { const el = {}, g = open('index.html', ''), w = g.w; ['head', 'paper', 'tip', 'share', 'save', 'play'].forEach(k => { el[k] = { hidden: k !== 'head' }; }); w.location.hash = hash; w.navigator = {}; w.document.getElementById = k => el[k]; for (const m of fs.readFileSync(path.join(DIR, 'take.html'), 'utf8').matchAll(/<script src="([^"]+)"/g)) vm.runInContext(fs.readFileSync(path.join(DIR, m[1]), 'utf8'), w, { filename: m[1] }); return { el, g }; };
  const a = phone('#' + ticket); assert.deepStrictEqual([a.el.paper.hidden, a.el.save.hidden, a.el.share.hidden, a.el.head.textContent], [false, false, true, 'YOU MADE THE NEWS!']); assert.match(a.el.paper.alt, /^Front page of The Daily Whistle, \d+ [A-Z]+ \d{4}: .+ of 12 made it home\.$/); assert.match(a.el.save.download, /^daily-whistle-coach-[a-z0-9-]+\.jpg$/); assert.ok(a.el.paper.src);
  for (const bad of ['', '#', '#' + ticket.slice(0, -1), '#' + ticket.replace(/^./, c => c === 'E' ? 'F' : 'E'), '#<img src=x onerror=alert(1)>']) { const b = phone(bad); assert.deepStrictEqual([b.el.paper.hidden, b.el.save.hidden, b.el.head.textContent], [true, true, 'THE DOG ATE THIS PAGE.'], bad); }
});
test('the second screen offers the last front page to a phone', () => {
  const g = open('index.html', ''), S = g.w.STORE, day = S.blank(), you = S.add(day, 1905), f = { n: you.n, name: S.name(you.n), score: 1905, home: 8, total: 12, rank: 1, of: 1, top: day.top }, st = g.w.NEWS.STORIES[3]; day.news = { ...f, top: null, head: st.head, cap: st.cap, quote: 'x', stars: 3, photo: '', gap: 0, ticket: g.w.PRESS.ticket(f, st, null) }; assert.ok(S.valid(day)); const mem = { timeout6: JSON.stringify(day) };
  const a = open('board.html', '?' + SITE.slice(1), { ...mem }); a.run(3); assert.ok(a.said.has('TAKE IT HOME')); const b = open('board.html', '', { ...mem }); b.run(3); assert.ok(!b.said.has('TAKE IT HOME'));
});
test('the pictures that show how to play wait for a click, and an abandoned machine goes back to the title', () => {
  const g = open('index.html', '?seed=5'); g.run(1); g.at('pointerdown', 800, 800); g.run(60, () => { g.at('pointermove', 600 + Math.random() * 9, 500); }); assert.strictEqual(g.w.__TO.scene, 'how'); g.run(29); assert.strictEqual(g.w.__TO.scene, 'attract');
  const long = [...g.said].filter(s => s.length > 34); assert.ok(g.said.has('COACH!!') && g.said.has('START'), long.join());
});
