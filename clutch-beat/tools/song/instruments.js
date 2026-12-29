// The band: every sound of the song as a function that adds itself to a bus.
'use strict';

const { SR, TAU, hz, rng, blep, Svf, adsr } = require('./dsp.js');

const cents = (c) => Math.pow(2, c / 1200);
const samples = (seconds) => Math.max(1, Math.round(seconds * SR));

// ---------- drums: made once, then stamped wherever they are played

function make(seconds, fn) {
  const out = new Float32Array(samples(seconds));
  const fade = samples(0.012);
  for (let i = 0; i < out.length; i++) out[i] = fn(i / SR, i) * Math.min(1, (out.length - i) / fade);
  return out;
}

function kick({ top = 150, low = 47, tail = 0.17, drive = 2.1, click = 0.3 } = {}) {
  const noise = rng(3);
  const high = new Svf();
  high.set(2600, 0.7);
  let phase = 0;
  return make(0.42, (t) => {
    phase += (low + top * Math.exp(-t / 0.021) + 620 * Math.exp(-t / 0.0032)) / SR;
    const body = Math.sin(TAU * phase) * Math.exp(-t / tail) * (1 - Math.exp(-t / 0.0006));
    return Math.tanh(drive * body) * 0.92 + high.run(noise() * 2 - 1, 2) * Math.exp(-t / 0.0035) * click;
  });
}

// A clap and a snare in one: three quick bursts, a body and a noisy tail.
function snare({ body = 0.5, tail = 0.12, tone = 1750, seed = 5, pitch = 1 } = {}) {
  const noise = rng(seed);
  const band = new Svf();
  const high = new Svf();
  band.set(tone, 0.75);
  high.set(5200, 0.7);
  let a = 0;
  let b = 0;
  return make(tail * 5 + 0.05, (t) => {
    const x = noise() * 2 - 1;
    let burst = 0;
    for (const start of [0, 0.011, 0.021]) if (t >= start) burst = Math.max(burst, Math.exp(-(t - start) / 0.006));
    const wash = t < 0.021 ? 0 : Math.exp(-(t - 0.021) / tail);
    a += ((185 + 90 * Math.exp(-t / 0.012)) * pitch) / SR;
    b += ((331 + 120 * Math.exp(-t / 0.01)) * pitch) / SR;
    const drum = (Math.sin(TAU * a) * 0.7 + Math.sin(TAU * b) * 0.4) * Math.exp(-t / 0.055);
    return Math.tanh((band.run(x, 1) * 2.4 + high.run(x, 2) * 0.55) * (burst * 0.8 + wash * 0.75) + drum * body);
  });
}

// Six out-of-tune square waves and some noise, high-passed: the metal of a drum machine.
function hat({ decay = 0.028, seed = 9, cut = 7600, metal = 0.5 } = {}) {
  const noise = rng(seed);
  const high = new Svf();
  const twice = new Svf();
  high.set(cut, 0.8);
  twice.set(cut * 0.9, 0.7);
  const f = [205.3, 304.4, 369.6, 522.7, 540, 800].map((x) => (x * 2.1) / SR);
  return make(decay * 6 + 0.01, (t, i) => {
    let m = 0;
    for (const x of f) m += (i * x) % 1 < 0.5 ? 1 : -1;
    const x = (m / 6) * metal + (noise() * 2 - 1) * (1 - metal);
    return twice.run(high.run(x, 2), 2) * Math.exp(-t / decay) * Math.min(1, t / 0.0008);
  });
}

function shaker(seed = 21) {
  const noise = rng(seed);
  const band = new Svf();
  band.set(7200, 0.9);
  return make(0.09, (t) => band.run(noise() * 2 - 1, 1) * Math.min(1, t / 0.018) * Math.exp(-Math.max(0, t - 0.018) / 0.022));
}

function crash(seed, { decay = 0.75, cut = 3400 } = {}) {
  const noise = rng(seed);
  const high = new Svf();
  high.set(cut, 0.7);
  const f = [1.0, 1.342, 1.523, 1.791, 2.132, 2.631, 3.187].map((x) => (x * 411.7 * (1 + seed * 0.003)) / SR);
  return make(decay * 4.2, (t, i) => {
    let m = 0;
    for (const x of f) m += Math.sin(TAU * i * x + 2.2 * Math.sin(TAU * i * x * 1.41));
    return high.run((m / 7) * 0.9 + (noise() * 2 - 1) * 0.55, 2) * (0.6 * Math.exp(-t / decay) + 0.4 * Math.exp(-t / 0.08));
  });
}

function tom(midi) {
  let phase = 0;
  const f = hz(midi);
  return make(0.36, (t) => {
    phase += (f * (1 + 0.9 * Math.exp(-t / 0.03))) / SR;
    return Math.tanh(1.8 * Math.sin(TAU * phase) * Math.exp(-t / 0.11)) * 0.8;
  });
}

