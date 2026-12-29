// The arrangement: who plays what, when. Returns the two halves of the song:
// `backing` always plays; `melody` is what the player's shots let through.
'use strict';

const D = require('./dsp.js');
const I = require('./instruments.js');
const S = require('./score.js');

const { SR, Bus } = D;
const T = (beat) => S.FIRST + beat * S.BEAT;
const bars = (from, to) => Array.from({ length: to - from }, (_, i) => from + i);
const LENGTH = Math.round(S.DURATION * SR);

// Bars of the parts (a bar has four beats).
const READY = 0, WARM = 3, BUILD = 13, RUSH = 17, TRACK = 29, TRACK2 = 35, CLUTCH = 41, LAST = 53;
const HOOKS = [17, 21, 25, 41, 45, 49]; // the melody opens with three equal stabs
const BURSTS = [44, 48, 52]; // four stabs, nothing else

function backing() {
  const drums = new Bus(LENGTH);
  const metal = new Bus(LENGTH);
  const sub = new Bus(LENGTH);
  const mid = new Bus(LENGTH);
  const chords = new Bus(LENGTH);
  const pads = new Bus(LENGTH);
  const arps = new Bus(LENGTH);
  const bells = new Bus(LENGTH);
  const hall = new Bus(LENGTH); // only heard through the reverb
  const fx = new Bus(LENGTH);
  const kicks = [];

  const kit = {
    kick: I.kick({ low: 51, tail: 0.15 }),
    soft: I.kick({ top: 70, tail: 0.2, drive: 1.3, click: 0.08 }),
    snare: I.snare(),
    clap: I.snare({ body: 0.15, tail: 0.085, tone: 1350, seed: 6 }),
    ghost: I.snare({ body: 0.3, tail: 0.04, tone: 2300, seed: 7 }),
    hat: I.hat({ cut: 6000 }),
    hat2: I.hat({ decay: 0.022, seed: 10, cut: 6900 }),
    open: I.hat({ decay: 0.1, seed: 11, cut: 5600 }),
    shaker: I.shaker(),
    crashL: I.crash(1),
    crashR: I.crash(2),
    impact: I.impact(),
    toms: [50, 45, 41, 38].map(I.tom)
  };
  const whoosh = [I.reversed(I.crash(3, { decay: 0.5 })), I.reversed(I.crash(4, { decay: 0.5 }))];

  const kick = (beat, gain = 0.92, duck = 1) => {
    I.stamp(drums, kit.kick, T(beat), gain);
    kicks.push([T(beat), duck]);
  };
  const snare = (beat, gain = 0.5, room = 0.16) => {
    I.stamp(drums, kit.snare, T(beat), gain);
    I.stamp(drums, kit.clap, T(beat), gain * 0.55, 0.15);
    I.stamp(hall, kit.snare, T(beat), gain * room * 3);
  };
  const crash = (beat, gain = 0.2) => I.stamp(metal, kit.crashL, T(beat), gain, 0, kit.crashR);
  const suck = (beat, gain = 0.16) => I.stamp(fx, whoosh[0], T(beat) - whoosh[0].length / SR, gain, 0, whoosh[1]);
  const roll = (from, to, step, g0, g1) => {
    const n = Math.round((to - from) / step);
    for (let i = 0; i < n; i++) {
      const u = i / Math.max(1, n - 1);
      const gain = g0 + (g1 - g0) * u;
      I.stamp(drums, kit.ghost, T(from + i * step), gain * (i % 2 ? 0.8 : 1), i % 2 ? 0.12 : -0.12);
      I.stamp(drums, kit.snare, T(from + i * step), gain * 0.45 * u);
      I.stamp(hall, kit.ghost, T(from + i * step), gain * 0.3);
    }
  };
  const fill = (beat) => [0, 0.5, 0.75, 1, 1.5].forEach((b, i) => {
    I.stamp(drums, kit.toms[Math.min(3, i)], T(beat + b), 0.42, [-0.4, -0.15, 0.1, 0.3, 0.4][i]);
    I.stamp(hall, kit.toms[Math.min(3, i)], T(beat + b), 0.1);
  });
  const stab = (beat, hold, gain, up = false, cut = 10500) => {
    const { pad } = S.chordAt(beat);
    pad.concat(up ? [pad[4] + 12, pad[2] + 12] : []).forEach((n, k) => {
      I.supersaw(chords, T(beat), hold, n, k > 4 ? gain * 0.4 : gain, { cut, env: 3500, envTime: 0.08, a: 0.002, s: 0.85, r: 0.07 });
      I.supersaw(hall, T(beat), hold, n, gain * 0.32, { cut: 5200, a: 0.002, r: 0.07 });
    });
  };
  const bassNote = (beat, length, gain, o) => {
    const low = S.chordAt(beat).bass;
    I.bass(sub, mid, T(beat), length * S.BEAT, low, gain, o);
  };
  // Sixteenth notes running up and down the chord.
  const arp = (bar, gain, o = {}) => {
    const { shape = [0, 1, 2, 3, 4, 3, 2, 1, 2, 3, 4, 5, 4, 3, 2, 3], up = 12, step = 0.25, bright = () => 1, to = 4 } = o;
    for (let i = 0; i * step < to; i++) {
      const beat = bar * 4 + i * step;
      const { pad } = S.chordAt(beat);
      const k = shape[i % shape.length];
      const n = (k < 5 ? pad[k] : pad[k - 5] + 24) + up;
      const b = bright(beat);
      I.pluck(arps, T(beat), n, gain * (i % 4 === 0 ? 1 : 0.72), i % 2 ? 0.55 : -0.55, { cut: 350 + 500 * b, env: 5200 * b, decay: 0.11 });
    }
  };
  const pad = (bar, gain, cutAt, o = {}) => {
    const halves = S.HARMONY[bar].split('|').length;
    for (let h = 0; h < halves; h++) {
      const beat = bar * 4 + (h * 4) / halves;
      S.chordAt(beat).pad.forEach((n) => I.supersaw(pads, T(beat), (4 / halves) * S.BEAT, n, gain, { a: 0.03, d: 0.6, s: 0.9, r: 0.3, cutAt, q: 0.8, seed: 5, ...o }));
    }
  };

  // ---------- READY: a heartbeat, a chord that opens, and the first two shots
  I.riser(fx, 0, S.FIRST, 0.1, { from: 500, to: 5000, midi: 47, climb: 12, saw: 0.3 });
  suck(0, 0.14);
  crash(0, 0.1);
  bars(READY, WARM).forEach((bar) => {
    const b = bar * 4;
    pad(bar, 0.2, (t) => 420 + 1900 * Math.pow(Math.max(0, (t - T(0)) / (T(12) - T(0))), 1.6));
    [0, 0.5].forEach((x) => I.stamp(drums, kit.soft, T(b + x), x ? 0.5 : 0.75));
    if (bar) [0, 0.5].forEach((x) => I.stamp(drums, kit.soft, T(b + 2 + x), x ? 0.35 : 0.5));
    I.bass(sub, mid, T(b), 3.9 * S.BEAT, S.chordAt(b).bass, 0.32, { midGain: 0.15, r: 0.1 });
    arp(bar, 0.07 + bar * 0.02, { bright: (beat) => 0.15 + (beat / 12) * 0.7 });
    for (let i = 0; i < 8; i++) if (bar) I.stamp(metal, kit.shaker, T(b + i / 2), 0.05 + 0.03 * (i % 2), 0.25);
  });
  I.riser(fx, T(8), 4 * S.BEAT, 0.14, { from: 400, to: 8000, midi: 57, climb: 12 });
  roll(11, 12, 0.25, 0.2, 0.45);
  suck(12);

  // ---------- WARM-UP: a steady beat; half way through it gets busier
  bars(WARM, BUILD).forEach((bar) => {
    const b = bar * 4;
    const i = bar - WARM;
    const busy = i >= 4;
    if (i % 4 === 0) crash(b, i ? 0.12 : 0.2);
    kick(b, 0.85, 0.75);
    kick(b + 2, 0.8, 0.75);
    if (i % 2) kick(b + 2.5, 0.6, 0.4);
    if (busy) kick(b + 1.5, 0.55, 0.4);
    snare(b + 1, 0.4);
    if (!(bar === BUILD - 1)) snare(b + 3, 0.42);
    for (let k = 0; k < 8; k++) I.stamp(metal, kit.hat, T(b + k / 2), k % 2 ? 0.24 : 0.14, 0.2);
    if (busy) for (let k = 0; k < 16; k++) I.stamp(metal, kit.shaker, T(b + k / 4), k % 4 === 2 ? 0.12 : 0.055, -0.3);
    if (i % 2) I.stamp(metal, kit.open, T(b + 3.5), 0.16, 0.2);
    for (let k = 0; k < 8; k++) bassNote(b + k / 2, 0.36, k % 2 ? 0.3 : 0.36, { cut: busy ? 520 : 380, env: busy ? 1700 : 1000 });
    pad(bar, 0.13, () => (busy ? 2300 : 1500));
    if (busy) [0.5, 1.5, 2.5, 3.5].forEach((x) => stab(b + x, 0.09, 0.09, false, 3000));
    arp(bar, busy ? 0.1 : 0.06, { bright: () => (busy ? 0.7 : 0.4) });
  });
  roll(51, 52, 0.25, 0.25, 0.5);
  suck(52, 0.18);

  // ---------- BUILD: up, up, and then nothing at all for one beat
  const climb = (t) => 700 * Math.pow(12, Math.min(1, Math.max(0, (t - T(52)) / (T(67) - T(52)))));
  crash(52, 0.15);
  bars(BUILD, RUSH).forEach((bar) => {
    const b = bar * 4;
    const i = bar - BUILD;
    const last = i === 3;
    for (let k = 0; k < (last ? 3 : 4); k++) kick(b + k, 0.8 - i * 0.1, 0.6);
    pad(bar, 0.15 + i * 0.012, climb, last ? { r: 0.02 } : {});
    if (i < 2) for (let k = 0; k < 8; k++) bassNote(b + k / 2, 0.36, 0.33, { cut: 420 + i * 200, env: 1600 });
    else if (!last) bassNote(b, 3.9, 0.22, { midGain: 0.7, cut: 500 });
    arp(bar, 0.09 + i * 0.02, { bright: () => 0.6 + i * 0.25, to: last ? 3 : 4 });
    for (let k = 0; k < (last ? 6 : 8); k++) I.stamp(metal, k % 2 ? kit.open : kit.hat, T(b + k / 2), 0.13, 0.2);
  });
  roll(52, 56, 1, 0.3, 0.34);
  roll(56, 60, 0.5, 0.3, 0.38);
  roll(60, 66, 0.25, 0.28, 0.5);
  roll(66, 67, 0.125, 0.4, 0.55);
  I.riser(fx, T(52), 15 * S.BEAT, 0.2, { from: 250, to: 10000, midi: 50, climb: 24, saw: 0.45 });
  suck(68, 0.24);

  // ---------- the two choruses
  const chorus = (from, big) => {
    bars(from, from + 12).forEach((bar) => {
      const b = bar * 4;
      const i = bar - from;
      const hook = HOOKS.includes(bar);
      if (big && BURSTS.includes(bar)) {
        for (let k = 0; k < 4; k++) {
          kick(b + k, 1, 0.2);
          snare(b + k, 0.5, 0.3);
          crash(b + k, 0.16);
          stab(b + k, 0.15, 0.24, true);
          bassNote(b + k, 0.5, 0.52, { cut: 900, env: 2600 });
        }
        I.riser(fx, T(b), 4 * S.BEAT, 0.12, { from: 600, to: 9000, midi: 52, climb: 12 });
        suck(b + 4, 0.2);
        return;
      }
      if (i % 4 === 0) {
        crash(b, 0.24);
        if (i === 0) I.stamp(fx, kit.impact, T(b), 0.6);
      }
      const stops = !big && (i === 7 || i === 11); // the band leaves the last beat to the player
      for (let k = 0; k < (stops ? 3 : 4); k++) {
        kick(b + k);
        if (k % 2) snare(b + k, big ? 0.52 : 0.48);
        I.stamp(metal, kit.open, T(b + k + 0.5), big ? 0.24 : 0.2, 0.12);
        for (let q = 0; q < 4; q++) I.stamp(metal, kit.hat2, T(b + k + q / 4), q % 2 ? 0.1 : 0.15, -0.25);
        if (big) {
          I.stamp(metal, kit.shaker, T(b + k + 0.25), 0.1, 0.4);
          I.stamp(metal, kit.shaker, T(b + k + 0.75), 0.13, 0.4);
          I.stamp(drums, kit.ghost, T(b + k + 0.75), 0.09, 0.2);
        }
        bassNote(b + k + 0.5, 0.22, 0.5, { cut: 700, env: 2400 });
        bassNote(b + k + 0.75, 0.2, 0.42, { cut: 600, env: 2000 });
        if (!hook || k === 3) bassNote(b + k, 0.18, 0.2, { cut: 420, env: 1200, midGain: 0.8 });
      }
      if (hook) {
        [0, 1, 2].forEach((x) => stab(b + x, 0.2, big ? 0.22 : 0.2, big));
        [3, 3.5].forEach((x) => stab(b + x, 0.13, big ? 0.19 : 0.17, big));
      } else {
        const halves = S.HARMONY[bar].split('|').length;
        for (let h = 0; h < halves; h++) {
          const at = b + (h * 4) / halves;
          stab(at, ((stops ? 3 : 4) / halves) * S.BEAT - 0.03, big ? 0.17 : 0.155, big, 9500);
        }
      }
      arp(bar, big ? 0.13 : 0.11, { bright: () => (big ? 1.15 : 1), to: stops ? 3 : 4 });
      if (i === 3 && !big) fill(b + 2.5);
      if (stops) roll(b + 2, b + 3, 0.25, 0.25, 0.4);
      if (big && i % 4 === 2) roll(b + 3, b + 4, 0.25, 0.25, 0.45);
      if (i % 4 === 3 || (big && i % 4 === 2)) suck(b + 4, 0.18);
    });
  };
  chorus(RUSH, false);

  // ---------- TRACK: the band steps back, the melody sings
  crash(116, 0.22);
  I.stamp(fx, kit.impact, T(116), 0.35);
  bars(TRACK, CLUTCH).forEach((bar) => {
    const b = bar * 4;
    const i = bar - TRACK;
    const second = bar >= TRACK2;
    const end = bar === CLUTCH - 1;
    pad(bar, second ? 0.17 : 0.16, (t) => (second ? 1700 + 3600 * Math.pow((t - T(140)) / (T(164) - T(140)), 2) : 1500), { a: i ? 0.12 : 0.4, r: end ? 0.05 : 0.5 });
    bassNote(b, end ? 2.9 : 3.8, second ? 0.36 : 0.42, { midGain: second ? 1.1 : 0.9, cut: 330, env: 300, r: 0.12 });
    const { pad: tones } = S.chordAt(b);
    [0, 2, 4, 3, 1, 4, 2, 3].forEach((k, n) => {
      if (end && n > 5) return;
      I.bell(bells, T(b + n / 2), tones[k] + 12, n % 4 === 0 ? 0.13 : 0.09, n % 2 ? 0.5 : -0.5, 0.55);
    });
    if (i >= 2) {
      I.stamp(drums, kit.soft, T(b), 0.8);
      kicks.push([T(b), 0.35]);
      if (!end) snare(b + 2, second ? 0.36 : 0.24, 0.5);
    }
    if (i >= 4) for (let k = 0; k < (end ? 6 : 8); k++) I.stamp(metal, kit.shaker, T(b + k / 2), k % 2 ? 0.13 : 0.07, 0.3);
    if (second && !end) {
      I.stamp(drums, kit.soft, T(b + 1.5), 0.55);
      I.stamp(drums, kit.soft, T(b + 2.5), 0.5);
      for (let k = 0; k < 8; k++) I.stamp(metal, kit.hat, T(b + k / 2), k % 2 ? 0.17 : 0.1, -0.2);
      arp(bar, 0.05 + (i - 6) * 0.012, { bright: () => 0.35 + (i - 6) * 0.12 });
    }
  });
  suck(140, 0.14);
  crash(140, 0.12);
  roll(156, 160, 0.5, 0.2, 0.34);
  roll(160, 163, 0.25, 0.3, 0.55);
  for (let k = 0; k < 7; k++) kick(156 + k, 0.6, 0.5);
  I.riser(fx, T(148), 15 * S.BEAT, 0.2, { from: 250, to: 10000, midi: 47, climb: 26, saw: 0.45 });
  suck(164, 0.26);

  chorus(CLUTCH, true);

  // ---------- LAST SHOT: one blow. The chord itself belongs to the player.
  I.stamp(fx, kit.impact, T(212), 0.85);
  I.stamp(drums, kit.kick, T(212), 0.9);
  crash(212, 0.24);
  I.stamp(hall, kit.snare, T(212), 0.5);
  I.bass(sub, mid, T(212), 2.2, S.chordAt(212).bass - 12, 0.5, { midGain: 0.25, r: 1.6 });

  // ---------- mix
  const pump = new Float32Array(LENGTH).fill(1); // everything but the drums makes way for the kick
  kicks.sort((a, b) => a[0] - b[0]).forEach(([at, depth]) => {
    const start = Math.round((at - 0.004) * SR);
    for (let i = 0; i < 0.36 * SR && start + i < LENGTH; i++) {
      const t = i / SR;
      const g = t < 0.004 ? 1 - (depth * 0.9 * t) / 0.004 : 1 - depth * 0.9 * Math.exp(-Math.pow((t - 0.004) / 0.15, 1.7));
      if (start + i >= 0) pump[start + i] = Math.min(pump[start + i], g);
    }
  });
  const half = Float32Array.from(pump, (g) => 0.45 + 0.55 * g);

  const out = new Bus(LENGTH);
  const arpEcho = D.pingPong(arps, 0.75 * S.BEAT, 0.45, 3800);
  const bellEcho = D.pingPong(bells, 0.75 * S.BEAT, 0.5, 4200);
  hall.add(arps, 0.25).add(bells, 0.6).add(pads, 0.22).add(fx, 0.25).add(metal, 0.12);
  const room = D.reverb(hall, 2.1, 0.42, 0.018, 260);
  out.add(drums, 0.72).add(metal, 1.9).add(fx, 0.7);
  out.add(sub, 0.4, pump).add(mid, 1.25, pump).add(chords, 1.75, pump).add(pads, 1.05, half);
  out.add(arps, 0.95, half).add(arpEcho, 0.34, half).add(bells, 0.8, half).add(bellEcho, 0.34, half).add(room, 0.55, half);
  // tone: nothing below what a booth speaker can play, a little more warmth and air
  D.sweep(out, 2, 0.8, () => 43);
  const warmth = D.sweep(new Bus(LENGTH).add(out), 1, 0.9, () => 145);
  const air = D.sweep(new Bus(LENGTH).add(out), 2, 0.7, () => 8200);
  out.add(warmth, 0.4).add(air, 0.45);
  D.sweep(out, 0, 0.6, () => 15000);
  return { out, parts: { drums, metal, sub, mid, chords, pads, arps, bells, fx, room } };
}

