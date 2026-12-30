const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const sources = [...html.matchAll(/<script src="([^"]+)"/g)].map((m) => fs.readFileSync(path.join(root, m[1]), 'utf8'));

function boot(search) {
  let now = 5000;
  const frames = [];
  let ops = [];
  let paths = [];
  let m = [1, 0, 0, 1, 0, 0];
  const stack = [];
  const pt = (x, y) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
  const ctx = {
    setTransform(a, b, c, d, e, f) { m = [a, b, c, d, e, f]; },
    save() { stack.push(m.slice()); },
    restore() { m = stack.pop(); },
    translate(x, y) { [m[4], m[5]] = pt(x, y); },
    rotate(a) {
      const c = Math.cos(a);
      const s = Math.sin(a);
      m = [m[0] * c + m[2] * s, m[1] * c + m[3] * s, -m[0] * s + m[2] * c, -m[1] * s + m[3] * c, m[4], m[5]];
    },
    beginPath() { paths = []; },
    moveTo(x, y) { paths.push([pt(x, y)]); },
    lineTo(x, y) { if (!paths.length) paths.push([]); paths[paths.length - 1].push(pt(x, y)); },
    arc(x, y, r, a0, a1, ccw) {
      let sweep = a1 - a0;
      if (ccw && sweep > 0) sweep -= Math.PI * 2;
      if (!ccw && sweep < 0) sweep += Math.PI * 2;
      const points = [];
      for (let i = 0; i <= 48; i++) {
        const a = a0 + (sweep * i) / 48;
        points.push(pt(x + r * Math.cos(a), y + r * Math.sin(a)));
      }
      if (paths.length) paths[paths.length - 1].push(...points);
      else paths.push(points);
    },
    fill() { ops.push({ t: 'fill', paths: paths.map((p) => p.slice()), c: this.fillStyle, a: this.globalAlpha }); },
    stroke() { ops.push({ t: 'stroke', paths: paths.map((p) => p.slice()), c: this.strokeStyle, a: this.globalAlpha, w: this.lineWidth * Math.hypot(m[0], m[1]) }); },
    fillRect(x, y, w, h) { ops.push({ t: 'fill', paths: [[pt(x, y), pt(x + w, y), pt(x + w, y + h), pt(x, y + h)]], c: this.fillStyle, a: this.globalAlpha }); },
    fillText(text, x, y) {
      ops.push({ t: 'text', text: String(text), at: pt(x, y), size: Number(/([\d.]+)px/.exec(this.font)[1]) * m[0], align: this.textAlign, c: this.fillStyle, a: this.globalAlpha });
    }
  };
  const listeners = {};
  const listen = (type, l) => (listeners[type] = listeners[type] || []).push(l);
  const canvas = { style: {}, getContext: () => ctx, addEventListener: listen };
  const window = {
    innerWidth: 1280, innerHeight: 720, devicePixelRatio: 1, location: { search }, localStorage: {},
    performance: { now: () => now }, requestAnimationFrame: (c) => frames.push(c), addEventListener: listen,
    document: { getElementById: () => canvas, createElement: () => null }, URLSearchParams
  };
  window.window = window;
  vm.createContext(window);
  for (const src of sources) vm.runInContext(src, window);
  return {
    window,
    runTo(done) {
      while (!done(window.__CB)) {
        now += 1000 / 60;
        ops = [];
        for (const c of frames.splice(0)) c(now);
      }
    },
    save(name) { fs.writeFileSync(path.join(__dirname, `${name}.json`), JSON.stringify(ops)); }
  };
}

const beat = (b) => 1.6045 + b * 0.401129;

let g = boot('?auto=0.8&mute=1');
g.runTo((s) => s.time >= beat(8) - 0.1);
g.save('attract');

g = boot('?auto=0.8&mute=1&start=play');
for (const [name, b] of [['ready', 3.6], ['warmup', 30.7], ['rush', 69.7], ['track', 117], ['orb', 130.4], ['clutch', 175.3], ['last', 212.05]]) {
  g.runTo((s) => s.time >= beat(b));
  g.save(name);
}
let start = 0;
g.runTo((s) => s.state === 'results');
g.runTo((s) => s.time >= 1.9);
g.save('reveal');
g.runTo((s) => s.time >= 7);
g.save('results');