function impact() {
  const noise = rng(33);
  const low = new Svf();
  let phase = 0;
  return make(2.6, (t) => {
    if (Math.round(t * SR) % 32 === 0) low.set(180 + 5200 * Math.exp(-t / 0.09), 0.7);
    phase += (33 + 42 * Math.exp(-t / 0.16)) / SR;
    const boom = Math.tanh(2.2 * Math.sin(TAU * phase) * Math.exp(-t / 0.75));
    return boom * 0.8 + low.run(noise() * 2 - 1, 0) * Math.exp(-t / 0.42) * 0.7;
  });
}

const reversed = (drum) => Float32Array.from(drum).reverse();

function stamp(bus, drum, at, gain, pan = 0, other = drum) {
  const start = Math.round(at * SR);
  const l = gain * Math.min(1, 1 - pan);
  const r = gain * Math.min(1, 1 + pan);
  for (let i = Math.max(0, -start); i < drum.length && start + i < bus.length; i++) {
    bus.l[start + i] += drum[i] * l;
    bus.r[start + i] += other[i] * r;
  }
}

// ---------- synthesisers. `at` and `hold` in seconds.

const SPREAD = [[-23, -1], [-13, 0.9], [-5, -0.7], [0, 0], [6, 0.7], [14, -0.9], [22, 1]];

// Seven detuned sawtooths per note, spread over both sides: chords and pads.
function supersaw(bus, at, hold, midi, gain, o = {}) {
  const { a = 0.004, d = 0.3, s = 0.8, r = 0.12, cut = 6000, env = 0, envTime = 0.15, q = 0.75, width = 1, cutAt = null, seed = 0 } = o;
  const random = rng(Math.round(at * 1000) * 31 + midi + seed);
  const f = hz(midi);
  const voices = SPREAD.map(([detune, pan]) => {
    const p = pan * width;
    return { dt: (f * cents(detune * (o.detune || 1))) / SR, t: random(), l: Math.sqrt(0.5 - p / 2), r: Math.sqrt(0.5 + p / 2) };
  });
  const left = new Svf();
  const right = new Svf();
  const start = Math.round(at * SR);
  const n = Math.min(bus.length - start, samples(hold + r));
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    if (i % 32 === 0) {
      const cutoff = (cutAt ? cutAt(at + t) : cut) + env * Math.exp(-t / envTime);
      left.set(cutoff, q);
      right.set(cutoff, q);
    }
    let l = 0;
    let rr = 0;
    for (const v of voices) {
      v.t += v.dt;
      if (v.t >= 1) v.t -= 1;
      const x = 2 * v.t - 1 - blep(v.t, v.dt);
      l += x * v.l;
      rr += x * v.r;
    }
    const g = adsr(t, hold, a, d, s, r) * gain * 0.3;
    bus.l[start + i] += left.run(l, 0) * g;
    bus.r[start + i] += right.run(rr, 0) * g;
  }
}

// Bass: a clean sine underneath, a driven saw and square on top.
function bass(sub, mid, at, hold, midi, gain, o = {}) {
  const { cut = 420, env = 1500, envTime = 0.07, drive = 2.4, q = 1.3, r = 0.03, subGain = 1, midGain = 1 } = o;
  const f = hz(midi);
  const low = new Svf();
  const high = new Svf();
  high.set(72, 0.7);
  const start = Math.round(at * SR);
  const n = Math.min(sub.length - start, samples(hold + r));
  let p = 0;
  let a = 0;
  let b = 0.33;
  const da = (f * cents(-7)) / SR;
  const db = (f * cents(7)) / SR;
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    if (i % 32 === 0) low.set(cut + env * Math.exp(-t / envTime), q);
    p += f / SR;
    a = (a + da) % 1;
    b = (b + db) % 1;
    const saw = 2 * a - 1 - blep(a, da);
    const square = 2 * b - 1 - blep(b, db) - (2 * ((b + 0.5) % 1) - 1 - blep((b + 0.5) % 1, db));
    const g = adsr(t, hold, 0.004, 0.2, 0.85, r) * gain;
    const s = Math.sin(TAU * p) * g * subGain;
    const m = high.run(Math.tanh(low.run(saw * 0.7 + square * 0.45, 0) * drive), 2) * g * 0.42 * midGain;
    sub.l[start + i] += s;
    sub.r[start + i] += s;
    mid.l[start + i] += m;
    mid.r[start + i] += m;
  }
}

