// App shell: scenes (ATTRACT -> DUEL -> DEBRIEF), input, the fixed-tick loop, DOM updates.
// The rules are in js/core; this file only feeds them input and shows what happened.
(function () {
  var HTA = window.HTA, Site = HTA.Site, Duel = HTA.Duel, Ghost = HTA.Ghost, Store = HTA.Store, Sfx = HTA.Sfx, Bot = HTA.Bot, Rival = HTA.Rival, Tea = HTA.Tea, Art = HTA.GhostArt;
  var COL = HTA.Paint.colors;
  var $ = function (id) { return document.getElementById(id); };
  var q = (function () { var o = {}; location.search.replace(/^\?/, '').split('&').forEach(function (kv) { if (!kv) return; var p = kv.split('='); o[decodeURIComponent(p[0])] = decodeURIComponent(p[1] || ''); }); return o; })();
  var AUTO = 'auto' in q ? Math.max(0, Math.min(1, parseFloat(q.auto))) : null;
  if (AUTO !== null && isNaN(AUTO)) AUTO = 1;
  var FAST = Math.max(1, Math.min(60, parseInt(q.fast || '1', 10) || 1));
  var SAVE_BOT = q.save === '1';
  var ABANDON_TICKS = 12 * 60, HOW_TICKS = 28 * 60, DEBRIEF_SECONDS = 25, REMATCH_AFTER = 3;
  var RANK_LINE = { S: 'ROCK SOLID', A: 'SHARP', B: 'STEADY', C: 'WARMING UP', D: 'STILL FLICKING' };

  if (q.reset === '1') Store.reset();
  if (q.mute === '1') Sfx.setMuted(true);

  var stage = $('stage'), paint = HTA.Paint.create($('field'));
  var scene = 'attract', duel = null, tea = null, bot = null, demo = null, demoSeed = 100;
  var ptr = { x: 800, y: 450, seen: false }, fireQueue = 0, idleTicks = 0, freeze = 0;
  var time = 0, lastNow = 0, acc = 0, stepIndex = 0;
  var ghostName = 'THE HOUSE', playerNo = 1, debriefAt = 0, debrief = null, howAt = 0;
  var rival = null, look = Art.look(''), poster = { lines: [], i: 0, line: '', mood: 'smug', age: 0 }, HANDOVER_AT = 3.6;
  var state = window.__HTA = { scene: 'attract', tick: 0, round: -1, slot: -1, you: 0, ghost: 0, pips: { you: 0, ghost: 0, draw: 0 }, rank: null, saved: false, win: null, plays: 0, errors: 0, target: null, ghostName: '' };
  window.addEventListener('error', function () { state.errors++; });

  // ---------- layout ----------
  function fit() {
    var s = Math.min(window.innerWidth / Site.W, window.innerHeight / Site.H);
    stage.style.transform = 'scale(' + s + ')';
    paint.resize(s);
  }
  window.addEventListener('resize', fit);

  // ---------- input (pointer events only) ----------
  function toLogical(e) {
    var r = stage.getBoundingClientRect();
    ptr.x = Math.max(0, Math.min(Site.W, (e.clientX - r.left) / r.width * Site.W));
    ptr.y = Math.max(0, Math.min(Site.H, (e.clientY - r.top) / r.height * Site.H));
    ptr.seen = true; idleTicks = 0;
  }
  stage.addEventListener('pointermove', toLogical);
  stage.addEventListener('pointerdown', function (e) {
    toLogical(e); Sfx.unlock();
    if (scene === 'how') { if (time - howAt > 0.5) { Sfx.start(); startDuel(); } e.preventDefault(); return; }
    if (scene === 'duel' && AUTO === null) { fireQueue = Math.min(fireQueue + 1, 3); e.preventDefault(); }
  });
  stage.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  $('startPlate').addEventListener('click', function () { if (scene === 'attract') { Sfx.unlock(); Sfx.start(); toHow(); } });
  $('rematch').addEventListener('click', function () { if (!$('rematch').disabled) { Sfx.start(); startDuel(); } });
  $('fsBtn').addEventListener('click', function () {
    try { if (document.fullscreenElement) document.exitFullscreen(); else { var p = document.documentElement.requestFullscreen(); if (p && p.catch) p.catch(function () {}); } } catch (e) { /* not allowed: ignore */ }
  });

  // ---------- helpers ----------
  function show(id, on) { $(id).classList.toggle('hidden', !on); }
  function fmt(n) { return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
  function boardHtml(day, meNo) {
    var h = '<h3>TODAY\'S TOP 5</h3>';
    if (!day.top.length) h += '<div class="none">NOBODY YET. BE FIRST!</div>';
    day.top.forEach(function (e, i) { h += '<div class="row' + (e.no === meNo ? ' me' : '') + '"><b>' + (i + 1) + '</b><span>' + Store.label(e.no) + '</span>' + fmt(e.score) + '</div>'; });
    h += '<div class="meta"><span>CHALLENGERS ' + day.players + '</span><span>BEAT THE GHOST ' + day.beat + '</span></div>';
    return h;
  }
  function currentGhost() {
    var g = Store.loadGhost();
    ghostName = g.house ? 'THE HOUSE' : g.ghost.name; state.ghostName = ghostName; look = Art.look(ghostName);
    return g.ghost;
  }

  // ---------- ATTRACT ----------
  function newDemo() { demo = Duel.create({ seed: demoSeed++, ghost: Ghost.createPlayer(currentGhost()) }); if (demoSeed > 100000) demoSeed = 100; }
  function toAttract() {
    scene = state.scene = 'attract'; duel = null; bot = null; debrief = null;
    rival = null; document.body.classList.remove('dueling', 'dusk'); paint.clear(); paint.setStage(0, true);
    var g = currentGhost();
    poster.lines = look.no ? ["I'M THE GHOST OF " + ghostName + '.', 'BEAT MY ' + fmt(g.total) + '.', "YOU'RE NEXT.", 'LAST ONE HERE WAS ME.'] : ['BEAT ME.', fmt(g.total) + ' POINTS. EASY, RIGHT?', 'ALL YOU NEED IS A MOUSE.', 'THE HOUSE ALWAYS WINS.'];
    poster.i = 0; poster.age = 0; poster.line = poster.lines[0]; poster.mood = 'smug';
    $('ghostLine').textContent = 'VS GHOST OF ' + ghostName + ' · ' + fmt(g.total) + ' PTS';
    $('attractBoard').innerHTML = boardHtml(Store.loadDay(), -1);
    show('attract', true); show('how', false); show('hud', false); show('banner', false); show('debrief', false);
    newDemo();
  }

  // ---------- HOW TO PLAY: in pictures, it waits for a click ----------
  function toHow() {
    scene = state.scene = 'how'; howAt = time; idleTicks = 0; demo = null; paint.clear(); $('howIdle').textContent = '';
    show('attract', false); show('how', true);
  }

  // ---------- DUEL ----------
  function buildPips(sch) {
    var h = '';
    sch.slots.forEach(function (s, i) { h += '<i' + (i > 0 && s.round !== sch.slots[i - 1].round ? ' class="gapL"' : '') + '></i>'; });
    $('pips').innerHTML = h;
  }
  function startDuel() {
    var g = currentGhost(), day = Store.loadDay();
    playerNo = day.players + 1;
    var seed = q.seed ? (parseInt(q.seed, 10) || 1) : ((Date.now() % 1000000) + 1);
    var rec = Ghost.createRecorder({ name: Store.label(playerNo), seed: seed });
    tea = Tea.wrap(Ghost.createPlayer(g), HTA.Schedule.build(seed));   // far ahead, the ghost has a cup of tea and slows down
    duel = Duel.create({ seed: seed, ghost: tea, recorder: rec });
    bot = AUTO !== null && AUTO > 0 ? Bot.create({ skill: AUTO, seed: seed, persona: AUTO >= 1 ? 'perfect' : 'human' }) : null;
    scene = state.scene = 'duel'; fireQueue = 0; idleTicks = 0; freeze = 0; debrief = null;
    state.rank = null; state.saved = false; state.win = null;
    document.body.classList.add('dueling'); document.body.classList.remove('dusk'); paint.clear(); paint.setStage(0, true); paint.placeBuddy(800, 292);
    rival = Rival.create({ seed: seed });
    buildPips(duel.schedule);
    $('hudYou').textContent = '0'; $('hudGhost').textContent = '0';
    $('hudGhostTag').textContent = 'GHOST · ' + ghostName; $('roundTag').textContent = '';
    show('attract', false); show('how', false); show('debrief', false); show('hud', true);
  }
  function bump(id, v) { var el = $(id); el.textContent = fmt(v); el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); }

  function onEvent(e) {
    var s = e.slot, pip;
    switch (e.type) {
      case 'round':
        $('bannerNo').textContent = 'ROUND ' + (e.round.index + 1) + ' OF 5';
        $('bannerName').textContent = e.round.name; $('bannerHint').textContent = e.round.hint;
        show('banner', true); $('banner').classList.remove('in'); void $('banner').offsetWidth; $('banner').classList.add('in');
        $('roundTag').textContent = 'ROUND ' + (e.round.index + 1) + ' · ' + e.round.name;
        var clutch = e.round.mult > 1; paint.setStage(e.round.index); document.body.classList.toggle('dusk', clutch);
        Sfx.round(clutch); if (e.round.index > 0) Sfx.stage(); if (e.tea) Sfx.tea();
        $('hudGhostTag').textContent = (e.tea ? 'TEA TIME · ' : 'GHOST · ') + ghostName; state.tea = e.tea;
        break;
      case 'cue':
        show('banner', false);
        pip = $('pips').children[s.index]; if (pip) pip.className = (pip.className.indexOf('gapL') >= 0 ? 'gapL ' : '') + 'now';
        break;
      case 'appear': Sfx.appear(Site.spots[s.spot].x); break;
      case 'shot':
        Sfx.shot(e.px);
        if (e.outcome === 'wild') { paint.ring(e.px, e.py, COL.grey, 'small'); paint.pop('-10', e.px, e.py + 30, COL.grey); Sfx.wild(e.px); }
        else if (e.outcome === 'friendly') { paint.pop('TEAM-MATE! ' + e.points, e.x, e.y, COL.enemy, true); paint.flash('#e8503a', 0.35); paint.shake(10); Sfx.friendly(); }
        else {
          paint.fold(e.x, e.y, s.kind, s.index % 4); paint.burst(e.x, e.y, COL.enemy, e.held ? 40 : 22);
          if (e.held) { paint.ring(e.x, e.y, COL.you, 'held'); paint.pop('HELD! +' + e.points, e.x, e.y, COL.you, true); paint.flash('#fff', 0.42); paint.punch(e.x, e.y); freeze = 5; Sfx.hit(e.x, true); Sfx.held(e.x); }
          else { paint.ring(e.x, e.y, COL.you); paint.pop((e.outcome === 'head' ? 'HEAD +' : 'BODY +') + e.points, e.x, e.y, e.outcome === 'head' ? COL.you : COL.ink2); Sfx.hit(e.x, e.outcome === 'head'); }
        }
        bump('hudYou', duel.you.total);
        break;
      case 'ghostShot':
        if (e.outcome === 'wild') { paint.ring(e.x, e.y, COL.ghost, 'small'); Sfx.ghostShot(e.x, false); }
        else { paint.ring(e.x, e.y, COL.ghost); paint.pop(e.outcome === 'friendly' ? 'GHOST SHOT A TEAM-MATE' : 'GHOST +' + e.points, e.x, e.y + 156, COL.ghost); Sfx.ghostShot(e.x, true); }
        break;
      case 'escaped': var gone = Site.spots[s.spot], goneX = s.kind === 'swing' ? gone.swingTo : gone.x; paint.pop('ESCAPED', goneX, gone.y, COL.grey); Sfx.escaped(goneX); break;
      case 'discipline': paint.pop('HELD FIRE +' + e.points, Site.spots[s.spot].x, Site.spots[s.spot].y, COL.mate); Sfx.discipline(Site.spots[s.spot].x); bump('hudYou', duel.you.total); break;
      case 'slotEnd':
        pip = $('pips').children[s.index]; if (pip) pip.className = (pip.className.indexOf('gapL') >= 0 ? 'gapL ' : '') + e.winner;
        Sfx.pip(e.winner); bump('hudGhost', duel.ghost.total);
        break;
      case 'done': finishDuel(e.result); break;
    }
  }

  // What the ghost makes of it: a word, a noise, and the streak in big letters.
  function react(o) {
    if (o.callout) { paint.callout(o.callout.n + ' IN A ROW!', o.callout.who === 'you' ? COL.you : COL.ghost); if (o.callout.who === 'you') Sfx.streak(o.callout.n); }
    if (o.said) Sfx.voice(rival.mood);
  }

  function finishDuel(r) {
    var save = (AUTO === null || SAVE_BOT) && r.recording && r.recording.slots.length === 26;
    var place = 0, day;
    // A run that is a real attempt (rank C or better) takes the ghost's place; a rank D run is
    // on the board but leaves the ghost alone, so the next player always has someone to beat.
    var takes = save && r.rank !== 'D';
    if (save) { if (takes) Store.saveGhost(r.recording); var a = Store.addPlay(r.you, r.rank, r.win); place = a.place; day = a.day; playerNo = a.no; state.plays++; }
    else day = Store.loadDay();
    state.rank = r.rank; state.saved = !!save; state.tookGhost = !!takes; state.win = r.win;
    showDebrief({ r: r, you: duel.you, ghost: duel.ghost, ghostName: ghostName, cups: tea.cups(), saved: save, takes: takes, day: day, no: playerNo, place: place });
  }

  // ---------- DEBRIEF ----------
  function showDebrief(d) {
    scene = state.scene = 'debrief'; debrief = d; debriefAt = time; d.shown = -1; d.counted = false; d.handed = false; d.stinger = false;
    document.body.classList.remove('dueling', 'dusk');
    var v = $('verdict');
    v.className = 'verdict ' + (d.r.win ? 'win' : d.r.draw ? 'draw' : 'lose');
    v.textContent = d.r.win ? 'YOU BEAT THE GHOST' : d.r.draw ? 'DEAD EVEN' : 'THE GHOST HOLDS';
    $('dbYouName').textContent = d.saved ? Store.label(d.no) + ' (YOU)' : 'BOT RUN';
    $('dbGhostName').textContent = 'GHOST · ' + d.ghostName + (d.cups ? ' · ' + d.cups + (d.cups > 1 ? ' CUPS' : ' CUP') + ' OF TEA' : '');
    $('dbYou').textContent = '0'; $('dbGhost').textContent = '0';
    $('dbRank').textContent = d.r.rank; $('dbRankLine').textContent = RANK_LINE[d.r.rank];
    var y = d.you, n = y.heads + y.bodies;
    $('dbStats').innerHTML =
      '<tr><td>PEEKS WON</td><td>' + y.pips + ' – ' + d.ghost.pips + '</td></tr>' +
      '<tr><td>HELD THE ANGLE</td><td>' + y.held + ' OF ' + n + ' HITS</td></tr>' +
      '<tr><td>HEAD / BODY / ESCAPED</td><td>' + y.heads + ' / ' + y.bodies + ' / ' + y.escaped + '</td></tr>' +
      '<tr><td>FASTEST SHOT</td><td>' + (y.bestRt >= 0 ? Math.round(y.bestRt * 1000 / 60) + ' MS' : '—') + '</td></tr>';
    $('debriefBoard').innerHTML = boardHtml(d.day, d.saved ? d.no : -1);
    $('groupLine').textContent = '';
    $('handover').className = ''; $('handoverText').textContent = '';
    d.me = d.saved ? Art.look(Store.label(d.no)) : { hat: 'headset', col: '#ffcf3f', no: 0 }; d.them = Art.look(d.ghostName);
    var rb = $('rematch'); rb.disabled = true; rb.innerHTML = 'REMATCH';
    paint.grouping($('group'), y.marks, d.ghost.marks, 0);
    show('hud', false); show('banner', false); show('attract', false); show('debrief', true);
  }
  function debriefFrame() {
    var d = debrief, t = time - debriefAt, y = d.you;
    paint.faces($('faces'), { t: t, win: d.r.win, draw: d.r.draw, me: d.me, ghost: d.them, takes: d.takes, at: HANDOVER_AT });
    if (!d.stinger && t > 0.15) { d.stinger = true; if (d.r.win) Sfx.win(); else Sfx.lose(); }
    // totals count up
    var k = Math.min(1, t / 1.2), e = 1 - Math.pow(1 - k, 3);
    if (!d.counted) { $('dbYou').textContent = fmt(d.r.you * e); $('dbGhost').textContent = fmt(d.r.ghost * e); if (k >= 1) d.counted = true; }
    // marks land one by one
    var n = Math.max(0, Math.min(y.marks.length, Math.floor((t - 1.0) / 0.075)));
    if (n !== d.shown) {
      d.shown = n; paint.grouping($('group'), y.marks, d.ghost.marks, n);
      if (n > 0) { var mk = y.marks[n - 1], inside = mk[0] * mk[0] + mk[1] * mk[1] <= 41 * 41; Sfx.mark(inside); }
      if (n === y.marks.length) {
        var on = y.marks.filter(function (m) { return m[0] * m[0] + m[1] * m[1] <= 41 * 41; }).length;
        var gon = d.ghost.marks.filter(function (m) { return m && m[0] * m[0] + m[1] * m[1] <= 41 * 41; }).length;
        $('groupLine').textContent = 'ALREADY ON THE HEAD: YOU ' + on + ' · GHOST ' + gon + ' (OF ' + y.marks.length + ')';
      }
    }
    // hand-over: you become the ghost
    if (!d.handed && t > HANDOVER_AT) {
      d.handed = true; var h = $('handover');
      $('handoverText').textContent = d.takes ? 'YOUR RUN IS NOW THE GHOST — NEXT PLAYER FIGHTS YOU' : d.saved ? 'THE GHOST STAYS — REACH RANK C TO TAKE ITS PLACE' : 'BOT RUN — NOT SAVED, THE GHOST STAYS';
      h.className = 'on'; if (d.takes) { setTimeout(function () { if (debrief === d) h.className = 'on turned'; }, 500); Sfx.handover(); }
    }
    var rb = $('rematch');
    if (rb.disabled && t >= REMATCH_AFTER) { rb.disabled = false; }
    if (!rb.disabled) { var left = Math.max(0, Math.ceil(DEBRIEF_SECONDS - t)); rb.innerHTML = 'REMATCH<small>' + (d.takes ? 'FIGHT YOUR OWN GHOST' : 'TRY THE GHOST AGAIN') + ' · NEXT PLAYER IN ' + left + '</small>'; }
    if (t >= DEBRIEF_SECONDS) toAttract();
  }

  // ---------- the loop ----------
  function tickOnce() {
    paint.tick();
    if (scene === 'duel') {
      if (freeze > 0) { freeze--; return; }
      var input;
      if (bot) { input = bot.input(duel); ptr.x = input.x; ptr.y = input.y; }
      else if (AUTO === 0) input = { x: ptr.x, y: ptr.y, fire: false };
      else { input = { x: ptr.x, y: ptr.y, fire: fireQueue > 0 }; if (fireQueue > 0) fireQueue--; }
      duel.step(input);
      paint.follow(duel);
      var c = duel.cur;
      if (c) { var ts = duel.tick - 1 - c.slot.start, every = Site.stepEvery(c.slot); if (ts < c.slot.cue && ts % every === 0) Sfx.step(Site.stepX(c.slot, ts - c.slot.cue), (ts / every) % 2); }
      var beat = duel.round === 4 ? 30 : 60;
      if (duel.tick % beat === 0) Sfx.pulse(duel.round === 4);
      var ev = duel.events.slice();
      var totals = { you: duel.you.total, ghost: duel.ghost.total };
      for (var i = 0; i < ev.length; i++) { onEvent(ev[i]); if (scene === 'duel') react(rival.event(ev[i], totals)); }
      if (scene !== 'duel') return;
      rival.tick(totals); state.mood = rival.mood; state.line = rival.line; state.streak = rival.streak;
      state.tick = duel.tick; state.round = duel.round; state.slot = duel.slot; state.you = duel.you.total; state.ghost = duel.ghost.total;
      var tv = duel.view();   // for automated checks: where the target is right now
      state.target = tv && tv.ta >= 0 && tv.ta < tv.slot.expose ? { x: Math.round(tv.head.x), y: Math.round(tv.head.y), live: tv.head.live && !tv.hit, kind: tv.slot.kind } : null;
      state.pips.you = duel.you.pips; state.pips.ghost = duel.ghost.pips; state.pips.draw = duel.draws;
      if (AUTO === null && ++idleTicks > ABANDON_TICKS) toAttract();   // walked away: nothing saved
    } else if (scene === 'how') {
      if (++idleTicks > HOW_TICKS) toAttract();
      else if (idleTicks % 60 === 1) $('howIdle').textContent = idleTicks > 20 * 60 ? 'STILL THERE?  MOVE THE MOUSE  ' + Math.ceil((HOW_TICKS - idleTicks) / 60) : '';
    } else if (scene === 'attract' && demo) {
      demo.step({ x: -500, y: -500, fire: false });
      paint.follow(demo);
      for (var j = 0; j < demo.events.length; j++) {
        var e = demo.events[j];
        if (e.type === 'round') paint.setStage(e.round.index);
        if (e.type === 'ghostShot') {
          if (e.outcome === 'head' || e.outcome === 'body') { var v = demo.view(); if (v) { paint.fold(v.head.x, v.head.y, 'peek', v.slot.index % 4); paint.burst(v.head.x, v.head.y, COL.enemy, 16); } paint.ring(e.x, e.y, COL.ghost); paint.pop(e.outcome.toUpperCase(), e.x, e.y, COL.ghost); }
          else paint.ring(e.x, e.y, COL.ghost, 'small');
        }
      }
      if (demo.done) newDemo();
    }
  }
  function frame(now) {
    var dt = Math.min(0.1, (now - lastNow) / 1000); lastNow = now; time += dt; acc += dt * 60 * FAST;
    var steps = Math.min(Math.floor(acc), FAST * 6); acc -= Math.floor(acc);
    for (var i = 0; i < steps; i++) tickOnce();
    if (scene === 'debrief') debriefFrame();
    if (scene === 'attract' && (poster.age += dt) > 4.2) { poster.age = 0; poster.i = (poster.i + 1) % poster.lines.length; poster.line = poster.lines[poster.i]; poster.mood = ['smug', 'calm', 'laugh', 'smug'][poster.i % 4]; }
    var d = scene === 'duel' ? duel : scene === 'attract' ? demo : null;
    paint.draw({
      how: scene === 'how' ? time - howAt : -1, duel: d, time: time, demo: scene === 'attract', showGhost: !!d,
      cursor: scene === 'duel' ? ptr : null, locked: scene === 'duel' && duel.lock > 0,
      rival: scene === 'duel' ? rival : null, look: look, poster: scene === 'attract' ? poster : null, dim: scene === 'attract' ? 0.1 : 0
    });
    requestAnimationFrame(frame);
  }

  // ---------- boot ----------
  fit(); toAttract();
  if (q.debrief === '1') {
    var g0 = currentGhost(), sd = parseInt(q.seed || '5', 10) || 5;
    var dd = Bot.run(Duel, { seed: sd, skill: AUTO === null ? 0.85 : AUTO, persona: AUTO !== null && AUTO >= 1 ? 'perfect' : 'human', ghost: Ghost.createPlayer(g0) });
    duel = dd; finishDuelPreview(dd);
  } else if (q.start === 'duel') startDuel();
  function finishDuelPreview(dd) {
    state.rank = dd.result.rank; state.win = dd.result.win; state.you = dd.you.total; state.ghost = dd.ghost.total;
    showDebrief({ r: dd.result, you: dd.you, ghost: dd.ghost, ghostName: ghostName, saved: false, day: Store.loadDay(), no: 0, place: 0 });
  }
  lastNow = performance.now(); requestAnimationFrame(frame);
})();
