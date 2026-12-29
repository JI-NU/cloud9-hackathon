// The song, its data and the chart are one piece: they must agree with each other.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const song = require('../assets/song.js');
const score = require('../tools/song/score.js');
const play = require('../src/logic/play.js');
const built = require('../src/logic/chart.js').buildChart(song);

const melody = score.melody();

// The mp3 that is stored in a script.
function sound(name) {
  const window = {};
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, '..', song.files[name]), 'utf8'), { window });
  return Buffer.from(window.CB_SOUND[name], 'base64');
}

test('the data agree with the score', () => {
  assert.deepStrictEqual([song.beatPeriod, song.firstBeat, song.duration, 60 / song.bpm], [score.BEAT, score.FIRST, score.DURATION, score.BEAT]);
  const [last] = song.sections.slice(-1);
  assert.strictEqual(last.to, score.BARS * 4);
  song.sections.forEach((section, i) => assert.strictEqual(section.from, i ? song.sections[i - 1].to : 0));
  const ended = song.firstBeat + last.to * song.beatPeriod;
  assert.ok(ended <= song.resultsAt && song.resultsAt <= ended + 0.5, 'the results wait for the last bar, and not much longer');
  assert.ok(song.resultsAt < song.duration);
  assert.strictEqual(song.pitches.length, score.BARS * 8);
  assert.strictEqual(song.halfBeatStrength.length, score.BARS * 8);
  const pitches = Array(score.BARS * 8).fill(0);
  for (const note of melody) if (Number.isInteger(note.beat * 2)) pitches[note.beat * 2] = note.midi;
  assert.deepStrictEqual(song.pitches, pitches);
  const offBeats = song.halfBeatStrength.flatMap((strength, i) => (strength ? [i / 2] : []));
  assert.deepStrictEqual(offBeats, score.OFF_BEATS);
});

test('every target sits on a note of the melody', () => {
  const starts = new Set(melody.map((note) => note.beat));
  for (const note of built.notes.concat(built.golds)) assert.ok(starts.has(note.beat), `beat ${note.beat}`);
  const used = built.golds.filter((note) => note.beat % 1).map((note) => note.beat);
  // around the giant ball and up to the first numbers after its burst there is no gold at all (tests/chart.test.js)
  const quiet = score.OFF_BEATS.filter((beat) => beat > 156 && beat < 172);
  assert.deepStrictEqual(quiet, [169.5]);
  assert.deepStrictEqual(used, score.OFF_BEATS.filter((beat) => !quiet.includes(beat)), 'and every other chosen off-beat gets a gold one');
});

test('the shots of a run play the whole melody, nobody owns a note twice', () => {
  const phrases = play.phrases(song, built);
  assert.strictEqual(phrases.length, built.notes.length);
  phrases.forEach((phrase, i) => {
    assert.strictEqual(phrase.target, built.notes[i]);
    assert.strictEqual(phrase.index, i);
    assert.ok(phrase.to > phrase.from);
    const next = phrases[i + 1];
    // from beat 156 to the burst it belongs to the clicks on the big ball: the shot before it helps them to begin
    if (next && next.target.kind === 'pop') assert.deepStrictEqual([phrase.to, next.from], [158, 164].map((beat) => song.firstBeat + beat * song.beatPeriod));
    else assert.strictEqual(phrase.to, next ? next.from : song.duration);
  });
  const first = song.firstBeat + melody[0].beat * song.beatPeriod;
  assert.ok(Math.abs(phrases[0].from - first) < 1e-9, 'not one note before the first shot');
});

test('where the melody opens a phrase with one note three times, the first gold is the second of them', () => {
  const hooks = [68, 84, 100, 164, 180, 196];
  for (const start of hooks) {
    const [a, b, c] = [0, 1, 2].map((i) => song.pitches[(start + i) * 2]);
    assert.ok(a > 0 && a === b && b === c);
    const gold = built.golds.find(({ beat }) => beat === start + 1);
    if (start === 164) assert.strictEqual(gold, undefined, 'the big ball has just burst: the next target alone');
    else assert.strictEqual(gold.level, 1);
  }
});

test('the second chorus is the first one, a whole tone higher', () => {
  const bars = (from) => melody.filter((n) => n.beat >= from && n.beat < from + 12).map((n) => [n.beat - from, n.midi]);
  assert.deepStrictEqual(bars(164), bars(68).map(([beat, midi]) => [beat, midi + 2]));
});

test('the captions are short, in order and never overlap', () => {
  song.captions.forEach(({ t0, t1, text }, i) => {
    assert.ok(t1 - t0 >= 2.5 && t1 <= song.resultsAt, text);
    assert.ok(i === 0 || t0 >= song.captions[i - 1].t1);
    assert.match(text, /^[A-Z' ]{8,32}$/);
  });
});

test('both halves of the song are complete mp3 files of the same length', () => {
  // constant bit rate: bytes tell the length
  const seconds = Object.entries({ backing: 160, melody: 80 }).map(([name, kbps]) => {
    const data = sound(name);
    const start = data.subarray(0, 3).toString() === 'ID3' ? 10 + ((data[6] << 21) | (data[7] << 14) | (data[8] << 7) | data[9]) : 0;
    assert.strictEqual(data.readUInt16BE(start) & 0xffe0, 0xffe0, 'an mp3 frame');
    return ((data.length - start) * 8) / (kbps * 1000);
  });
  for (const length of seconds) assert.ok(length > song.duration + 0.2 && length < song.duration + 0.5, `${length} s`);
  assert.ok(Math.abs(seconds[0] - seconds[1]) < 0.05);
});