// A short plucked saw with a closing filter: arpeggios.
function pluck(bus, at, midi, gain, pan, o = {}) {
  const { cut = 500, env = 5200, envTime = 0.05, decay = 0.13, q = 1.4 } = o;
  const f = hz(midi);
  const low = new Svf();
  const start = Math.round(at * SR);
  const n = Math.min(bus.length - start, samples(decay * 6));
  const l = gain * Math.sqrt(0.5 - pan / 2) * 1.4;
  const r = gain * Math.sqrt(0.5 + pan / 2) * 1.4;
  const da = (f * cents(5)) / SR;
  const db = (f * cents(-6)) / SR;
  let a = 0.1;
  let b = 0.6;
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    if (i % 32 === 0) low.set(cut + env * Math.exp(-t / envTime), q);
    a = (a + da) % 1;
    b = (b + db) % 1;
    const x = 2 * a - 1 - blep(a, da) + (2 * b - 1 - blep(b, db));
    const y = low.run(x * 0.5, 0) * Math.exp(-t / decay) * Math.min(1, t / 0.0015);
    bus.l[start + i] += y * l;
    bus.r[start + i] += y * r;
  }
}

// Two-operator FM: glassy bells for the quiet part.
function bell(bus, at, midi, gain, pan, decay = 0.7) {
  const f = hz(midi);
  const start = Math.round(at * SR);
  const n = Math.min(bus.length - start, samples(decay * 5));
  const l = gain * Math.sqrt(0.5 - pan / 2) * 1.4;
  const r = gain * Math.sqrt(0.5 + pan / 2) * 1.4;
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    const w = TAU * f * t;
    const x = Math.sin(w + 1.9 * Math.exp(-t / 0.16) * Math.sin(w * 3.5) + 0.7 * Math.exp(-t / 0.5) * Math.sin(w * 1.002));
    const y = x * Math.exp(-t / decay) * Math.min(1, t / 0.002);
    bus.l[start + i] += y * l;
    bus.r[start + i] += y * r;
  }
}

// Noise and a rising saw that pull towards a big moment.
function riser(bus, at, seconds, gain, { from = 300, to = 9000, midi = 50, climb = 24, saw = 0.5 } = {}) {
  const start = Math.round(at * SR);
  const n = Math.min(bus.length - start, samples(seconds));
  const sides = [rng(71), rng(72)];
  const band = [new Svf(), new Svf()];
  const shade = new Svf();
  let p = 0;
  for (let i = 0; i < n; i++) {
    const u = i / n;
    if (i % 32 === 0) {
      const cutoff = from * Math.pow(to / from, u);
      band[0].set(cutoff, 1.6);
      band[1].set(cutoff * 1.06, 1.6);
      shade.set(cutoff * 0.8 + 400, 0.8);
    }
    const g = gain * Math.pow(u, 1.7) * Math.min(1, (n - i) / 300);
    const dt = hz(midi + climb * u * u) / SR;
    p = (p + dt) % 1;
    const tone = shade.run(2 * p - 1 - blep(p, dt), 0) * saw;
    bus.l[start + i] += (band[0].run(sides[0]() * 2 - 1, 1) + tone) * g;
    bus.r[start + i] += (band[1].run(sides[1]() * 2 - 1, 1) + tone) * g;
  }
}

// The voice the player plays. Mono. `from`: slide in from this pitch.
function lead(out, at, hold, midi, gain, o = {}) {
  const { from = null, glide = 0.05, vibrato = 0, bright = 1, a = 0.002, s = 0.7, r = 0.045, soft = false, octave = 0.3 } = o;
  const noise = rng(midi * 7 + Math.round(at * 100));
  const low = new Svf();
  const bite = new Svf();
  bite.set(4200, 0.7);
  const start = Math.round(at * SR);
  const n = Math.min(out.length - start, samples(hold + r));
  const p = [0, 0.37, 0.61, 0.13];
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    const slide = from === null ? 0 : (from - midi) * Math.exp(-t / glide);
    const wave = vibrato * Math.sin(TAU * 5.6 * t) * Math.min(1, Math.max(0, (t - 0.22) / 0.35));
    const f = hz(midi + slide + wave) / SR;
    const dt = [f * cents(-6), f * cents(6), f / 2, f * 2];
    for (let k = 0; k < 4; k++) p[k] = (p[k] + dt[k]) % 1;
    const saw = (k) => 2 * p[k] - 1 - blep(p[k], dt[k]);
    const half = 2 * ((p[2] + 0.5) % 1) - 1 - blep((p[2] + 0.5) % 1, dt[2]);
    if (i % 32 === 0) low.set(soft ? 1500 + 2300 * bright : (1700 + 5200 * Math.exp(-t / 0.13)) * bright + 900, soft ? 0.8 : 1.15);
    const x = saw(0) + saw(1) + (saw(2) - half) * 0.35 + saw(3) * octave;
    const edge = bite.run(noise() * 2 - 1, 2) * Math.exp(-t / 0.004) * (soft ? 0 : 0.35);
    out[start + i] += (Math.tanh(low.run(x * 0.42, 0) * 1.35) + edge) * adsr(t, hold, a, 0.22, s, r) * gain;
  }
}

module.exports = {
  kick, snare, hat, shaker, crash, tom, impact, reversed, stamp, supersaw, bass, pluck, bell, riser, lead
};
