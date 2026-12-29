#!/usr/bin/env node
// Builds the song from its score. Needs Node and ffmpeg: node tools/make_song.js [file for a finished mix]
//
// The song is stored in two halves, because the game plays them apart: the backing always
// runs, the melody is only heard while the player hits. Each half is an mp3 inside a script,
// since a page opened from disk may not fetch files. An mp3 decoder may put silence in front
// of the sound (how much differs from browser to browser), so a single click precedes the
// song; src/audio.js looks for it and starts exactly LEAD - CLICK seconds later.
'use strict';

const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const { Worker, isMainThread, parentPort, workerData } = require('worker_threads');

const D = require('./song/dsp.js');
const LEAD = 0.25; // seconds in front of the song
const CLICK = 0.1; // where in there the click sits
const BACKING = 0.5; // levels, set so that the choruses are as loud as a mastered song
const MELODY = 0.275;
const HALVES = { backing: '160k', melody: '80k' };

const root = path.join(__dirname, '..');
const mp3 = (channels, rate) => execFileSync('ffmpeg', ['-v', 'error', '-f', 'wav', '-i', '-', '-c:a', 'libmp3lame', '-b:a', rate, '-map_metadata', '-1', '-f', 'mp3', '-'], { input: D.wav(channels), maxBuffer: 1 << 26 });

function withClick(channel) {
  const out = new Float32Array(channel.length + LEAD * D.SR);
  out.set(channel, LEAD * D.SR);
  for (let i = -12; i <= 12; i++) out[CLICK * D.SR + i] = 0.9 * Math.exp(-(i * i) / 8);
  return out;
}

const level = (channels, from, to) => {
  let sum = 0;
  channels.forEach((c) => { for (let i = Math.round(from * D.SR); i < to * D.SR; i++) sum += c[i] * c[i]; });
  return 10 * Math.log10(sum / channels.length / ((to - from) * D.SR));
};
const peak = (channels) => channels.reduce((m, c) => c.reduce((a, x) => Math.max(a, Math.abs(x)), m), 0);

if (!isMainThread) {
  const made = require('./song/arrange.js')[workerData]();
  parentPort.postMessage(workerData === 'backing' ? [made.out.l, made.out.r] : [made]);
} else {
  const render = (half) => new Promise((done, failed) => new Worker(__filename, { workerData: half }).on('message', done).on('error', failed));
  Promise.all(Object.keys(HALVES).map(render)).then(([[l, r], [m]]) => {
    const { T } = require('./song/arrange.js');
    const backing = new D.Bus(l.length);
    backing.l.set(l.map((x) => x * BACKING));
    backing.r.set(r.map((x) => x * BACKING));
    const held = D.limit(backing, 0.8);
    const melody = m.map((x) => x * MELODY);
    const halves = { backing: [backing.l, backing.r], melody: [melody] };
    const both = [backing.l, backing.r].map((c) => c.map((x, i) => x + melody[i]));
    fs.mkdirSync(path.join(root, 'assets/audio'), { recursive: true });
    for (const [name, rate] of Object.entries(HALVES)) {
      const data = mp3(halves[name].map(withClick), rate).toString('base64');
      fs.writeFileSync(path.join(root, `assets/audio/${name}.js`), `// Made by tools/make_song.js: an mp3 as text.\n(window.CB_SOUND = window.CB_SOUND || {}).${name} = '${data}';\n`);
      console.log(`${name}: peak ${peak(halves[name]).toFixed(2)}, ${(data.length / 1e6).toFixed(2)} MB`);
    }
    for (const [name, from, to] of [['warm-up', 12, 52], ['rush', 68, 116], ['track', 116, 164], ['clutch', 164, 212]]) {
      console.log(`${name}: backing ${level(halves.backing, T(from), T(to)).toFixed(1)} dB, melody ${level(halves.melody, T(from), T(to)).toFixed(1)} dB, together ${level(both, T(from), T(to)).toFixed(1)} dB`);
    }
    console.log(`limiter: ${(20 * Math.log10(held)).toFixed(1)} dB at most; peak of both together ${peak(both).toFixed(2)}`);
    if (process.argv[2]) {
      const mix = new D.Bus(l.length);
      mix.l.set(both[0]);
      mix.r.set(both[1]);
      D.limit(mix, 0.93);
      fs.writeFileSync(process.argv[2], mp3([mix.l, mix.r], '256k'));
    }
  }).catch((error) => {
    console.error(error);
    process.exit(1);
  });
}