function melody() {
  const out = new Float32Array(LENGTH);
  const wide = new Bus(LENGTH);
  const list = S.melody();
  list.forEach((n, i) => {
    const bar = Math.floor(n.beat / 4);
    const at = T(n.beat);
    const length = n.length * S.BEAT;
    const sings = bar >= TRACK && bar < CLUTCH;
    if (bar >= LAST) {
      // the last note: the whole chord and a hall that goes up
      [0, -5, -8, -12, -24].forEach((x, k) => I.lead(out, at, 2.6, n.midi + x, [0.5, 0.34, 0.3, 0.3, 0.26][k], { vibrato: 0.12, r: 1.4, s: 0.8, bright: 1.1 }));
      S.chordAt(n.beat).pad.forEach((p) => I.supersaw(wide, at, 2.4, p, 0.34, { cut: 6500, r: 1.5, width: 0.2 }));
      return;
    }
    if (sings) {
      const before = list[i - 1];
      const slide = bar === TRACK && n.beat % 4 === 0 ? null : before.midi;
      I.lead(out, at, length, n.midi, 0.62, { from: slide, glide: 0.035, vibrato: 0.22, soft: true, a: 0.012, s: 0.9, r: 0.07, bright: bar >= TRACK2 ? 1.25 : 0.95, octave: 0.2 });
      I.lead(out, at, length, n.midi - 12, 0.16, { from: slide === null ? null : slide - 12, soft: true, a: 0.02, s: 0.9, r: 0.07 });
      return;
    }
    const chorus = (bar >= RUSH && bar < TRACK) || bar >= CLUTCH;
    const build = bar >= BUILD && bar < RUSH;
    const strong = BURSTS.includes(bar) || (HOOKS.includes(bar) && n.beat % 4 < 3);
    const hold = build ? length * 0.62 : Math.max(0.09, length * (strong ? 0.8 : 0.93));
    const bright = chorus ? 1.15 : build ? 0.7 + (n.beat - 52) * 0.035 : 0.72;
    const vibrato = length > 0.35 ? 0.1 : 0;
    I.lead(out, at, hold, n.midi, bar >= CLUTCH ? 0.7 : chorus ? 0.6 : 0.6, { bright, vibrato });
    if (chorus) I.lead(out, at, hold, S.below(n.midi, n.beat), (strong ? 0.36 : 0.3) * (bar >= CLUTCH ? 1.15 : 1), { bright: bright * 0.9 });
    if (strong) {
      I.lead(out, at, hold, n.midi - 12, 0.3, { bright });
      if (bar >= CLUTCH) I.lead(out, at, hold, n.midi + 12, 0.12, { bright, octave: 0 });
    }
    if (build) I.lead(out, at, hold, n.midi - 12, 0.26, { bright });
  });
  for (let i = 0; i < LENGTH; i++) out[i] += (wide.l[i] + wide.r[i]) * 0.5;
  return out;
}

module.exports = { backing, melody, T, LENGTH };
