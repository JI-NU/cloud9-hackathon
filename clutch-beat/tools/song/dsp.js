// Small synthesiser toolbox for tools/make_song.js: oscillators, filters, reverb, limiter, WAV.
// Everything is plain arithmetic on Float32Arrays, seeded, so the song always renders the same.
'use strict';

const SR = 48000;
const TAU = Math.PI * 2;
const hz = (midi) => 440 * Math.pow(2, (midi - 69) / 12);

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

class Bus {
  constructor(length) {
    this.l = new Float32Array(length);
    this.r = new Float32Array(length);
    this.length = length;
  }

  // Adds another bus, optionally shaped by a gain curve (one value per sample).
  add(other, gain = 1, curve = null) {
    const n = Math.min(this.length, other.length);
    for (let i = 0; i < n; i++) {
      const g = curve ? gain * curve[i] : gain;
      this.l[i] += other.l[i] * g;
      this.r[i] += other.r[i] * g;
    }
    return this;
  }
}

// Correction that takes the edge off a sawtooth's jump (polyBLEP): far less aliasing.
function blep(t, dt) {
  if (t < dt) {
    const x = t / dt;
    return x + x - x * x - 1;
  }
  if (t > 1 - dt) {
    const x = (t - 1) / dt;
    return x * x + x + x + 1;
  }
  return 0;
}

// State variable filter (Simper). mode: 0 low, 1 band, 2 high.
class Svf {
  constructor() {
    this.a = 0;
    this.b = 0;
    this.set(1000, 0.7);
  }

  set(cutoff, q) {
    const g = Math.tan((Math.PI * Math.min(cutoff, SR * 0.45)) / SR);
    this.k = 1 / q;
    this.a1 = 1 / (1 + g * (g + this.k));
    this.a2 = g * this.a1;
    this.a3 = g * this.a2;
  }

  run(x, mode) {
    const v3 = x - this.b;
    const v1 = this.a1 * this.a + this.a2 * v3;
    const v2 = this.b + this.a2 * this.a + this.a3 * v3;
    this.a = 2 * v1 - this.a;
    this.b = 2 * v2 - this.b;
    if (mode === 0) return v2;
    if (mode === 1) return v1;
    return x - this.k * v1 - v2;
  }
}

// Attack, decay to sustain, release after `hold` seconds. All in seconds.
function adsr(t, hold, a, d, s, r) {
  const body = t < a ? t / a : s + (1 - s) * Math.exp(-(t - a) / d);
  if (t <= hold) return body;
  const end = hold < a ? hold / a : s + (1 - s) * Math.exp(-(hold - a) / d);
  const x = 1 - (t - hold) / r;
  return x > 0 ? end * x * x : 0;
}

// A whole bus through a filter whose cutoff follows a function of time.
function sweep(bus, mode, q, cutoffAt) {
  const left = new Svf();
  const right = new Svf();
  for (let i = 0; i < bus.length; i++) {
    if (i % 32 === 0) {
      const cutoff = cutoffAt(i / SR);
      left.set(cutoff, q);
      right.set(cutoff, q);
    }
    bus.l[i] = left.run(bus.l[i], mode);
    bus.r[i] = right.run(bus.r[i], mode);
  }
  return bus;
}

// Ping-pong delay: returns the wet signal only.
function pingPong(bus, seconds, feedback, tone) {
  const out = new Bus(bus.length);
  const n = Math.round(seconds * SR);
  const a = new Float32Array(n);
  const b = new Float32Array(n);
  const fa = new Svf();
  const fb = new Svf();
  fa.set(tone, 0.6);
  fb.set(tone, 0.6);
  for (let i = 0, p = 0; i < bus.length; i++, p = p + 1 === n ? 0 : p + 1) {
    const x = (bus.l[i] + bus.r[i]) * 0.5;
    const da = a[p];
    const db = b[p];
    a[p] = x + fa.run(db, 0) * feedback;
    b[p] = fb.run(da, 0) * feedback;
    out.l[i] = da;
    out.r[i] = db;
  }
  return out;
}

