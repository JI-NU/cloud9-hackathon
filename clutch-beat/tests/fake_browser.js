// A browser made of nothing: loads every script of index.html into a node:vm context and drives
// it with a clock of its own. Its Web Audio keeps the time and knows what would be heard.
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const scripts = [...html.matchAll(/<script src="([^"]+)"/g)]
  .map((m) => new vm.Script(fs.readFileSync(path.join(root, m[1]), 'utf8'), { filename: m[1] }));

const FRAME_MS = 1000 / 60;
const RATE = 8000;
const CLICKS = { backing: 0.105, melody: 0.1275 }; // where the decoder leaves the click of each half

// Like a browser, unknown methods throw; so do the arguments that would break drawing.
function fakeContext2D() {
  const ctx = {};
  const methods = [
    'arc', 'beginPath', 'clip', 'closePath', 'fill', 'fillRect', 'fillText', 'lineTo', 'moveTo',
    'restore', 'rotate', 'save', 'setTransform', 'stroke', 'strokeText', 'transform', 'translate'
  ];
  ctx.createRadialGradient = (...args) => {
    if (!args.every(Number.isFinite)) assert.fail(`createRadialGradient got ${args}`);
    return { addColorStop() {} };
  };
  for (const name of methods) {
    ctx[name] = (...args) => {
      for (let i = 0; i < args.length; i++) {
        if (typeof args[i] === 'number' ? !Number.isFinite(args[i]) : args[i] === undefined) assert.fail(`${name} got ${args}`);
      }
      if (name === 'arc' && !(args[2] >= 0)) assert.fail(`negative radius ${args[2]}`);
      if (name === 'fillRect') ctx.rects.push({ color: ctx.fillStyle, x: args[0], y: args[1], w: args[2], h: args[3] });
      if (name === 'fillText') {
        ctx.texts.add(String(args[0]));
        ctx.words.push({ text: String(args[0]), x: args[1], y: args[2], size: Number(/([\d.]+)px/.exec(ctx.font)[1]) });
      }
    };
  }
  ctx.measureText = (text) => ({ width: 10 * String(text).length });
  ctx.texts = new Set(); // ever drawn
  ctx.words = []; // drawn in this frame, in pixels, like the rectangles
  ctx.rects = [];
  return ctx;
}

// The value of an AudioParam over time, as the specification describes it.
class Param {
  constructor(value = 0) {
    this.first = value;
    this.events = [];
  }
  get value() { return this.first; }
  set value(v) { this.first = v; }
  add(event) {
    assert.ok(Number.isFinite(event.value) && Number.isFinite(event.at) && event.at >= 0, JSON.stringify(event));
    let i = this.events.length;
    while (i > 0 && this.events[i - 1].at > event.at) i--;
    this.events.splice(i, 0, event);
  }
  setValueAtTime(value, at) { this.add({ type: 'set', value, at }); }
  exponentialRampToValueAtTime(value, at) {
    assert.ok(value > 0, 'an exponential ramp needs a positive end');
    this.add({ type: 'ramp', value, at });
  }
  setTargetAtTime(value, at, pace) {
    assert.ok(pace > 0);
    this.add({ type: 'target', value, at, pace });
  }
  cancelScheduledValues(from) { this.events = this.events.filter((event) => event.at < from); }
  valueAt(time) {
    let value = this.first;
    let since = 0;
    let target = null;
    const drifted = (now) => (target ? target.value + (value - target.value) * Math.exp(-(now - since) / target.pace) : value);
    for (const event of this.events) {
      if (event.at > time) break;
      value = event.type === 'target' ? drifted(event.at) : event.value;
      target = event.type === 'target' ? event : null;
      since = event.at;
    }
    return drifted(time);
  }
}

