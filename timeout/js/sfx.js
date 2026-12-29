// All sound is synthesised here. Nothing plays before the first click (browser rule) or with ?mute=1.
(function () {
  'use strict';
  var ac = null, out = null, hiss = null, bed = null, mute = /[?&]mute=1/.test(location.search), level = 1;
  function env(g, t, v, d) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v * level, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0008, t + d); }
  function tone(f, f2, d, type, v, at) { var t = ac.currentTime + (at || 0), o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + d); env(g, t, v, d); o.connect(g); g.connect(out); o.start(t); o.stop(t + d + .02); }
  function burst(freq, q, d, v, at) { var t = ac.currentTime + (at || 0), s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = hiss; s.loop = true; b.type = 'bandpass'; b.frequency.value = freq; b.Q.value = q; env(g, t, v, d); s.connect(b); b.connect(g); g.connect(out); s.start(t, Math.random()); s.stop(t + d + .02); }
  function arp(list, d, v, gap, type) { list.forEach(function (f, i) { tone(f, f, d, type || 'triangle', v, i * gap); }); }
  var S = {
    whistle: function () { [0, .15, .3].forEach(function (a, i) { tone(2150, 2350, i === 2 ? .3 : .1, 'square', .05, a); burst(2300, 9, .1, .12, a); }); },
    bonk: function (n) { var k = 1 + .14 * Math.min(4, Math.max(0, (n || 1) - 1)); tone(210 * k, 48, .24, 'triangle', .55); burst(1400, 1, .09, .35); tone(980 * k, 1900 * k, .25, 'sine', .1, .05); if (n > 1) arp([523 * k, 659 * k, 784 * k], .1, .13, .06); },   // the next one in a row sounds higher
    wind: function () { burst(240, 1.4, .3, .3); tone(95, 165, .34, 'sine', .2); }, phew: function () { tone(1500, 640, .26, 'sine', .14); burst(3200, 1.2, .16, .1, .02); }, card: function () { tone(150, 60, .13, 'triangle', .4); burst(1700, .8, .07, .4); }, toss: function () { burst(900, 1, .16, .3); tone(330, 560, .16, 'triangle', .16); tone(415, 700, .16, 'triangle', .12); },
    caught: function () { tone(430, 105, .45, 'sawtooth', .12); burst(300, 1, .15, .3); },
    home: function () { arp([523, 659, 784], .14, .2, .07); }, all: function () { arp([523, 659, 784, 1047, 1319], .2, .22, .08); },
    pose: function () { tone(660, 1320, .25, 'triangle', .18); tone(1320, 1980, .3, 'sine', .1, .12); }, gawk: function () { burst(3800, 3, .035, .4); burst(2200, 3, .05, .35, .07); },
    smell: function () { tone(700, 940, .16, 'sine', .14); }, eat: function () { [0, .11, .22].forEach(function (a) { burst(900, 2, .06, .4, a); }); }, big: function () { tone(90, 360, .4, 'sawtooth', .16); },
    sleep: function () { tone(230, 120, .7, 'sine', .2); }, wake: function () { arp([880, 1175, 880, 1175], .06, .08, .06, 'square'); }, flee: function () { tone(900, 1700, .28, 'sine', .15); },
    charge: function () { tone(120, 240, .4, 'sawtooth', .17); }, spot: function () { tone(1050, 1050, .05, 'square', .035); }, help: function () { [0, .16, .32].forEach(function (a) { tone(740, 1180, .11, 'square', .07, a); }); }, safe: function () { [523, 659, 784, 1047].forEach(function (f, i) { tone(f, f, .16, 'triangle', .16, i * .07); }); }, cower: function () { [0, .16, .34].forEach(function (a) { tone(1250, 760, .13, 'sine', .15, a); }); }, aim: function () { [0, .22, .44].forEach(function (a) { tone(330, 330, .09, 'square', .06, a); }); },
    bowl: function () { burst(110, 1.2, 1.1, .7); tone(70, 55, 1, 'sine', .25); }, bowled: function () { [0, .03, .07].forEach(function (a) { burst(1900 + Math.random() * 900, 6, .09, .6, a); }); tone(520, 180, .12, 'square', .07); },
    friendly: function () { S.bowled(); arp([392, 523], .12, .15, .1); }, payback: function () { S.bowled(); arp([523, 784], .14, .2, .08); }, 'return': function () { tone(160, 60, .2, 'square', .3); tone(300, 1500, .35, 'triangle', .2, .05); },
    link: function () { tone(520, 780, .07, 'sine', .16); tone(780, 1040, .08, 'sine', .14, .07); }, held: function () { tone(260, 150, .12, 'triangle', .26); tone(150, 330, .16, 'triangle', .2, .11); }, brave: function () { tone(300, 900, .3, 'sawtooth', .09); },
    trade: function () { S.bonk(); tone(160, 60, .3, 'square', .16, .06); }, bark: function () { [0, .17].forEach(function (a) { tone(420, 190, .1, 'sawtooth', .2, a); burst(700, 2, .08, .4, a); }); }, bite: function () { [0, .05, .1, .15].forEach(function (a) { burst(2400 + a * 6000, 3, .05, .4, a); }); tone(900, 1500, .3, 'sine', .14, .12); },
    tick: function () { tone(1250, 1250, .04, 'square', .06); }, time: function () { tone(2150, 2300, .5, 'square', .05); burst(2300, 9, .5, .12); }, no: function () { tone(190, 140, .1, 'square', .12); tone(150, 110, .16, 'square', .12, .12); },
    draw: function () { burst(2600, 2, .05, .12); }, tap: function () { tone(520, 700, .07, 'triangle', .14); }, paper: function () { burst(1200, .7, .5, .3); arp([392, 392, 392, 523], .1, .14, .11, 'square'); }
  };
  // Many sounds at once bend instead of crackle.
  function softEdge(c) {
    var shaper = c.createWaveShaper(), curve = new Float32Array(1025), i, x, a;
    for (i = 0; i < 1025; i++) { x = i / 512 - 1; a = Math.abs(x); curve[i] = a < 0.7 ? x : (x < 0 ? -1 : 1) * (0.7 + 0.25 * Math.tanh((a - 0.7) / 0.25)); }
    shaper.curve = curve; return shaper;
  }
  // How much each sound is raised so that it is heard in a noisy hall. The numbers come from measuring every
  // sound (loudest 50 ms); a new sound starts at 1.
  var LOUD = { wind: 0.34, phew: 0.79, card: 0.89, toss: 1, whistle: 3.7, bonk: 1, trade: 1, caught: 1.9, home: 2.1, all: 2.6, pose: 1.5, gawk: 4.6, smell: 1, eat: 5.9, big: 1.5, sleep: 0.72, wake: 3.2, flee: 1, brave: 1.7, charge: 1.3, spot: 2.8, aim: 3.2, bowl: 0.88, bowled: 4, friendly: 2.7, payback: 2.7, 'return': 1, draw: 7, tap: 2, paper: 1.6, link: 1.8, held: 1.4, bark: 2.9, bite: 1.6, tick: 2.8, time: 2.4, no: 1.2, help: 5.3, safe: 1.8, cower: 1.3 };
  window.SFX = {
    play: function (n, x) { if (!ac || !S[n]) return; level = LOUD[n] || 1; try { S[n](x); } finally { level = 1; } },
    muted: function () { return mute; },
    toggle: function () { mute = !mute; if (out) out.gain.value = mute ? 0 : .8; if (!mute) window.SFX.unlock(); return mute; },
    crowd: function (h) { if (bed) bed.gain.setTargetAtTime(h * 3, ac.currentTime, .12); },
    unlock: function () {
      if (mute) return; if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
      try {
        ac = new (window.AudioContext || window.webkitAudioContext)(); var lim = ac.createDynamicsCompressor(), m = ac.createGain(); m.gain.value = mute ? 0 : .8; out = m; m.connect(lim); lim.connect(softEdge(ac)).connect(ac.destination);
        hiss = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); var d = hiss.getChannelData(0); for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
        var s = ac.createBufferSource(), f = ac.createBiquadFilter(); s.buffer = hiss; s.loop = true; f.type = 'bandpass'; f.frequency.value = 620; f.Q.value = .7; bed = ac.createGain(); bed.gain.value = 0; s.connect(f); f.connect(bed); bed.connect(out); s.start();
      } catch (e) { ac = null; }
    }
  };
})();
