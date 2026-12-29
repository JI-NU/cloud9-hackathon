// All sound is synthesised here. Nothing plays before the first click (browser rule) or with ?mute=1.
(function () {
  'use strict';
  var ac = null, out = null, hiss = null, mute = /[?&]mute=1/.test(location.search), level = 1;
  function env(g, t, v, d) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v * level, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0008, t + d); }
  function tone(f, f2, d, type, v, at) { var t = ac.currentTime + (at || 0), o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + d); env(g, t, v, d); o.connect(g); g.connect(out); o.start(t); o.stop(t + d + .02); }
  function burst(freq, q, d, v, at) { var t = ac.currentTime + (at || 0), s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = hiss; s.loop = true; b.type = 'bandpass'; b.frequency.value = freq; b.Q.value = q; env(g, t, v, d); s.connect(b); b.connect(g); g.connect(out); s.start(t, Math.random()); s.stop(t + d + .02); }
  function swell(at, d, v) { var t = ac.currentTime + at, s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = hiss; s.loop = true; b.type = 'lowpass'; b.frequency.setValueAtTime(300, t); b.frequency.linearRampToValueAtTime(1400, t + d * .45); b.frequency.linearRampToValueAtTime(260, t + d); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v * .3 * level, t + d * .45); g.gain.linearRampToValueAtTime(0.0001, t + d); s.connect(b); b.connect(g); g.connect(out); s.start(t); s.stop(t + d + .02); }   // a wave comes and goes
  function arp(list, d, v, gap, type) { list.forEach(function (f, i) { tone(f, f, d, type || 'triangle', v, i * gap); }); }
  var S = {
    rewind: function () { tone(260, 1700, .5, 'sawtooth', .07); [0, .07, .14, .21, .28, .35, .42].forEach(function (a) { burst(1800 + a * 3000, 5, .05, .3, a); }); }, got: function (n) { var f = 392 * Math.pow(2, Math.min(8, n || 1) / 6); tone(f, f, .2, 'triangle', .22, .05); tone(f * 1.5, f * 1.5, .26, 'triangle', .18, .13); },   // every thief sounds higher than the one before
    tap: function () { tone(520, 700, .07, 'triangle', .16); }, light: function () { burst(3000, 4, .03, .35); tone(420, 840, .12, 'triangle', .18); }, spawn: function () { tone(180, 520, .16, 'sine', .22); },
    saw: function () { [0, .09, .18, .27, .36, .45].forEach(function (a) { burst(2600, 7, .07, .4, a); }); tone(300, 1300, .55, 'sawtooth', .06); tone(1200, 700, .3, 'sine', .14, .62); },
    spinner: function () { tone(200, 60, .15, 'square', .25); tone(300, 1500, .33, 'triangle', .16, .03); burst(500, .8, .22, .9, .36); tone(120, 50, .22, 'triangle', .5, .36); tone(900, 620, .7, 'sine', .07, .68); },
    cannon: function () { burst(160, 1, .3, .9); tone(260, 1900, .75, 'triangle', .14, .1); arp([2093, 2637, 3136], .3, .09, .06, 'sine'); tone(3136, 3136, .5, 'sine', .12, .92); },
    crusher: function () { tone(110, 32, .35, 'triangle', .9); burst(240, .8, .2, .8); tone(700, 1200, .1, 'sine', .14, .6); burst(1500, 2, .5, .07, .65); },
    laser: function () { tone(1700, 160, .35, 'sawtooth', .13); burst(5200, 3, .4, .3); burst(700, 1, .3, .28, .72); },
    gem: function () { arp([784, 988, 1319, 1568], .18, .22, .07); }, place: function () { tone(160, 60, .18, 'square', .24); burst(900, 2, .08, .4); }, no: function () { tone(190, 140, .1, 'square', .1); tone(150, 110, .16, 'square', .1, .12); },
    tick: function () { tone(1250, 1250, .04, 'square', .05); }, aww: function () { tone(560, 330, .7, 'sine', .14); tone(700, 420, .7, 'sine', .09, .04); }, laugh: function () { [0, .13, .26, .39].forEach(function (a) { tone(430, 300, .1, 'square', .045, a); }); },
    win: function () { arp([392, 523, 659, 784, 1047], .22, .24, .1); }, fail: function () { arp([392, 330, 262, 196], .28, .2, .18); }, stamp: function () { tone(120, 45, .2, 'triangle', .8); burst(500, 1, .1, .5); },
    bell: function (n) { for (var i = 0; i < (n || 1); i++) [[262, .22], [524, .14], [660, .07], [1048, .05]].forEach(function (p) { tone(p[0], p[0] * .995, 1.1 - i * .1, 'sine', p[1], i * .42); }); },   // the clock strikes once more every night
    all: function () { arp([523, 659, 784, 1047, 1319, 1568], .3, .2, .07); [523, 659, 784].forEach(function (f) { tone(f, f, .7, 'triangle', .12, .46); }); },
    dark: function () { burst(1500, 3, .05, .8, .3); burst(900, 2, .06, .8, .52); tone(330, 38, .9, 'sawtooth', .16, .52); },   // a switch, a flicker, and the hum dies away
    beach: function () {   // a happy little tune on an island, and three waves
      [[0, 523], [.2, 659], [.3, 784], [.5, 784], [.7, 880], [.8, 784], [1, 659], [1.2, 523], [1.4, 587], [1.5, 659], [1.7, 698], [1.9, 659], [2, 587], [2.2, 494], [2.4, 523], [2.8, 784], [3, 1047]].forEach(function (n, i) { var at = 1.45 + n[0], d = i === 16 ? .9 : .26; tone(n[1], n[1], d, 'triangle', .2, at); tone(n[1] * 2, n[1] * 2, d * .6, 'sine', .05, at); });
      [[0, 131], [.3, 196], [.6, 165], [.9, 196], [1.2, 98], [1.5, 147], [1.8, 123], [2.1, 147], [2.4, 131], [2.7, 196], [3, 131]].forEach(function (n) { tone(n[1], n[1], .24, 'triangle', .22, 1.45 + n[0]); }); [0, 3.2, 6.6].forEach(function (a) { swell(a, 2.6, .5); });
    }
  };
  // Many sounds at once bend instead of crackle.
  function softEdge(c) {
    var shaper = c.createWaveShaper(), curve = new Float32Array(1025), i, x, a;
    for (i = 0; i < 1025; i++) { x = i / 512 - 1; a = Math.abs(x); curve[i] = a < 0.7 ? x : (x < 0 ? -1 : 1) * (0.7 + 0.25 * Math.tanh((a - 0.7) / 0.25)); }
    shaper.curve = curve; return shaper;
  }
  // How much each sound is raised so that it is heard in a noisy hall. The numbers come from measuring every
  // sound (loudest 50 ms); a new sound starts at 1.
  var LOUD = { rewind: 2.4, got: 1.4, tap: 1.7, light: 1.1, spawn: 0.71, saw: 1.8, spinner: 1.1, cannon: 1.8, crusher: 0.5, laser: 2.1, gem: 2.3, place: 0.87, no: 1.4, tick: 3.3, aww: 0.95, win: 2.1, fail: 1.7, stamp: 0.56, laugh: 5.3, bell: .85, all: 1.4, beach: 1.3, dark: 1.4 };
  window.SFX = {
    play: function (n, x) { if (!ac || !S[n]) return; level = LOUD[n] || 1; try { S[n](x); } finally { level = 1; } },
    muted: function () { return mute; },
    toggle: function () { mute = !mute; if (out) out.gain.value = mute ? 0 : .8; if (!mute) window.SFX.unlock(); return mute; },
    unlock: function () {
      if (mute) return; if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
      try { ac = new (window.AudioContext || window.webkitAudioContext)(); var lim = ac.createDynamicsCompressor(); out = ac.createGain(); out.gain.value = mute ? 0 : .8; out.connect(lim); lim.connect(softEdge(ac)).connect(ac.destination); hiss = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); var d = hiss.getChannelData(0); for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } catch (e) { ac = null; }
    }
  };
})();
