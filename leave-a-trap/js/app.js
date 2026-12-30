// Scenes, input and flow. Rules live in core.js, drawing in art.js and beach.js, the ways to get caught in gags.js.
// attract -> how -> (night -> in -> got -> trap -> test -> over) three times -> end -> attract. One game, three nights, one end. Nothing starts a second game but the title.
(function () {
  'use strict';
  var T = window.LT, A = window.ART, WHO = window.WHO, STORE = window.STORE, GAGS = window.GAGS, CCTV = window.CCTV, TV = window.TV, BEACH = window.BEACH, tape = CCTV.recorder(), W = 1600, H = 900, INK = A.INK, YE = A.YE, PINK = A.PINK, TEAL = A.TEAL, text = A.text;
  var cv = document.getElementById('c'), c = cv.getContext('2d'), K = 1, q = new URLSearchParams(location.search);
  var AUTO = q.has('auto'), CLUMSY = +q.get('auto') || 0;   // ?auto=3: plays by itself and falls three times first, every night
  // Seconds. The clock waits during the first falls of a night only, so a night stays short. GRAB: whoever gets through snatches at the loot. AWAY: somebody who does not move the light at all has left. CARD: how long the card of a night stays, then for DROP the new traps fall into the room.
  // OVER: the card after a night. NUMBERS: from when on the end has numbers, CALM: its button comes once nobody has clicked for so long, END: from the end back to the title. DARK: how dark the third night is, LAMP: how far the light of the player reaches then.
  var LIMIT = { in: 45, trap: 20 }, AWAY = 25, GAG = 1.35, FLY = .42, FREE_FALLS = 8, GRAB = .8, CARD = 1.9, DROP = .75, OVER = 3.8, LAND = 1.75, NUMBERS = 4.5, CALM = .9, END = 25, DARK = .88, LAMP = 340;
  var STEP = ['STEAL IT', 'SET A TRAP', 'CATCH THEM'], WAY = { saw: 'UP AND DOWN', spinner: 'ROUND AND ROUND', cannon: 'WOBBLY SHOTS', crusher: 'COMES DOWN', laser: 'ON AND OFF' };
  var START = { x: 560, y: 772, w: 480, h: 96 }, CTA = { x: 560, y: 212, w: 480, h: 76 }, BACK = { x: 1098, y: 794, w: 476, h: 82 }, FULL = { x: 1540, y: 8, w: 44, h: 44 }, SOUND = { x: 1484, y: 8, w: 44, h: 44 };
  var TOP_STEP = { x: T.GOAL.x, y: T.GOAL.y - 43 }, BESIDE = { x: T.GOAL.x - 104, y: T.GOAL.y + 6 }, RAIL = [347, 336, 358], WALL = { x: 785, y: 170, k: 1 }, BIG = { x: 800, y: 494, k: 1.15 };   // TOP_STEP: where he waits for the others, on the pedestal with the loot, BESIDE: without it. RAIL: the ropes run over it side by side. WALL, BIG: the plan of the game on the wall and on the cards

  var store = STORE.load(), day = STORE.dayNumber(store), rnd = T.rng(+q.get('seed') || Date.now() % 1e9), mouse = { x: 800, y: 500 };
  var scene = 'attract', t = 0, clock = 0, timer = 0, idle = 0;   // t: seconds in this scene, clock: seconds since the page opened
  var rt = 0, acc = 0, al = 1;                                              // rt: ticks of the room
  var who = 1, night = 0, up = [], own = [], ways = [], log = [], hits = {}, reel = [], till = 0;   // the game: night 0..2, up: the traps of others that are up tonight, own: your traps, ways: how you ran on every night, null when you were too late, log: what every night brought, hits: who got you how often, reel: what the camera has of it, the best first, till: the money on the screen, it runs after the real sum
  var me = null, held = false, falls = 0, gag = null, won = 0, walk = [], late = false, offer = null, fresh = [], signs = [];   // the night: falls start again, won: when he got the loot, walk: this life's way, late: time was up before he got it, fresh: the traps that are new tonight, while they fall into the room, signs: the same ones, their owners' names stand there for a moment
  var runs = null, test = null, prints = null, tracks = [], aim = {}, inking = [], pick = -1, turn = 0, nag = 0, plan = null, ghost = null;   // runs: tonight's thieves, tracks: the ways they will run, aim: how many of them where the new trap would stand, test: the finale. pick: -1 until a card is chosen, nag: a click that did nothing, plan: where a new trap may go
  var path = null, at = 0, demo = null, bg = null, painted = -1, fx = [], shake = 0, cut = null, banner = null, sorry = 0, lit = 0, popped = 0, holdR = 0, clicked = -9, shown = 0, skip = 0, score = [0, 0], labels = { key: null, list: [] }, aired = [], played = false;   // lit: stars that have popped up, popped: when the last one did. clicked: the last click, shown: since when the end has its button. skip: seconds by which a click has moved the films that show how to play. aired: what the title has shown

  // ---------- helpers
  // The window as the document knows it. innerWidth is no good: on Android it counts the canvas as long as that is wider than the screen.
  function fit() {
    var d = document.documentElement, k = Math.min(d.clientWidth / W, d.clientHeight / H); cv.style.width = W * k + 'px'; cv.style.height = H * k + 'px'; K = Math.max(1, Math.min(2, k * (window.devicePixelRatio || 1)));
    cv.width = Math.round(W * K); cv.height = Math.round(H * K); bg = document.createElement('canvas'); bg.width = cv.width; bg.height = cv.height; painted = -1;
  }
  addEventListener('resize', fit); fit();
  function paint() { if (painted === night) return; painted = night; var b = bg.getContext('2d'); b.setTransform(K, 0, 0, K, 0, 0); A.museum(b, night); }   // the room is another colour every night
  function pos(e) { var r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height }; }
  function inside(b, p) { return p.x > b.x && p.x < b.x + b.w && p.y > b.y && p.y < b.y + b.h; }
  function ease(u) { return 1 - Math.pow(1 - Math.max(0, Math.min(1, u)), 3); }
  function look(n) { return WHO.look(n, day); }
  function name(n) { return WHO.name(n, day); }
  function thiefOf(g) { return g.cat ? WHO.cat(who, day) : look(g.n); }   // one of tonight's thieves: a visitor, one of the staff, or a copycat
  function snd(n, x) { if (scene !== 'attract') SFX.play(n, x); }   // the title screen is silent
  function walking() { return scene === 'in' || (scene === 'attract' && demo.step === 0); }
  function setting() { return scene === 'trap' || (scene === 'attract' && demo.step === 1); }
  function testing() { return scene === 'test' || (scene === 'attract' && demo.step === 2); }
  function loot() { return T.NIGHTS[night].loot; }
  function money() { return log.reduce(function (s, r) { return s + r.money; }, 0) + (scene === 'got' || scene === 'trap' || scene === 'test' ? late ? 0 : T.prize(falls) : 0) + (test ? test.got * T.PRICE : 0); }
  function tonight() { up = T.tonight(store.room, T.NIGHTS[night].traps); return up; }   // takes a few milliseconds: once a night
  function room() { return up.concat(own); }
  function yours(p) { return own.indexOf(p) >= 0; }
  function slow() { return scene === 'in' ? T.pity(falls, T.NIGHTS[night].dark) : 1; }
  function stolen() { return log.map(function (r) { return r.ok; }); }

  // ---------- flow
  function set(s) { scene = s; t = 0; if (s !== 'got') timer = LIMIT[s] || 0; idle = 0; cv.style.cursor = s === 'in' || s === 'got' ? 'none' : 'default'; }
  function clear() { runs = test = gag = cut = banner = null; fx = []; sorry = 0; }
  function spawn() { var h = T.START; me = { x: h.x, y: h.y, px: h.x, py: h.y, born: clock }; held = false; path = null; gag = null; walk = []; tape.start(h, T.GOAL); }
  function say(s, sub, d, col) { banner = { s: s, sub: sub, t: 0, d: d || 1.7, col: col || YE }; }
  function save() { if (!AUTO) STORE.save(store); }
  function explain() { SFX.unlock(); clear(); skip = 0; set('how'); snd('tap'); }   // how to play, in pictures: it waits for a click
  function begin() {
    SFX.unlock(); store = STORE.settle(STORE.load()); day = STORE.dayNumber(store); STORE.open(store); store.plays++; store.room.forEach(T.meet); save();
    who = store.plays; own = []; ways = []; log = []; hits = {}; reel = []; offer = null; till = 0; toNight();
  }
  function toNight() {
    var was = log.length ? up : []; clear(); night = log.length; falls = 0; late = false; pick = -1; plan = null; offer = T.offers(rnd, offer);
    fresh = tonight().filter(function (p) { return was.indexOf(p) < 0; }).map(function (p) { return { p: p, down: false }; }); set('night'); spawn(); snd('bell', night + 1);
  }
  function toIn() {
    var what = 'STEAL ' + WHO.LOOT[loot()] + '!'; signs = fresh.map(function (f) { return f.p; }).filter(function (p) { return p.n > 0; }); set('in'); fresh = []; spawn();
    if (T.NIGHTS[night].dark) { say('LIGHTS OUT!', what, 2.2); snd('dark'); } else say(what, own.length ? 'YOUR OWN TRAP IS IN THE WAY!' : 'THE THIEF FOLLOWS YOUR LIGHT', 2.2);
  }
  function toGot() { won = clock; set('got'); cut = null; snd('gem'); confetti(T.GOAL.x, T.GOAL.y - 60, 50); say('GOT IT!', null, 1.2, TEAL); }   // one second to be proud
  function company() { return T.crowd(T.guests(night, store.walks, ways.slice(0, night))); }
  function toTrap() {
    ways[night] = late ? null : T.pack(T.direct(walk)); pick = -1; nag = 0; ghost = null; gag = null; set('trap'); cut = null; runs = company(); var cats = runs.filter(function (g) { return g.cat; }).map(function (g) { return g.night + 1; });   // on which nights you ran that way
    if (late) say('TIME IS UP!', 'BUT YOU MAY STILL SET A TRAP', 2.2); else if (cats[0]) say(cats[1] ? '2 COPYCATS!' : 'A COPYCAT!', cats[1] ? 'THEY RUN YOUR ROUTES FROM NIGHTS ' + cats.join(' AND ') : 'HE RUNS YOUR ROUTE FROM NIGHT ' + cats[0], 2.6); else say('THEY WANT IT TOO!', 'PUT A TRAP IN THEIR WAY', 2.2);
    var p = document.createElement('canvas'), b; p.width = Math.round(W * K); p.height = Math.round(H * K); b = p.getContext('2d'); b.scale(K, K); b.globalAlpha = .62; prints = p; inking = []; aim = {}; tracks = runs.map(function (r) { return { run: r, list: A.steps(r.a) }; });
    tracks.forEach(function (o) { inking.push(function () { A.prints(b, o.list, A.SKIN[thiefOf(o.run).col], o.run.cat ? 1.25 : 1, o.run.cat); }); });   // one thief per frame
  }
  // The floor plan is worked out in small bites: every trap has to leave a way open past all eight traps of the day and your own ones, up tonight or not.
  // While somebody is running only the quick checks; the slow ones wait until nobody is.
  function budget(ms) { var end = performance.now() + ms; return function () { return performance.now() < end; }; }
  function survey(kinds) { return T.survey(store.room.concat(own), kinds); }
  function prepare(ms, search) { if (!plan) plan = survey(offer); plan.work(offer[pick < 0 ? turn++ % 3 : pick], budget(ms), search, mouse.x, mouse.y); }
  function spot(k) { return plan.near(k, mouse.x, mouse.y, true) || plan.near(k, mouse.x, mouse.y); }
  function leave(k, p) { var m = T.fresh(k, p.x, p.y, who); m.c = 0; own.push(m); return m; }   // c: how many it has caught in your finales
  function drop() {
    var p = null, i; if (pick < 0) pick = 0; for (i = 0; i < 3 && !p; i++) { p = spot(offer[(pick + i) % 3]); if (p) pick = (pick + i) % 3; }
    if (p) { leave(offer[pick], p); snd('place'); shake = 14; puff(p.x, p.y, '#fff', 18); } if (own.length) toTest(); else toOver();   // no free place for any of the three: the older traps have to do
  }

  // ---------- the finale: tonight's thieves run in together, and the player holds a rope to every trap of his own. One click, one rope
  function trial() { runs = company(); return { h: T.hand(own, runs), t: 0, hold: 0, got: 0, slow: 0, next: 0, rest: 0, age: 0, wait: scene === 'attract' ? .7 : 2.3, auto: null, legs: 0, dream: AUTO || scene === 'attract', seats: A.seats(own) }; }   // hold: up to there everybody stands still for a blink, instead of jumping back. auto: what goes off by itself, and when. legs: seconds that they have run, slow motion counts less. dream: he pulls them himself, at the best moments. seats: where the numbers stand
  function toTest() { test = trial(); set('test'); cut = null; say('HERE THEY COME!', own.length > 1 ? own.length + ' ROPES, ' + own.length + ' CLICKS!' : 'WAIT FOR THE CROWD, THEN CLICK!', 2.2); snd('rewind'); }
  function now() { return Math.ceil(Math.max(test.t, test.hold)); }   // the tick that everybody sees
  function live() { return test.t > 0 && now() < test.h.end; }
  // What every rope that is set gets right now, a moment late or not, first of all the one that a click pulls. Looked up once per tick. Whoever plays by himself has a plan: there it is the one that he is going to pull.
  function numbers() {
    var z = test, k = now(), next = z.dream && z.auto && z.auto[0]; if (!live()) return []; if (!z.look || z.look.k !== k) { z.look = T.show(z.h, k); if (next) z.look.sort(function (a, b) { return (b.r === next.r) - (a.r === next.r); }); z.look.k = k; } return z.look;
  }
  function bright() { var a = numbers()[0]; return a && a.n && now() - test.h.self >= T.MEANT ? a : null; }   // the number with the little mouse. None for a blink after a trap went off by itself: a click would still mean that one
  function missed(r) { return r.at >= 0 && !r.due && now() < r.at + T.PULL[r.p.k][0] + 24; }   // a strike that got nobody, and a moment after it
  function phaseOf(r) { return r.at < 0 ? -1 : (r === test.latest ? test.t : Math.max(test.t, test.hold)) - r.at; }   // ticks since it was pulled
  function tug(go) {   // go: a rope that goes off by itself, or none: a click
    var z = test, a; if (!go && !live()) return; a = go ? T.pull(z.h, now(), go) : T.click(z.h, now()); if (!a) return; if (!go) z.auto = null;
    z.hold = Math.max(z.hold, z.t); z.t = Math.min(z.t, a.t); z.look = null; z.latest = a.r; a.r.puffed = false; a.r.tug = clock; a.r.self = !!go && !z.dream; shake = 12; snd(a.r.p.k); runs.forEach(function (g) { if (g.hit >= 0 && !g.gag) g.free = false; });
  }
  function runTest(dt) {
    var z = test, h = z.h, busy = false, more, v; z.age += dt; if (z.age < z.wait) { T.warm(h, budget(3)); return; } z.slow = Math.max(0, z.slow - dt); v = z.slow > 0 ? .3 : bright() ? T.NIGHTS[night].pace : 1; z.t += dt * 60 * v; z.legs += dt * v;   // slower while a click would get somebody: on the first night there has to be time to understand that
    if (!z.auto) z.auto = z.dream ? T.dream(h).list : T.plan(h, Math.max(1, now())); while (z.auto.length && z.t >= z.auto[0].t) tug(z.auto.shift());   // nobody pulls: they go off by themselves, just in time
    more = !!z.auto.length || (!z.dream && h.ropes.some(function (r) { return T.hope(h, r, z.t - T.GRACE); }));   // it is not over while a click could still get somebody
    runs.forEach(function (g, i) {
      if (g.gag) { v = g.gag.t; g.gag.t += dt * 1.15; if (g.gag.t < GAG) busy = true; if (g.gag.up && v < FLY && g.gag.t >= FLY) shake = 11; return; }
      if (g.free) { if (g.grab < GRAB) { if (more) busy = true; g.grab += dt; if (g.grab >= GRAB) { puff(g.a[g.a.length - 1].x, g.a[g.a.length - 1].y, '#fff', 12); snd('light'); } } return; }
      if (g.hit >= 0) {   // one after the other, however many it got at once
        busy = true; if (z.t < g.hit || clock < z.next) return; z.next = clock + .09; var q = T.where(g, g.hit, h.own), wall = more && scene === 'test'; g.gag = { k: g.by.p.k, x: q.x, y: q.y, t: 0, up: wall && g.by.p.k === 'spinner', sum: wall }; z.got++; z.pop = clock; z.slow = .16; shake = 13; snd('got', z.got); fx.push({ k: 'ring', x: q.x, y: q.y, l: 1 }); if (!wall) income(q.x, q.y - 60);   // wall: there is a rope left, so nothing may hide those who are still running. The batted ones and the sums go up to the pictures, see testUi
        for (var n = 0; n < 6; n++) fx.push({ k: 's', x: q.x, y: q.y, vx: Math.cos(n * 1.05) * 10, vy: Math.sin(n * 1.05) * 10, l: 1, r: 12 });
        if (z.got === runs.length && scene === 'test') { z.all = clock; say('ALL OF THEM!', null, 2.2, YE); snd('all'); confetti(20, 560, 60, 13); confetti(1580, 560, 60, -13); }
      } else if (z.t >= g.end) { g.free = true; g.grab = 0; snd('no'); }
    });
    h.ropes.forEach(function (r) { if (r.p.k === 'cannon' && r.at >= 0 && !r.puffed && phaseOf(r) > T.PULL.cannon[0]) { r.puffed = true; var e = T.shot(r.p, T.PULL.cannon[0]); puff(e, T.ballY(r.p, e), '#fff3d6', 14); } });
    if (!busy && !more) { z.rest += dt; if (z.rest > (z.all ? 1.5 : .9)) { if (scene === 'attract') nextDemo(); else toOver(); } }
  }

  // ---------- after the finale
  function toOver() {
    var r = { ok: !late, falls: falls, got: test ? test.got : 0, of: T.NIGHTS[night].thieves }; r.stars = T.stars(night, r.got); r.money = (late ? 0 : T.prize(falls)) + r.got * T.PRICE; if (test) test.h.ropes.forEach(function (o) { o.p.c += o.due; });
    clear(); log.push(r); set('over'); lit = popped = 0; played = false; snd(r.got ? 'win' : 'fail');
  }
  function next() { if (log.length < T.NIGHTS.length) toNight(); else toEnd(); }
  // Everything this game leaves behind goes into the store. Only now: a game that is broken off leaves nothing, and the second screen does not tell the end.
  // The best of your traps stays for the next players, one of the eight has to go.
  function toEnd() {
    var b = T.finest(own), way = ways.filter(Boolean).pop(), m, p; function sum(k) { return log.reduce(function (s, r) { return s + r[k]; }, 0); }
    if (b) { m = T.makeRoom(store.room); STORE.retire(store, m.leaving); p = T.fresh(b.k, b.x, b.y, who); p.t = sum('got'); p.w = stolen().filter(Boolean).length; p.f = sum('falls'); p.m = sum('money'); p.s = sum('stars'); store.room = m.room.concat([p]); }
    if (way) STORE.walked(store, who, way); score = STORE.rank(store, who); store.last = { n: who, w: stolen(), t: sum('got'), s: sum('stars'), falls: sum('falls'), cash: sum('money'), rank: score }; store.open = null; save();
    clear(); set('end'); lit = popped = nag = shown = 0; played = false; snd('beach');
  }
  function toAttract() {
    clear(); store = STORE.load(); if (store.open) { STORE.settle(store); save(); } day = STORE.dayNumber(store); log = []; own = []; ways = []; fresh = []; falls = night = 0; late = false; tonight(); demo = { step: 0, n: store.plays + 1, trap: null, t: 0 }; who = demo.n; set('attract'); spawn();
  }

  // ---------- input
  cv.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  cv.addEventListener('pointermove', function (e) { mouse = pos(e); idle = 0; });
  cv.addEventListener('pointerdown', function (e) {
    mouse = pos(e); idle = 0; if (e.button) return; if (scene === 'attract' && inside(FULL, mouse)) { fullscreen(); return; } if (scene === 'attract' && inside(SOUND, mouse)) { SFX.toggle(); return; }
    var gap = clock - clicked, calm = gap > .5, film; clicked = clock;   // calm: not one of many clicks in a row
    if (scene === 'attract') { if (t > 1 && gap > CALM) explain(); return; }   // THE END holds: whoever is still clicking away stays on the title until he has stopped once
    if (scene === 'how') { if (t < 1) return; film = window.HOW.at(mouse); if (film >= 0) { skip = window.HOW.from(film) - t; snd('tap'); } else if (calm || inside(START, mouse)) begin(); return; }   // a click on a picture plays that one, from its beginning
    if (scene === 'night') { if (t > .5 && t < CARD) t = CARD; return; }
    if (scene === 'over') { if (t > 1 && calm) next(); return; }
    if (scene === 'end') { if (!shown) { if (t > 2 && t < NUMBERS && calm) t = NUMBERS; return; } if (clock - shown > .3 && inside(BACK, mouse)) toAttract(); else { nag = clock; snd('no'); } return; }   // it is over: there is one button, and it leads to the title
    if (scene === 'test') { if (!AUTO) tug(); return; }
    if (scene === 'trap' && !AUTO && t > .7) { for (var i = 0; i < 3; i++) if (inside(card(i), mouse)) { pick = i; ghost = null; snd('tap'); return; } if (mouse.y > T.TOP && plan) { if (pick < 0) { nag = clock; snd('no'); } else drop(); } }   // the short wait: whoever clicks while steering must not choose blindly
  });
  // For the person running the booth: F full screen, M sound, hold R to go back to the title. Hold it there for a new day.
  addEventListener('keydown', function (e) { var k = (e.key || '').toLowerCase(); if (e.repeat || e.ctrlKey || e.metaKey) return; if (k === 'f') fullscreen(); if (k === 'm') SFX.toggle(); if (k === 'r') holdR = clock; });
  addEventListener('keyup', function (e) { if ((e.key || '').toLowerCase() === 'r') holdR = 0; });
  function fullscreen() { try { var p = document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen(); if (p && p.catch) p.catch(function () { /* not allowed */ }); } catch (x) { /* not allowed */ } }

  // ---------- the title screen plays the whole idea, night after night: steal it, leave a trap, catch the others
  // and then, if there is one, a fall of today from the security camera
  var SHOW = ['STEAL IT.', 'LEAVE A TRAP.', 'CATCH THEM.'];
  function nextDemo() {
    var d = demo; d.t = 0; d.step = (d.step + 1) % 4; runs = test = null;
    if (d.step === 3) { d.clip = CCTV.next(store.clips, aired); if (d.clip) { aired = aired.filter(function (id) { return id !== d.clip.id; }).concat([d.clip.id]).slice(-40); fx = []; return; } d.step = 0; }
    if (d.step === 0) { d.trap = null; night = (night + 1) % 3; tonight(); if (!night) { own = []; ways = []; d.n++; } } who = d.n;
    if (d.step === 1) { won = clock; ways[night] = T.pack(T.direct(walk)); runs = company(); d.k = T.offers(rnd)[0]; d.plan = d.at = null; } else if (d.step === 2) test = trial(); else spawn();
  }
  function playDemo(dt) {
    var d = demo; d.t += dt; if (gag) return; if (d.step === 2) { runTest(dt); return; } if (d.step === 3) { if (d.t > TV.length(d.clip)) nextDemo(); return; }
    if (d.step === 1) {
      if (!d.plan) d.plan = survey([d.k]);
      if (!d.at) { if (!d.plan.work(d.k, budget(4))) return; d.at = d.plan.near(d.k, 560 + rnd() * 480, T.MID + (rnd() - .5) * 200, true); if (!d.at) { own = []; night = 2; d.step = 2; nextDemo(); return; } d.from = Math.max(d.t, 1); }
      if (!d.trap && d.t > d.from + .9) { d.trap = leave(d.k, d.at); shake = 10; puff(d.at.x, d.at.y, '#fff', 14); } if (d.t > d.from + 1.9) nextDemo();
    } else if (d.t > 24) { night = 2; d.step = 2; nextDemo(); }   // lost on the way: start over
  }

  // ---------- the thief of the title screen and of ?auto
  var navs = null;
  function routes(R) { var key = R.map(function (p) { return p.k + p.x + ',' + p.y; }).join(' '); if (!navs || navs.key !== key) navs = { key: key, wide: T.nav(R, 14), tight: T.nav(R, 6) }; return navs; }
  function guide() {
    if (!path) {
      rt = Math.ceil(rt / 4) * 4; at = 0; held = true;
      if (scene === 'in' && falls < CLUMSY) path = [T.GOAL]; else { var n = routes(room()); path = n.wide.find(rt, T.START, T.GOAL) || n.tight.find(rt, T.START, T.GOAL) || [T.GOAL]; }
    }
    at += slow(); return path[Math.min(path.length - 1, Math.floor((at - slow()) / 4))];
  }
  function auto() {   // looks where the footprints are, more or less
    var best = null, i, k, p, n; for (i = 0; i < 9; i++) { k = i % 3; mouse = { x: 420 + rnd() * 720, y: T.TOP + 45 + rnd() * 430 }; p = spot(offer[k]); if (!p) continue; n = T.passers({ k: offer[k], x: p.x, y: p.y }, runs).length; if (!best || n > best.n) best = { n: n, k: k, x: p.x, y: p.y }; }
    if (best) { pick = best.k; mouse = { x: best.x, y: best.y }; } drop();
  }

  // ---------- one step, 60 per second
  function step() {
    var f = slow(); me.px = me.x; me.py = me.y; rt += f; if (gag || clock - me.born < .25 || !walking()) return;
    var m = AUTO || scene === 'attract' ? guide() : mouse, R = room(), i;
    if (!held) { if (Math.hypot(m.x - me.x, m.y - me.y) < 70) { held = true; snd('light'); } return; }
    T.follow(me, m, R); tape.note(me.x, me.y); T.note(walk, me.x, me.y); if (Math.hypot(me.x - me.px, me.y - me.py) > 3 && Math.floor(clock * 60) % 7 === 0) fx.push({ k: 'p', x: me.x, y: me.y + 34, vx: 0, vy: -.6, l: .7, col: 'rgba(255,255,255,.5)', r: 7 });
    i = f > 0 ? T.killer(R, Math.floor(rt), me.x, me.y) : -1; if (i >= 0) { fall(R[i]); return; }   // f 0: they are asleep
    if (T.reached(me, T.GOAL)) { if (scene === 'attract') { confetti(me.x, me.y, 26); nextDemo(); } else toGot(); }
  }
  function fall(p) {
    if (banner) banner.t = Math.max(banner.t, banner.d - .12);   // the words of the start make room for what the fall costs
    gag = { k: p.k, x: me.x, y: me.y, t: 0 }; me.px = me.x; me.py = me.y; snd(p.k); shake = 16; fx.push({ k: 'ring', x: me.x, y: me.y, l: 1 });
    for (var i = 0; i < 7; i++) fx.push({ k: 's', x: me.x, y: me.y, vx: Math.cos(i * .9) * 10, vy: Math.sin(i * .9) * 10, l: 1, r: 13 });
    if (scene === 'attract') return; var paid = 0, cost = T.prize(falls) - T.prize(falls + 1), key = yours(p) ? 'own' + own.indexOf(p) : p.n, before = hits[key] || 0; hits[key] = before + 1;
    film(p, before); falls++; store.falls++; if (cost) fx.push({ k: 'n', s: '-' + A.cash(cost), x: Math.max(120, Math.min(1480, me.x)), y: Math.max(T.TOP + 40, me.y - 50), vx: 0, vy: -2.6, l: 1.7, col: '#ff9b9b' }); store.marks.push({ x: Math.round(me.x), y: Math.round(me.y) }); if (store.marks.length > 30) store.marks.shift();
    if (yours(p)) cut = { n: who, face: 'dizzy', s: 'OWN GOAL!', sub: 'YOU LEFT IT HERE', t: 0 };
    else {
      paid = p.e; if (T.caught(p)) { store.feed.push({ v: who, n: p.n, k: p.k }); if (store.feed.length > 8) store.feed.shift(); } paid = p.e - paid;   // one thief counts once per trap
      cut = { n: p.n, face: 'laugh', s: name(p.n), sub: ['GOT YOU!', 'AGAIN!', 'AND AGAIN!'][Math.min(2, before)], cash: paid && p.w ? '+' + A.cash(T.PRICE) : '', t: 0 }; snd('laugh');   // the owner is paid for you
    }
    save();
  }
  // For the second screen: the last three seconds of it, if they are among the best of the day.
  function film(p, times) {
    var R = room(), f = slow(), d = new Date(), clip = tape.fall({ id: store.falls + 1, v: who, own: yours(p), times: times, min: d.getHours() * 60 + d.getMinutes(), by: R.indexOf(p),
      traps: R.map(function (o) { return { k: o.k, x: o.x, y: o.y, n: o.n, t: Math.floor(rt), r: f }; }) });
    if (clip) { store.clips = CCTV.keep(store.clips, clip); reel.push({ clip: clip, night: night }); reel.sort(function (a, b) { return b.clip.w - a.clip.w || b.clip.id - a.clip.id; }); }
  }
  function rise() {
    if (scene === 'attract') { spawn(); return; }
    var now = slow(); spawn(); snd('spawn');
    if (now < T.pity(falls - 1, T.NIGHTS[night].dark)) { sorry = now ? 2.4 : 0; snd('aww'); say(now ? 'THE TRAPS FEEL SORRY FOR YOU' : 'THE TRAPS FELL ASLEEP', now ? 'THEY SLOW DOWN' : 'TIPTOE!', 2.2, '#9fdcff'); }
  }

  // ---------- effects
  function puff(x, y, col, n) { for (var i = 0; i < n; i++) { var a = Math.random() * 6.28, s = 2 + Math.random() * 8; fx.push({ k: 'p', x: x, y: y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, l: 1, col: col, r: 5 + Math.random() * 12 }); } }
  function confetti(x, y, n, side) { for (var i = 0; i < n; i++) fx.push({ k: 'c', x: x, y: y, vx: (Math.random() - .5) * 18 + (side || 0), vy: -4 - Math.random() * (side ? 18 : 12), l: 1.5, col: [PINK, YE, TEAL, '#fff'][i % 4], r: 11 }); }
  // What a thief brings flies up beside him. When many are caught in one place the sums stand side by side and above each other, never on top of each other, never on the wall, and not on what stands at a rope: its number, or that it went off by itself.
  // ALL OF THEM! comes up together with the last one, so that one flies up below the words, and what is in their place goes.
  function income(x, y) {
    var at = null, all = scene === 'test' && test.got === runs.length, top = all ? 625 : T.TOP + 44, seats = test.seats.filter(function (s, i) { var r = test.h.ropes[i]; return !r.due || (r.self && clock - r.tug < 1.4); }); y = Math.max(top, y); if (all) fx.forEach(function (f) { if (f.from < top && f.x > 360 && f.x < 1380) f.l = Math.min(f.l, .3); });
    [true, false].forEach(function (polite) { [0, -48, 48, -96, 96, 144].forEach(function (dy) { [0, -206, 206, -412].forEach(function (dx) {
      var p = { x: Math.max(120, Math.min(1480, x + dx)), y: y + dy }; if (at || p.y < top || p.y > T.BOT - 30 || fx.some(function (f) { return f.from && Math.abs(f.x - p.x) < 200 && p.y > f.y - 46 && p.y < f.from + 46; })) return;
      if (!polite || !seats.some(function (s) { return p.x > s.x - 150 && p.x < s.x + 200 && p.y > s.y - 74 && p.y < s.y + 118; })) at = p;
    }); }); }); at = at || { x: x, y: y }; fx.push({ k: 'n', s: '+' + A.cash(T.PRICE), x: at.x, y: at.y, from: at.y, vx: 0, vy: -3.6, l: 1.4, col: TEAL });
  }
  function effects(dt) {
    fx = fx.filter(function (f) {
      f.l -= dt * (f.k === 'c' || f.k === 'n' ? 1 : 2.1); if (f.l <= 0) return false;
      if (f.vx !== undefined) { f.x += f.vx * dt * 60; f.y += f.vy * dt * 60; if (f.k === 'c') f.vy += .5 * dt * 60; else { f.vx *= .92; f.vy *= .92; } }
      c.globalAlpha = Math.max(0, Math.min(1, f.l * 2));
      if (f.k === 'p') A.dot(c, f.x, f.y, f.r, f.col); else if (f.k === 's') A.star(c, f.x, f.y, f.r, YE, f.l * 9); else if (f.k === 'n') text(c, f.s, f.x, f.y, 42, f.col, { out: 13 });
      else if (f.k === 'ring') { c.strokeStyle = '#fff'; c.lineWidth = 12 * f.l; c.beginPath(); c.arc(f.x, f.y, 30 + (1 - f.l) * 110, 0, 7); c.stroke(); } else { c.fillStyle = f.col; c.fillRect(f.x, f.y, f.r, f.r * .6); }
      c.globalAlpha = 1; return true;
    });
  }

  // ---------- the room
  function shadow(x, y, r) { c.fillStyle = 'rgba(0,0,0,.3)'; c.beginPath(); c.ellipse(x, y, r, 8.5, 0, 0, 7); c.fill(); }
  function danger() { return slow() > 0 && room().some(function (p) { return T.hit(p, Math.floor(rt) + 7, me.x, me.y, 30); }); }
  function drawMe() {
    var x = me.px + (me.x - me.px) * al, y = me.py + (me.y - me.py) * al, mv = held && Math.hypot(me.x - me.px, me.y - me.py) > 1.2, b = Math.min(1, (clock - me.born) / .25), hop = mv ? Math.abs(Math.sin(clock * 17)) * 9 : 0;
    var to = scene === 'in' && held && !AUTO ? mouse : T.GOAL, l = Math.hypot(to.x - x, to.y - y) || 1;
    shadow(x, y + 40, 30); c.save(); c.translate(x, y - hop - (1 - b) * 60); c.scale(1, .4 + b * .6); if (mv) c.rotate(Math.sin(clock * 17) * .09);
    A.rimmed(c, K, 170, 5, function (g) { A.thief(g, look(who), { face: !held ? 'wait' : danger() ? 'panic' : 'ok', mv: mv, ph: clock * 17, t: clock, lx: (to.x - x) / l, ly: (to.y - y) / l }); }); c.restore();
  }
  // He has the loot. He hops onto the pedestal, stays there to the end and holds the ropes. pull: undefined without a rope.
  function keeper(face, pull) {
    var to = late ? BESIDE : TOP_STEP, u = Math.min(1, (clock - won) / .4), x = me.x + (to.x - me.x) * u, y = me.y + (to.y - me.y) * u - Math.sin(u * Math.PI) * 90, hop = face === 'happy' && u === 1 ? Math.abs(Math.sin(clock * 9)) * 12 : 0;
    shadow(x, y + 40, 30); c.save(); c.translate(x, y - hop); A.rimmed(c, K, 320, 5, function (g) { A.thief(g, look(who), { face: face, t: clock, lx: face === 'happy' ? 0 : -1, ly: 0, hold: late ? null : loot(), rope: pull }); }); c.restore();
  }
  // Tonight's thieves at the door: they want the loot as well.
  function gang() {
    var since = scene === 'trap' ? t : demo.t;
    runs.forEach(function (g, i) {
      var q = T.where(g, 0), x = q.x - (1 - ease((since - i * .07) / .4)) * 230; shadow(x, q.y + 40, 28); c.save(); c.translate(x, q.y - Math.abs(Math.sin(clock * 6 + i * 1.3)) * 16); A.thief(c, thiefOf(g), { face: 'want', t: clock + i, lx: 1, ly: 0 }); c.restore();
    });
    var cats = scene === 'trap' ? runs.filter(function (g) { return g.cat; }) : [], side = Math.max.apply(null, cats.map(function (g) { return T.where(g, 0).x; })) + 74; cats.forEach(function (g) {   // whose way he runs: yours, from the night with this treasure
      var y = T.where(g, 0).y + 2, of = 'NIGHT ' + (g.night + 1), w = A.width(c, of, 22); c.fillStyle = INK; A.rr(c, side - 27, y - 22, w + 68, 44, 14); c.fill(); A.rr(c, side - 22, y - 17, 40, 34, 9); c.fillStyle = '#3f6f86'; c.fill(); c.save(); c.translate(side - 2, y); c.scale(.42, .42); A.loot(c, T.NIGHTS[g.night].loot, clock); c.restore(); text(c, of, side + 26, y + 2, 22, A.SKIN[look(who).col], { al: 'left' });
    });
    var k = ease((since - .75) / .25) * (1 + Math.max(0, 1 - Math.abs(since - 1) * 8) * .15), top = Math.min.apply(null, runs.map(function (g) { return T.where(g, 0).y; })); if (k > 0) A.bubble(c, 274, Math.max(444, Math.min(474, top + 40)), 66 * k, loot(), clock, { x: 160, y: 560 });
  }
  function drawTrap(p) {
    var f = slow(), l = Math.hypot(me.x - p.x, me.y - p.y) || 1;
    A.trap(c, p, rt + (al - 1) * f, { t: clock * (f < 1 ? .6 : 1), k: look(p.n), lx: (me.x - p.x) / l, ly: (me.y - p.y) / l, pity: f < 1 && f > 0, sleep: f === 0, floor: true, near: p.k === 'crusher' && Math.abs(me.x - p.x) < 88 && me.y < p.y + 30 && me.y > p.y - 150 });
    if (scene === 'attract' && p === demo.trap) { c.strokeStyle = YE; c.lineWidth = 5; c.setLineDash([14, 12]); c.lineDashOffset = -clock * 40; c.beginPath(); c.arc(p.x, p.y, 92, 0, 7); c.stroke(); c.setLineDash([]); }
  }
  // The new traps of the night fall into the room, one after the other. Answers how far one of them still has to fall, or -1: not here yet.
  function height(p) { var i, u; for (i = 0; i < fresh.length; i++) if (fresh[i].p === p) { u = (t - CARD - i * .12) / .26; return u <= 0 ? -1 : 620 * (1 - Math.min(1, u * u)); } return 0; }
  // Chalk outlines where thieves fell today.
  function marks() {
    c.strokeStyle = 'rgba(255,255,255,.2)'; c.lineWidth = 3; c.setLineDash([7, 6]);
    store.marks.forEach(function (m, i) { c.save(); c.translate(m.x, m.y + 8); c.rotate((i * 1.7) % 1.2 - .6 + 1.4); A.rr(c, -14, -21, 28, 38, 14); c.stroke(); A.line(c, [-14, -4, -26, -16]); A.line(c, [14, -4, 27, 4]); A.line(c, [-6, 17, -10, 30]); A.line(c, [6, 17, 14, 28]); c.restore(); }); c.setLineDash([]);
  }
  function glow() {
    c.save(); c.globalCompositeOperation = 'lighter'; var g = c.createRadialGradient(mouse.x, mouse.y, 6, mouse.x, mouse.y, 120); g.addColorStop(0, 'rgba(255,240,180,.6)'); g.addColorStop(.6, 'rgba(255,226,140,.26)'); g.addColorStop(1, 'rgba(255,220,120,0)');
    c.fillStyle = g; c.fillRect(mouse.x - 124, mouse.y - 124, 248, 248); c.restore();
  }
  function lampRing() { c.strokeStyle = held || gag ? 'rgba(255,244,200,.8)' : '#fff'; c.lineWidth = 4; c.beginPath(); c.arc(mouse.x, mouse.y, 34, 0, 7); c.stroke(); }
  // Lit tiles: here a trap may stand. They come up while the floor plan is being worked out.
  function tiles() {
    c.fillStyle = 'rgba(12,5,34,.42)'; c.fillRect(0, T.TOP + 4, W, T.BOT - T.TOP - 4); keepFree(T.L - 20, T.FIRST - 30); keepFree(T.LAST + 30, T.R + 20);
    if (plan && pick >= 0) T.GRID.forEach(function (g, i) { if (plan.known[offer[pick]][i] <= 0) return; var d = Math.hypot(g.x - mouse.x, g.y - mouse.y), n = Math.max(0, 1 - d / 210); c.fillStyle = 'rgba(56,224,198,' + ([.22, .24, .34][night] + n * .42) + ')'; A.rr(c, g.x - 22, g.y - 18, 44, 36, 9); c.fill(); });
    if (prints) c.drawImage(prints, 0, 0, W, H); own.forEach(function (p) { A.reach(c, p, clock, true); });   // what the older traps get already
    var far = Math.max.apply(null, tracks.map(function (o) { return o.list.length; })) + 12, at = Math.floor(t * 17) % far; tracks.forEach(function (o) { A.prints(c, o.list.slice(Math.max(0, at - 5), at), YE, 1.5, o.run.cat); });   // they light up from the door to the loot, again and again: this way they are going to run
  }
  // No trap may stand right at the door or right in front of the loot. The words come when somebody tries.
  function keepFree(a, b) {
    var on = mouse.x > a && mouse.x < b && mouse.y > T.TOP && pick >= 0, x; c.save(); c.beginPath(); c.rect(a, T.TOP + 4, b - a, T.BOT - T.TOP - 8); c.clip(); c.strokeStyle = on ? 'rgba(255,155,155,.42)' : 'rgba(255,155,155,.15)'; c.lineWidth = 14; for (x = a - 560; x < b; x += 52) A.line(c, [x, T.BOT, x + 560, T.TOP]);
    c.restore(); if (on) text(c, 'NO TRAPS HERE', (a + b) / 2, 850, 27, '#ff9b9b', { out: 9, max: b - a - 30 });
  }
  function arrow(x, y, dx, dy, col) { c.save(); c.translate(x, y); c.rotate(Math.atan2(dy, dx)); c.beginPath(); c.moveTo(-30, -11); c.lineTo(0, -11); c.lineTo(0, -28); c.lineTo(32, 0); c.lineTo(0, 28); c.lineTo(0, 11); c.lineTo(-30, 11); c.closePath(); c.lineJoin = 'round'; c.lineWidth = 12; c.strokeStyle = INK; c.stroke(); c.fillStyle = col; c.fill(); c.restore(); }
  function world(dt) {
    var R = room(), b = Math.abs(Math.sin(clock * 5)) * 14, d = scene === 'attract' && demo.step === 1 && !demo.trap && demo.at ? demo : null, front = gag && GAGS.front(gag), u, l;
    if (scene === 'trap') tiles(); marks(); if (!gloom()) owners(); if (scene === 'in' && !AUTO) glow(); A.pedestal(c, loot(), clock, scene === 'over' || (!late && !walking() && scene !== 'night'), scene === 'attract' || late ? undefined : T.prize(falls)); if (walking() || scene === 'night') text(c, 'START', T.START.x, T.MID + 84, 24, TEAL, { out: 8 });
    if (testing()) { if (test) testRoom(R); effects(dt); return; }
    function each(list) { list.forEach(function (p) { var h = height(p); if (h < 0) return; if (scene === 'trap' && !yours(p)) { c.save(); c.globalAlpha = .42; drawTrap(p); c.restore(); return; }   // for the choice they do not count: only your own will be awake
      if (h) { shadow(p.x, p.y + 30, 50); c.save(); c.translate(0, -h); drawTrap(p); c.restore(); } else drawTrap(p); }); }
    each(R.filter(function (p) { return p.k !== 'crusher'; }));
    if (walking()) { if (!gag) drawMe(); else if (!front) thud(GAGS.draw(c, gag, look(who), clock)); } if (setting()) gang(); if (setting() || scene === 'got') keeper(late ? 'sad' : scene === 'got' || (scene === 'attract' && demo.t < .9) ? 'happy' : 'smug');
    each(R.filter(function (p) { return p.k === 'crusher'; }));
    if (scene === 'in' || scene === 'night' || scene === 'trap') own.forEach(function (p) { text(c, 'YOURS', p.x, Math.min(T.BOT - 14, p.y + 64), 22, YE, { out: 9 }); });
    var night_ = gloom(); if (night_) nightfall(R, night_);
    if (scene === 'attract') nameTags(R);   // everybody who comes by finds the own trap and its catch
    if (d && d.t > d.from) { u = Math.min(1, (d.t - d.from) / .75); A.trap(c, { k: d.k, x: TOP_STEP.x + (d.at.x - TOP_STEP.x) * u, y: TOP_STEP.y + (d.at.y - TOP_STEP.y) * u - Math.sin(u * Math.PI) * 150 }, 0, { t: clock, k: look(who), ghost: true, lx: -1, ly: 0 }); }
    effects(dt);
    if (scene === 'in' && !gag && held && falls < 2) arrow(T.GOAL.x, T.GOAL.y - 118 - b, 0, 1, YE);
    if (scene === 'in' && !held && !gag) { l = T.START; text(c, 'SHINE HERE', 122, l.y - 96 - b * .6, 28, '#fff', { out: 11 }); c.strokeStyle = YE; c.lineWidth = 6; c.beginPath(); c.arc(l.x, l.y - 4, 64 + b * .4, 0, 7); c.stroke(); if (!AUTO && Math.hypot(mouse.x - l.x, mouse.y - l.y) > 190) { u = Math.atan2(l.y - mouse.y, l.x - mouse.x); arrow(mouse.x + Math.cos(u) * (74 + b), mouse.y + Math.sin(u) * (74 + b), Math.cos(u), Math.sin(u), YE); } }   // the light first has to find the thief
    if (sorry > 0) R.forEach(function (p, i) { if (i % 2 === 0) text(c, 'AWW...', p.x, p.y - 96 - (2.4 - sorry) * 16, 24, '#9fdcff', { out: 9 }); });
  }
  // The third night has an idea of its own: the lights go out. What is left is the light of the player, the moon and the eyes of the traps. After every fall his eyes are more used to it and he sees a little more. With the loot in his hands the lights go on again.
  function gloom() { if (!T.NIGHTS[night].dark) return 0; if (scene === 'got') return t < .1 || (t > .18 && t < .27) ? DARK * .7 : 0; return scene !== 'in' || t < .3 || (t > .38 && t < .52) ? 0 : DARK * Math.max(.4, 1 - falls * .12); }
  function nightfall(R, a) {
    var f = slow(), l = AUTO ? me : mouse; A.dark(c, a, [{ x: l.x, y: l.y, r: LAMP }, { x: me.x, y: me.y, r: gag ? LAMP : 170 }]); owners();
    R.forEach(function (p) { var d = Math.hypot(me.x - p.x, me.y - p.y) || 1; A.shine(c, p, rt + (al - 1) * f, { t: clock, lx: (me.x - p.x) / d, ly: (me.y - p.y) / d, pity: f < 1 && f > 0, sleep: f === 0 }); });
  }
  // People have left these traps. The names of those that are new tonight lie on the floor for a moment, under the traps, so that they hide nothing.
  function owners() { if (scene !== 'in' || t > 4 || !signs.length) return; c.save(); c.globalAlpha = Math.min(1, (4 - t) * 2); A.tags(c, signs, name).forEach(function (q) { A.tag(c, q); }); c.restore(); }
  function thud(hit) { if (hit) shake = 26; }
  function nameTags(R) {
    var a = R.filter(function (p) { return p.n > 0 && !yours(p); }), own_ = a.filter(function (p) { return p.n === store.plays; })[0], rest = a.filter(function (p) { return p !== own_; }), g = Math.max(1, Math.ceil(rest.length / 3)), turn = Math.floor(clock / 2.6) % g;   // three names at a time, the latest one always
    a = rest.filter(function (p, i) { return i % g === turn; }).concat(own_ || []); var key = a.map(function (p) { return p.n + ':' + p.kills; }).join(); if (key !== labels.key) labels = { key: key, list: A.tags(c, a, name, own_) };
    labels.list.forEach(function (q) { A.tag(c, q); });
  }

  // ---------- the finale. Only the own traps are awake, the others are shadows. Their owner stands with the loot on the pedestal and holds the ropes
  function testRoom(R) {
    var z = test, h = z.h, k = Math.max(z.t, z.hold), list = numbers(), best = (bright() || { r: null }).r, one = own.length < 2, home = late ? BESIDE : TOP_STEP, pull = 0, left = 0;
    c.save(); c.globalAlpha = .13; R.forEach(function (p) { if (!yours(p)) A.trap(c, p, 0, { t: 0, k: look(p.n), floor: true }); }); c.restore();
    h.ropes.forEach(function (r) { if (!r.due) A.reach(c, r.p, clock, !one && r !== best); });
    var up = runs.filter(function (g) { return !g.gag && k < g.end; }).map(function (g) { return T.where(g, k, h.own); }), near = up.some(function (q) { return q.x > T.GOAL.x - 260; }) || runs.some(function (g) { return g.free && g.grab < GRAB; });
    h.ropes.forEach(function (r) { var u = phaseOf(r); r.tension = u >= 0 && u < 26 ? Math.min(1, u / 4, (26 - u) / 14) : 0; if (!r.self) pull = Math.max(pull, r.tension); if (!r.due || u < 40) left++; });
    h.ropes.forEach(function (r, i) { var u = phaseOf(r), off = r.due ? Math.max(0, u - 26) / 14 : 0; if (off >= 1) return; c.save(); if (off) { c.globalAlpha = 1 - off; c.translate(0, off * 60); } A.rope(c, { x: home.x + A.HAND.x, y: home.y + A.HAND.y + pull * A.TUG }, { x: r.p.x, y: r.p.y - 30 }, r.tension, clock, RAIL[i], home.x + A.HAND.x - (h.ropes.length - 1 - i) * 40, !one && r !== best && !r.tension, r.self); c.restore(); });   // spent: the rope falls down. A trap that went off by itself: another colour, and his hand does not move
    keeper(near ? 'panic' : clock - (z.pop || -9) < 1.5 ? 'laugh' : h.ropes.some(missed) || (!z.got && !left) || (late && !z.got) ? 'sad' : 'smug', left ? pull : undefined);
    function trap(r) {
      var u = phaseOf(r), p = r.p, spent = r.due && u > T.PULL[p.k][0] + 24, n = up.slice().sort(function (a, b) { return Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y); })[0] || { x: 0, y: p.y }, l = Math.hypot(n.x - p.x, n.y - p.y) || 1;
      var on = r === best, still = !r.due && !(u >= 0 && u < T.PULL[p.k][0]); c.save(); if (spent) c.globalAlpha = .55; else if (still && best && !on) c.globalAlpha = .5; if (still && live()) c.translate(Math.sin(clock * 38 + p.x) * (on ? 2.5 : 1), 0);
      A.trap(c, p, 0, { t: clock, k: look(p.n), lx: (n.x - p.x) / l, ly: (n.y - p.y) / l, floor: true, near: !on, rim: on ? YE : null, u: spent ? -1 : u, sleep: spent }); c.restore();   // the one that a click pulls has a thick rim, the others are pale. A trap that has struck goes to sleep
    }
    function traps(crushers) { h.ropes.forEach(function (r) { if ((r.p.k === 'crusher') === crushers) trap(r); }); }
    traps(false); runners(false); traps(true); runners(true); if (!banner && z.age >= z.wait && live() && left) { if (one) reachWords(h.ropes[0], list); else reachNumbers(h.ropes, list, best); }
    h.ropes.forEach(function (r, i) {   // what just happened: this click got so many, or the trap went off because nobody clicked
      if (!r.due) return; var u = clock - r.tug, q = z.seats[i]; c.save(); if (r.self) { if (u < 1.4) { c.globalAlpha = Math.min(1, (1.4 - u) * 4); text(c, 'BY ITSELF', q.x + 20, q.y - u * 14, 34, A.SELF, { out: 13 }); } } else if (u < .4) { c.globalAlpha = 1 - u / .4; c.translate(q.x, q.y); c.scale(1 + u * 2, 1 + u * 2); A.dot(c, 0, 0, 44, YE); text(c, String(r.due), 0, 3, 62, INK); } c.restore();
    });
  }
  // The number is the truth: a click at this moment catches so many. Whether more are coming is for the player to judge, and for everybody who is watching.
  function reachWords(r, list) {
    if (r.due) return; var n = list[0] ? list[0].n : 0, miss = missed(r), s = n ? n + ' IN REACH' : miss ? 'MISSED!' : T.hope(test.h, r, now()) ? 'WAIT...' : ''; if (!s) return;   // no WAIT when nobody is left to wait for
    var p = r.p, at = p.x < 720 ? { x: p.x + 176, y: p.y > T.TOP + 150 ? p.y - 90 : p.y + 90 } : { x: Math.min(p.x + 176, 1180), y: 826, far: true }, k = at.far ? 46 : 44 + n * 4, w = A.width(c, s, k), x = at.x + 64 + w / 2;   // hides neither the crowd in reach nor the trap nor the thief with the loot: right behind the trap, or, when that is too close to the loot, smaller and at the bottom
    if (n) mouseIcon(x - w / 2 - 44, at.y, true); text(c, s, x, at.y, k + (n ? Math.abs(Math.sin(clock * 9)) * 4 : 0), miss ? '#ff9b9b' : n ? YE : '#fff', { out: 17 });
  }
  // Several ropes: every trap shows its own number in a bubble that points at it. The bright one with the little mouse is the one that a click pulls. Whoever plays by himself shows only that one: his plan does not always take the highest.
  function reachNumbers(ropes, list, best) {
    var wait = !best; ropes.forEach(function (r, i) {
      if (r.due) return; var q = test.seats[i], a = list.filter(function (o) { return o.r === r; })[0]; if (missed(r)) { wait = false; text(c, 'MISSED!', q.x, q.y, 36, '#ff9b9b', { out: 14 }); return; }
      if (!T.hope(test.h, r, now() - T.GRACE)) { text(c, 'NOBODY LEFT', q.x + 20, q.y, 25, A.SELF, { out: 10 }); return; } if ((a && !a.n && !best) || (test.dream && r !== best)) return;
      A.count(c, q, a ? a.n : null, r === best, clock, (now() - r.at) / (T.PULL[r.p.k][0] + T.RESET)); if (r === best) mouseIcon(q.x + 64, q.y, true);
    });
    if (wait && scene === 'test' && ropes.some(function (r) { return T.hope(test.h, r, now()); })) text(c, 'WAIT...', 663, 303, 40, '#fff', { out: 15 });   // under the row of thieves: on the floor it would hide somebody. On the title there is the button
  }
  function mouseIcon(x, y, on) { c.save(); c.translate(x, y); c.lineWidth = 6; c.strokeStyle = INK; A.rr(c, -20, -30, 40, 60, 20); c.fillStyle = '#fff'; c.fill(); c.save(); c.clip(); c.fillStyle = on && Math.sin(clock * 14) > 0 ? PINK : '#cbbef0'; c.fillRect(-20, -30, 20, 26); c.restore(); c.stroke(); A.line(c, [-20, -4, 20, -4]); A.line(c, [0, -30, 0, -4]); c.restore(); }
  function runners(front) {
    runs.forEach(function (r, i) {
      if (r.gag) {   // smaller than in the game and side by side: there may be eight of them
        if (r.gag.up) return;
        if (r.gag.t < GAG && GAGS.front(r.gag) === front) { c.save(); if (r.gag.k === 'spinner') { c.translate(r.gag.x + (i % 3 - 1) * 190, 470); c.scale(.52, .52); c.translate(-Math.max(330, Math.min(1270, r.gag.x)), -470); } thud(GAGS.draw(c, r.gag, thiefOf(r), clock)); c.restore(); } return;
      }
      if (r.free) { if (!front && r.grab < GRAB) snatch(r, i); return; } if (front) return;
      var k = Math.max(test.t, test.hold); if (r.hit >= 0) k = Math.min(k, r.hit); var q = T.where(r, k, test.h.own), n = T.where(r, k + 4, test.h.own), mv = k >= r.from && Math.hypot(n.x - q.x, n.y - q.y) > 2, ph = (mv ? test.legs * 26 : clock * 13) + i;
      shadow(q.x, q.y + 40, 28); c.save(); c.translate(q.x, q.y - Math.abs(Math.sin(ph)) * (mv ? 9 : 7)); if (mv) c.rotate(Math.sin(ph) * .09);
      A.thief(c, thiefOf(r), { face: r.hit >= 0 || test.h.ropes.some(missed) ? 'panic' : 'ok', mv: mv, ph: ph, t: clock, lx: 1, ly: 0 }); c.restore();
    });
  }
  // Got through. He jumps for the loot, but it is too high for him. Every second one is given a coin, then they are gone.
  function snatch(r, i) {
    var q = r.a[r.a.length - 1], u = r.grab / GRAB, x = q.x + (T.GOAL.x - 44 - q.x) * Math.min(1, u * 2), y = q.y + 6 - Math.sin(Math.min(1, u * 1.7) * Math.PI) * 74; c.save(); c.translate(x, y); A.thief(c, thiefOf(r), { face: u < .6 ? 'panic' : i % 2 ? 'happy' : 'sad', t: clock, lx: 1, ly: -1 }); c.restore(); if (i % 2 && u > .45) A.coin(c, x, y - 92, 20);
  }
  function testUi() {
    var n = runs.length, a = clock - (test.pop || -9), k = 1 + Math.max(0, .3 - a) * .8, need = T.NIGHTS[night].stars; function seat(i) { return 663 + (i - (n - 1) / 2) * 106; }
    runs.forEach(function (r, i) { var u = r.gag ? r.gag.t - (r.gag.up ? FLY : 0) : -1, hit = u >= 0; c.save(); c.translate(seat(i), 196 + (hit || r.free ? 0 : Math.sin(clock * 5 + i) * 3)); A.suspect(c, thiefOf(r), r.cat ? 'COPYCAT' : name(r.n), hit ? 'hit' : r.free ? 'free' : '', clock, hit ? u : 9, r.cat && T.NIGHTS[r.night].loot); c.restore(); });
    c.save(); c.translate(1180, 146); c.save(); c.translate(0, (k - 1) * 40); c.scale(k, k); text(c, String(test.got), 0, 0, 140, YE, { out: 28 }); c.restore(); text(c, 'OF ' + n, 0, 86, 40, '#fff', { out: 12 }); c.restore();
    need.forEach(function (s, i) { var on = test.got >= s, since = on && test.got === s ? a : 9; bigStar(1300 + i * 82, 170, 38, on, since); text(c, s === n ? 'ALL' : s + '+', 1300 + i * 82, 240, 28, on ? YE : '#a294d0', { out: 9 }); });
    runs.forEach(function (r, i) {   // batted right into his own picture on the wall, and what he brings stands above it
      var g = r.gag, u = g && g.up ? g.t / FLY : 1, k = Math.sin(u * Math.PI), w = g && g.sum ? g.t - (g.up ? FLY : 0) : -1; if (w > .08 && w < 1.3) { c.save(); c.globalAlpha = Math.min(1, (1.3 - w) * 5); text(c, '+' + A.cash(T.PRICE), seat(i), (i % 2 ? 88 : 115) - w * 5, 28, TEAL, { out: 11 }); c.restore(); } if (u >= 1) return; c.save(); c.translate(g.x + (seat(i) - g.x) * u, g.y + (196 - g.y) * u - k * 40); c.rotate(g.t * 24); c.scale(1 + k * 1.1, 1 + k * 1.1); A.thief(c, thiefOf(r), { face: 'panic', t: clock }); c.restore();
    });
  }
  // A star to be won: an empty place, or gold with a jump. since: seconds since it was won
  function bigStar(x, y, r, on, since) { var k = on ? 1 + Math.max(0, .35 - since) * 2.6 : 1; c.save(); c.translate(x, y); c.rotate(on ? Math.sin(clock * 3 + x) * .06 : 0); A.star(c, 0, 0, (r + 9) * k, INK); A.star(c, 0, 0, r * k, on ? YE : '#5d4d99'); if (on) A.star(c, 0, 0, r * k * .55, '#ffe88f'); c.restore(); }

  // ---------- wall and top bar
  // The plan of the game: three treasures and an island. It hangs on the wall while he steals, stands on the cards, and is small in the top bar all the time.
  function planAt(at, o) { o.t = clock; A.plan(c, at.x, at.y, at.k, o); }
  function got(p) { return A.cash(T.reward(p)); }
  function frameFor() { c.fillStyle = 'rgba(20,10,50,.28)'; c.fillRect(-88, -118, 176, 236); c.lineWidth = 3; c.setLineDash([10, 9]); c.strokeStyle = 'rgba(255,255,255,.26)'; c.strokeRect(-88, -118, 176, 236); c.setLineDash([]); text(c, 'YOU?', 0, 4, 48, 'rgba(255,255,255,.3)'); }
  function wallClock() {
    var s = Math.max(0, Math.ceil(timer)), hot = s <= 5 && timer > 0, k = hot ? 1 + Math.abs(Math.sin(clock * 8)) * .08 : 1; c.save(); c.translate(1420, 192); c.scale(k, k);
    c.fillStyle = 'rgba(0,0,0,.3)'; c.beginPath(); c.arc(7, 9, 92, 0, 7); c.fill(); c.lineWidth = 12; c.strokeStyle = INK; c.beginPath(); c.arc(0, 0, 90, 0, 7); c.fillStyle = hot ? '#ffd9dd' : '#fff'; c.fill(); c.stroke();
    c.strokeStyle = hot ? A.RED : TEAL; c.beginPath(); c.arc(0, 0, 74, -1.571, -1.571 + 6.283 * Math.max(0, timer / (LIMIT[scene] || LIMIT.in))); c.stroke(); text(c, String(s), 0, 4, 84, hot ? A.RED : INK, { max: 124 }); c.restore();
  }
  // Which night, what is stolen already and what is still to come, and the three steps of tonight. It is there from the first second, so the end is always in sight.
  function bar(dt) {
    c.fillStyle = INK; c.fillRect(0, 0, W, 60); var step = { night: -1, in: 0, got: .5, trap: 1, test: 2, over: 3 }[scene], x = 492, sum = money(); text(c, 'NIGHT ' + (night + 1) + ' OF 3', 20, 32, 27, YE, { al: 'left', max: 212 });
    A.plan(c, 354, 31, .225, { t: clock, now: scene === 'over' && t > LAND ? -1 : night, got: scene === 'over' && t < LAND ? stolen().slice(0, night) : stolen(), bar: true });
    STEP.forEach(function (s, i) {
      var w = A.width(c, s, 23) + 58, on = i === step, done = i < step, bad = done && late && !i; c.fillStyle = on ? YE : bad ? '#5d2233' : done ? '#24544f' : '#2f2452'; A.rr(c, x, 8, w, 44, 14); c.fill(); A.dot(c, x + 24, 30, 14, on ? INK : bad ? '#ff9b9b' : done ? TEAL : '#4a3b78');
      text(c, bad ? 'X' : done ? '\u2713' : String(i + 1), x + 24, 32, 19, on ? YE : done ? INK : '#a294d0'); text(c, s, x + 44, 32, 23, on ? INK : bad ? '#ff9b9b' : done ? '#bff5ec' : '#8f80c0', { al: 'left' }); x += w; if (i === 2) return; c.fillStyle = done ? TEAL : '#4a3b78'; c.beginPath(); c.moveTo(x + 6, 21); c.lineTo(x + 18, 30); c.lineTo(x + 6, 39); c.fill(); x += 24;
    });
    till = Math.abs(sum - till) < 60 ? sum : till + (sum - till) * (1 - Math.pow(.004, dt)); c.save(); c.beginPath(); c.rect(1240, 0, 60, 60); c.clip(); c.translate(1270, 48); c.scale(.62, .62); A.thief(c, look(who), { face: gag ? 'dizzy' : 'ok', t: clock }); c.restore(); text(c, name(who), 1312, 17, 20, '#fff', { al: 'left', max: 270 }); text(c, 'REWARD ' + A.cash(till === sum ? sum : Math.round(till / 100) * 100), 1312, 42, 25, YE, { al: 'left', max: 270 });
  }
  // Slides out from behind the window, so the night sky stays free: that is where the cannon sends people.
  function drawCut(dt) {
    if (!cut) return; cut.t += dt; var D = 1.45; if (cut.t > D + .16) { cut = null; return; } var x = -760 * (1 - ease(cut.t / .16)) - 760 * Math.pow(Math.max(0, (cut.t - D) / .16), 2), col = A.SKIN[look(cut.n).col], i, a, w, L, two;
    c.save(); c.beginPath(); c.rect(246, 60, 1000, 270); c.clip(); c.translate(256 + x, 72); c.beginPath(); c.moveTo(0, 0); c.lineTo(720, 0); c.lineTo(640, 244); c.lineTo(0, 244); c.closePath(); c.lineWidth = 16; c.strokeStyle = INK; c.stroke(); c.save(); c.clip(); c.fillStyle = INK; c.fillRect(-60, 0, 800, 244); c.globalAlpha = .55; c.fillStyle = col; c.fillRect(-60, 0, 800, 244); c.globalAlpha = .35; c.fillStyle = '#fff';
    for (i = 0; i < 24; i++) { a = i / 24 * 6.283 + Math.floor(clock * 14) * .7; w = .03 + (i * 7 % 5) * .012; c.beginPath(); c.moveTo(150 + Math.cos(a) * 120, 130 + Math.sin(a) * 120); c.lineTo(150 + Math.cos(a - w) * 800, 130 + Math.sin(a - w) * 800); c.lineTo(150 + Math.cos(a + w) * 800, 130 + Math.sin(a + w) * 800); c.fill(); }
    c.globalAlpha = 1; c.translate(150, 172 + (cut.face === 'laugh' ? Math.abs(Math.sin(clock * 16)) * -9 : 0)); c.scale(2.35, 2.35); A.thief(c, look(cut.n), { face: cut.face, t: clock }); c.restore();
    L = cut.s.split(' '); two = cut.s.length > 9 && L.length > 1; (two ? [L[0], L.slice(1).join(' ')] : [cut.s]).forEach(function (s, n) { text(c, s, 470, (two ? 58 : 92) + n * 62, 58, '#fff', { out: 15, max: 330 }); }); text(c, cut.sub, cut.cash ? 380 : 462, two ? 194 : 170, cut.cash ? 36 : 40, YE, { out: 12, max: cut.cash ? 180 : 330 }); if (cut.cash) text(c, cut.cash, 562, two ? 194 : 170, 36, TEAL, { out: 12, max: 140 }); c.restore();
  }
  function drawBanner(dt) {   // keeps clear of the door and of the loot
    if (!banner) return; banner.t += dt; if (banner.t > banner.d) { banner = null; return; } var k = banner.t < .12 ? 1.6 - banner.t / .12 * .6 : 1;
    c.save(); c.globalAlpha = Math.min(1, (banner.d - banner.t) * 5); c.translate(870, 454); c.rotate(-.025); c.scale(k, k); text(c, banner.s, 0, 0, banner.s.length < 8 ? 150 : 92, banner.col, { out: 26, max: 960 }); if (banner.sub) text(c, banner.sub, 0, 78, 44, '#fff', { out: 15, max: 900 }); c.restore();
  }
  function button(b, s, col, size, left) {   // left: seconds that are left, in a circle
    var o = inside(b, mouse) ? 4 : 0, k = 1 + Math.sin(clock * 6) * .02, no = clock - nag < .5 ? Math.sin(clock * 50) * 8 : 0; c.save(); c.translate(b.x + b.w / 2 + no, b.y + b.h / 2); c.scale(k, k); c.fillStyle = INK; A.rr(c, -b.w / 2 - 4, -b.h / 2 + 8, b.w + 8, b.h, 26); c.fill();
    c.lineWidth = 7; c.strokeStyle = INK; A.rr(c, -b.w / 2, -b.h / 2 + o, b.w, b.h, 24); c.fillStyle = col; c.fill(); c.stroke(); if (left) { A.dot(c, b.w / 2 - 44, o, 27, INK); text(c, String(left), b.w / 2 - 44, 2 + o, 34, YE, { max: 42 }); } text(c, s, left ? -32 : 0, 3 + o, size, INK, { max: b.w - (left ? 124 : 40) }); c.restore();
  }

  // ---------- the cards between the nights. The plan stands in the middle of both, so it does not jump
  function dim(a) { c.fillStyle = 'rgba(16,8,38,' + a + ')'; c.fillRect(-20, -20, W + 40, H + 40); }
  function between(a, b, u) { return { x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u, k: a.k + (b.k - a.k) * u }; }
  // Small pictures of traps in a row. x: left edge, y: middle. Answers where it ends.
  function chips(x, y, list, col) { list.forEach(function (p) { c.lineWidth = 7; c.strokeStyle = INK; A.rr(c, x - 3, y - 47, 100, 94, 20); c.stroke(); A.rr(c, x, y - 44, 94, 88, 17); c.fillStyle = '#3c2c6c'; c.fill(); c.lineWidth = 5; c.strokeStyle = col; c.stroke(); c.save(); c.translate(x + 47, y); c.scale(1.24, 1.24); A.icon(c, p.k, look(p.n), 0, 0, clock); c.restore(); x += 106; }); return x + 8; }
  // Which night it is, how far the game has come, and what is new: the traps that are up tonight for the first time, and the ones he left himself.
  function nightCard() {
    var off = ease((t - CARD) / .45), k = 1 + Math.max(0, 1 - t * 6) * .5; dim(.8 * (1 - off)); planAt(off ? between(BIG, WALL, off) : between(night ? BIG : window.HOW.PLAN, BIG, ease(t / .4)), { now: night, got: stolen(), names: true }); if (off >= 1) return;
    c.save(); c.globalAlpha = 1 - off; c.translate(0, -off * 70); c.save(); c.translate(800, 208); c.scale(k, k); text(c, 'NIGHT ' + (night + 1) + ' OF 3', 0, 0, 120, YE, { out: 32, max: 1000 }); c.restore();
    if (night) {
      var a = '+' + fresh.length + ' TRAPS', b = own.length > 1 ? 'YOURS ARE STILL THERE' : 'YOURS IS STILL THERE', wa = fresh.length * 106 + 8 + A.width(c, a, 42), wb = own.length * 106 + 8 + A.width(c, b, 42), x = 800 - (wa + (own.length ? wb + 70 : 0)) / 2, y = 772;
      text(c, a, chips(x, y, fresh.map(function (f) { return f.p; }), '#8f80c0'), y + 2, 42, '#fff', { al: 'left', out: 13 }); if (own.length) text(c, b, chips(x + wa + 70, y, own, YE), y + 2, 42, YE, { al: 'left', out: 13 });
    }
    c.restore();
  }
  // The night is over: the stars, how many were caught, and tonight's treasure flies to its place. Then it goes on by itself, and the bar says where to.
  function overCard() {
    var r = log[night], last = night === 2, down = t >= LAND, k = 1 + Math.max(0, 1 - t * 6) * .6, head = 'NIGHT ' + (night + 1) + ' OF 3', i, s, u, x, y; dim(.82); c.save(); c.translate(770, 116); c.scale(k, k); text(c, head, 0, 0, 74, '#fff', { out: 22, max: 760 }); c.restore(); if (r.ok) A.mark(c, true, 770 + A.width(c, head, 74) / 2 + 60, 114, 33, t - .25);
    for (i = 0; i < 3; i++) { s = t - .45 - i * .24; if (i < r.stars && s >= 0 && lit === i) { lit++; snd('got', 2 + i * 3); shake = 8; confetti(800 + (i - 1) * 142, 236, 14); } bigStar(800 + (i - 1) * 142, i === 1 ? 226 : 236, 54, i < lit, s); }
    text(c, r.got === r.of ? 'ALL ' + r.of + ' CAUGHT!' : r.got + ' OF ' + r.of + ' CAUGHT', 800, 336, 56, r.got === r.of ? YE : '#fff', { out: 16, max: 900 });
    planAt(BIG, { now: !down ? night : last && t > LAND + .6 ? 3 : -1, got: down ? stolen() : stolen().slice(0, night), names: true, u: down ? t - LAND : undefined, away: r.ok && !down ? night : undefined });
    u = Math.max(0, (t - LAND + .6) / .6); if (r.ok && u > 0 && !down) { u = u * u * (3 - 2 * u); x = BIG.x + (night * 220 - 370) * BIG.k; y = BIG.y + 8 * BIG.k; c.save(); c.translate(TOP_STEP.x + (x - TOP_STEP.x) * u, TOP_STEP.y + (y - TOP_STEP.y) * u - Math.sin(u * Math.PI) * 190); c.rotate((1 - u) * 5); c.scale(1.1 + u * .9, 1.1 + u * .9); A.loot(c, loot(), clock); c.restore(); }
    if (down && !played) { played = true; snd(r.ok ? 'gem' : 'no'); if (r.ok) { shake = 10; for (i = 0; i < 9; i++) fx.push({ k: 's', x: BIG.x + (night * 220 - 370) * BIG.k, y: BIG.y, vx: Math.cos(i * .7) * 12, vy: Math.sin(i * .7) * 12, l: 1, r: 14 }); } }
    if (last) return;
    if (own.length && t > .9) { var one = own.length < 2, a = one ? 'YOUR TRAP STAYS.' : 'YOUR TRAPS STAY.', b = one ? 'DO NOT RUN INTO IT!' : 'DO NOT RUN INTO THEM!'; c.save(); c.globalAlpha = Math.min(1, (t - .9) * 5); x = 800 - (own.length * 106 + 8 + Math.max(A.width(c, a, 38), A.width(c, b, 32))) / 2; x = chips(x, 734, own, YE); text(c, a, x, 716, 38, YE, { al: 'left', out: 12 }); text(c, b, x, 758, 32, '#fff', { al: 'left', out: 11 }); c.restore(); }
    u = Math.min(1, t / OVER); c.fillStyle = INK; A.rr(c, 512, 808, 576, 62, 31); c.fill(); c.save(); A.rr(c, 520, 816, 560, 46, 23); c.clip(); c.fillStyle = '#4a3b78'; c.fillRect(520, 816, 560, 46); c.fillStyle = TEAL; c.fillRect(520, 816, 560 * u, 46); c.restore(); text(c, 'NIGHT ' + (night + 2), 800, 841, 34, '#fff', { out: 11 });
    c.save(); c.translate(1096, 838 + Math.sin(clock * 5) * 4); A.dot(c, 0, 0, 46, INK); A.dot(c, 0, 0, 39, '#6a55ad'); c.scale(.92, .92); A.loot(c, T.NIGHTS[night + 1].loot, clock); c.restore();
  }

  // ---------- scenes
  function card(i) { return { x: 452 + i * 240, y: 74, w: 220, h: 240 }; }
  function trapUi(dt) {
    offer.forEach(function (k, i) {
      var b = card(i), on = i === pick, shy = clock - nag < .5 ? Math.sin(clock * 50) * 7 : 0, o = inside(b, mouse) ? -6 : pick < 0 ? -Math.abs(Math.sin(clock * 3.2 - i * .7)) * 9 : 0, mid = b.x + b.w / 2 + shy; b.x += shy; c.fillStyle = 'rgba(0,0,0,.35)'; A.rr(c, b.x + 6, b.y + 8, b.w, b.h, 20); c.fill(); c.lineWidth = 7; c.strokeStyle = on ? '#fff' : INK; A.rr(c, b.x, b.y + o, b.w, b.h, 20); c.fillStyle = on ? YE : '#6a55ad'; c.fill(); c.stroke();
      c.save(); A.rr(c, b.x + 14, b.y + 14 + o, b.w - 28, 140, 12); c.fillStyle = '#3c2c6c'; c.fill(); c.clip(); c.translate(mid + (k === 'cannon' ? 44 : 0), b.y + 88 + o); c.scale(.56, .56); A.trap(c, { k: k, x: 0, y: 0 }, clock * 60, { t: clock, k: look(who), lx: 0, ly: 1 }); c.restore();
      text(c, T.KINDS[k].name, mid, b.y + 180 + o, 32, on ? INK : '#fff', { max: 190 }); text(c, WAY[k], mid, b.y + 214 + o, 19, on ? '#6a4b00' : '#d6cbf5', { max: 190 });
    });
    if (pick < 0) { text(c, 'PICK', 345, 150, 60, YE, { out: 16 }); text(c, 'ONE', 345, 208, 60, YE, { out: 16 }); arrow(352 + Math.abs(Math.sin(clock * 5)) * 12, 262, 1, 0, YE); if (clock - nag < 1.1) text(c, 'PICK ONE FIRST', Math.max(220, Math.min(1380, mouse.x)), Math.max(T.TOP + 40, mouse.y - 60), 36, '#fff', { out: 12 }); }
    var floor = mouse.y > T.TOP && !AUTO && plan && pick >= 0; cv.style.cursor = floor ? 'none' : 'pointer';
    if (floor) {
      var g = spot(offer[pick]); if (g) {   // jumps to the nearest free tile, like a magnet
        if (!ghost) ghost = { x: g.x, y: g.y }; var e = 1 - Math.pow(.0001, dt * 3); ghost.x += (g.x - ghost.x) * e; ghost.y += (g.y - ghost.y) * e;
        var at = { k: offer[pick], x: ghost.x, y: ghost.y }, there = passing(offer[pick], g), n = there.length, y = g.y > 600 ? ghost.y - 168 : ghost.y + 158, s = (n ? n === runs.length ? 'ALL ' + n : n + ' OF ' + runs.length : 'NOBODY') + (n > 1 ? ' RUN HERE' : ' RUNS HERE'), half = A.width(c, s, 36) / 2, x = Math.max(356 + half, Math.min(1404 - half, ghost.x));   // hides neither the gang nor the thief with the loot
        A.reach(c, at, clock); there.forEach(function (o) { A.prints(c, o.list, '#fff', o.cat ? 1.25 : 1, o.cat); }); A.trap(c, at, clock * 60, { t: clock, k: look(who), ghost: true, floor: true, lx: 0, ly: 1 });
        text(c, s, x, y, 36, n > runs.length * .6 ? YE : n > runs.length * .3 ? '#fff' : '#ff9b9b', { out: 12 }); text(c, 'CLICK TO PLACE', x, y + 38, 26, '#fff', { out: 9 }); A.dot(c, mouse.x, mouse.y, 7, '#fff');
      }
    }
  }
  // Which of them will run into a trap that stands here: their footprints inside its reach.
  function passing(k, g) {
    var key = k + g.x + ',' + g.y; if (aim.key !== key) { var p = { k: k, x: g.x, y: g.y }, them = T.passers(p, runs); aim = { key: key, list: tracks.filter(function (o) { return them.indexOf(o.run) >= 0; }).map(function (o) { return { cat: o.run.cat, list: o.list.filter(function (q) { return T.zone(p, q.x, q.y); }) }; }) }; } return aim.list;
  }
  function title() {
    var d = STORE.wanted(store, 2), i, x, w = [], sum = 0, on; c.fillStyle = 'rgba(20,10,46,.5)'; c.fillRect(0, 60, W, 266); c.fillStyle = INK; c.fillRect(0, 0, W, 60);
    c.save(); c.translate(800, 116); c.rotate(-.02 + Math.sin(clock * 2) * .006); text(c, 'LEAVE A TRAP', 0, 0, 104, YE, { out: 30, max: 1000 }); c.restore();
    SHOW.forEach(function (s, n) { w[n] = A.width(c, s, 28) + 30; sum += w[n]; }); x = 800 - sum / 2;
    SHOW.forEach(function (s, n) { on = demo.step === n; if (on) { c.fillStyle = INK; A.rr(c, x + 2, 168, w[n] - 4, 40, 14); c.fill(); } text(c, s, x + w[n] / 2, 189, 28, on ? YE : 'rgba(255,255,255,.62)', on ? null : { out: 8 }); x += w[n]; });
    for (i = 0; i < 2; i++) { if (!i && !d[0]) continue; c.save(); c.translate(i ? 1404 : 114, 190); c.rotate(i ? .05 : -.05); if (d[i]) A.poster(c, { look: look(d[i].n), name: name(d[i].n), k: d[i].k, got: got(d[i]) }, clock); else frameFor(); c.restore(); }
    text(c, (STORE.demo ? 'SAMPLE DAY, SIMULATED VISITORS      ' : '') + (store.plays ? 'THIEVES TODAY  ' + store.plays + '      FALLS TODAY  ' + store.falls : 'THE TROPHY ROOM IS OPEN'), 760, 32, 24, '#cbbef0', { max: 1380 });
    icons(); button(CTA, 'CLICK TO STEAL', TEAL, 42); text(c, '1 PLAYER  \u00b7  3 NIGHTS  \u00b7  2 MINUTES', 800, 309, 26, '#fff', { out: 9, max: 760 });
  }
  // ---------- the security camera: one fall of today on the title, the best one of your own at the end
  function tv(clip, s, b, n) { return TV.draw(c, clip, s, b, { look: look, name: name }, clock, K, n); }
  function camera() {
    var p = demo.clip, z, x = 1262; c.fillStyle = 'rgba(20,10,46,.7)'; c.fillRect(-20, 326, W + 40, 594); z = tv(p, demo.t, { x: 52, y: 360, w: 860, h: 484 }); text(c, 'CAUGHT ON CAMERA', x, 388, 48, '#fff', { max: 600, out: 14 });
    c.save(); c.translate(x, 566); c.scale(1.62, 1.62); A.bust(c, look(p.v), { face: z.fell ? 'dizzy' : 'ok', t: clock }); c.restore(); text(c, name(p.v), x, 628, 42, '#fff', { max: 600 });
    if (z.fell) { text(c, TV.DID[p.traps[0].k], x, 672, 25, TEAL, { max: 600 }); text(c, TV.whose(p, name), x, 706, 32, TEAL, { max: 600 }); } TV.lines(c, p, x, 778, 54, z.line, 600);
  }
  // Answers how far the poster has gone to make room (0 to 1).
  function replay() {
    var r = reel[0], s = t - NUMBERS - 4, p, end, u, z; if (!r || s < -.4) return 0; p = r.clip; end = TV.length(p); if (s > end + .4) return 0; u = Math.min(ease((s + .4) / .5), ease((end + .4 - s) / .4)); if (!played && s >= TV.hitAt(p)) { played = true; snd(p.traps[0].k); }
    c.save(); c.translate(0, (1 - u) * 960); text(c, 'THE CAMERA SAW YOU', 242, 232, 31, '#fff', { max: 440, out: 11 }); A.rr(c, 16, 256, 452, 262, 22); c.fillStyle = INK; c.fill(); z = tv(p, Math.max(0, Math.min(end, s)), { x: 28, y: 268, w: 428, h: 238 }, r.night); A.rr(c, 22, 262, 440, 250, 17); c.lineWidth = 11; c.strokeStyle = '#8f80c0'; c.stroke(); TV.lines(c, p, 242, 560, 38, z.line, 440); c.restore(); return u;   // in a frame like a television, so nobody takes it for a new game
  }

  // ---------- THE END: a beach, and everything he stole. A few seconds of that alone, then the numbers. One button, and it leads to the title
  function verdict() { var a = score[0], b = score[1]; return !a ? 'NO TREASURE, NO PLACE' : b === 1 ? 'THE FIRST THIEF OF THE DAY!' : 'NO. ' + a + ' OF ' + b + ' TODAY'; }   // only who stole something is wanted
  function ending() {
    var u = t - NUMBERS, s = t - 1.1, left = Math.ceil(END - t), all = 0, got_ = 0, of = 0, x, y, k; log.forEach(function (r) { all += r.stars; got_ += r.got; of += r.of; }); BEACH.draw(c, t, clock, look(who), stolen());
    if (s > 0) { y = s < .3 ? -620 * (1 - s / .3 * (s / .3)) : -Math.abs(Math.sin((s - .3) * 7)) * 46 * Math.max(0, 1 - (s - .3) * 1.5); if (s > .3 && !popped) { popped = clock; shake = 18; snd('stamp'); } k = popped ? 1 + Math.max(0, .18 - (clock - popped)) * .9 : 1; c.save(); c.translate(800, 112 + y); c.scale(k, 2 - k); text(c, 'THE END', 0, 0, 128, YE, { out: 34, max: 700 }); c.restore(); }
    if (u <= 0) return; k = replay() * -980; y = 1 - ease(u / .45);
    c.save(); c.translate(236, 420 + k - y * 760); c.rotate(-.035); c.scale(1.84, 1.84); var best = T.finest(own); A.poster(c, { look: look(who), name: name(who), k: best && best.k, got: best && A.cash(money()), face: all > 4 ? 'smug' : 'sad' }, clock); c.restore(); if (best && u > 1) { c.save(); c.translate(0, k); text(c, 'YOUR BEST TRAP STAYS', 236, 690, 27, '#fff', { out: 11, max: 420 }); text(c, 'FOR THE NEXT PLAYERS', 236, 724, 27, '#fff', { out: 11, max: 420 }); c.restore(); }
    if (lit < all && u > .7 + lit * .15) { lit++; snd('got', lit); } BEACH.sign(c, 1336, 452 + y * 620, { stars: log.map(function (r) { return r.stars; }), lit: lit, since: u - .55 - lit * .15, got: stolen(), caught: got_, of: of, title: u > 1 + all * .15 ? WHO.title(all) : '', place: u > 1.2 + all * .15 ? verdict() : '' }, clock);
    if (shown) { x = BACK.x + BACK.w / 2; y = BACK.y + BACK.h / 2; k = ease((clock - shown) / .2); c.save(); c.translate(x, y); c.scale(k, k); c.translate(-x, -y); button(BACK, 'BACK TO THE TITLE', TEAL, 36, left <= 10 ? Math.max(1, left) : 0); c.restore(); }
  }
  function holding() {
    if (!holdR) return; var h = Math.min(1, (clock - holdR) / 2), day_ = scene === 'attract'; c.fillStyle = INK; A.rr(c, 560, 560, 480, 110, 20); c.fill(); text(c, day_ ? 'KEEP HOLDING R: NEW DAY' : 'KEEP HOLDING R: BACK TO THE TITLE', 800, 596, 28, '#fff', { max: 440 }); c.fillStyle = '#4a3b78'; c.fillRect(600, 624, 400, 20); c.fillStyle = YE; c.fillRect(600, 624, 400 * h, 20);
    if (h < 1) return; holdR = 0; if (day_) STORE.save(STORE.blank()); toAttract(); if (day_) say('A NEW DAY', 'NOBODY HAS BEEN HERE YET', 2);   // a game that is broken off leaves no trace
  }
  function icons() {
    c.lineJoin = c.lineCap = 'round'; c.strokeStyle = '#a294d0'; c.lineWidth = 5; [[0, 0, 1, 1], [44, 0, -1, 1], [44, 44, -1, -1], [0, 44, 1, -1]].forEach(function (p) { var x = FULL.x + p[0], y = FULL.y + p[1]; A.line(c, [x + p[2] * 13, y, x, y, x, y + p[3] * 13]); });
    var x = SOUND.x, y = SOUND.y + 22; c.fillStyle = '#a294d0'; c.beginPath(); c.moveTo(x + 4, y - 7); c.lineTo(x + 13, y - 7); c.lineTo(x + 24, y - 16); c.lineTo(x + 24, y + 16); c.lineTo(x + 13, y + 7); c.lineTo(x + 4, y + 7); c.closePath(); c.fill(); if (SFX.muted()) { A.line(c, [x + 31, y - 7, x + 42, y + 7]); A.line(c, [x + 42, y - 7, x + 31, y + 7]); } else { c.beginPath(); c.arc(x + 26, y, 9, -.9, .9); c.stroke(); c.beginPath(); c.arc(x + 26, y, 17, -.9, .9); c.stroke(); }
  }
  // Up on the wall, so nobody loses sight of the floor.
  function still(end) { c.fillStyle = 'rgba(16,8,38,.86)'; A.rr(c, 440, 312, 720, 54, 18); c.fill(); text(c, 'ARE YOU STILL THERE?  MOVE THE MOUSE  ' + Math.max(1, Math.ceil((end || AWAY) - idle)), 800, 341, 32, YE, { max: 690 }); }

  // ---------- main loop
  function update(dt) {
    acc += dt; while (acc >= 1 / 60) { acc -= 1 / 60; step(); } al = acc * 60; idle += dt; sorry -= dt; if (scene === 'attract') playDemo(dt);
    if (scene === 'in' ? t > .3 : scene === 'night' || scene === 'got' || scene === 'trap') prepare(scene === 'in' ? 2 : scene === 'trap' ? 7 : 4, scene !== 'in'); if (scene === 'got' && t > 1.3) toTrap();
    if (scene === 'night') { fresh.forEach(function (f, i) { if (!f.down && t > CARD + i * .12 + .26) { f.down = true; snd('place'); shake = 10; puff(f.p.x, f.p.y + 34, '#cbbef0', 9); } }); if (t > CARD + DROP) toIn(); }
    if (gag) { gag.t += dt; if (gag.t > GAG) rise(); }
    if (timer > 0 && scene !== 'got' && !(gag && falls <= FREE_FALLS)) {
      var before = Math.ceil(timer); timer -= dt; if (Math.ceil(timer) < before && timer < 5) snd('tick');
      if (timer <= 0) { if (scene === 'in') { late = true; won = clock; toTrap(); } else { if (!plan) plan = survey(offer); drop(); } }   // whoever only looked at the floor plan does not lose the game for it. If nobody is there, the next night will notice
    }
    if (AUTO && scene === 'trap' && t > 2.6 && plan) auto(); if (scene === 'test') runTest(dt); if (scene === 'over' && t > OVER) next();
    if (!AUTO && idle > AWAY && scene === 'in') { save(); toAttract(); }   // walked away: a game that is not finished counts for nothing
    if (scene === 'how' && idle > 28) toAttract();
    if (scene === 'end' && !shown && t > NUMBERS + 1.4 + .15 * log.reduce(function (n, r) { return n + r.stars; }, 0) && clock - clicked > CALM) shown = clock; if (scene === 'end' && t > END) toAttract();
  }
  function draw(dt) {
    paint(); c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(bg, 0, 0); c.setTransform(K, 0, 0, K, 0, 0); c.save(); if (shake > .5) { c.translate((Math.random() - .5) * shake, (Math.random() - .5) * shake); shake *= Math.pow(.86, dt * 60); }
    if (scene === 'end') { ending(); effects(dt); holding(); c.restore(); return; }
    if (scene === 'how') { dim(.72); window.HOW.draw(c, t, clock, t + skip); button(START, 'START', TEAL, 58); if (idle > 20) still(28); holding(); c.restore(); return; }
    var steal = scene === 'in' || scene === 'got'; if (steal) planAt(WALL, { now: night, got: stolen(), names: true, price: T.prize(falls) }); if (steal || scene === 'trap') wallClock(); if (scene === 'attract' && demo.step === 3) camera(); else world(dt);
    if (scene === 'trap') trapUi(dt); if (scene === 'test' && test) testUi(); if (scene === 'attract') title(); if (gag && GAGS.front(gag)) thud(GAGS.draw(c, gag, look(who), clock)); if (scene === 'in' && !AUTO) lampRing();
    if (scene === 'night') { nightCard(); effects(0); } if (scene === 'over') { overCard(); effects(0); } if (scene !== 'attract') bar(dt); drawCut(dt); drawBanner(dt); if (!AUTO && idle > 10 && scene === 'in') still(); holding(); c.restore();
  }
  var last = performance.now();
  function frame(now_) { var dt = Math.max(0, Math.min(.1, (now_ - last) / 1000)); last = now_; clock += dt; t += dt; if (inking.length) inking.shift()(); update(dt); draw(dt); requestAnimationFrame(frame); }
  Object.defineProperty(window, '__LT', { get: function () {
    var known = plan ? Array.from(plan.known[offer[Math.max(0, pick)]]) : null, z = test, list = scene === 'test' && z ? numbers() : [];
    return { scene: scene, t: +t.toFixed(2), night: night, who: name(who), timer: +timer.toFixed(1), falls: falls, late: late, slow: slow(), cash: money(), log: log.map(function (r) { return Object.assign({}, r); }), ways: ways.slice(), tick: rt, traps: room(), own: own.slice(), fresh: fresh.length, held: held, gag: gag && gag.k, x: Math.round(me.x), y: Math.round(me.y), offer: offer, pick: pick, pass: aim.list ? aim.list.length : -1, banner: banner && banner.s,
      thieves: runs ? runs.map(function (g) { return { n: g.n, cat: g.cat, hit: g.hit, by: g.by && g.hit >= 0 ? own.indexOf(g.by.p) : -1 }; }) : [], got: z ? z.got : -1, run: z ? now() : -1, ready: !!z && scene === 'test' && live() && list.length > 0, reach: list.length ? (bright() || { n: 0 }).n : 0, numbers: list.map(function (a) { return { rope: z.h.ropes.indexOf(a.r), n: a.n, t: a.t }; }), ropes: z ? z.h.ropes.map(function (r) { return { at: r.at, due: r.due }; }) : [],
      buttons: !!shown && scene === 'end', lit: lit, rank: score, idle: +idle.toFixed(1), walks: store.walks.length, room: store.room.length, plays: store.plays, demo: demo && demo.step, free: known ? known.filter(function (v) { return v > 0; }).length : -1, unknown: known ? known.filter(function (v) { return !v || v === 2; }).length : -1 };
  } });
  toAttract(); if (q.get('start') === 'play') begin(); requestAnimationFrame(frame);
})();
