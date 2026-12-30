// Scenes, input, comedy and camera. Rules live in core.js, drawing in art.js.
(function () {
  'use strict';
  var T = window.TO, A = window.ART, N = window.NEWS, STORE = window.STORE, PRESS = window.PRESS, W = T.W, H = T.H, INK = A.INK, YE = A.YELLOW, OR = A.ORANGE, GREEN = A.GREEN, RED = A.RED, text = A.text;
  var cv = document.getElementById('c'), c = cv.getContext('2d'), K = 1, q = new URLSearchParams(location.search), AUTO = q.has('auto'), TRIES = Math.max(1, +q.get('auto') || 5);
  var PLAN = [18, 22, 28], THINK = [10, 5, 5], PAUSE = 10, AIM = 2.2, ASK = 20, LEAVE = 8, INTRO_T = [0, 3.6, 4.4], ROUNDS = 3, STROKE = .45, PW = 560, PH = 350, FAR = T.SPEED * T.LIMIT * .92;   // FAR: longest run that fits into the time
  var GO = { x: 1266, y: 12, w: 314, h: 84 }, CTA = { x: 530, y: 766, w: 540, h: 100 }, AGAIN = { x: 1150, y: 716, w: 400, h: 110 }, FULL = { x: 1540, y: 14, w: 46, h: 46 }, SOUND = { x: 1478, y: 14, w: 46, h: 46 }, OVER = { x: 1296, y: 848, w: 288, h: 44 }, CARD = { x: 1196, y: 250, w: 308, h: 366 }, KEEP = { x: 1196, y: 842, w: 308, h: 44 };   // ASK: after so long without the mouse somebody is asked for, LEAVE: so long later the machine is free again
  var scene = 'attract', t = 0, clock = 0, seed = 1, round = 0, S, g, plans = [], look = null, duo = {}, crowded = false, full = null, hand = null, hint = null, lane = null, store = STORE.load();
  var acc = 0, al = 1, slow = 0, crawl = false, freeze = 0, drama = false, endT = 0, demoN = 0, log = [], points = [], front = null, turn = {}, shots = {}, notes = {}, snaps = [];
  var drag = -1, grab = null, mouse = { x: -99, y: -99 }, tooFar = -9, deny = -9, holdR = 0, shown = 0, began = 0, still = 0, gone = 0, asked = false, sure = -9;   // sure: START OVER was pressed once. began: when the first line was started. still: seconds without the mouse, in whatever scene. gone: how long the question has been on the screen. asked: GO was pressed although somebody had no line
  var stop = null, from = [], called = false, alarm = 0, fresh = false, need = [], fate = null, cried = {};   // cried: who has called in this round. stop: the timeout that is shown on the title. from: where the lines start. called: the timeout of this round is used up. fate: who will be lost next, and when. alarm: when he called for help. fresh: a line was changed in the timeout. need: who would have been lost when time stopped
  var hit = {}, cnt = {}, fly = null, seenRule = {}, warn = {}, guide = null, seek = null, chat = 0, chatN = 0, me = 'YOU';   // hit, cnt: when and how often each rule fired; fly: the card on its way
  var fx = [], bub = [], cut = null, coach = { face: 'calm', s: '', t: 0 }, big = null, hype = 0, shake = 0, cam = { x: 800, y: 500, z: 1 };

  // ---------- helpers
  // The window as the document knows it. innerWidth is no good: on Android it counts the canvas as long as that is wider than the screen.
  function fit() { var d = document.documentElement, k = Math.min(d.clientWidth / W, d.clientHeight / H); cv.style.width = W * k + 'px'; cv.style.height = H * k + 'px'; K = Math.max(1, Math.min(2, k * (window.devicePixelRatio || 1))); cv.width = Math.round(W * K); cv.height = Math.round(H * K); }
  addEventListener('resize', fit); fit();
  function pos(e) { var r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height }; }
  function inside(b, p) { return p.x > b.x && p.x < b.x + b.w && p.y > b.y && p.y < b.y + b.h; }
  function ease(u) { return 1 - Math.pow(1 - Math.max(0, Math.min(1, u)), 3); }
  function at(o) { return o.px === undefined ? { x: o.x, y: o.y } : { x: o.px + (o.x - o.px) * al, y: o.py + (o.y - o.py) * al }; }
  function say(face, s, d) { coach = { face: face, s: scene === 'run' && (cut || fly) ? '' : s, t: d || 1.5 }; }
  function one(key, list) { turn[key] = (turn[key] === undefined ? Math.floor(Math.random() * list.length) : turn[key] + 1) % list.length; return list[turn[key]]; }   // cycles, so a line never repeats twice in a row
  function shout(s, col, d, sub) { big = { s: s, col: col || YE, t: 0, d: d || 1.2, sub: sub }; }
  // How many things there are to read right now.
  function texts() { return (coach.t > .3 && coach.s ? 1 : 0) + bub.filter(function (b) { return b.t < 1.1; }).length + fx.filter(function (f) { return f.k === 't' && f.l > .3; }).length + (cut ? 1 : 0) + (fly ? 1 : 0); }
  // One speech bubble at a time, or one and its answer. A new one waits for nobody: it is dropped.
  function bubble(o, s, wait) { bub = bub.filter(function (b) { return b.o !== o; }); if (!wait && scene === 'run' && (cut || fly || texts() > 1 || bub.some(function (b) { return b.t < .8; }))) return; if (wait && scene === 'run' && t > 1 && !bub.length) return; if (bub.length > 1 && bub[0].t > .5) bub.shift(); if (fx.some(function (f) { return f.k === 't' && f.l > .55 && Math.abs(f.x - o.x) < 240 && Math.abs(f.y - o.y + 88) < 80; })) return; if (bub.length < 2) bub.push({ o: o, s: s, t: -(wait || 0) }); }
  function pins() { return (mid() ? T.field(g) : S).rivals.some(function (v) { return v.kind === 'bowler'; }); }

  // ---------- flow
  function clean() { fx = []; bub = []; cut = big = fly = null; hit = {}; cnt = {}; slow = freeze = shake = 0; drama = false; snaps = []; cam = { x: 800, y: 500, z: 1 }; endT = 0; acc = 0; al = 1; }
  function explain() { SFX.unlock(); SFX.play('tap'); scene = 'how'; t = still = gone = 0; }   // how to play, in pictures: it waits for a click
  function begin() { SFX.unlock(); SFX.play('tap'); store = STORE.load(); round = 0; log = []; points = []; shots = {}; notes = {}; front = null; lane = null; seenRule = {}; me = STORE.name(store.plays + 1); still = gone = 0; seed = +q.get('seed') || STORE.field(window.FIELDS); startRound(); }
  function startRound() {
    clean(); S = T.setup(seed, round, lane); plans = S.runners.map(function () { return []; }); from = starts(S); called = fresh = false; alarm = 0; need = []; fate = null; cried = {}; relook(); g = T.create(S, plans); t = 0; drag = -1; grab = null; hand = null; tooFar = deny = -9; shown = began = 0; asked = false; sure = -9;
    full = AUTO ? T.botPlan(S, TRIES, seed + round).plans : null; chat = 0; seek = null; hint = AUTO || log.some(function (l) { return l.pair; }) ? null : demoHand(); say(round ? 'yell' : 'calm', '', 0); scene = round ? 'intro' : 'plan'; if (round === 2) SFX.play('bark'); else if (round) SFX.play('aim');
    if (!round && !AUTO) shout('GET THEM HOME!', YE, AIM, 'DRAW A LINE FOR EACH PLAYER');   // the goal and what to do, before anything else
    log.push({ n: S.runners.length, home: 0, ev: {}, slept: false, starCaught: false, dragged: false, strike: 0, pair: false });
  }
  function mid() { return scene === 'timeout' || (scene === 'attract' && !!stop && stop.on); }   // time stands still
  function starts(o) { return o.runners.map(function (r) { return [r.x, r.y]; }); }
  function left() { return scene === 'timeout' ? Math.max(0, PAUSE - t) : began ? Math.max(0, PLAN[round] - (t - began)) : PLAN[round]; }
  function missing() { return S.runners.map(function (r, i) { return i; }).filter(function (i) { return !plans[i].length; }); }
  function go() {
    var lost = missing(), none = !AUTO && lost.length === plans.length;   // no line at all: they make something up
    if (full) { sketch(full, 99); full = null; } drag = -1; grab = null; log[round].pair = S.runners.some(function (r, i) { return paired(i); });
    g = T.create(S, none ? null : plans); doom(); scene = 'run'; t = 0; clean(); SFX.play('whistle'); shout(none ? 'NO PLAN?' : 'GO!', '#fff', none ? 1.2 : .7, none ? 'THEN THEY DO WHAT THEY LIKE' : ''); say('yell', '', 1.2); if (!none) lost.slice(0, 2).forEach(function (i, n) { bubble(g.runners[i], n ? 'ME TOO?' : 'WHAT ABOUT ME?', .5 + n * .5); });
  }
  // The timeout: once a round everything stands still, and whoever is still on the field can be sent another way.
  function canCall() { return scene === 'run' && !AUTO && !called && t > 1 && !g.done && g.runners.some(T.onField); }
  // Nothing here is left to chance, so the game knows who will be lost next. He calls for help before it happens.
  function doom() { fate = T.ahead(g).lost.filter(function (o) { return !cried[o.r]; }).sort(function (a, b) { return a.tick - b.tick; })[0] || null; }
  function cry() { cried[fate.r] = true; bub = []; fx = fx.filter(function (f) { return f.k !== 't'; }); cut = fly = null; bubble(g.runners[fate.r], one('help', ['COACH!!', 'COACH! HELP!', 'COACH! DO SOMETHING!'])); }
  function timeout() {
    var p, w; need = T.ahead(g).lost.map(function (o) { return o.r; }); T.listen(g); p = T.rest(g); log[round].called = true; called = true; w = g.runners[need[0]]; if (w) snap('timeout', w.x + 60, w.y - 10, 0, 1.6); scene = 'timeout'; t = slow = freeze = 0; cut = fly = big = null; bub = []; cam.hold = 0; drag = -1; grab = guide = null; asked = fresh = false; tooFar = -9;
    from = starts(g); plans = p.map(function (l) { return l || []; }); relook(); SFX.play('whistle'); shout('TIMEOUT!', YE, .8); w = look.lost[0] || mouse; big.y = w.y > 500 ? 300 : 690; say('yell', '', 1.5);
    var them = g.runners.filter(T.awake); if (need.length) them = g.runners.filter(function (r) { return need.indexOf(r.id) >= 0 && r.st !== 'sleep'; }).concat(them); if (them.length) bubble(them[0], one('stop', ['WHAT NOW, COACH?', 'WE ARE LISTENING!', 'COACH?!']), .5); them = g.rivals.filter(function (v) { return v.st !== 'out'; }); if (them.length) bubble(them[round % them.length], one('unfair', ['HEY! NOT FAIR!', 'I NEARLY HAD THEM!', 'IS THAT ALLOWED?']), 1.1);
  }
  function resume() { scene = 'run'; t = 1; drag = -1; grab = null; bub = []; acc = 0; al = 1; doom(); SFX.play('whistle'); shout('GO!', '#fff', .6); var r = g.runners.filter(T.awake)[0]; if (r) bubble(r, one('yes', ['YES, COACH!', 'OK, COACH!', 'ON OUR WAY!'])); }
  function worth() { return T.score(g) * (round === ROUNDS - 1 ? 2 : 1); }   // the last round counts double: nobody is out of it early
  // Why somebody did not get home, and what to try next. It looks at what this player went through, so nobody is told what they did anyway.
  function lesson1() {
    var L = log[round], why = {}, best = '', apart = 'GIVE EVERYBODY A BUDDY!';
    g.runners.forEach(function (r) {
      var n = T.KINDS[r.kind].name, s = r.st === 'home' ? '' : r.st === 'stay' ? 'NO LINE, NO RUN.  DRAW ONE FOR EVERYBODY!' : r.st === 'sleep' ? 'SLEEPY WENT AFK.  HE NEEDS A BUDDY!' : T.awake(r) ? 'OUT OF TIME.  DRAW SHORTER RUNS!'
        : r.why === 'crowd' ? '3 TOGETHER = PINS.  SPLIT THEM INTO TWOS!' : r.why === 'lane' ? 'THAT WAS THE LANE OF THE BALL.  ONLY ANGRY KICKS IT BACK!' : r.why === 'bite' ? 'THE DOG BITES EVERYBODY.  GO ROUND HIS CIRCLE!'
        : r.mate ? n + ' LOST THE OTHERS.  DRAW THE LINES CLOSER!' : L.pair ? n + ' WAS STILL ALONE.  ' + apart : 'ALONE = CAUGHT.  ' + apart;
      if (s) why[s] = (why[s] || 0) + 1;
    });
    Object.keys(why).forEach(function (k) { if (!best || why[k] > why[best]) best = k; });
    if (best && alarm && !called && !log.some(function (l) { return l.told; })) { L.told = true; return 'THEY CALLED FOR HELP.  CLICK = TIMEOUT!'; } return best;   // said once: the reason comes next time
  }
  function endRound() {
    var L = log[round], n = worth(), all = g.home === L.n; L.home = g.home; lane = g.ran; L.saved = need.filter(function (i) { return g.runners[i].st === 'home'; }).length; L.slept = g.runners.some(function (r) { return r.st === 'sleep'; }); L.dragged = g.runners.some(function (r) { return r.hauled && r.st === 'home'; }); points.push(n);
    if (all) { SFX.play('all'); hype = 1.4; } say(all ? 'joy' : g.home * 2 >= L.n ? 'calm' : 'palm', all ? 'I LOVE THIS TEAM!' : g.home ? one('end', ['WE CAN WORK WITH THAT.', 'COULD BE WORSE.', 'I HAVE NOTES.']) : 'I NEED A HOLIDAY.', 3);
    if (g.late) SFX.play('time'); shout(all ? 'EVERYONE HOME!' : (g.late ? 'TIME!  ' : '') + (g.home ? g.home + ' OF ' + L.n + ' HOME' : 'NOBODY HOME'), all ? YE : '#fff', all ? 2.6 : 3.3, '+' + n + (round === ROUNDS - 1 ? '  (DOUBLE)' : '')); big.tip = lesson1();
  }
  function finish() {
    var home = 0, total = 0, sc = points.reduce(function (a, b) { return a + b; }, 0), you = { n: store.plays + 1, rank: 0, of: 0, gap: 0 }; log.forEach(function (d) { home += d.home; total += d.n; }); if (!AUTO) you = STORE.add(store, sc);
    var story = N.pick(log, seed + you.n, function (k) { return !!shots[k]; }, store.news && store.news.head), key = [story.shot, 'bonk', 'home', 'caught'].filter(function (k) { return shots[k]; })[0], pic = key ? shots[key] : null, url = '';
    front = { n: you.n, name: STORE.name(you.n), score: sc, home: home, total: total, head: story.head, cap: story.cap, quote: N.quote(home, total), stars: N.stars(sc), photo: pic, top: store.top.slice(), me: store.top.findIndex(function (r) { return r.n === you.n; }), rank: you.rank, of: you.of, gap: you.gap }; front.ticket = PRESS.ticket(front, story, notes[key]);
    if (!AUTO) { try { url = pic ? pic.toDataURL('image/jpeg', .62) : ''; } catch (e) { url = ''; } store.news = Object.assign({}, front, { photo: url, top: null }); if (!STORE.save(store)) { store.news = null; STORE.save(store); } }
    clean(); scene = 'news'; t = 0; SFX.play('paper'); say(front.stars >= 4 || (you.rank > 0 && you.rank <= 5 && home) ? 'joy' : front.stars >= 3 ? 'calm' : 'palm', '', 0);
  }
  // On the title: the hand calls the timeout, draws two new lines, and they run on.
  function showStop(dt) {
    var u = stop.t += dt, k, r, f, o; if (!stop.on) { stop.on = true; T.listen(g); plans = T.rest(g).map(function (l) { return l || []; }); from = starts(g); SFX.play('whistle'); relook(); } hand = null; if (u < .7) { r = g.runners[stop.ids[0]]; hand = [r.x + 6, r.y + 4]; return; }
    for (k = 0; k < 2; k++) { f = (u - .7 - k * .9) / .8; if (f <= 0) break; r = stop.ids[k]; o = part([from[r]].concat(stop.lines[r]), Math.min(1, f)); plans[r] = o.slice(1); T.redraw(g, r, plans[r]); if (f < 1) hand = o[o.length - 1]; } relook();
    if (u > 3.3) { stop = null; hand = null; }
  }
  function toAttract() { store = STORE.load(); scene = 'attract'; t = 0; SFX.crowd(0); demo(); }
  // The title screen plays runs that go wrong until the coach calls a timeout (js/demos.js).
  function demo() {
    clean(); cried = {}; var o = window.DEMOS[demoN++ % window.DEMOS.length]; S = T.setup(o.s, o.d, null); full = o.p; stop = { at: o.at, ids: o.ids, lines: o.r, on: false, t: 0 };
    plans = S.runners.map(function () { return []; }); from = starts(S); relook(); g = T.create(S, plans); t = 0; hand = null; hint = null;
  }

  // ---------- input
  function path(i) { var p = [from[i]].concat(plans[i]), l = p[p.length - 1]; if (l[0] < T.GOAL_X) p.push([T.GOAL_X, l[1]]); return p; }
  function far(i, x, y) { var p = [from[i]].concat(plans[i], [[x, y]], x < T.GOAL_X ? [[T.GOAL_X, y]] : []), n = scene === 'timeout' ? g.tick * T.SPEED : 0; for (var k = 1; k < p.length; k++) n += Math.hypot(p[k][0] - p[k - 1][0], p[k][1] - p[k - 1][1]); return n > FAR; }
  // The drawn line under the mouse, and how many of its points come before that place.
  function onLine(p) {
    var best = null, top = 26; plans.forEach(function (l, i) { if (!l.length) return; path(i).forEach(function (b, k, all) { if (!k) return; var a = all[k - 1], dx = b[0] - a[0], dy = b[1] - a[1], u = Math.max(0, Math.min(1, ((p.x - a[0]) * dx + (p.y - a[1]) * dy) / (dx * dx + dy * dy || 1))), x = a[0] + dx * u, y = a[1] + dy * u, d = Math.hypot(p.x - x, p.y - y); if (d < top) { top = d; best = { i: i, cut: k - 1, x: x, y: y }; } }); });
    return best;
  }
  function canOver() { return scene === 'plan' && round > 0 && !AUTO; }   // somebody walked away in the middle, and the next one is here
  cv.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  cv.addEventListener('pointermove', function (e) {
    mouse = pos(e); still = 0; if (scene !== 'plan' && scene !== 'timeout') return;
    if (grab && Math.hypot(mouse.x - grab.x, mouse.y - grab.y) > 26) { drag = grab.i; if (!began) { began = t; big = null; } plans[drag] = grab.cut === undefined ? [] : plans[drag].slice(0, grab.cut); grab = null; guide = null; fresh = true; relook(); }   // a click alone never wipes a line
    if (drag < 0) return; var P = plans[drag], l = P.length ? { x: P[P.length - 1][0], y: P[P.length - 1][1] } : { x: from[drag][0], y: from[drag][1] }, x = Math.max(90, Math.min(T.GOAL_X, mouse.x)), y = Math.max(T.TOP, Math.min(T.BOT, mouse.y));
    if (Math.hypot(mouse.x - l.x, mouse.y - l.y) <= 30) return; if (P.length >= 140 || far(drag, x, y)) { tooFar = clock; return; } P.push([x, y]); relook(); if (x >= T.GOAL_X) drop();   // home: the line is finished
  });
  cv.addEventListener('pointerdown', function (e) {
    var p = mouse = pos(e), b = -1, bd = 78; still = 0; if (e.button) return; if (canOver() && inside(OVER, p)) { if (clock - sure < 3) begin(); else { sure = clock; SFX.play('tap'); } return; }   // twice, so that nobody loses a good game by accident
    if (scene === 'attract') { if (inside(FULL, p)) fullscreen(); else if (inside(SOUND, p)) SFX.toggle(); else explain(); return; }
    if (scene === 'how') { if (t > .5) begin(); return; }
    if (scene === 'intro' && t > 1.2) { startPlan(); return; }
    if (canCall()) timeout(); if (scene === 'timeout' && inside(GO, p)) { if (t > .3) resume(); return; }   // whoever is under the mouse when time stops can be dragged at once
    if ((scene === 'plan' || scene === 'timeout') && !AUTO) {
      if (inside(GO, p)) { if (t < .8) return; var lost = missing(); if (!lost.length || (asked && lost.length < plans.length)) { go(); return; } deny = clock; SFX.play('no'); shake = 8; if (lost.length < plans.length) { asked = true; bub = []; lost.slice(0, 2).forEach(function (i, n) { bubble(g.runners[i], n ? 'ME TOO?' : 'WHAT ABOUT ME?', n * .4); }); } return; }
      g.runners.forEach(function (r, i) { var d = scene === 'plan' && p.x < 480 && p.x > 90 ? Math.abs(r.y - p.y) : Math.hypot(r.x - p.x, r.y - p.y); if (T.onField(r) && d < bd) { bd = d; b = i; } });   // the name tag counts as the runner
      var l = (p.x > 300 || scene === 'timeout') && bd > 45 ? onLine(p) : null; if (l) { grab = { i: l.i, x: p.x, y: p.y, cut: l.cut }; SFX.play('tap'); try { cv.setPointerCapture(e.pointerId); } catch (x) { /* synthetic pointer */ } return; }
      if (b >= 0) { grab = { i: b, x: p.x, y: p.y }; SFX.play('tap'); try { cv.setPointerCapture(e.pointerId); } catch (x) { /* synthetic pointer */ } } return;
    }
    if (scene === 'news' && t > 1.6 && (inside(KEEP, p) || (PRESS.site() && inside(CARD, p)))) { keep(); return; }
    if (scene === 'news' && t > (inside(AGAIN, p) ? 1.6 : 5)) begin();
  });
  function drop() { var i = drag; grab = null; drag = -1; if (i < 0 || !plans[i].length) return; SFX.play(scene === 'timeout' && !look.lost.length ? 'safe' : 'draw'); if (scene === 'plan') beside(i); if (scene === 'plan' || (scene === 'timeout' && T.awake(g.runners[i]))) bubble(g.runners[i], crowded && packed(i) ? one('pins', ['A BIT CROWDED HERE.', 'WE LOOK LIKE PINS.', 'WHY IS HE SMILING?']) : paired(i) ? one('pair', ['HOLD MY HAND!', 'BUDDIES!', 'YOU GO FIRST.', 'NOT TOO CLOSE.']) : ALONE[S.runners[i].kind]); if (paired(i) && !crowded) SFX.play('link'); }
  cv.addEventListener('pointerup', drop); cv.addEventListener('pointercancel', drop);
  // For the person running the booth: F full screen, M sound, hold R to get back to the title, and once more there for a new day.
  addEventListener('keydown', function (e) { var k = (e.key || '').toLowerCase(); if (e.repeat || e.ctrlKey || e.metaKey) return; if (k === 'f') fullscreen(); if (k === 'm') SFX.toggle(); if (k === 'r') holdR = clock; });
  addEventListener('keyup', function (e) { if ((e.key || '').toLowerCase() === 'r') holdR = 0; });
  function fullscreen() { try { var p = document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen(); if (p && p.catch) p.catch(function () { /* not allowed */ }); } catch (x) { /* not allowed */ } }

  // ---------- what the crowd sees when something happens
  var ALONE = { showoff: 'AT LAST, A SOLO!', scared: 'ALL BY MYSELF?!', angry: 'STRAIGHT AT THEM?', sleepy: 'SOUNDS TIRING...', hungry: 'ANY SNACKS THERE?' };
  var HELD = { showoff: ['BUT MY FANS!', 'NO.'], sleepy: ['Zzzz...', 'I GOT YOU.'], hungry: ['DONUT!', 'LATER.'], angry: ['LET ME AT THEM!', 'NO.'], scared: ['IS IT BIG?', "DON'T LOOK."] };   // the one with the habit, the buddy
  var LINES = {
    pose: ['EMOTE TIME!', 'MY GOOD SIDE!', 'ONE FOR THE FANS!'], sleep: ['AFK. BRB.', 'FIVE MORE MINUTES...'], wake: ["I'M UP! I'M UP!", 'WHERE AM I?!'], flee: ['NOPE NOPE NOPE!', 'TOO SCARY!'], brave: ['EYES CLOSED!'],
    charge: ['SOLO CARRY!', 'COME HERE!'], smell: ['IS THAT A DONUT?', 'BE RIGHT BACK!'], bite: ['MY SHORTS!', 'NICE DOGGY-- OW!']
  };
  var CLOSE = { aim: ['OH LOOK. PINS.', 'THREE IN A ROW. LOVELY.'], big: ['DONUT POWER!', 'LEVEL UP!'], 'return': ['RETURN TO SENDER!'] }, FACE = { aim: 'aim', big: 'charge', 'return': 'charge' };
  // The coach makes a face at everything, but only shouts at the big moments.
  var FACES = { pose: 'yell', sleep: 'yell', flee: 'yell', smell: 'yell', aim: 'yell', bark: 'yell', trade: 'yell', caught: 'palm', bowled: 'palm', bite: 'palm', home: 'joy', charge: 'joy', held: 'joy', friendly: 'joy', payback: 'joy', 'return': 'joy' };
  var SHOUTS = { caught: ['NOOO!', 'FIND A BUDDY!'], bowled: ['MY TEAM...', 'NOT THE PINS!'], bite: ['BAD DOG!'], trade: ['WELL. THAT WORKED?'], friendly: ['HA! THEIR OWN GUARD!'], payback: ['GET BOWLED!!'], 'return': ['WHAT A KICK!!'] };
  var BONKS = ['TEAM BONK!', 'DOUBLE BONK!', 'TRIPLE BONK!', 'QUAD BONK!', 'BONK-A-THON!'], BIGS = ['BIG BONK!', 'BIGGER BONK!', 'BIGGEST BONK!'];
  function mute(r) { bub = bub.filter(function (b) { return b.o !== r; }); }   // who is out stops talking
  function cutin(kind, face, s) { var n = [0, 0]; g.runners.concat(g.rivals).forEach(function (r) { if (r.st !== 'out' && r.st !== 'home' && r.x < 720) { if (r.y < 310) n[0]++; if (r.y > 650) n[1]++; } }); cut = { kind: kind, face: face, s: s, t: 0, y: scene === 'attract' ? 636 : n[0] < n[1] ? 120 : 722 }; }   // on the emptier side
  function snap(key, x, y, wait, z) { if (scene === 'run' && !shots[key]) { shots[key] = null; snaps.push({ key: key, x: x, y: y, wait: wait, z: z || 1.8 }); } }
  function puff(x, y, col, n) { for (var i = 0; i < n; i++) { var a = Math.random() * 6.28, s = 2 + Math.random() * 9; fx.push({ k: 'p', x: x, y: y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, l: 1, col: col, r: 6 + Math.random() * 13 }); } }
  // Words that float up. A new one goes above those that are still there.
  function word(x, y, s, col, size) {
    var w = s.length * (size || 50) * .36, i, o; if (scene === 'attract') y = Math.max(330, y); y = Math.max(230, y);
    for (i = 0; i < 4; i++) { o = fx.filter(function (f) { return f.k === 't' && f.l > .35 && Math.abs(f.x - x) < w + f.s.length * f.z * .36 && Math.abs(f.y - y) < 54; })[0]; if (!o) break; y = o.y - 56 > 215 ? o.y - 56 : o.y + 56 * (i + 1); }
    fx.push({ k: 't', x: x, y: y, s: s, l: 1.25, col: col, z: size || 50 });
  }
  function hitFx(x, y, s, col) { fx.push({ k: 'ring', x: x, y: y, l: 1 }); for (var i = 0; i < 7; i++) fx.push({ k: 's', x: x, y: y, vx: Math.cos(i * .9) * 11, vy: Math.sin(i * .9) * 11, l: 1, r: 13 }); puff(x, y, '#fff', 12); if (s) word(x, y - 66, s, col); }
  function focus(x, y, z, time) { cam.x = x; cam.y = y; cam.to = z; cam.hold = time; }
  function fling(v, vx, vy) { v.ko = { t: clock, vx: vx * 46 + 120, vy: -620 + vy * 14 }; }
  function buddy(r) { var l = g.links.filter(function (o) { return o[0] === r.id || o[1] === r.id; })[0]; return l ? g.runners[l[0] === r.id ? l[1] : l[0]] : null; }
  function coachSees(k) {
    if (!FACES[k]) return; if (coach.t > .4 && coach.s) { coach.face = FACES[k]; return; }
    say(FACES[k], !SHOUTS[k] || texts() > 1 ? '' : one('r' + k, SHOUTS[k]), 1.5);
  }
  function pays() { return '  +' + g.bonks * 20; }   // every one that goes down is worth more than the one before
  function react(ev, live) {
    ev.forEach(function (e) {
      var r = e.r === undefined ? null : g.runners[e.r], v = e.v === undefined ? null : g.rivals[e.v], L = log[round], o, i;
      if (live) { SFX.play(e.t, e.how === 'buddy' ? (g.combo || 0) + 1 : 0); L.ev[e.t] = (L.ev[e.t] || 0) + 1; }
      if (LINES[e.t] && r) bubble(r, one(e.t, LINES[e.t])); if (CLOSE[e.t]) cutin(r ? r.kind : v.kind, FACE[e.t], one(e.t, CLOSE[e.t]));
      coachSees(e.t);
      if (e.t === 'spot') v.mark = clock;
      if (e.t === 'link') { o = g.runners[e.by]; r.glad = o.glad = clock; if (r.n < 3 && r.x > 230 && !g.met && !crowded) { g.met = true; word((r.x + o.x) / 2, Math.min(r.y, o.y) - 60, 'BUDDIES!', '#8dffb8', 40); } }
      if (e.t === 'held') { o = buddy(r); r.heldAt = clock; bubble(r, HELD[r.kind][0]); if (o) bubble(o, HELD[r.kind][1], .55); if (r.kind === 'sleepy') { r.hauled = true; snap('drag', r.x + 40, r.y, 26); } }
      if (e.t === 'pose' || e.t === 'sleep' || e.t === 'flee' || e.t === 'eat') { hype = Math.max(hype, .5); snap(e.t, r.x, r.y, e.t === 'pose' ? 66 : e.t === 'sleep' ? 40 : e.t === 'flee' ? 4 : 14); }
      if (e.t === 'bonk') { bub = bub.filter(function (b) { return Math.hypot(b.o.x - v.x, b.o.y - v.y) > 260; }); i = e.how === 'buddy' ? (g.combo = (g.combo || 0) + 1) : (g.bigs = (g.bigs || 0) + 1); hitFx(v.x, v.y, (e.how === 'buddy' ? BONKS[Math.min(i, BONKS.length) - 1] : BIGS[Math.min(i, BIGS.length) - 1]) + pays(), YE); if (e.how === 'buddy') rule(2, v.x, v.y); if (!g.rivals.some(function (o) { return o.kind === 'guard' && o.st !== 'out'; })) say('joy', 'NO GUARDS LEFT!!', 2); fling(v, (v.x - r.x) * .12, (v.y - r.y) * .2); freeze = 7; shake = 18; hype = 1; snap('bonk', (v.x + r.x) / 2, v.y - 30, 14); say('joy', e.how === 'buddy' ? one('team', ['TEAMWORK!!', 'YES! BONK!']) : 'WHO FED THAT ONE?!'); if (e.how !== 'buddy') { slow = .28; focus(v.x, v.y, 1.08, .4); snap('big', (v.x + r.x) / 2, v.y - 30, 12); if (live) L.grown = true; } }
      if (e.t === 'trade') { mute(r); hitFx((v.x + r.x) / 2, (v.y + r.y) / 2, 'BOTH OUT!' + pays(), YE); fling(v, 3, 0); r.ko = { t: clock, dx: -120, dy: 10, h: 120, spin: -6.28 - .3 }; freeze = 8; shake = 20; hype = 1; slow = .3; focus(v.x, v.y, 1.08, .4); snap('trade', (v.x + r.x) / 2 + 10, v.y - 84, 13, 1.6); }
      if (e.t === 'caught') { mute(r); puff(r.x, r.y, '#cfe0ff', 12); if (!rule(1, r.x, r.y, true)) word(r.x, r.y - 78, 'ALONE!', '#ffb3aa'); r.ko = { t: clock, dx: (r.x - v.x) * .9, dy: (r.y - v.y) * .5, h: 60, spin: .25 }; freeze = 5; shake = 10; snap('caught', (v.x + r.x) / 2, r.y - 20, 16); if (live && r.kind === 'showoff') L.starCaught = true; }
      if (e.t === 'bite') { r.why = 'bite'; mute(r); puff(r.x, r.y, '#fff', 10); word(r.x, r.y - 78, 'CHOMP!', '#ffb3aa'); r.ko = { t: clock, dx: -150, dy: 0, h: 130, spin: -6.28 - .25 }; freeze = 6; shake = 14; hype = 1; snap('bite', r.x + 20, r.y - 10, 10); }
      if (e.t === 'bark') word(g.dog.x, g.dog.y - 60, 'WOOF!', '#fff', 44); if (e.t === 'cower') { word(g.dog.x, g.dog.y - 60, 'EEK!', '#fff', 44); snap('cower', g.dog.x - 60, g.dog.y - 10, 24, 1.6); }
      if (e.t === 'bowled') { mute(r); r.why = e.crowd ? 'crowd' : 'lane'; hitFx(r.x, r.y, null); if (e.n === 1 && !(e.crowd && rule(3, r.x, r.y, true)) && !e.crowd) word(r.x, r.y - 78, 'BOWLED!', '#ffb3aa'); r.ko = { t: clock, dx: e.vx * 13 + (e.n % 2 ? 50 : -30), dy: e.vy * 9 + (e.n - 2) * 48, h: 150, spin: 6.28 + 1.35 }; shake = 20; hype = 1; if (e.n === 1) { slow = .5; focus(r.x, r.y, 1.12, .7); freeze = 5; } if (e.n >= 3) { o = g.runners.filter(function (p) { return p.why === 'crowd'; }); shout('STRIKE!', '#ff8f7f', 1.3); big.y = r.y > 600 ? 330 : 700; snap('strike', o.reduce(function (a, p) { return a + p.x; }, 0) / o.length + e.vx * 6, o.reduce(function (a, p) { return a + p.y; }, 0) / o.length - 40, 12, 1.15); } if (live) L.strike = Math.max(L.strike, e.n); }
      if (e.t === 'friendly' || e.t === 'payback') { hitFx(v.x, v.y, (e.t === 'friendly' ? 'WRONG PIN!' : 'PAYBACK!') + pays(), YE); fling(v, e.vx, e.vy); slow = .4; freeze = 7; shake = 20; hype = 1.2; focus(v.x, v.y, 1.1, .6); snap(e.t, v.x + e.vx * 3, v.y - 40, 14); }
      if (e.t === 'return') { bub = []; hitFx(r.x, r.y, 'KICK!', YE); slow = .45; freeze = 8; shake = 18; hype = 1.2; focus(r.x, r.y, 1.12, .6); snap('return', r.x + 60, r.y - 10, 16); }
      if (e.t === 'home') { r.at = clock; hype = Math.max(hype, .9); snap('home', 1470, r.y, 20); for (i = 0; i < 18; i++) fx.push({ k: 'c', x: 1450, y: r.y, vx: -Math.random() * 10, vy: -4 - Math.random() * 9, l: 1.5, col: [OR, YE, '#fff', '#7fe0c8'][i % 4], r: 10 }); }
      if (e.t === 'wind') v.windAt = clock;
    });
  }
  function tick() {
    [g.runners, g.rivals, g.balls, g.dog ? [g.dog] : []].forEach(function (l) { l.forEach(function (o) { o.px = o.x; o.py = o.y; }); });
    if (freeze > 0) { freeze--; return; } if (g.done) return; react(T.step(g), scene === 'run'); g.balls.forEach(nearMiss);
    if (!drama && scene === 'run') { var up = g.runners.filter(T.awake); if (up.length === 1 && up[0].x > 1180 && up[0].x < 1380 && g.rivals.some(function (v) { return v.st === 'chase' && Math.hypot(v.x - up[0].x, v.y - up[0].y) < 170; })) { drama = true; slow = 1; focus(up[0].x, up[0].y, 1.16, 1); hype = 1; } }
  }

  function nearMiss(b) {
    if (b.ours) return; b.met = b.met || {}; g.runners.forEach(function (r) { var d = Math.abs(b.y - r.y); if (b.met[r.id] || !T.awake(r) || Math.abs(b.x - r.x) > 14 || d < T.ALLEY || d > 112) return; b.met[r.id] = true; if (scene === 'run') SFX.play('phew'); bubble(r, one('phew', ['PHEW!', 'MISSED ME!', 'TOO CLOSE!'])); puff(r.x, r.y + 30, 'rgba(255,255,255,.6)', 5); hype = Math.max(hype, .7); });
  }

  // ---------- plans
  // Runs the squad over an empty field: where everybody will be, who will be together, who stops on the way.
  // In a timeout: what is really going to happen from here on, with the lines as they are now.
  function danger(x, y, n, kick, grown) { return mid() ? '' : T.danger(S, x, y, n, kick, grown); }
  function bead0() { return mid() ? 0 : 484; }   // no beads on the name tags
  function relook() {
    var now = mid(); if (now && drag >= 0) T.redraw(g, drag, plans[drag]); look = now ? T.ahead(g) : T.preview(S, plans); duo = {}; crowded = 0; warn = {};
    look.links.forEach(function (l) { if (!now && l[0] < 420) return; var k = l[5] + '-' + l[6]; duo[k] = (duo[k] || 0) + 1; if (l[4] > 2 && l[0] >= bead0()) crowded++; }); crowded = !now && crowded > 2 && pins();   // as many as can be seen in red
    look.walks.forEach(function (w, i) { if (plans[i].length) w.forEach(function (p) { if (p[0] < bead0() || p[0] > 1430) return; var d = danger(p[0], p[1], p[2], p[3], p[4]); if (d) warn[d] = (warn[d] || 0) + 1; }); });
  }
  function packed(i) { return look.walks[i].some(function (p) { return p[2] > 2 && p[0] > bead0(); }); }
  function paired(i) { var n = mid() ? Math.min(7, look.walks[i].length * .45) : 7; return Object.keys(duo).some(function (k) { return duo[k] > n && k.split('-').indexOf(String(i)) >= 0; }); }
  // After a first line of one's own, the hand shows the same line for a neighbour: that makes two buddies.
  function beside(a) {
    var best = null, top = 6; guide = null; if (log.some(function (l) { return l.pair; }) || S.runners.some(function (r, i) { return paired(i); })) return;
    [a - 1, a + 1].forEach(function (b) {
      if (!S.runners[b] || plans[b].length) return; var p = plans.slice(), d = (b - a) * 44, lane = plans[a].filter(function (o) { return o[0] > 430; }), v, n; p[b] = (lane.length ? lane : plans[a]).map(function (o) { return [o[0], Math.max(T.TOP, Math.min(T.BOT, o[1] + d))]; });
      v = T.preview(S, p); n = v.links.filter(function (l) { return l[0] > 420 && l[4] === 2 && (l[5] === b || l[6] === b); }).length; if (n > top) { top = n; best = { i: b, p: p[b], t: t }; }
    });
    guide = best;
  }
  // The hand shows how two neighbours are put together, in a lane where that works. The others are up to the player: in the first round that is how the timeout gets known.
  // The lane is looked for while the planning runs: one try per frame, so that nothing stutters.
  function demoHand() { seek = { list: [], best: null, top: -1 }; for (var a = 0; a < S.runners.length - 1; a++) for (var y = T.TOP + 60; y < T.BOT - 40; y += 60) seek.list.push([a, y]); return null; }
  function seekHand() {
    var o = seek.list.shift(), a, y, p, r, v, n; if (!o) { hint = seek.best; seek = null; return; } a = o[0]; y = o[1];
    n = 2; p = S.runners.map(function (u, i) { var z = y + (i - a - (n - 1) / 2) * 44; return i < a || i >= a + n ? [] : [[440, z], [1010, z]]; }); r = T.run(S, p); if (r.home < n) return;
    v = T.score(r) - Math.abs(y - (S.runners[a].y + S.runners[a + n - 1].y) / 2) * .3; if (v > seek.top) { seek.top = v; seek.best = { a: a, p: p.slice(a, a + n) }; }
  }
  function part(p, f) { var i, d = [], len = 0, out = [p[0]]; for (i = 1; i < p.length; i++) { d.push(Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])); len += d[i - 1]; } var left = len * Math.max(0, Math.min(1, f)); for (i = 0; i < d.length; i++) { if (left >= d[i]) { out.push(p[i + 1]); left -= d[i]; } else { var k = left / d[i]; out.push([p[i][0] + (p[i + 1][0] - p[i][0]) * k, p[i][1] + (p[i + 1][1] - p[i][1]) * k]); break; } } return out; }
  function sketch(all, time) { hand = null; plans = all.map(function (p, i) { var f = time / STROKE - i, r = S.runners[i]; if (f <= 0) return []; if (f >= 1) return p; var o = part([[r.x, r.y]].concat(p, [[T.GOAL_X, p[p.length - 1][1]]]), f); hand = o[o.length - 1]; return o.slice(1); }); relook(); }
  function trace(p) { c.beginPath(); c.moveTo(p[0][0], p[0][1]); for (var i = 1; i < p.length; i++) { var n = p[i + 1]; if (n && Math.hypot(n[0] - p[i][0], n[1] - p[i][1]) < 80 && Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]) < 80) c.quadraticCurveTo(p[i][0], p[i][1], (p[i][0] + n[0]) / 2, (p[i][1] + n[1]) / 2); else c.lineTo(p[i][0], p[i][1]); } }
  function route(i, faint) {
    if (!plans[i].length) { var late = scene === 'timeout'; if ((scene !== 'plan' && !late) || AUTO || (hint && !late) || (drag >= 0 && drag === i) || (late && g.runners[i].st !== 'stay')) return; var q = (clock * 1.3 + i * .2) % 1, rx = late ? from[i][0] + 60 : 488, ry = from[i][1], n; c.save(); c.globalAlpha = Math.min(1, (1 - q) * 3) * .9; c.lineCap = c.lineJoin = 'round'; for (n = 0; n < 2; n++) { c.lineWidth = n ? 7 : 15; c.strokeStyle = n ? '#fff' : INK; A.line(c, [rx, ry, rx + 26 + q * 50, ry]); A.line(c, [rx + 12 + q * 50, ry - 14, rx + 26 + q * 50, ry, rx + 12 + q * 50, ry + 14]); } c.restore(); return; }
    var p = path(i), col = A.COL[S.runners[i].kind], e = p[p.length - 1]; c.save(); c.lineCap = c.lineJoin = 'round'; c.globalAlpha = faint ? .2 : 1;
    trace(p); c.lineWidth = 16; c.strokeStyle = INK; c.stroke(); c.lineWidth = 9; c.strokeStyle = col; c.stroke();
    if (!faint && drag !== i && !hand) { c.beginPath(); c.moveTo(e[0] + 26, e[1]); c.lineTo(e[0] - 8, e[1] - 21); c.lineTo(e[0] - 8, e[1] + 21); c.closePath(); c.lineWidth = 6; c.strokeStyle = INK; c.stroke(); c.fillStyle = col; c.fill(); } c.restore();
  }
  // Beads: where everybody will be at the same moments. A green ladder = a pair, crosses and broken rungs = danger, small white = alone.
  // In a timeout there is one big cross for everybody who is going to be lost, at the place where it happens.
  var END = { caught: 'CAUGHT', lane: 'BOWLED', crowd: 'BOWLED', bite: 'BITTEN', trade: 'BOTH OUT', sleep: 'FALLS ASLEEP', late: 'TOO LATE' };
  function marks() {
    var set = []; look.lost.forEach(function (o) {
      var x = Math.min(1430, o.x), y = o.y, k = 1.9 + Math.sin(clock * 9) * .18, near = set.filter(function (q) { return Math.hypot(q.x - x, q.y - y) < 230; })[0]; c.save(); c.translate(x, y); c.scale(k, k); cross(0, 0); c.restore();
      if (near) { near.n++; near.x = Math.min(near.x, x); near.low = Math.max(near.low, y); } else set.push({ x: x, y: y, low: y, n: 1, o: o });
    });
    set.forEach(function (q) { pill(q.n > 1 ? q.n + ' ' + END[q.o.why] : T.KINDS[S.runners[q.o.r].kind].name + ' ' + END[q.o.why], Math.max(170, Math.min(1370, q.x)), q.low > 700 ? q.y - 50 : q.low + 52, 24, '#fff', RED); });   // one sign for those who are lost together
  }
  function cross(x, y) { c.save(); c.lineCap = 'round'; [[17, INK], [8, RED]].forEach(function (k) { c.lineWidth = k[0]; c.strokeStyle = k[1]; A.line(c, [x - 8, y - 8, x + 8, y + 8]); A.line(c, [x + 8, y - 8, x - 8, y + 8]); }); c.restore(); }
  function beads() {
    var on = plans.map(function (p) { return p.length > 0; }), both = scene === 'attract' && !mid(), met = {}, x0 = bead0();   // on the title both lines have to be there
    look.links.forEach(function (l) {
      if (both ? on[l[5]] && on[l[6]] : on[l[5]] || on[l[6]]) met[l[5] + ':' + Math.round(l[0])] = met[l[6] + ':' + Math.round(l[2])] = true; else return; if (l[0] < x0 || l[2] < x0 || l[0] > 1430) return;
      var dx = (l[2] - l[0]) * .3, dy = (l[3] - l[1]) * .3; if (!danger((l[0] + l[2]) / 2, (l[1] + l[3]) / 2, l[4], l[7])) A.bond(c, l[0], l[1], l[2], l[3], GREEN, 7); else { A.bond(c, l[0], l[1], l[0] + dx, l[1] + dy, RED, 7); A.bond(c, l[2], l[3], l[2] - dx, l[3] - dy, RED, 7); }
    });
    look.walks.forEach(function (w, i) { if (on[i]) w.forEach(function (p) { if (p[0] < x0 || p[0] > 1430) return; var two = p[2] > 1 && (!both || met[i + ':' + Math.round(p[0])]) || p[4]; if (danger(p[0], p[1], p[2], p[3], p[4])) { cross(p[0], p[1]); return; } A.dot(c, p[0], p[1], p[4] ? 15 : two ? 11 : 7, INK); A.dot(c, p[0], p[1], p[4] ? 11 : two ? 8 : 4.5, p[4] ? OR : two ? GREEN : '#fff'); }); });
    if (mid()) return;
    look.stops.forEach(function (s) { if (!on[s.r]) return; var d = s.t === 'smell' ? S.donuts[0] : s; pill({ pose: 'WILL STOP TO EMOTE', sleep: 'WILL GO AFK HERE', smell: s.big ? 'DONUT = BIG!' : 'DRAW HUNGRY OVER THE DONUT' }[s.t], d.x, d.y - (s.t === 'smell' ? 50 : 34), 18, A.COL[S.runners[s.r].kind], INK); });
  }

  // ---------- actors
  function faceOf(r) {
    if (r.st === 'out') return 'dizzy'; if (r.st === 'home') return 'happy'; if (fate && fate.r === r.id && r.st === 'run' && calls()) return 'flee'; if (r.st === 'stay' && scene === 'run') return 'flee'; if (r.st === 'sleep' || r.drag > 0) return 'sleep'; if (r.st === 'pose') return 'pose'; if (r.st === 'eat') return 'eat'; if (r.flee) return 'flee';
    if (r.heldAt && clock - r.heldAt < 1.3) return { showoff: 'pose', angry: 'charge', scared: 'flee' }[r.kind] || 'happy'; if (r.charge || r.power) return 'charge'; return r.glad && clock - r.glad < .8 ? 'happy' : 'ok';
  }
  function shadow(x, y, k, hop) { c.fillStyle = 'rgba(0,0,0,.24)'; c.beginPath(); c.ellipse(x, y + 39 * k, 31 * k * (1 - hop / 320), 9 * k, 0, 0, 7); c.fill(); }
  function drawRunner(r) {
    var p = at(r), f = faceOf(r), k = r.kind === 'hungry' && r.power ? 1.65 : 1.12, haul = r.drag > 0 && r.st === 'run', mv = r.st === 'run' && !haul && Math.hypot(r.vx, r.vy) > .3, ph = (g.tick + al) * .34 + r.id * 2, hop = mv ? Math.abs(Math.sin(ph)) * 13 : scene === 'plan' && r.kind !== 'sleepy' ? Math.abs(Math.sin(clock * (clock - r.talk < .9 ? 11 : 4) + r.id * 1.7)) * (clock - r.talk < .9 ? 18 : 5) : 0, x = p.x, y = p.y, rot = mv ? r.vx * .02 : 0, i, u, o, b;
    if (r.st === 'home') { u = Math.min(1, (clock - (r.at || 0)) / .5); x += (52 + (r.id % 2) * 48) * u; hop = Math.abs(Math.sin(clock * 7 + r.id)) * 24; }
    if (r.st === 'out' && r.ko) { u = Math.min(1, (clock - r.ko.t) / .7); x += r.ko.dx * u; y = Math.max(T.TOP - 10, Math.min(T.BOT + 10, y + r.ko.dy * u)); hop = Math.sin(u * Math.PI) * r.ko.h; rot = r.ko.spin * ease(u); }
    if (r.kind === 'scared' && r.st !== 'out') x += Math.sin(clock * 45) * 1.3;
    var gag = r.heldAt && r.st === 'run' && !haul ? clock - r.heldAt : 9; r.ride = 0;
    if (gag < 1.7 && (o = buddy(r))) {   // the buddy says no: SCARED jumps on his head, the others are pulled along
      b = at(o); if (r.kind === 'scared') { u = Math.min(ease(gag / .22), Math.max(0, (1.7 - gag) / .25)); x += (b.x - x) * u; y += (b.y - y) * u; hop = Math.max(hop, 74 * u + Math.sin(u * Math.PI) * 40); r.ride = u; }
      else if (gag < 1.3) { hop = 0; rot = r.kind === 'angry' ? .34 : -.42; x += Math.sin(clock * 30) * 2.5; ph *= r.kind === 'angry' ? 2.2 : 1; c.save(); c.lineCap = 'round'; c.strokeStyle = INK; c.lineWidth = 8; A.line(c, [b.x + (b.x > x ? -20 : 20), b.y + 8, x + (b.x > x ? 20 : -20), y + 6]); c.restore(); if (Math.floor(clock * 60) % 5 === 0) fx.push({ k: 'p', x: x - 20, y: y + 40, vx: -1.5, vy: -.4, l: .6, col: 'rgba(255,255,255,.5)', r: 7 }); }
    }
    if (r.st === 'home' && party()) { u = ease(endT / .7); x += (800 + (r.id - (g.runners.length - 1) / 2) * 74 - x) * u; y += (770 + (r.id % 2) * 26 - y) * u; hop = Math.abs(Math.sin(endT * 5.4 + r.id)) * 22; }
    if (haul && (o = buddy(r))) { b = at(o); c.save(); c.lineCap = 'round'; c.strokeStyle = INK; c.lineWidth = 7; A.line(c, [b.x - 22, b.y + 10, x + 24, y + 22]); c.restore(); if (Math.floor(clock * 60) % 6 === 0) fx.push({ k: 'p', x: x - 34, y: y + 34, vx: -1, vy: -.5, l: .7, col: 'rgba(255,255,255,.5)', r: 8 }); }   // asleep, but on the way
    shadow(x, y, k, hop); c.save(); c.translate(x, y - hop); c.scale(k, k); if (f === 'sleep') { c.translate(-4, 18 + Math.sin(clock * (haul ? 18 : 3)) * (haul ? 2 : 1)); c.rotate(haul ? -1.45 : 1.38); } else c.rotate(rot); A.guy(c, r.kind, { face: f, ph: ph, mv: mv, t: clock + r.id * .37, look: r.vx * 1.5 }); c.restore(); if (f === 'eat') A.donut(c, x + 30, y + 4, .8);
    if (f === 'dizzy' && (!r.ko || clock - r.ko.t > .7)) { c.save(); c.translate(x, y); A.dizzyStars(c, clock, -58); c.restore(); }
    if (f === 'sleep') for (i = 0; i < 3; i++) { u = (clock * .7 + i / 3) % 1; c.globalAlpha = 1 - u; text(c, 'Z', x + (haul ? -26 - u * 20 : 26 + u * 34), y - 24 - u * 58, 20 + u * 24, '#fff', { out: 7 }); c.globalAlpha = 1; }
  }
  // Everybody home: they throw the coach in the air.
  function party() { return (scene === 'run' || scene === 'attract') && g.done && endT > 0 && g.home === g.runners.length; }
  function drawParty() { if (!party() || endT < .6) return; var a = (endT - .6) * 4.4, h = Math.abs(Math.sin(a)), n = Math.floor(a / Math.PI); if (n !== g.toss && scene === 'run') { g.toss = n; SFX.play('toss'); if (n === 1) { shots.party = null; snap('party', 800, 700, 19, 1.3); } } c.save(); c.translate(800, 716 - h * 96); c.rotate(-1.45 + Math.sin(a) * .35); c.scale(1.35, 1.35); A.guy(c, 'coach', { face: 'joy', t: clock }); c.restore(); }
  function drawRival(v) {
    var p = at(v), k = v.kind === 'bowler' ? 1.18 : 1.12;
    if (v.st === 'out') { if (!v.ko) return; var u = clock - v.ko.t; if (u > 1.6) return; c.save(); c.translate(v.x + v.ko.vx * u, v.y + v.ko.vy * u + 720 * u * u); c.rotate(u * 12); c.scale(k + u * .5, k + u * .5); A.guy(c, v.kind, { face: 'dizzy', t: clock, mv: true, ph: clock * 20 }); c.restore(); return; }
    var mv = Math.hypot(v.vx, v.vy) > .3, ph = (g.tick + al) * .33 + v.id * 3, hop = mv ? Math.abs(Math.sin(ph)) * 12 : clock - v.talk < .9 ? Math.abs(Math.sin(clock * 11)) * 20 : Math.abs(Math.sin(clock * (scene === 'plan' ? 5 : 2) + v.id * 2)) * (scene === 'plan' ? 7 : 2), f = v.st === 'gawk' && !v.huh ? 'gawk' : v.st === 'aim' ? 'aim' : 'ok';
    shadow(p.x, p.y, k, hop); c.save(); c.translate(p.x + (f === 'aim' ? Math.sin(clock * 40) * 2 : 0), p.y - hop); c.scale(k, k); A.guy(c, v.kind, { face: f, ph: ph, mv: mv, t: clock + v.id, id: v.id, look: mv ? v.vx * 2 : -3, empty: v.st === 'reload' && v.wait > 40 }); c.restore();
    if (v.huh || g.unheard && v.st !== 'out') text(c, '?', p.x + 4, p.y - 70 - Math.abs(Math.sin(clock * 5 + v.id)) * 8, 46, '#fff', { out: 11 });
    if (v.mark && clock - v.mark < .6 && v.st === 'chase') text(c, '!', p.x, p.y - 74, 54, RED, { out: 11 });
  }
  function drawDog(o) { var p = at(o), go = o.st !== 'sit' && o.st !== 'hide', h = 0; g.balls.forEach(function (b) { var d = Math.abs(b.x - p.x); if (d < 120 && Math.abs(b.y - p.y) < 74) h = Math.cos(d / 120 * 1.57) * 84; }); shadow(p.x, p.y, 1.1, h); A.dog(c, p.x, p.y - h, { st: o.st, t: clock, dir: go && o.x - o.px > .5 ? -1 : 1, cloth: o.wait > 0 }); }
  function aimLine(v) { if (v.st !== 'aim' || v.ax === undefined) return; var u = 1 - v.wait / 52; c.save(); c.globalAlpha = .45 + .4 * Math.abs(Math.sin(clock * (8 + u * 22))); c.strokeStyle = RED; c.lineWidth = 8 + u * 8; c.setLineDash([26, 20]); c.lineDashOffset = -clock * 160; A.line(c, [v.x + v.ax * 60, v.y + v.ay * 60, v.x + v.ax * 1000, v.y + v.ay * 1000]); c.restore(); }
  function drawBall(b) { var p = at(b); for (var i = 3; i > 0; i--) { c.globalAlpha = .13 * (4 - i); A.dot(c, p.x - b.vx * i * 3.4, p.y - b.vy * i * 3.4, T.BALL_R - i * 3, b.ours ? OR : '#1d2050'); } c.globalAlpha = 1; shadow(p.x, p.y, 1.1, 0); A.ball(c, p.x, p.y, T.BALL_R, clock * (b.vx < 0 ? -13 : 13)); }
  function ground() { var b = S.rivals.filter(function (v) { return v.kind === 'bowler'; })[0]; if (b) A.alley(c, b.x, b.y, T.ALLEY, g.rivals[0].st === 'out' ? 0 : clock); }
  function actors() {
    var all = [], bowl = g.pins && g.rivals.some(function (v) { return v.kind === 'bowler' && v.st !== 'out'; }); if (g.dog) A.leash(c, g.dog.hx, g.dog.hy, T.DOG_R, clock, at(g.dog));
    g.donuts.forEach(function (d) { if (!d.eaten) A.donut(c, d.x, d.y + Math.sin(clock * 4) * 5, 1.15); }); g.rivals.forEach(aimLine);
    g.links.forEach(function (l) { var a = at(g.runners[l[0]]), b = at(g.runners[l[1]]); A.bond(c, a.x, a.y + 26, b.x, b.y + 26, g.runners[l[0]].n > 2 && bowl ? RED : GREEN, 9 + Math.sin(clock * 9) * 1.5); });
    if (scene !== 'plan' && scene !== 'intro') g.runners.forEach(function (r) { if (r.n < 2 || !T.awake(r)) return; var a = at(r); c.lineWidth = 7; c.strokeStyle = r.n > 2 && bowl ? RED : '#8dffb8'; c.beginPath(); c.ellipse(a.x, a.y + 42, 42, 15, 0, 0, 7); c.stroke(); });
    g.runners.forEach(function (r) { all.push({ y: r.st === 'out' ? r.y - 400 : r.y + (r.ride ? 300 : 0), f: drawRunner, o: r }); }); g.rivals.forEach(function (v) { all.push({ y: v.st === 'out' ? 2000 : v.y, f: drawRival, o: v }); }); g.balls.forEach(function (b) { all.push({ y: b.y, f: drawBall, o: b }); }); if (g.dog) all.push({ y: g.dog.y, f: drawDog, o: g.dog });
    all.sort(function (a, b) { return a.y - b.y; }).forEach(function (a) { a.f(a.o); }); drawParty(); if (calls()) helpMark(g.runners[fate.r]);
  }
  // The one who calls for help: a ring that closes in, and a mark that cannot be overlooked.
  function calls() { return !!fate && !fate.hush && !mid() && !g.done && (scene === 'run' ? alarm && !called : scene === 'attract' && !!stop && stop.cry) && g.tick < fate.tick && T.onField(g.runners[fate.r]); }
  function helpMark(r) { var p = at(r), u = Math.max(0, Math.min(1, (fate.tick - g.tick) / T.LEAD)), j = Math.abs(Math.sin(clock * 11)); c.save(); c.lineWidth = 16; c.strokeStyle = INK; c.beginPath(); c.arc(p.x, p.y, 52 + u * 70, 0, 7); c.stroke(); c.lineWidth = 8; c.strokeStyle = RED; c.stroke(); c.restore(); text(c, '!', p.x + 66, p.y + 6 - j * 12, 84, RED, { out: 16 }); }
  function effects(dt) {
    fx = fx.filter(function (f) {
      f.l -= dt * (f.k === 't' || f.k === 'c' ? 1 : 2.1); if (f.l <= 0) return false; if (f.vx !== undefined) { f.x += f.vx * dt * 60; f.y += f.vy * dt * 60; if (f.k === 'c') f.vy += .45; else { f.vx *= .92; f.vy *= .92; } }
      c.globalAlpha = Math.max(0, Math.min(1, f.l * 2));
      if (f.k === 'p') A.dot(c, f.x, f.y, f.r, f.col); else if (f.k === 's') A.star(c, f.x, f.y, f.r, YE, f.l * 9); else if (f.k === 'ring') { c.strokeStyle = '#fff'; c.lineWidth = 12 * f.l; c.beginPath(); c.arc(f.x, f.y, 30 + (1 - f.l) * 120, 0, 7); c.stroke(); } else if (f.k === 'c') { c.fillStyle = f.col; c.fillRect(f.x, f.y, f.r, f.r * .6); } else { f.y -= dt * 55; var k = Math.min(1, (1.25 - f.l) * 9); text(c, f.s, Math.max(170, Math.min(1430, f.x)), Math.max(scene === 'attract' ? 292 : 205, f.y), f.z * k + 1, f.col, { out: f.z * .28 }); }
      c.globalAlpha = 1; return true;
    });
  }
  // Speech bubbles stay with the one who talks.
  function bubbles(dt) {
    var boxes = []; bub = bub.filter(function (b) { b.t += dt; return b.t < 1.5; }); c.lineJoin = 'round';
    bub.forEach(function (b) {
      if (b.t < 0) return; var p = at(b.o), w = A.width(c, b.s, 27) + 40, x = Math.max(w / 2 + 12, Math.min(W - w / 2 - 12, p.x + 30)), y = Math.max(150, p.y - 88), k = b.t < .12 ? .5 + b.t / .12 * .5 : 1, tries = 0, tx; while (tries++ < 3 && boxes.some(function (o) { return Math.abs(o.x - x) < (o.w + w) / 2 + 6 && Math.abs(o.y - y) < 60; })) { y -= 62; if (y < 150) y = p.y + 96 + 62 * (tries - 1); } boxes.push({ x: x, y: y, w: w }); tx = Math.max(x - w / 2 + 26, Math.min(x + w / 2 - 26, p.x + 6)); c.save(); c.globalAlpha = Math.min(1, (1.5 - b.t) * 6); c.translate(tx, y + 24); c.scale(k, k); c.translate(-tx, -y - 24);
      c.lineWidth = 9; c.strokeStyle = INK; A.rr(c, x - w / 2, y - 26, w, 52, 20); c.stroke(); var side = y > p.y ? -1 : 1; c.beginPath(); c.moveTo(tx - 13, y + 22 * side); c.lineTo(tx - 4, y + 44 * side); c.lineTo(tx + 13, y + 22 * side); c.closePath(); c.stroke(); c.fillStyle = '#fff'; c.fill(); A.rr(c, x - w / 2, y - 26, w, 52, 20); c.fill(); text(c, b.s, x, y + 2, 27, INK); c.restore();
    });
  }

  // ---------- overlays
  function button(b, s, col, size, pulse) { var o = inside(b, mouse) ? 4 : 0, k = pulse ? 1 + Math.sin(clock * 7) * .025 : 1; c.save(); c.translate(b.x + b.w / 2, b.y + b.h / 2); c.scale(k, k); c.fillStyle = INK; A.rr(c, -b.w / 2 - 4, -b.h / 2 + 8, b.w + 8, b.h, 28); c.fill(); c.lineWidth = 7; c.strokeStyle = INK; A.rr(c, -b.w / 2, -b.h / 2 + o, b.w, b.h, 26); c.fillStyle = col; c.fill(); c.stroke(); text(c, s, 0, 3 + o, size, INK, { max: b.w - 40 }); c.restore(); }
  function pill(s, x, y, size, col, bg, al2) { var w = Math.min(1100, A.width(c, s, size)) + size * 1.3, l = al2 === 'left' ? x : x - w / 2; c.fillStyle = bg || INK; A.rr(c, l, y - size * .85, w, size * 1.7, size * .8); c.fill(); text(c, s, l + w / 2, y + 2, size, col, { max: w - size }); }
  // A close-up for the big moments: a low strip on the side where nobody is running.
  function drawCut(dt) {
    if (!cut) return; cut.t += dt; var D = 1.15; if (cut.t > D + .16) { cut = null; return; } var x = -700 * (1 - ease(cut.t / .16)) - 700 * Math.pow(Math.max(0, (cut.t - D) / .16), 2), i, a, w;
    c.save(); c.translate(x, cut.y); c.beginPath(); c.moveTo(-60, 0); c.lineTo(640, 0); c.lineTo(590, 116); c.lineTo(-60, 116); c.closePath(); c.lineWidth = 14; c.strokeStyle = INK; c.stroke(); c.save(); c.clip(); c.fillStyle = INK; c.fillRect(-60, 0, 720, 120); c.globalAlpha = .5; c.fillStyle = A.COL[cut.kind]; c.fillRect(-60, 0, 720, 120); c.globalAlpha = .4; c.fillStyle = '#fff';
    for (i = 0; i < 26; i++) { a = i / 26 * 6.283 + Math.floor(clock * 14) * .7; w = .03 + (i * 7 % 5) * .012; c.beginPath(); c.moveTo(105 + Math.cos(a) * 80, 58 + Math.sin(a) * 80); c.lineTo(105 + Math.cos(a - w) * 700, 58 + Math.sin(a - w) * 700); c.lineTo(105 + Math.cos(a + w) * 700, 58 + Math.sin(a + w) * 700); c.fill(); }
    c.globalAlpha = 1; c.translate(105 + Math.sin(clock * 50) * 2, 74); c.scale(1.9, 1.9); A.guy(c, cut.kind, { face: cut.face, t: clock, look: 2, mv: cut.face === 'charge', ph: clock * 16 }); c.restore(); text(c, cut.s, 390, 62, 46, '#fff', { out: 13, max: 370 }); c.restore();
  }
  // The rules stay on screen during the run. The one that fires jumps, and the first time it comes out big, on the side where nothing is happening.
  function rule(n, x, y, bad) { hit[n] = clock; cnt[n] = (cnt[n] || 0) + 1; if (scene !== 'run' || seenRule[n + (bad ? '' + round : '')] || (fly && fly.t < 1)) return false; seenRule[n + (bad ? '' + round : '')] = true; fly = { n: n, x: x, y: y, t: 0 }; SFX.play('card'); return true; }
  function cards() {
    for (var i = 1; i <= (round ? 3 : 2); i++) { var u = hit[i] ? clock - hit[i] : 9, k = 1 + (u < .9 ? .34 * Math.exp(-4.5 * u) * Math.abs(Math.cos(u * 13)) : 0); if (fly && fly.n === i) continue; c.save(); c.translate(301 + (i - 1) * 300, 55); c.scale(k, k); A.rule(c, -145, -46, i, clock, scene !== 'run' && round === 1 && i === 3, u < 1, cnt[i]); c.restore(); }
  }
  function drawFly(dt) {
    if (!fly) return; var D = 1.5, u = fly.t += dt, m; if (u > D + .24) { fly = null; return; } m = u < D ? ease(u / .2) : 1 - ease((u - D) / .24);
    var x0 = 301 + (fly.n - 1) * 300, x = x0 + (Math.max(200, Math.min(1400, fly.x)) - x0) * m, y = 55 + ((fly.y > 430 ? 214 : 790) - 55) * m, k = 1 + .32 * m + (u < .34 ? .3 * Math.max(0, 1 - Math.abs(u - .2) * 8) : 0);
    c.save(); c.translate(x, y); c.rotate(-.055 * m); c.scale(k, k); c.fillStyle = 'rgba(0,0,0,.35)'; A.rr(c, -139, -36, 290, 92, 18); c.fill(); A.rule(c, -145, -46, fly.n, clock, false, true, 0); c.restore();
  }
  function face(x, y, k, kind, f) { c.save(); c.translate(x, y); c.scale(k, k); A.guy(c, kind, { face: f, t: clock, look: 2 }); c.restore(); }
  function hud() {
    c.fillStyle = INK; c.fillRect(0, 0, W, 110); c.save(); c.beginPath(); c.rect(0, 0, 150, 110); c.clip(); face(74, 70, 1.35, 'coach', coach.t > 0 ? coach.face : 'calm'); c.restore(); pill(me, 75, 98, 15, INK, YE); var n = g.runners.length, tw = n > 4 ? 72 : 82, x0 = W - 24 - n * tw, left_, w; cards();
    if (scene === 'plan' || scene === 'intro' || scene === 'timeout') {
      text(c, 'ROUND', 1158, 34, 24, '#9fc2b4', {}); text(c, (round + 1) + ' OF ' + ROUNDS, 1158, 72, 36, YE, { max: 170 });
      left_ = Math.ceil(left()); var late = scene === 'timeout', ready = late ? !look.lost.length : plans.every(function (p) { return p.length; }), some = plans.some(function (p) { return p.length; }); button(GO, 'GO!  ' + left_, late && ready ? YE : !some ? '#8fa89c' : !ready ? '#e8d9a0' : left_ <= 5 && clock % .5 < .25 ? '#fff' : YE, 46, ready); return;
    }
    if (coach.t > 0 && coach.s && !(cut && cut.y < 300)) { w = Math.min(560, A.width(c, coach.s, 34)) + 48; c.lineWidth = 8; c.strokeStyle = INK; c.lineJoin = 'round'; c.fillStyle = '#fff'; c.beginPath(); c.moveTo(70, 134); c.lineTo(88, 112); c.lineTo(108, 134); c.closePath(); c.stroke(); A.rr(c, 24, 130, w, 58, 20); c.stroke(); c.fill(); c.beginPath(); c.moveTo(72, 134); c.lineTo(88, 114); c.lineTo(106, 134); c.closePath(); c.fill(); text(c, coach.s, 24 + w / 2, 161, 34, INK, { max: 560 }); }   // under the bar, so that the rules stay in sight
    text(c, 'ROUND ' + (round + 1) + '/' + ROUNDS, x0 - 84, 34, 22, '#9fc2b4', { max: 150 }); text(c, String(points.slice(0, round).reduce(function (a, b) { return a + b; }, 0) + worth()), x0 - 84, 72, 40, YE, { max: 150 });
    g.runners.forEach(function (r, i) { var x = x0 + tw / 2 + i * tw, st = r.st; c.save(); A.rr(c, x - 33, 16, 66, 78, 18); c.fillStyle = st === 'home' ? '#2f9d5a' : st === 'out' || st === 'stay' ? '#41504b' : '#2c4a3f'; c.fill(); c.clip(); face(x, 66, .92, r.kind, st === 'out' ? 'dizzy' : faceOf(r)); if (st === 'out') { c.globalAlpha = .55; c.fillStyle = '#41504b'; c.fillRect(x - 33, 16, 66, 78); } c.restore(); if (st === 'home') { c.strokeStyle = '#8dffb8'; c.lineWidth = 5; A.rr(c, x - 33, 16, 66, 78, 18); c.stroke(); } if (st === 'out') { c.strokeStyle = RED; c.lineWidth = 9; c.lineCap = 'round'; A.line(c, [x - 17, 39, x + 17, 73]); A.line(c, [x + 17, 39, x - 17, 73]); } });
    if (canCall()) { var bad = calls(), r = bad && g.runners[fate.r]; if (r && !fate.at) fate.at = r.y < 690 ? 800 : Math.max(352, Math.min(1248, r.x + (r.x < 800 ? 480 : -480)));   // never on top of the one who calls
      pill(bad ? 'HELP!  CLICK = TIMEOUT!' : 'CLICK = TIMEOUT!', bad ? fate.at : 800, bad ? 850 : 868, bad ? 44 + Math.sin(clock * 16) * 3 : 28, INK, bad ? OR : YE); }
    left_ = 1 - g.tick / T.LIMIT; c.fillStyle = 'rgba(0,0,0,.45)'; c.fillRect(0, 110, W, 9); c.fillStyle = left_ < .3 ? RED : YE; c.fillRect(0, 110, W * left_, 9);   // the time a round may take
  }
  function drawBig(dt) { if (!big) return; big.t += dt; if (big.t > big.d) { big = null; return; } var k = big.t < .12 ? 1.7 - big.t / .12 * .7 : 1, a = Math.min(1, (big.d - big.t) * 5); c.save(); c.globalAlpha = a; c.translate(800, big.y || (party() ? 300 : 470)); c.rotate(-.04); c.scale(k, k); text(c, big.s, 0, 0, 132, big.col, { out: 30, max: 1250 }); if (big.sub) text(c, big.sub, 0, 104, 62, '#fff', { out: 18 }); c.restore(); if (big.tip && big.t > .35) { c.globalAlpha = a; pill(big.tip, 800, 690, 38, INK, YE); c.globalAlpha = 1; } }
  function tags() {
    S.runners.forEach(function (r, i) { var k = T.KINDS[r.kind]; c.globalAlpha = plans[i].length && drag !== i ? .5 : 1; c.fillStyle = INK; A.rr(c, 224, r.y - 33, 246, 66, 16); c.fill(); text(c, k.name, 240, r.y - 13, 25, A.COL[r.kind], { al: 'left', max: 216 }); text(c, 'alone: ' + k.rule, 240, r.y + 15, 19, '#fff', { al: 'left', max: 216 }); c.globalAlpha = 1; });
    S.rivals.forEach(function (v) { if (v.kind === 'bowler') pill('STAY OFF HIS LANE', v.x, v.y + 66, 18, '#ff9b8f'); }); if (S.dog) pill('BITES', S.dog.x, S.dog.y + 66, 18, '#ff9b8f');
  }
  function planUi(dt) {
    var late = scene === 'timeout', some = plans.some(function (p) { return p.length; }), lost = late ? g.runners.filter(function (r, i) { return r.st === 'stay'; }).map(function (r) { return r.id; }) : missing(), sec = Math.ceil(left());
    var solo = g.runners.filter(function (r, i) { return plans[i].length && !paired(i) && !look.stops.some(function (o) { return o.r === i && o.big; }); });
    S.runners.forEach(function (r, i) { route(i, false); }); beads(); actors(); if (late) marks(); else { tags(); chatter(); }
    var l = drag < 0 && !grab && !AUTO && (late || mouse.x > 300) ? onLine(mouse) : null; if (l) { A.dot(c, l.x, l.y, 15, INK); A.dot(c, l.x, l.y, 10, '#fff'); }   // take hold here
    if (hand) pointer(hand[0], hand[1]); else if (!late && !some && !grab && hint && t > lead()) lesson(); else if (guide && drag < 0 && !grab) showGuide();
    if (sec <= (late ? 3 : 5) && sec > 0 && !AUTO) { if (sec !== shown) { shown = sec; SFX.play('tick'); } var u = left() - Math.floor(left()); c.save(); c.globalAlpha = .25 + u * .45; text(c, String(sec), 960, 500, 210 + u * 60, '#fff', { out: 26 }); c.restore(); }
    if (clock - tooFar < .9) pill("THAT'S FAR ENOUGH!", Math.max(220, Math.min(1380, mouse.x)), Math.max(160, mouse.y - 46), 26, INK, YE); bubbles(dt); if (AUTO) return;
    // one line of advice: danger first, then who has no line, then who is alone
    var names = function (l) { return l.slice(0, 2).map(function (r) { return T.KINDS[r.kind].name; }).join(' AND ') + (l.length > 2 ? ' ...' : ''); }, now = clock - deny < 1.6, tell = function (s, bg) { pill(s, 800, 872, 27, bg === RED || bg === INK ? '#fff' : INK, bg); }, G = '#8dffb8';
    if (late && look.lost.length) tell('X = ' + (look.lost.length > 2 ? look.lost.length + ' PLAYERS LOST' : names(look.lost.map(function (o) { return S.runners[o.r]; }))) + '.  DRAW A BETTER WAY!', RED);
    else if (late && !lost.length) tell('NO X = NOBODY GETS LOST.  GO!', G);
    else if (!late && !some) tell(now ? 'DRAW A LINE FIRST!' : still > 12 && t > 6 ? 'STILL THERE?  DRAG FROM A PLAYER!' : 'DRAG FROM A PLAYER TO DRAW THEIR RUN', now ? RED : YE);
    else if (crowded) tell('X = PINS.  THE BOWLER LOVES THREE TOGETHER.', RED); else if (warn.dog > 1) tell('X = DOG.  HE BITES PAIRS TOO.  GO ROUND HIS CIRCLE.', RED); else if (warn.lane > 2) tell('X = THE BALL COMES DOWN THERE.', RED);
    else if (drag >= 0) tell('GREEN LADDER = BUDDIES', G);
    else if (guide && !now && t > guide.t + .3) return;   // the hand is talking
    else if (lost.length) tell('NO LINE, NO RUN:  ' + names(lost.map(function (i) { return S.runners[i]; })), now ? RED : YE);
    else if (solo.length) tell(round || solo.length > 1 ? 'STILL ALONE:  ' + names(solo) : names(solo) + ' IS ALONE.  WHAT COULD GO WRONG?', INK);
    else tell(round === 2 ? 'LAST ROUND: DOUBLE POINTS.  GO!' : 'NOBODY IS ALONE.  GO!', G);
  }
  function showGuide() {
    var u = (t - guide.t - .3) % 2.6, p; if (u < 0) return; p = part([[S.runners[guide.i].x, S.runners[guide.i].y]].concat(guide.p, [[T.GOAL_X, guide.p[guide.p.length - 1][1]]]), u / 1.5); c.save(); c.lineCap = c.lineJoin = 'round'; c.globalAlpha = .95; c.strokeStyle = '#fff'; c.lineWidth = 8; c.setLineDash([18, 16]); trace(p); c.stroke(); c.restore();
    if (!(clock - deny < 1.6) && !crowded) pill('NOW ' + T.KINDS[S.runners[guide.i].kind].name + ', RIGHT BESIDE', 800, 872, 27, INK, '#8dffb8'); if (u < 1.5) pointer(p[p.length - 1][0], p[p.length - 1][1]);
  }
  // While the coach thinks, the others get bored. What they say is also what they are afraid of.
  var CHAT = { guard: ['I LOVE SINGLES.', 'ONE AT A TIME, PLEASE.', 'COME ON THEN.'], pairs: ['HOLDING HANDS? NOT FAIR.', 'TWO OF THEM?!'], bowler: ['THREE WOULD BE LOVELY.', 'MY LANE. MY RULES.', 'STAND CLOSER TOGETHER!'], dog: ['WOOF?', 'GRRR...'], showoff: ['IS MY HAIR OK?', 'WHERE IS THE CAMERA?'], scared: ['THEY LOOK BIG.', 'CAN WE GO HOME?'], angry: ['PUT ME IN, COACH!', 'I CAN KICK THAT BALL.'], sleepy: ['IS IT OVER YET?', '...ZZZ. WHAT?'], hungry: ['DO I SMELL DONUTS?', 'I NEED A SNACK.'] };
  function chatter() {
    if (drag >= 0 || grab) { chat = clock; return; } if (!chat) chat = clock - 1; if (clock - chat < 5 || bub.length || guide || AUTO) return; chat = clock; chatN++;
    var them = g.rivals.concat(g.dog ? [g.dog] : []), o = chatN % 2 ? them[(chatN * 7 >> 1) % them.length] : g.runners[(chatN >> 1) % g.runners.length], k = o === g.dog ? 'dog' : o.kind; if (k === 'guard' && Object.keys(duo).length) k = 'pairs'; bubble(o, one('chat' + k, CHAT[k])); o.talk = clock;
  }
  // The hand draws lines that meet.
  function lead() { return round ? .5 : AIM; }   // the hand waits until the first words are gone
  function lesson() {
    var n = hint.p.length, u = (t - lead()) % (n * .95 + 2), a = hint.a, i, p, e = null, f, done = []; c.save(); c.lineCap = c.lineJoin = 'round';
    for (i = 0; i < n; i++) { f = Math.min(1, (u - i * .95) / .85); if (f <= 0) continue; p = part([[S.runners[a + i].x, S.runners[a + i].y]].concat(hint.p[i]), f); done.push(p); c.globalAlpha = .95; c.strokeStyle = '#fff'; c.lineWidth = 8; c.setLineDash([18, 16]); trace(p); c.stroke(); c.setLineDash([]); if (f < 1) e = p[p.length - 1]; }
    if (u > n * .95) { for (i = 0; i < 9; i++) A.bond(c, 450 + i * 66, hint.p[0][0][1], 450 + i * 66, hint.p[n - 1][0][1], GREEN, 7); pill('TOGETHER!', 730, hint.p[0][0][1] - 40, 30, INK, '#8dffb8'); } c.restore(); if (e) pointer(e[0], e[1]);
  }
  function pointer(x, y) { c.save(); c.translate(x, y); c.scale(1.5, 1.5); c.beginPath(); c.moveTo(0, 0); c.lineTo(0, 34); c.lineTo(8, 27); c.lineTo(14, 39); c.lineTo(20, 36); c.lineTo(14, 24); c.lineTo(25, 23); c.closePath(); c.lineWidth = 5; c.lineJoin = 'round'; c.strokeStyle = INK; c.stroke(); c.fillStyle = '#fff'; c.fill(); c.restore(); }
  // What is new in this round, before anybody has to think about it.
  function introUi() {
    var k = .6 + ease(t / .25) * .4, i, u = (t % 2.4) / 1.5, bx, x, h; c.fillStyle = 'rgba(10,26,20,.6)'; c.fillRect(0, 119, W, H); c.save(); c.translate(800, 500); c.scale(k, k); c.lineWidth = 12; c.strokeStyle = YE; A.rr(c, -470, -225, 940, 460, 36); c.fillStyle = '#26483d'; c.fill(); c.stroke();
    text(c, round === 1 ? 'NEW: THE BOWLER' : 'LAST ROUND: DOUBLE POINTS', 0, -162, 58, YE, { max: 860 });
    if (round === 1) {
      c.save(); c.beginPath(); c.rect(-430, -60, 860, 140); c.clip(); c.translate(0, 34); A.alley(c, 470, 0, 46, t); c.translate(-430 - 60, 0); A.alley(c, 700, 0, 46, t); c.restore();
      bx = 250 - u * 760; if (bx > -110) A.bond(c, -260, 60, -80, 60, RED, 10);
      for (i = 0; i < 3; i++) { x = -260 + i * 90; h = Math.max(0, Math.min(1, (x + 70 - bx) / 420)); c.save(); c.translate(x + h * (i - 1) * 60 - h * 40, 20 - Math.sin(h * Math.PI) * 130); c.rotate(h * -5); c.scale(1.5, 1.5); A.guy(c, ['scared', 'angry', 'showoff'][i], { t: clock, face: h > 0 ? 'dizzy' : 'happy', ph: clock * 16, mv: h === 0 }); c.restore(); }
      c.save(); c.translate(330, 16); c.scale(1.8, 1.8); A.guy(c, 'bowler', { t: clock, face: 'ok', empty: bx < 220 }); c.restore(); if (bx > -460 && bx < 230) A.ball(c, bx, 44, 42, -clock * 13); text(c, 'THREE TOGETHER = PINS', 0, 140, 42, '#ff9b8f', { max: 860 }); text(c, 'AND STAY OUT OF HIS LANE', 0, 192, 30, '#fff', { max: 860 });
    } else {
      A.leash(c, -225, 14, 96, clock, { x: -225, y: 14 }); A.dog(c, -219, 6, { st: 'sit', t: clock }); text(c, 'THE DOG SITS WHERE', -225, 142, 28, '#ff9b8f', { max: 400 }); text(c, 'YOU RAN LAST TIME', -225, 180, 28, '#ff9b8f', { max: 400 });
      u = (t % 3) / 3; x = 130 + Math.min(1, u / .35) * 90; h = ease((u - .42) / .15); if (u < .38) A.donut(c, 262, 44, 1.3); c.save(); c.translate(x, 34 - h * 26); c.scale(1.4 + h * 1.1, 1.4 + h * 1.1); A.guy(c, 'hungry', { t: clock, face: u < .35 ? 'happy' : u < .42 ? 'eat' : 'charge', ph: clock * 16, mv: u < .35 }); c.restore(); text(c, 'HUNGRY + DONUT = BIG!', 225, 142, 28, '#8dffb8', { max: 400 }); text(c, 'EVEN THE DOG HIDES', 225, 180, 28, '#8dffb8', { max: 400 });
    }
    c.restore();
  }
  function startPlan() { scene = 'plan'; t = 0; }
  function title() {
    c.fillStyle = INK; c.fillRect(0, 0, W, 110); c.save(); c.translate(800, 100); c.rotate(-.035 + Math.sin(clock * 2) * .008); if (stop && stop.on) { var j = 1 + .2 * Math.exp(-3 * stop.t) * Math.abs(Math.cos(stop.t * 11)); c.scale(j, j); } text(c, 'TIMEOUT!', 0, 0, 168, YE, { out: 34, max: 1000 }); c.restore(); pill("GET THEM ALL HOME.  THEY DON'T LISTEN.", 800, 226, 36, '#fff');
    if (store.top.length) pill('TODAY: COACH ' + STORE.name(store.top[0].n) + '  ' + store.top[0].s, 36, 872, 22, '#fff', INK, 'left'); pill('NEXT UP:  COACH ' + STORE.name(store.plays + 1), 36, store.top.length ? 824 : 872, 28, INK, YE, 'left'); pill('2 MINUTES.  MOUSE ONLY.', 1330, 824, 24, '#fff'); pill('NEW FIELDS AT ' + STORE.until(), 1330, 872, 22, '#fff');
    c.strokeStyle = c.fillStyle = '#9fc2b4'; c.lineWidth = 5; c.lineCap = c.lineJoin = 'round'; [[0, 0, 1, 1], [46, 0, -1, 1], [46, 46, -1, -1], [0, 46, 1, -1]].forEach(function (p) { var x = FULL.x + p[0], y = FULL.y + p[1]; A.line(c, [x + p[2] * 14, y, x, y, x, y + p[3] * 14]); });
    var x = SOUND.x, y = SOUND.y + 23; c.beginPath(); c.moveTo(x + 4, y - 7); c.lineTo(x + 13, y - 7); c.lineTo(x + 24, y - 16); c.lineTo(x + 24, y + 16); c.lineTo(x + 13, y + 7); c.lineTo(x + 4, y + 7); c.closePath(); c.fill(); if (SFX.muted()) { A.line(c, [x + 31, y - 7, x + 43, y + 7]); A.line(c, [x + 43, y - 7, x + 31, y + 7]); } else { c.beginPath(); c.arc(x + 26, y, 9, -.9, .9); c.stroke(); c.beginPath(); c.arc(x + 26, y, 17, -.9, .9); c.stroke(); }
  }
  function holding() {
    if (!holdR) return; var h = Math.min(1, (clock - holdR) / 2), day = scene === 'attract'; c.fillStyle = INK; A.rr(c, 560, 480, 480, 110, 20); c.fill(); text(c, day ? 'KEEP HOLDING R: NEW DAY' : 'KEEP HOLDING R: TITLE', 800, 516, 28, '#fff', { max: 440 }); c.fillStyle = '#41504b'; c.fillRect(600, 544, 400, 20); c.fillStyle = YE; c.fillRect(600, 544, 400 * h, 20);
    if (h >= 1) { holdR = 0; if (day) STORE.save(STORE.blank()); toAttract(); }   // the key has to be let go in between, so that nobody wipes the day by holding on
  }
  function newsUi() {
    c.fillStyle = 'rgba(10,26,20,.74)'; c.fillRect(-20, -20, W + 40, H + 40); var u = Math.min(1, t / .8), k = .06 + ease(u) * .94, j = coach.face === 'joy' ? Math.abs(Math.sin(clock * 6)) * 22 : 0; c.save(); c.translate(585, 450); c.rotate((1 - ease(u)) * -13 - .014); c.scale(k * 1.04, k * 1.04); c.translate(-520, -395); A.paper(c, front, K * 1.04); c.restore();
    // With a public address the coach holds up a card: the code takes the front page to a phone. Without one he has the place for himself.
    var up = PRESS.site() ? ease((t - 2.4) / .5) : 0;
    if (t > 1) {
      c.save(); c.beginPath(); c.rect(1100, -20, 520, 20 + 652); c.clip(); face(1350, 480 - j * (1 - up * .6) - up * 262, 3.5 - up * 1.5, 'coach', coach.face); if (up) card(1350, 433 + (1 - up) * 440); c.restore();
      if (front.rank) { pill(front.rank === 1 ? 'NEW BEST TODAY!' : 'NO. ' + front.rank + ' OF ' + front.of + ' TODAY', 1350, 176 - up * 126, 36, front.rank <= 5 ? INK : '#fff', front.rank <= 5 ? YE : INK); if (front.rank > 1) text(c, front.gap + ' MORE FOR NO. ' + (front.rank - 1), 1350, 232 - up * 128, 26, '#fff', { max: 460 }); } pill('COACH ' + front.name, 1350, 672, 30, INK, YE);
    }
    if (t > 1.6) { button(AGAIN, 'COACH AGAIN', OR, 44, true); if (!document.fullscreenElement) pill('KEEP THIS PAGE', KEEP.x + KEEP.w / 2, KEEP.y + KEEP.h / 2, 22, inside(KEEP, mouse) ? INK : '#cfe3da', inside(KEEP, mouse) ? YE : INK); }
  }
  // The card in his hands.
  function card(x, y) {
    var w = CARD.w, h = CARD.h; c.save(); c.translate(x, y); c.lineWidth = 8; c.strokeStyle = INK; c.fillStyle = '#fff'; A.rr(c, -w / 2, -h / 2, w, h, 18); c.fill(); c.stroke(); text(c, 'TAKE IT HOME', 0, -h / 2 + 46, 34, '#c8401b', { max: w - 36 }); c.restore();
    PRESS.code(c, PRESS.site() + 'take.html#' + front.ticket, x - 134, y - h / 2 + 76, 268, K); c.fillStyle = A.COL.coach; c.strokeStyle = INK; c.lineWidth = 6; [-1, 1].forEach(function (k) { A.rr(c, x + k * 96 - 20, y - h / 2 - 16, 40, 32, 15); c.fill(); c.stroke(); });
  }
  // On this very machine: the page that the phone would open. A booth in full screen has no second window.
  function keep() { if (document.fullscreenElement) return; try { window.open('take.html#' + front.ticket, '_blank'); } catch (e) { /* not allowed */ } }
  // Press photos: the moment is drawn again, closer and without smoke or captions.
  // wait: sixtieths of a second between the moment and the photo, whatever the screen refreshes at.
  function takePhotos(dt) {
    snaps = snaps.filter(function (s) {
      s.wait -= dt * 60; if (s.wait > 0) return true;
      var p = document.createElement('canvas'), screen = c, z = s.z, w = PW / z, h = PH / z; p.width = PW; p.height = PH; c = p.getContext('2d');
      var x = Math.max(-20, Math.min(W + 20 - w, s.x - w / 2)), y = Math.max(120, Math.min(H - h, s.y - 14 - h / 2)), lane = S.rivals.filter(function (v) { return v.kind === 'bowler'; })[0]; c.scale(z, z); c.translate(-x, -y);
      A.field(c, clock); ground(); A.crowd(c, clock, 1); var cast = PRESS.watch(c, function () { actors(); fx.forEach(function (f) { if (f.k === 's') A.star(c, f.x, f.y, f.r, YE, f.l * 9); }); }); c = screen; shots[s.key] = p;
      notes[s.key] = { view: { x: x, y: y, z: z }, cast: cast, lane: lane && { x: lane.x, y: lane.y }, leash: g.dog && { x: g.dog.hx, y: g.dog.hy, r: T.DOG_R } }; return false;
    });
  }

  // ---------- main loop
  function update(dt) {
    slow = Math.max(0, slow - dt); if (!slow) crawl = false; hype += (.1 - hype) * Math.min(1, dt * 1.1); coach.t -= dt; if (cam.hold > 0) cam.hold -= dt; else cam.to = 1; cam.z += ((cam.to || 1) - cam.z) * Math.min(1, dt * 11);
    var moving = scene === 'run' || (scene === 'attract' && !full && !mid()); if (moving) { acc += dt * (slow > 0 ? crawl ? .2 : .3 : 1); while (acc >= 1 / 60) { acc -= 1 / 60; tick(); } al = acc * 60; } else al = 1;
    if (scene === 'run') SFX.crowd(.012 + Math.min(1, hype) * .11); else SFX.crowd(scene === 'attract' ? 0 : .012);
    if (scene === 'attract') { if (full) { sketch(full, t - .3); if (t > .8 + STROKE * full.length) { sketch(full, 99); full = null; g = T.create(S, plans); doom(); hand = null; } } else if (stop && g.tick >= stop.at) showStop(dt); else if (g.done && (endT += dt) > 1.6) demo(); }
    if (scene === 'attract' && stop && !stop.cry && !full && fate && g.tick >= Math.max(20, stop.at - 45)) { stop.cry = true; slow = 1; cry(); }
    if (seek && scene === 'plan') seekHand();
    if (scene === 'intro' && t > INTRO_T[round]) startPlan();
    else if (scene === 'plan') { if (full) { sketch(full, t - .5); if (t > 1.6 + STROKE * full.length) go(); } else { if (!began && t > THINK[round]) began = t; if (began && !left()) { if (still > ASK && missing().length === plans.length) toAttract(); else go(); } } }   // the clock starts with the first line, or after some seconds, and it alone decides
    else if (scene === 'timeout' && !left()) resume();
    // Nobody answered? Then the next one who gets into trouble calls too, if there is still time to do something about it.
    if (scene === 'run' && alarm && !called && !AUTO && fate && g.tick > fate.tick + 12 && (!fly || fly.t > .8) && (!cut || cut.t > .8)) { doom(); if (fate && fate.tick - g.tick < 45) fate.hush = true; else if (fate) alarm = 0; }
    if (!alarm && canCall() && fate && g.tick >= fate.tick - T.LEAD) { alarm = clock; slow = 2; crawl = true; SFX.play('help'); say('yell', '', 1.6); cry(); }   // trouble comes in slow motion: time to click
    if (scene === 'run' && g.done) { if (endT === 0) endRound(); endT += dt; if (endT > (big && big.tip ? 3.3 : 2.7)) { if (round < ROUNDS - 1) { round++; startRound(); } else finish(); } }
    if (scene === 'news' && t > (PRESS.site() ? 45 : still > 30 ? 8 : 25)) toAttract();   // it takes a while to get a phone out, and whoever is next may click at any time
    // Nobody there: ask, count down, and give the machine back. Never while they run, and never when lines are drawn: then somebody is only watching, and the clock goes on by itself.
    if (scene !== 'attract' && !AUTO) still += dt; gone = still > ASK && (scene === 'how' || scene === 'intro' || (scene === 'plan' && missing().length === plans.length)) ? gone + dt : 0; if (gone > LEAVE) { gone = 0; toAttract(); }
  }
  function draw(dt) {
    c.setTransform(K, 0, 0, K, 0, 0); c.save(); if (cam.z > 1.002) { c.translate(cam.x, cam.y); c.scale(cam.z, cam.z); c.translate(-cam.x, -cam.y); } if (shake > .5) { c.translate((Math.random() - .5) * shake, (Math.random() - .5) * shake); shake *= Math.pow(.86, dt * 60); }
    A.field(c, clock); ground(); A.crowd(c, clock, Math.max(0, hype));
    if (scene === 'how') { c.restore(); c.fillStyle = 'rgba(10,26,20,.72)'; c.fillRect(0, 0, W, H); window.HOW.draw(c, t, clock); button(CTA, 'START', OR, 58, true); if (gone) pill('STILL THERE?  MOVE THE MOUSE!  ' + Math.ceil(LEAVE - gone), 800, 470, 46, INK, OR); holding(); return; }
    if (mid()) { c.fillStyle = 'rgba(9,32,26,' + .52 * Math.min(1, (scene === 'timeout' ? t : stop.t) / .25) + ')'; c.fillRect(-20, 110, W + 40, H); }
    if (scene === 'timeout') { planUi(dt); effects(dt); } else if (scene === 'plan') planUi(dt); else { if (scene !== 'news') S.runners.forEach(function (r, i) { if (plans[i].length) route(i, !(scene === 'attract' && (full || mid()))); }); if (scene === 'attract' && (full || mid())) beads(); actors(); if (scene === 'attract' && mid()) marks(); if (scene === 'intro') tags(); effects(dt); bubbles(dt); if (scene === 'attract' && hand) pointer(hand[0], hand[1]); }
    c.restore(); if (snaps.length) takePhotos(dt);
    if (scene === 'news') newsUi(); else if (scene === 'attract') { title(); drawCut(dt); button(CTA, 'CLICK TO COACH', OR, 52, true); } else { if (scene === 'intro') introUi(); hud(); drawCut(dt); drawBig(dt); drawFly(dt); if (canOver()) pill(clock - sure < 3 ? 'SURE?  CLICK AGAIN' : 'NEW COACH?  START OVER', OVER.x + OVER.w / 2, OVER.y + OVER.h / 2, 19, inside(OVER, mouse) ? INK : '#cfe3da', inside(OVER, mouse) ? YE : INK); if (gone) pill('STILL THERE?  MOVE THE MOUSE!  ' + Math.ceil(LEAVE - gone), 800, 470, 46, INK, OR); }
    holding();
  }
  var last = performance.now();
  function frame(now) { var dt = Math.max(0, Math.min(.1, (now - last) / 1000)); last = now; clock += dt; t += dt; update(dt); draw(dt); requestAnimationFrame(frame); }
  Object.defineProperty(window, '__TO', { get: function () { return { scene: scene, t: +t.toFixed(2), round: round, squad: S.runners.length, home: g.home, tick: g.tick, points: points, plays: store.plays, drawn: plans.filter(function (p) { return p.length; }).length, pairs: S.runners.filter(function (r, i) { return paired(i); }).length, crowded: crowded, left: +left().toFixed(1), tip: big && big.tip, called: called, call: canCall(), stop: !!stop && stop.on, alarm: !!alarm, need: need, fate: fate, still: +still.toFixed(1), gone: +gone.toFixed(1), x: look && look.lost ? look.lost.length : -1, fresh: fresh, hint: hint && hint.p, hintA: hint && hint.a, guide: guide && { i: guide.i, p: guide.p }, words: [coach.t > 0 && coach.s ? 1 : 0, bub.filter(function (b) { return b.t >= 0; }).length, fx.filter(function (f) { return f.k === 't'; }).length, cut ? 1 : 0, fly ? 1 : 0, big ? 1 : 0], who: g.runners, game: g, head: front && front.head, ticket: front && front.ticket, rank: front && front.rank, photo: !!(front && front.photo), shots: Object.keys(shots), runners: S.runners, rivals: S.rivals, dog: S.dog, donuts: S.donuts, plans: plans }; } });
  window.__PHOTO = function (k) { return shots[k] ? shots[k].toDataURL('image/jpeg', .8) : ''; };
  demo(); if (q.get('start') === 'play') begin(); requestAnimationFrame(frame);
})();
