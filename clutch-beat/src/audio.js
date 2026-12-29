// The song, the clock and the sounds.
//
// The song comes in two halves (tools/make_song.js): the backing always runs, the melody only
// passes while the player keeps hitting. Both start on the same sample; the clock of the game
// is the position of the sound that is being heard. Whenever there is no usable audio, the
// clock runs on performance.now() instead and the game is silent.
(function (root) {
  const CB = (root.CB = root.CB || {});

  const START_TIMEOUT = 3; // seconds to wait for the first sound
  const STALL_TIMEOUT = 1; // seconds without progress once playing
  const LOAD_TIMEOUT = 20; // seconds after which the game starts without its song
  const LEAD_IN = 0.06; // seconds between the click and the first sample, enough to schedule it
  const JUMP = 0.08; // seconds: a clock further off than this is set right at once
  const FOLLOW = 0.1; // per reading: how fast a smaller difference is evened out
  const MEASURE = 2.5; // seconds at the start of a run, before the first target

  const MUSIC_VOLUME = 0.8;
  const SFX_VOLUME = 0.52;
  const GRACE = 0.1; // the melody waits this long for a late hit before it falls silent
  const MARKER_WITHIN = 0.24; // seconds in which the click in front of the song must be found

  const hz = (midi) => 440 * Math.pow(2, (midi - 69) / 12);

  function createAudio({ song, mute }) {
    const Context = window.AudioContext || window.webkitAudioContext;
    const halves = {}; // name -> { buffer, start }
    let broken = mute || !Context;
    let loadedBy = null;

    let context = null;
    let nodes = null;
    let sources = [];
    let startAt = 0; // context time at which second 0 of the song is played

    let silent = true;
    let startMs = 0;
    let heardAt = null; // the last reading of the audio clock and when it moved
    let movedMs = 0;
    let drift = null; // audio clock minus performance clock, smoothed
    let last = 0;
    let delays = []; // sorted readings of the way from the browser to the ear

    // ---------- loading

    // An mp3 decoder may add silence in front; the click tells where the song begins.
    function decoded(name, buffer) {
      const data = buffer.getChannelData(0);
      const end = Math.min(data.length, Math.round(MARKER_WITHIN * buffer.sampleRate));
      let loudest = 0;
      for (let i = 1; i < end; i++) if (Math.abs(data[i]) > Math.abs(data[loudest])) loudest = i;
      halves[name] = { buffer, start: loudest / buffer.sampleRate + song.afterClick };
    }

    function decode(name) {
      const text = window.atob(window.CB_SOUND[name]);
      delete window.CB_SOUND[name];
      const bytes = new Uint8Array(text.length);
      for (let i = 0; i < bytes.length; i++) bytes[i] = text.charCodeAt(i);
      const Offline = window.OfflineAudioContext || window.webkitOfflineAudioContext;
      return new Offline(1, 1, 48000).decodeAudioData(bytes.buffer).then((buffer) => decoded(name, buffer));
    }

    function load(name) {
      const script = document.createElement('script');
      const failed = () => {
        broken = true;
      };
      script.onerror = failed;
      script.onload = () => {
        try {
          decode(name).catch(failed);
        } catch (e) {
          failed();
        }
      };
      script.src = song.files[name];
      document.head.appendChild(script);
    }

    if (!broken) Object.keys(song.files).forEach(load);

    // True as soon as a run can start with everything it is going to have.
    function ready(nowMs) {
      if (loadedBy === null) loadedBy = nowMs + LOAD_TIMEOUT * 1000;
      if (nowMs > loadedBy && Object.keys(halves).length < 2) broken = true;
      return broken || Object.keys(halves).length === Object.keys(song.files).length;
    }

    // ---------- the desk

    // A small hall: noise that dies away, different on both sides.
    function hall(seconds) {
      const length = Math.round(seconds * context.sampleRate);
      const buffer = context.createBuffer(2, length, context.sampleRate);
      for (let c = 0; c < 2; c++) {
        const data = buffer.getChannelData(c);
        let low = 0;
        for (let i = 0; i < length; i++) {
          low += (Math.random() * 2 - 1 - low) * 0.45;
          data[i] = low * Math.pow(1 - i / length, 3) * Math.min(1, i / 400);
        }
      }
      return buffer;
    }

    function gain(value, to) {
      const node = context.createGain();
      node.gain.value = value;
      if (to) node.connect(to);
      return node;
    }

    function filter(type, frequency, to) {
      const node = context.createBiquadFilter();
      node.type = type;
      node.frequency.value = frequency;
      node.connect(to);
      return node;
    }

    // melody -> gate -> master, delay and hall; backing -> dip -> master; effects -> limiter
    function buildDesk() {
      // Rounds off the rare peaks of song and effects together, instead of cutting them.
      const clip = context.createWaveShaper();
      const curve = new Float32Array(2049);
      for (let i = 0; i < curve.length; i++) {
        const x = (i / 1024 - 1) * 2;
        const over = Math.abs(x) - 0.7;
        curve[i] = over <= 0 ? x : Math.sign(x) * (0.7 + 0.28 * Math.tanh(over / 0.28));
      }
      clip.curve = curve;
      clip.connect(context.destination);
      const master = gain(0.5, clip); // the curve covers twice full scale

      const music = gain(MUSIC_VOLUME, master);
      const dip = filter('lowpass', 20000, music);
      const gate = gain(0, music);
      const echo = context.createDelay(1);
      echo.delayTime.value = song.beatPeriod * 0.75;
      const softer = filter('lowpass', 3600, echo);
      gate.connect(softer);
      echo.connect(gain(0.24, music));
      echo.connect(gain(0.34, softer)); // round again, a little weaker
      const room = context.createConvolver();
      room.buffer = hall(1.7);
      gate.connect(room);
      room.connect(gain(0.3, music));

      // many hits in a burst must not pile up over the music
      const limiter = context.createDynamicsCompressor();
      limiter.threshold.value = -10;
      limiter.ratio.value = 6;
      limiter.attack.value = 0.002;
      limiter.release.value = 0.08;
      limiter.connect(master);
      const effects = gain(SFX_VOLUME, limiter);

      const noise = context.createBuffer(1, context.sampleRate, context.sampleRate); // one second
      const data = noise.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      return { music, dip, gate, effects, noise };
    }

    // Must be called from a user gesture.
    function unlock() {
      if (mute || !Context) return;
      try {
        if (!context) {
          context = new Context();
          nodes = buildDesk();
        }
        if (context.state === 'suspended') {
          const resumed = context.resume();
          if (resumed && resumed.catch) resumed.catch(() => {});
        }
      } catch (e) {
        context = null;
        nodes = null;
      }
    }

    // ---------- the song and its clock

    // How long a sound takes from here to the ear. What the browser says about it jumps about when
    // the machine is busy, by more than a PERFECT is wide. So it is measured before the first
    // target comes, and the middle of those readings holds for the whole run.
    const latency = () => (delays.length ? delays[delays.length >> 1] : context.baseLatency || 0);

    function measure() {
      const delay = context.outputLatency;
      if (!(delay > 0)) return;
      let i = delays.length;
      while (i > 0 && delays[i - 1] > delay) i--;
      delays.splice(i, 0, delay);
    }

    // Context time of a moment in the song, never in the past.
    const at = (seconds) => Math.max(context.currentTime, startAt + seconds);

    function stopSources() {
      sources.forEach((source) => {
        try {
          source.stop();
        } catch (e) {
          // it had ended by itself
        }
        source.disconnect();
      });
      sources = [];
    }

    function startMusic(nowMs) {
      stopSources();
      startMs = nowMs;
      movedMs = nowMs;
      heardAt = null;
      drift = null;
      last = 0;
      delays = [];
      silent = broken || !context || !ready(nowMs);
      if (silent) return;
      try {
        startAt = context.currentTime + LEAD_IN;
        const { gate, dip, music } = nodes;
        gate.gain.cancelScheduledValues(0);
        gate.gain.setValueAtTime(0, context.currentTime);
        dip.frequency.cancelScheduledValues(0);
        dip.frequency.setValueAtTime(20000, context.currentTime);
        music.gain.cancelScheduledValues(0);
        music.gain.setValueAtTime(MUSIC_VOLUME, context.currentTime);
        [[halves.backing, dip], [halves.melody, gate]].forEach(([half, to]) => {
          const source = context.createBufferSource();
          source.buffer = half.buffer;
          source.connect(to);
          source.start(startAt, half.start);
          sources.push(source);
        });
      } catch (e) {
        fallBack(nowMs);
      }
    }

    // The game goes on without sound, from where the song has stopped.
    function fallBack(nowMs) {
      silent = true;
      drift = last - nowMs / 1000;
      stopSources();
    }

    // A short fade: the echo of the last notes may ring on.
    function stopMusic() {
      if (!sources.length) return;
      const now = context.currentTime;
      nodes.music.gain.setTargetAtTime(0, now, 0.06);
      sources.forEach((source) => source.stop(now + 0.4));
      sources = [];
      silent = true;
    }

    // Seconds into the song, never going backwards. The audio clock moves in steps, so it is
    // followed smoothly instead of being shown as it is.
    function time(nowMs) {
      const seconds = nowMs / 1000;
      if (!silent) {
        const heard = context.currentTime;
        if (heardAt === null) heardAt = heard;
        if (heard !== heardAt) {
          heardAt = heard;
          movedMs = nowMs;
          if (nowMs - startMs < MEASURE * 1000) measure();
          const off = heard - startAt - latency() - seconds;
          if (drift === null || Math.abs(off - drift) > JUMP) drift = off;
          else drift += (off - drift) * FOLLOW;
        }
        if ((nowMs - movedMs) / 1000 > (drift === null ? START_TIMEOUT : STALL_TIMEOUT)) fallBack(nowMs);
      }
      if (silent) {
        if (drift === null) drift = -startMs / 1000;
        last = Math.max(last, seconds + drift);
      } else if (drift !== null) {
        last = Math.max(last, seconds + drift);
      }
      return last;
    }

    // ---------- the melody belongs to the player

    // Lets the melody through from one moment of the song to another. A late hit is heard late.
    function sing(from, until) {
      if (silent) return;
      const { gain: level } = nodes.gate;
      const start = at(from);
      level.cancelScheduledValues(start);
      level.setTargetAtTime(1, start, 0.004);
      // what is played now is heard a moment later: wait that much longer for the next hit
      level.setTargetAtTime(0, Math.max(start + 0.05, at(until) + GRACE + latency()), 0.02);
    }

    // The band loses its brightness for a moment when a shot goes wrong.
    function dull() {
      if (silent) return;
      const { frequency } = nodes.dip;
      const now = context.currentTime;
      frequency.cancelScheduledValues(now);
      frequency.setTargetAtTime(480, now, 0.012);
      frequency.setTargetAtTime(20000, now + 0.16, 0.14);
    }

    // ---------- effects

    function envelope(volume, start, duration) {
      const node = context.createGain();
      node.gain.setValueAtTime(volume, start);
      node.gain.exponentialRampToValueAtTime(0.001, start + duration);
      node.connect(nodes.effects);
      return node;
    }

    // Lets go of a finished sound's nodes: the booth runs for hours.
    function release(source, ...used) {
      source.onended = () => [source, ...used].forEach((node) => node.disconnect());
    }

    function tone(type, from, to, duration, volume, delay = 0) {
      if (!context) return;
      const start = context.currentTime + delay;
      const oscillator = context.createOscillator();
      oscillator.type = type;
      oscillator.frequency.setValueAtTime(from, start);
      oscillator.frequency.exponentialRampToValueAtTime(to, start + duration);
      const shape = envelope(volume, start, duration);
      oscillator.connect(shape);
      release(oscillator, shape);
      oscillator.start(start);
      oscillator.stop(start + duration);
    }

    // A tone that swings around its pitch and settles there, like something full of air.
    function boing(midi, volume) {
      if (!context) return;
      const start = context.currentTime;
      const oscillator = context.createOscillator();
      oscillator.type = 'triangle'; // its odd overtones sound hollow, and small speakers can play them
      oscillator.frequency.setValueAtTime(hz(midi) * 0.55, start);
      [[0.045, 1.35], [0.105, 0.82], [0.165, 1.16], [0.225, 0.92], [0.29, 1.05], [0.36, 1]].forEach(([after, swing]) => {
        oscillator.frequency.exponentialRampToValueAtTime(hz(midi) * swing, start + after);
      });
      const shape = envelope(volume, start, 0.42);
      oscillator.connect(shape);
      release(oscillator, shape);
      oscillator.start(start);
      oscillator.stop(start + 0.42);
    }

    function noise(duration, volume, cutoff, type = 'highpass', delay = 0) {
      if (!context) return;
      const start = context.currentTime + delay;
      const source = context.createBufferSource();
      const colour = context.createBiquadFilter();
      source.buffer = nodes.noise;
      colour.type = type;
      colour.frequency.value = cutoff;
      const shape = envelope(volume, start, duration);
      source.connect(colour);
      colour.connect(shape);
      release(source, colour, shape);
      source.start(start);
      source.stop(start + duration);
    }

    // `midi` is the note of the melody that was hit: whatever rings, rings in tune with it.
    // A hit is mostly a click of the fingers, since the melody itself is the reward.
    const sfx = {
      hit(perfect, midi) {
        tone('sine', 200, 80, 0.06, 0.6); // body
        noise(0.02, 0.45, 3800); // edge
        tone('triangle', hz(midi + 12), hz(midi + 12), 0.07, perfect ? 0.3 : 0.18);
        if (perfect) {
          tone('sine', hz(midi + 24), hz(midi + 24), 0.2, 0.17, 0.01); // the sparkle
          tone('sine', hz(midi + 31), hz(midi + 31), 0.26, 0.07, 0.03);
        }
      },
      // like a coin
      gold(midi) {
        noise(0.02, 0.4, 3800);
        tone('triangle', hz(midi + 24), hz(midi + 24), 0.07, 0.26);
        tone('triangle', hz(midi + 31), hz(midi + 31), 0.3, 0.26, 0.06);
        tone('sine', hz(midi + 43), hz(midi + 43), 0.24, 0.07, 0.06);
      },
      // the crowd throws a ball
      toss() {
        tone('sine', 130, 420, 0.28, 0.3);
        noise(0.3, 0.3, 900, 'bandpass');
      },
      // hollow and friendly, two octaves below the note, which rings on top as in a hit
      ball(perfect, midi) {
        boing(midi - 24, 0.52);
        noise(0.025, 0.4, 1100, 'bandpass');
        tone('triangle', hz(midi + 12), hz(midi + 12), 0.07, perfect ? 0.3 : 0.18);
        if (perfect) {
          tone('sine', hz(midi + 24), hz(midi + 24), 0.2, 0.17, 0.01);
          tone('sine', hz(midi + 31), hz(midi + 31), 0.26, 0.07, 0.03);
        }
      },
      // `step` 0..20 climbs the scale of E major, the key of the last chorus, up to its leading note
      pump(step) {
        const midi = 52 + 12 * Math.floor(step / 7) + [0, 2, 4, 5, 7, 9, 11][step % 7];
        noise(0.07, 0.5, 1500, 'bandpass');
        tone('triangle', hz(midi) * 0.84, hz(midi), 0.11, 0.52);
        tone('sine', hz(midi + 12), hz(midi + 12), 0.13, 0.22, 0.02);
      },
      burst() {
        tone('sine', 190, 36, 0.75, 0.9);
        noise(0.05, 0.75, 1800);
        noise(0.7, 0.65, 700, 'lowpass');
        noise(0.9, 0.3, 5200, 'highpass', 0.03);
      },
      // it lets go of its air
      whizz() {
        for (let i = 0; i < 20; i++) noise(0.06, 1.7 * (1 - i / 22), 1900 - 55 * i, 'bandpass', i * 0.055);
        tone('sawtooth', 620, 130, 1.1, 0.14);
      },
      miss(costly) {
        tone('sine', 150, 42, 0.3, costly ? 0.9 : 0.5);
        noise(0.12, 0.35, 500, 'lowpass');
        if (costly) dull(); // a combo is gone
      },
      milestone(midi) {
        [12, 19, 24, 31, 36].forEach((up, i) => {
          tone('triangle', hz(midi + up), hz(midi + up), 0.24, 0.3, i * 0.05);
          tone('sine', hz(midi + up + 12), hz(midi + up + 12), 0.3, 0.12, i * 0.05);
        });
        noise(0.2, 0.2, 6000, 'highpass', 0.18);
      },
      // E major pentatonic, the key in which the song ends
      tick(step) {
        const midi = 64 + 12 * Math.floor(step / 5) + [0, 2, 4, 7, 9][step % 5];
        tone('triangle', hz(midi), hz(midi), 0.14, 0.44);
        tone('sine', hz(midi + 12), hz(midi + 12), 0.1, 0.2);
      },
      start() {
        tone('sine', 110, 55, 0.3, 0.5);
        noise(0.2, 0.25, 2500);
      }
    };

    return { ready, unlock, startMusic, stopMusic, time, sing, sfx };
  }

  CB.audio = { createAudio, GRACE };
})(window);
