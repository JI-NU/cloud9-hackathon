// Song data for Clutch Beat. The song itself is written in tools/song/score.js and built by
// tools/make_song.js; tests/song.test.js checks that this file agrees with it.
// Plain script (works on file://) and CommonJS (for `node --test`).
(function (root) {
  var SONG = {
    title: 'One More Round',
    artist: 'JP RECORDS',
    // The two halves of the song. The backing always plays, the melody only while the player hits.
    files: { backing: 'assets/audio/backing.js', melody: 'assets/audio/melody.js' },
    afterClick: 0.15,        // seconds from the click in front of each half to the first sample
    duration: 92,            // seconds
    resultsAt: 90,           // seconds: the last chord has died away, the play is over
    bpm: 150,
    beatPeriod: 0.4,         // seconds per beat
    firstBeat: 1.6,          // time (s) of beat 0 (a bar downbeat). Downbeats are beats 0,4,8,...
    // Sections in beats [from, to). The rules of each are in src/logic/chart.js.
    sections: [
      { id: 'ready',  from: 0,   to: 12,  label: 'READY' },
      { id: 'warmup', from: 12,  to: 52,  label: 'WARM-UP' },
      { id: 'build',  from: 52,  to: 68,  label: 'BUILD' },
      { id: 'rush',   from: 68,  to: 116, label: 'RUSH' },
      { id: 'ball',   from: 116, to: 164, label: 'KEEP IT UP' },
      { id: 'clutch', from: 164, to: 212, label: 'CLUTCH' },
      { id: 'last',   from: 212, to: 220, label: 'LAST SHOT' }
    ],
    // What the crowd's screen says, time in seconds.
    captions: [
      { t0: 0.4,  t1: 5.2,  text: 'CLICK WHEN THE RINGS MEET' },
      { t0: 5.4,  t1: 9.2,  text: 'YOUR SHOTS PLAY THE MELODY' },
      { t0: 9.6,  t1: 13.6, text: 'MISS ONE AND IT FALLS SILENT' },
      { t0: 25.6, t1: 28.6, text: 'HERE IT COMES' },
      { t0: 49.6, t1: 54.0, text: 'THE CROWD WANTS TO PLAY TOO' },
      { t0: 68.8, t1: 72.4, text: 'EVERYTHING COUNTS DOUBLE NOW' },
      { t0: 84,   t1: 86.6, text: 'THE LAST NOTE IS YOURS' }
    ],
    // Per half-beat (index i -> beat i/2): 1 where an off-beat gets a target of its own.
    halfBeatStrength: [
      0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,
      0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,
      0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,
      0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,0,0,0,0,0,0,0,1,0,0,0,0,
      0,0,0,1,0,0,0,0,0,0,0,0,0,0,0,1,0,0,0,1,0,0,0,0,0,0,0,1,0,0,0,0,0,0,0,1,0,0,0,0,
      0,0,0,0,0,0,0,0,0,0,0,1,0,0,0,0,0,0,0,1,0,0,0,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,
      0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,
      0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,
      0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,
      0,0,0,0,0,0,0,0,0,0,0,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,
      0,0,0,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0
    ],
    // Per half-beat: the note of the melody that begins there (MIDI), 0 where none does.
    pitches: [
      0,0,0,0,0,0,0,0,78,0,0,76,78,0,81,0,83,0,0,79,81,0,76,0,69,0,74,76,78,0,76,74,76,0,0,73,69,0,0,0,
      71,0,74,76,78,0,81,78,74,0,0,76,71,0,0,0,69,0,74,76,78,0,76,74,76,0,0,78,76,0,73,0,74,0,74,73,71,0,74,76,
      79,0,78,76,74,0,0,0,76,0,79,78,76,0,71,0,73,0,76,0,81,0,83,85,76,76,79,79,83,83,79,79,78,78,81,81,85,85,81,81,
      79,79,83,83,86,86,83,83,81,81,85,85,88,88,81,85,74,0,74,0,74,0,76,78,81,0,81,78,76,0,73,76,78,0,78,76,73,0,69,73,
      74,0,74,73,71,0,74,78,79,0,79,0,79,0,81,83,85,0,85,83,81,0,78,81,81,0,81,78,74,0,76,78,81,0,78,76,74,0,69,74,
      74,0,74,0,74,0,76,78,81,0,81,78,76,0,78,81,85,0,85,82,78,0,82,85,86,0,85,83,78,0,83,0,83,0,0,0,0,0,81,0,
      78,0,0,0,0,0,74,0,76,0,0,0,79,0,78,0,74,0,0,0,0,0,0,0,83,0,0,0,86,0,0,0,85,0,0,0,0,0,81,0,
      83,0,0,81,79,0,74,0,81,0,0,78,74,0,69,0,79,0,0,78,76,0,71,0,81,0,0,78,73,0,76,78,85,0,83,0,81,0,76,0,
      87,0,0,0,90,0,87,83,76,0,76,0,76,0,78,80,83,0,83,80,78,0,75,78,80,0,80,78,75,0,71,75,73,0,76,0,80,0,85,0,
      81,0,81,0,81,0,83,85,87,0,87,85,83,0,80,83,83,0,83,80,76,0,78,80,80,0,83,0,88,0,83,0,76,0,76,0,76,0,78,80,
      83,0,83,80,78,0,80,83,87,0,87,84,80,0,84,87,85,0,88,0,87,0,90,0,88,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0
    ]
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = SONG;
  else root.CB_SONG = SONG;
})(typeof window !== 'undefined' ? window : globalThis);