// Feedback delay network with eight lines: a smooth hall. Returns the wet signal only.
function reverb(bus, seconds, damp, preDelay = 0.02, lowCut = 220) {
  const lengths = [1433, 1601, 1867, 2053, 2251, 2399, 2617, 2797];
  const lines = lengths.map((n) => new Float32Array(n));
  const gains = lengths.map((n) => Math.pow(10, (-3 * n) / SR / seconds));
  const at = new Int32Array(8);
  const low = new Float64Array(8);
  const v = new Float64Array(8);
  const pre = new Float32Array(Math.max(1, Math.round(preDelay * SR)));
  const cut = new Svf();
  cut.set(lowCut, 0.7);
  // two short all-pass filters per side thicken the first echoes
  const taps = [[225, 341], [241, 367]].map((side) => side.map((n) => ({ buffer: new Float32Array(n), p: 0 })));
  const diffuse = (x, stages) => {
    for (const s of stages) {
      const d = s.buffer[s.p];
      const y = d - 0.6 * x;
      s.buffer[s.p] = x + 0.6 * y;
      s.p = s.p + 1 === s.buffer.length ? 0 : s.p + 1;
      x = y;
    }
    return x;
  };
  const out = new Bus(bus.length);
  for (let i = 0, p = 0; i < bus.length; i++, p = p + 1 === pre.length ? 0 : p + 1) {
    const x = cut.run(pre[p], 2);
    pre[p] = (bus.l[i] + bus.r[i]) * 0.5;
    const xl = diffuse(x, taps[0]);
    const xr = diffuse(x, taps[1]);
    let sum = 0;
    for (let k = 0; k < 8; k++) {
      v[k] = lines[k][at[k]] * gains[k];
      low[k] += (v[k] - low[k]) * damp;
      v[k] = low[k];
      sum += v[k];
    }
    sum *= 0.25;
    for (let k = 0; k < 8; k++) {
      lines[k][at[k]] = v[k] - sum + (k % 2 ? xr : xl);
      at[k] = at[k] + 1 === lengths[k] ? 0 : at[k] + 1;
    }
    out.l[i] = (v[0] + v[2] - v[4] - v[6]) * 0.5;
    out.r[i] = (v[1] + v[3] - v[5] - v[7]) * 0.5;
  }
  return out;
}

// Look-ahead limiter: no sample leaves above `ceiling`.
function limit(bus, ceiling, release = 0.12) {
  const ahead = Math.round(0.004 * SR);
  const n = bus.length;
  const need = new Float32Array(n + ahead).fill(1);
  for (let i = 0; i < n; i++) {
    const peak = Math.max(Math.abs(bus.l[i]), Math.abs(bus.r[i]));
    if (peak > ceiling) need[i] = ceiling / peak;
  }
  // the smallest gain needed within the next `ahead` samples (monotonic queue)
  const queue = new Int32Array(n + ahead);
  let head = 0;
  let tail = 0;
  let gain = 1;
  let worst = 1;
  const back = 1 - Math.exp(-1 / (release * SR));
  const smooth = new Float32Array(ahead).fill(1);
  let total = ahead;
  for (let i = 0; i < n + ahead; i++) {
    while (tail > head && need[queue[tail - 1]] >= need[i]) tail--;
    queue[tail++] = i;
    while (queue[head] <= i - ahead) head++;
    const target = need[queue[head]];
    gain = target < gain ? target : gain + (target - gain) * back;
    const slot = i % ahead;
    total += gain - smooth[slot];
    smooth[slot] = gain;
    const j = i - ahead + 1;
    if (j >= 0 && j < n) {
      const g = Math.min(total / ahead, 1);
      worst = Math.min(worst, g);
      bus.l[j] = Math.max(-ceiling, Math.min(ceiling, bus.l[j] * g));
      bus.r[j] = Math.max(-ceiling, Math.min(ceiling, bus.r[j] * g));
    }
  }
  return worst;
}

function wav(channels) {
  const n = channels[0].length;
  const width = channels.length;
  const out = Buffer.alloc(44 + n * width * 2);
  out.write('RIFF', 0);
  out.writeUInt32LE(36 + n * width * 2, 4);
  out.write('WAVEfmt ', 8);
  out.writeUInt32LE(16, 16);
  out.writeUInt16LE(1, 20);
  out.writeUInt16LE(width, 22);
  out.writeUInt32LE(SR, 24);
  out.writeUInt32LE(SR * width * 2, 28);
  out.writeUInt16LE(width * 2, 32);
  out.writeUInt16LE(16, 34);
  out.write('data', 36);
  out.writeUInt32LE(n * width * 2, 40);
  for (let i = 0, p = 44; i < n; i++) {
    for (let c = 0; c < width; c++, p += 2) {
      out.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(channels[c][i] * 32767))), p);
    }
  }
  return out;
}

module.exports = { SR, TAU, hz, rng, Bus, blep, Svf, adsr, sweep, pingPong, reverb, limit, wav };
