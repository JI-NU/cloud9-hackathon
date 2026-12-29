// "One More Round": the song as data. 150 BPM, D major, the last chorus a whole tone higher.
// The song and the chart are one piece: every target sits on a note of the melody.
'use strict';

const BEAT = 0.4; // seconds
const FIRST = 1.6; // time of beat 0; four beats of pick-up before it
const DURATION = 92;
const BARS = 55; // 220 beats

const NAMES = { C: 0, 'C#': 1, D: 2, 'D#': 3, E: 4, F: 5, 'F#': 6, G: 7, 'G#': 8, A: 9, 'A#': 10, B: 11 };
const midi = (name) => {
  const [, note, octave] = /^([A-G]#?)(\d)$/.exec(name);
  return NAMES[note] + 12 * (Number(octave) + 1);
};
const notes = (text) => text.split(' ').map(midi);

// bass: the lowest note; pad: the voicing of the chord, closest hands, top note near D5.
const CHORDS = {
  G: { bass: 'G1', pad: 'G3 D4 G4 B4 D5' },
  A: { bass: 'A1', pad: 'A3 E4 A4 C#5 E5' },
  'F#m': { bass: 'F#1', pad: 'F#3 C#4 A4 C#5 F#5' },
  Bm: { bass: 'B1', pad: 'B3 D4 F#4 D5 F#5' },
  D: { bass: 'D2', pad: 'A3 D4 F#4 A4 D5' },
  'D/F#': { bass: 'F#1', pad: 'A3 D4 F#4 A4 D5' },
  Em: { bass: 'E1', pad: 'G3 B3 E4 B4 E5' },
  'A/C#': { bass: 'C#2', pad: 'A3 E4 A4 C#5 E5' },
  'F#7': { bass: 'A#1', pad: 'A#3 C#4 F#4 A#4 E5' },
  B: { bass: 'B1', pad: 'B3 D#4 F#4 B4 D#5' },
  E: { bass: 'E2', pad: 'B3 E4 G#4 B4 E5' }
};

// One chord per bar; `+2`: a whole tone higher; `x|y`: changes in the middle of the bar.
const HARMONY = [
  'Bm', 'Bm', 'G|A', // READY
  'D', 'A/C#', 'Bm', 'G', 'D', 'A/C#', 'Bm', 'G', 'Em', 'A', // WARM-UP
  'Em', 'F#m', 'G', 'A', // BUILD
  'G', 'A', 'F#m', 'Bm', 'G', 'A', 'D', 'D/F#', 'G', 'A', 'F#7', 'Bm', // RUSH
  'G', 'D/F#', 'Em', 'Bm', 'G', 'A', 'G', 'D/F#', 'Em', 'F#m', 'A', 'B', // TRACK
  'G+2', 'A+2', 'F#m+2', 'Bm+2', 'G+2', 'A+2', 'D+2', 'D/F#+2', 'G+2', 'A+2', 'F#7+2', 'G+2|A+2', // CLUTCH
  'E', 'E' // LAST SHOT
];

function chord(name) {
  const [base, up] = name.split('+');
  const shift = up ? Number(up) : 0;
  const { bass, pad } = CHORDS[base];
  return { name, bass: midi(bass) + shift, pad: notes(pad).map((n) => n + shift) };
}

const chordAt = (beat) => {
  const bar = Math.min(BARS - 1, Math.max(0, Math.floor(beat / 4)));
  const halves = HARMONY[bar].split('|');
  return chord(halves.length > 1 && beat - bar * 4 >= 2 ? halves[1] : halves[0]);
};

// The melody, bar by bar. Eight steps of half a beat: a note, `-` holds it, `.` is a rest,
// `X/Y` puts two notes into one step.
const MELODY = {
  1: 'F#5 - - E5 F#5 - A5 -',
  2: 'B5 - - G5 A5 - E5 -',

  3: 'A4 . D5 E5 F#5 - E5 D5',
  4: 'E5 - - C#5 A4 - - .',
  5: 'B4 . D5 E5 F#5 - A5 F#5',
  6: 'D5 - - E5 B4 - - .',
  7: 'A4 . D5 E5 F#5 - E5 D5',
  8: 'E5 - - F#5 E5 - C#5 .',
  9: 'D5 . D5 C#5 B4 - D5 E5',
  10: 'G5 - F#5 E5 D5 - - .',
  11: 'E5 - G5 F#5 E5 - B4 .',
  12: 'C#5 - E5 - A5 - B5 C#6',

  13: 'E5 E5 G5 G5 B5 B5 G5 G5',
  14: 'F#5 F#5 A5 A5 C#6 C#6 A5 A5',
  15: 'G5 G5 B5 B5 D6 D6 B5 B5',
  16: 'A5 A5 C#6 C#6 E6 E6 A5/B5 C#6/E6',

  17: 'D5 . D5 . D5 . E5 F#5',
  18: 'A5 - A5 F#5 E5 - C#5 E5',
  19: 'F#5 - F#5 E5 C#5 - A4 C#5',
  20: 'D5 - D5 C#5 B4 - D5 F#5',
  21: 'G5 . G5 . G5 . A5 B5',
  22: 'C#6 - C#6 B5 A5 - F#5 A5',
  23: 'A5 - A5 F#5 D5 - E5 F#5',
  24: 'A5 - F#5 E5 D5 - A4 D5',
  25: 'D5 . D5 . D5 . E5 F#5',
  26: 'A5 - A5 F#5 E5 - F#5 A5',
  27: 'C#6 - C#6 A#5 F#5 - A#5 C#6',
  28: 'D6 - C#6 B5 F#5 - B5 .',

  29: 'B5 - - - - - A5 -',
  30: 'F#5 - - - - - D5 -',
  31: 'E5 - - - G5 - F#5 -',
  32: 'D5 - - - - - - -',
  33: 'B5 - - - D6 - - -',
  34: 'C#6 - - - - - A5 -',
  35: 'B5 - - A5 G5 - D5 -',
  36: 'A5 - - F#5 D5 - A4 -',
  37: 'G5 - - F#5 E5 - B4 -',
  38: 'A5 - - F#5 C#5 - E5 F#5',
  39: 'C#6 - B5 - A5 - E5 -',
  40: 'D#6 - - - F#6 - D#6 B5',

  41: 'E5 . E5 . E5 . F#5 G#5',
  42: 'B5 - B5 G#5 F#5 - D#5 F#5',
  43: 'G#5 - G#5 F#5 D#5 - B4 D#5',
  44: 'C#5 . E5 . G#5 . C#6 .',
  45: 'A5 . A5 . A5 . B5 C#6',
  46: 'D#6 - D#6 C#6 B5 - G#5 B5',
  47: 'B5 - B5 G#5 E5 - F#5 G#5',
  48: 'G#5 . B5 . E6 . B5 .',
  49: 'E5 . E5 . E5 . F#5 G#5',
  50: 'B5 - B5 G#5 F#5 - G#5 B5',
  51: 'D#6 - D#6 C6 G#5 - C6 D#6',
  52: 'C#6 . E6 . D#6 . F#6 .',

  53: 'E6 - - - - - - -',
  54: '- - - - . . . .'
};

// -> [{ beat, length, midi }], in beats
function melody() {
  const out = [];
  for (let bar = 0; bar < BARS; bar++) {
    if (!MELODY[bar]) continue;
    MELODY[bar].split(' ').forEach((step, i) => {
      const beat = bar * 4 + i / 2;
      if (step === '.') return;
      if (step === '-') {
        const last = out[out.length - 1];
        last.length = beat + 0.5 - last.beat;
        return;
      }
      const parts = step.split('/');
      parts.forEach((name, k) => out.push({ beat: beat + k / 4, length: 0.5 / parts.length, midi: midi(name) }));
    });
  }
  return out;
}

// A second voice: the closest note of the chord at least a minor third below.
function below(note, beat) {
  const tones = chordAt(beat).pad.map((n) => n % 12);
  for (let n = note - 3; n > note - 13; n--) if (tones.includes(n % 12)) return n;
  return note - 12;
}

// The off-beat notes that get a target of their own (all others belong to the shot before).
const OFF_BEATS = [73.5, 77.5, 81.5, 87.5, 89.5, 93.5, 97.5, 105.5, 109.5, 111.5, 169.5, 185.5, 201.5];

module.exports = { BEAT, FIRST, DURATION, BARS, HARMONY, OFF_BEATS, chord, chordAt, melody, below, midi };