// `audio`: 'ok' plays; 'none' does not exist; 'locked' never starts; 'stall' stops after 5 s.
function fakeAudio(audio, clock) {
  const heard = { contexts: [], starts: [] }; // starts: { source, name, at, offset, stopped }
  const node = (params = {}) => ({
    to: [],
    connect(other) {
      assert.ok(other && (other.connect || other.isOutput), 'connected to nothing');
      this.to.push(other);
      return other;
    },
    disconnect() { this.to = []; },
    ...Object.fromEntries(Object.entries(params).map(([name, value]) => [name, new Param(value)]))
  });
  class FakeContext {
    constructor() {
      this.sampleRate = RATE;
      this.state = 'suspended';
      this.destination = { isOutput: true };
      this.latency = 0.03;
      this.runsSince = null;
      heard.contexts.push(this);
    }
    // Nothing at first, then a value that jumps about, as measured in Chromium on a busy machine.
    get outputLatency() {
      const seconds = this.currentTime;
      return seconds < 0.1 ? 0 : Math.round(seconds * 50) % 7 === 3 ? 0.2 : this.latency;
    }
    // moves in steps, like in a real browser
    get currentTime() {
      if (this.runsSince === null) return 0;
      const seconds = Math.floor((clock() - this.runsSince) / 20) * 0.02;
      return audio === 'stall' ? Math.min(5, seconds) : seconds;
    }
    resume() {
      if (audio === 'locked') return new Promise(() => {});
      if (this.runsSince === null) this.runsSince = clock();
      this.state = 'running';
      return Promise.resolve();
    }
    createGain() { return node({ gain: 1 }); }
    createDelay() { return node({ delayTime: 0 }); }
    createConvolver() { return node(); }
    createWaveShaper() { return node(); }
    createDynamicsCompressor() { return node({ threshold: -24, ratio: 12, attack: 0.003, release: 0.25 }); }
    createOscillator() { return Object.assign(node({ frequency: 440 }), { start() {}, stop() {} }); }
    createBiquadFilter() { return node({ frequency: 350 }); }
    createBufferSource() {
      const source = node();
      source.start = (at, offset = 0) => {
        const name = source.buffer.half;
        if (name) heard.starts.push({ source, gate: source.to[0], name, at, offset, stopped: null });
      };
      source.stop = (at) => {
        const start = heard.starts.find((s) => s.source === source);
        if (start) start.stopped = at || this.currentTime;
      };
      return source;
    }
    createBuffer(channels, length, sampleRate) {
      const data = Array.from({ length: channels }, () => new Float32Array(length));
      return { sampleRate, length, getChannelData: (c) => data[c] };
    }
  }
  // decodes at once: the tests do not wait for promises
  class FakeOffline {
    decodeAudioData(bytes) {
      const half = Buffer.from(bytes).toString();
      const data = new Float32Array(RATE);
      data[Math.round(CLICKS[half] * RATE) - 1] = 0.3;
      data[Math.round(CLICKS[half] * RATE)] = -0.8;
      const buffer = { half, sampleRate: RATE, getChannelData: () => data };
      return { then(done) { done(buffer); return { catch() {} }; } };
    }
  }
  return { heard, AudioContext: audio === 'none' ? undefined : FakeContext, OfflineAudioContext: FakeOffline };
}

