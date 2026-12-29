// All sound is synthesised here with WebAudio: no audio files.
// Every voice is a few short-lived nodes that disconnect themselves when they end.
(function (root) {
  var HTA = root.HTA = root.HTA || {};
  var ctx = null, master = null, noiseBuf = null, muted = false, level = 1;

  function unlock() {
    if (muted) return;
    try {
      if (!ctx) {
        var AC = root.AudioContext || root.webkitAudioContext; if (!AC) return;
        ctx = new AC();
        var comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 5;
        master = ctx.createGain(); master.gain.value = 0.8;
        master.connect(comp); comp.connect(softEdge(ctx)).connect(ctx.destination);
        noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
        var ch = noiseBuf.getChannelData(0), s = 12345;
        for (var i = 0; i < ch.length; i++) { s = (s * 1103515245 + 12345) & 0x7fffffff; ch[i] = s / 0x3fffffff - 1; }
      }
      if (ctx.state === 'suspended') ctx.resume();
    } catch (e) { ctx = null; }
  }
  // Many sounds at once bend instead of crackle.
  function softEdge(c) {
    var shaper = c.createWaveShaper(), curve = new Float32Array(1025), i, x, a;
    for (i = 0; i < 1025; i++) { x = i / 512 - 1; a = Math.abs(x); curve[i] = a < 0.7 ? x : (x < 0 ? -1 : 1) * (0.7 + 0.25 * Math.tanh((a - 0.7) / 0.25)); }
    shaper.curve = curve; return shaper;
  }
  function ready() { return !!ctx && !muted && ctx.state === 'running'; }
  function out(pan) {
    if (!ctx.createStereoPanner) return master;
    var p = ctx.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, pan || 0)); p.connect(master); return p;
  }
  function release(src, nodes) { src.onended = function () { for (var i = 0; i < nodes.length; i++) { try { nodes[i].disconnect(); } catch (e) { /* gone */ } } }; }

  // One oscillator note with an attack / decay envelope and an optional pitch glide.
  function tone(type, f0, f1, dur, vol, when, pan) {
    if (!ready()) return;
    var t = ctx.currentTime + (when || 0), o = ctx.createOscillator(), g = ctx.createGain(), dst = out(pan);
    o.type = type; o.frequency.setValueAtTime(f0, t);
    if (f1 && f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol * level, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(dst); o.start(t); o.stop(t + dur + 0.02);
    release(o, dst === master ? [o, g] : [o, g, dst]);
  }
  // Filtered noise burst.
  function noise(ftype, freq, q, dur, vol, when, pan, f1) {
    if (!ready()) return;
    var t = ctx.currentTime + (when || 0), n = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(), dst = out(pan);
    n.buffer = noiseBuf; n.loop = true;
    f.type = ftype; f.frequency.setValueAtTime(freq, t); f.Q.value = q;
    if (f1) f.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(vol * level, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    n.connect(f); f.connect(g); g.connect(dst); n.start(t, (t * 0.37) % 0.9); n.stop(t + dur + 0.02);
    release(n, dst === master ? [n, f, g] : [n, f, g, dst]);
  }
  function panOf(x) { return x == null ? 0 : (x / 1600) * 1.4 - 0.7; }

  var S = {
    unlock: unlock,
    setMuted: function (m) { muted = !!m; },
    // Footstep behind cover: a soft thud plus a little grit. `alt` alternates the foot.
    step: function (x, alt) { noise('lowpass', alt ? 210 : 170, 1.2, 0.11, 0.5, 0, panOf(x)); noise('bandpass', 2400, 0.8, 0.03, 0.05, 0.005, panOf(x)); },
    shot: function (x) { noise('highpass', 900, 0.5, 0.09, 0.42, 0, panOf(x), 300); tone('square', 190, 60, 0.09, 0.22, 0, panOf(x)); },
    // Paper folding: a bright snap and a falling flutter.
    hit: function (x, head) { noise('bandpass', head ? 5200 : 3200, 2.5, 0.06, 0.5, 0, panOf(x)); noise('bandpass', 1800, 1.5, 0.22, 0.2, 0.04, panOf(x), 500); tone('triangle', head ? 880 : 587, head ? 1320 : 660, 0.12, 0.25, 0, panOf(x)); },
    // HELD: the signature sound, a clean two-note bell.
    held: function (x) { tone('sine', 1319, 1319, 0.5, 0.3, 0.02, panOf(x)); tone('sine', 1976, 1976, 0.7, 0.26, 0.09, panOf(x)); tone('triangle', 2637, 2637, 0.5, 0.1, 0.09, panOf(x)); },
    friendly: function () { tone('sawtooth', 130, 92, 0.38, 0.3); tone('sawtooth', 138, 98, 0.38, 0.22); },
    discipline: function (x) { tone('sine', 660, 880, 0.16, 0.16, 0, panOf(x)); },
    wild: function (x) { noise('lowpass', 500, 0.7, 0.07, 0.3, 0, panOf(x)); tone('square', 110, 70, 0.07, 0.12, 0, panOf(x)); },
    escaped: function (x) { noise('bandpass', 700, 1.0, 0.2, 0.14, 0, panOf(x), 250); },
    ghostShot: function (x, hit) { tone('sine', hit ? 520 : 300, hit ? 780 : 240, 0.1, 0.11, 0, panOf(x)); },
    appear: function (x) { noise('highpass', 3000, 0.7, 0.045, 0.1, 0, panOf(x)); },
    round: function (clutch) {
      var n = clutch ? [392, 466, 587, 784] : [392, 523, 659];
      for (var i = 0; i < n.length; i++) tone('triangle', n[i], n[i], 0.22, 0.22, i * 0.09);
      noise('highpass', 5000, 0.6, 0.3, 0.07, 0);
    },
    pulse: function (strong) { tone('sine', strong ? 74 : 62, 40, 0.16, strong ? 0.5 : 0.32); },
    pip: function (who) { tone('sine', who === 'you' ? 988 : who === 'ghost' ? 330 : 494, 0, 0.07, 0.1); },
    count: function (i) { tone('triangle', 520 + i * 14, 0, 0.05, 0.1); },
    mark: function (inside) { tone('sine', inside ? 1175 : 440, 0, 0.06, 0.12); },
    win: function () { var n = [523, 659, 784, 1047, 1319]; for (var i = 0; i < n.length; i++) tone('triangle', n[i], n[i], 0.4, 0.24, i * 0.085); tone('sine', 262, 262, 0.9, 0.2, 0.4); },
    lose: function () { var n = [494, 440, 370, 294]; for (var i = 0; i < n.length; i++) tone('triangle', n[i], n[i], 0.34, 0.2, i * 0.13); },
    handover: function () { tone('sine', 880, 440, 0.6, 0.16); tone('sine', 660, 330, 0.8, 0.12, 0.12); },
    // The ghost's voice: a few wobbly notes, no words.
    voice: function (mood) {
      var n = { laugh: [620, 560, 600, 520, 560], shock: [420, 940], angry: [240, 210, 250], smug: [430, 380], oops: [520, 360], calm: [440, 520], worried: [500, 440, 480] }[mood] || [440];
      for (var i = 0; i < n.length; i++) tone(mood === 'angry' ? 'sawtooth' : 'triangle', n[i], n[i] * (mood === 'shock' ? 1.35 : mood === 'laugh' ? 0.86 : 1.12), mood === 'shock' ? 0.2 : 0.095, mood === 'angry' ? 0.06 : 0.1, 0.05 + i * 0.105);
    },
    // Winning in a row climbs a scale.
    streak: function (n) { var k = [659, 784, 880, 1047, 1175, 1319, 1568], j = Math.min(k.length - 1, n - 3); for (var i = 0; i <= Math.min(3, j + 1); i++) tone('triangle', k[Math.max(0, j - 1 + i) % k.length], 0, 0.2, 0.15, 0.06 + i * 0.07); },
    // A new set is pulled in and the covers thump into place.
    stage: function () { noise('bandpass', 500, 0.8, 0.5, 0.16, 0, 0, 2600); for (var i = 0; i < 4; i++) noise('lowpass', 190, 1.1, 0.13, 0.42, 0.42 + i * 0.09, -0.6 + i * 0.4); },
    // Cup on saucer, and a sip.
    tea: function () { tone('sine', 2794, 2794, 0.16, 0.12, 0.5); tone('sine', 4186, 4186, 0.12, 0.05, 0.5); tone('sine', 3136, 3136, 0.2, 0.1, 0.6); noise('bandpass', 1500, 3, 0.35, 0.12, 0.95, 0, 3200); },
    start: function () { tone('square', 330, 660, 0.14, 0.16); noise('highpass', 2000, 0.6, 0.12, 0.2, 0); }
  };
  // How much each sound is raised so that it is heard in a noisy hall. The numbers come from measuring every
  // sound (loudest 50 ms); a new sound starts at 1.
  var LOUD = { step: 4.5, shot: 1.6, hit: 3.6, held: 1.7, friendly: 1.3, discipline: 2, wild: 2.8, escaped: 12, ghostShot: 3, appear: 3.6, round: 2.4, pulse: 0.83, pip: 3.5, count: 4, mark: 3.2, win: 2.4, lose: 3, handover: 1.9, voice: 6.8, streak: 5.1, stage: 12, start: 2.3, tea: 2.5 };
  Object.keys(LOUD).forEach(function (k) { var play = S[k]; S[k] = function () { level = LOUD[k]; try { play.apply(S, arguments); } finally { level = 1; } }; });
  HTA.Sfx = S;
})(window);