// `loads`: the halves of the song that arrive; by default at once.
function boot({ search = '', audio = 'ok', loads = ['backing', 'melody'], storage = {}, width = 1920, height = 1080, dpr = 1, documentElement } = {}) {
  let now = 5000;
  const frames = [];
  const listeners = {};
  const errors = [];
  const listen = (type, listener) => (listeners[type] = listeners[type] || []).push(listener);
  const ctx = fakeContext2D();
  const canvas = { style: {}, width: 0, height: 0, getContext: () => ctx, addEventListener: listen };

  const sound = fakeAudio(audio, () => now);
  const window = {
    innerWidth: width,
    innerHeight: height,
    devicePixelRatio: dpr,
    location: { search },
    localStorage: storage,
    AudioContext: sound.AudioContext,
    OfflineAudioContext: sound.OfflineAudioContext,
    atob: (text) => Buffer.from(text, 'base64').toString('latin1'),
    performance: { now: () => now },
    requestAnimationFrame: (callback) => frames.push(callback),
    addEventListener: listen,
    document: {
      documentElement,
      getElementById: (id) => (id === 'game' ? canvas : null),
      createElement: (tag) => (tag === 'script' ? {} : null),
      head: { appendChild: (script) => pending.push(script) }
    },
    console: { log() {}, warn: (...a) => errors.push(a), error: (...a) => errors.push(a) },
    URLSearchParams
  };
  window.window = window;
  const context = vm.createContext(window);
  const pending = [];
  for (const script of scripts) script.runInContext(context);

  // The scripts that hold the song. `name` arrives, or fails.
  const deliver = (name, ok = true) => {
    const script = pending.find((s) => s.src.endsWith(`/${name}.js`));
    if (!ok) return script.onerror();
    (window.CB_SOUND = window.CB_SOUND || {})[name] = Buffer.from(name).toString('base64');
    return script.onload();
  };
  if (pending.length) loads.forEach((name) => deliver(name));

  const stageH = Math.min(height, (width * 9) / 16);
  const stageLeft = (width - (stageH * 16) / 9) / 2;
  const stageTop = (height - stageH) / 2;

  const game = {
    window,
    canvas,
    errors,
    requested: pending,
    deliver,
    heard: sound.heard,
    get plays() {
      return sound.heard.starts.filter((start) => start.name === 'backing').length;
    },
    // how far the gate of the melody is open right now
    get melody() {
      const [ctxNow] = sound.heard.contexts;
      const start = sound.heard.starts.filter((s) => s.name === 'melody').pop();
      return start ? start.gate.gain.valueAt(ctxNow.currentTime) : 0;
    },
    texts: ctx.texts,
    // the words of this frame: { text, x, y, size } in stage units
    get words() {
      return ctx.words.map(({ text, x, y, size }) => ({ text, x: x / stageH, y: y / stageH, size: size / stageH }));
    },
    // the bar on top of PLAY, piece by piece: { color, from, to } in shares of its width
    get bar() {
      const { WIDTH, COLORS } = window.CB.render;
      const share = (x) => x / stageH / WIDTH;
      return ctx.rects.filter(({ color, y, h }) => y === 0 && Math.abs(h / stageH - 0.012) < 1e-9 && color !== COLORS.white)
        .map(({ color, x, w }) => ({ color, from: share(x), to: share(x + w) }));
    },
    status: window.__CB,
    get now() {
      return now;
    },
    frame(ms = FRAME_MS) {
      now += ms;
      ctx.words.length = 0;
      ctx.rects.length = 0;
      for (const callback of frames.splice(0)) callback(now);
    },
    run(seconds) {
      const until = now + seconds * 1000;
      while (until - now > 1e-6) game.frame(Math.min(FRAME_MS, until - now));
    },
    // Runs until `done()` and returns the seconds it took.
    runUntil(done, limit = 120) {
      const from = now;
      while (!done()) {
        game.frame();
        assert.ok(now - from < limit * 1000, 'condition never met');
      }
      return (now - from) / 1000;
    },
    // x, y in stage units.
    pointer(type, x, y, pointerType = 'mouse') {
      const event = {
        clientX: stageLeft + x * stageH,
        clientY: stageTop + y * stageH,
        pointerType,
        preventDefault() {}
      };
      for (const listener of listeners[type] || []) listener(event);
    },
    press(button, pointerType) {
      game.pointer('pointerdown', button.x, button.y, pointerType);
    },
    // The title, then the pictures that show how to play.
    enter() {
      game.press(window.CB.screens.START);
      assert.strictEqual(window.__CB.state, 'how');
      game.run(0.6);
      game.press(window.CB.screens.START);
    },
    pressNote(note) {
      const { render } = window.CB;
      game.pointer('pointerdown', render.fieldX(note.x), render.fieldY(note.y));
    }
  };
  return game;
}

module.exports = { boot, Param, FRAME_MS, CLICKS };
