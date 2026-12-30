// Second screen: today's coaches on the right half, the latest front page on the left, with the code that takes it to a phone:
// whoever has just played can scan it here while the next one is at the mouse.
// Reads the same browser storage as the game, so it needs no network.
(function () {
  'use strict';
  var A = window.ART, STORE = window.STORE, cv = document.getElementById('c'), c = cv.getContext('2d'), K = 1, s = null, raw = '', img = null, since = 0, t0 = performance.now(), INK = A.INK, YE = A.YELLOW;
  function fit() { var d = document.documentElement, k = Math.min(d.clientWidth / 1600, d.clientHeight / 900); cv.style.width = 1600 * k + 'px'; cv.style.height = 900 * k + 'px'; K = Math.max(1, Math.min(2, k * (devicePixelRatio || 1))); cv.width = Math.round(1600 * K); cv.height = Math.round(900 * K); }
  function read() {
    var n = STORE.load(), r = JSON.stringify([n.day, n.plays, n.news && n.news.n]); if (r === raw) return; raw = r; s = n; since = performance.now(); img = null;
    if (n.news && n.news.photo) { var i = new Image(); i.onload = function () { img = i; }; i.src = n.news.photo; }
  }
  function row(y, no, n, score, me, u) {
    var x = 850 + (1 - u) * 780; c.fillStyle = me ? YE : no % 2 ? 'rgba(255,255,255,.07)' : 'rgba(255,255,255,.03)'; A.rr(c, x, y - 34, 716, 68, 16); c.fill(); var col = me ? INK : '#fff';
    A.text(c, no + '.', x + 22, y + 2, 38, me ? INK : no <= 3 ? YE : '#9fc2b4', { al: 'left', max: 84 }); A.text(c, STORE.name(n), x + 118, y + 2, 38, col, { al: 'left', max: 300 }); A.text(c, String(score), x + 694, y + 2, 46, me ? '#b5340f' : col, { al: 'right', max: 200 });
    if (me) { c.save(); c.translate(x + 446, y); c.fillStyle = INK; A.rr(c, -46, -17, 92, 34, 12); c.fill(); A.text(c, 'NOW', 0, 1, 22, YE); c.restore(); }
  }
  function frame(now) {
    var t = (now - t0) / 1000, age = (now - since) / 1000, e = 1 - Math.pow(1 - Math.min(1, age / .9), 3), me = s.news ? +s.news.n : -1, i, last = s.news && s.news.rank > s.top.length;
    c.setTransform(K, 0, 0, K, 0, 0); A.field(c, t); A.crowd(c, t, age < 5 && s.news ? .8 : .2); c.fillStyle = 'rgba(10,26,20,.74)'; c.fillRect(0, 0, 1600, 900);
    var d = s.news ? Object.assign({}, s.news, { photo: img, top: s.top, me: s.top.findIndex(function (r) { return r.n === me; }) }) : { n: 0, name: 'WANTED', score: 0, home: 0, total: 12, head: 'COACH WANTED. APPLY AT THE BOOTH.', cap: 'Five players. One plan. No guarantees.', quote: 'How hard can it be?', stars: 0, photo: null, top: [], me: -1, rank: 0 };
    c.save(); c.translate(420, 86); c.rotate(-.035); A.text(c, 'TIMEOUT!', 0, 0, 118, YE, { out: 24, max: 700 }); c.restore();
    var site = window.PRESS.site(), take = s.news && s.news.ticket && site; c.save(); c.translate(take ? 374 : 420, take ? 418 : 452); c.rotate((1 - e) * -13 - .014); i = .05 + e * (take ? .61 : .7); c.scale(i, i); c.translate(-520, -390); A.paper(c, d, K * .75); c.restore();
    ['showoff', 'scared', 'angry', 'sleepy', 'hungry'].slice(0, take ? 3 : 5).forEach(function (k, n) { c.save(); c.translate(130 + n * 145, 832 - Math.abs(Math.sin(t * 5 + n)) * 16); c.scale(1.35, 1.35); A.guy(c, k, { face: ['pose', 'flee', 'charge', 'sleep', 'happy'][n], t: t }); c.restore(); });
    if (take && e > .98) { c.save(); c.fillStyle = '#fff'; c.strokeStyle = INK; c.lineWidth = 8; A.rr(c, 508, 520, 306, 366, 18); c.fill(); c.stroke(); A.text(c, 'COACH ' + s.news.name, 661, 548, 26, INK, { max: 276 }); A.text(c, 'TAKE IT HOME', 661, 580, 32, '#c8401b', { max: 276 }); window.PRESS.code(c, site + 'take.html#' + s.news.ticket, 528, 602, 266, K); c.restore(); }
    c.fillStyle = INK; A.rr(c, 826, 28, 764, 846, 30); c.fill(); A.text(c, "TODAY'S COACHES", 856, 78, 46, YE, { al: 'left', max: 480 }); A.text(c, s.plays + ' PLAYED', 1562, 80, 30, '#9fc2b4', { al: 'right', max: 220 });
    if (!s.top.length) { A.text(c, 'NO COACH YET.', 1208, 400, 62, '#fff', { max: 640 }); A.text(c, 'YOU?', 1208, 500, 104, YE); }
    s.top.forEach(function (r, k) { row(160 + k * 78, k + 1, r.n, r.s, r.n === me, 1 - Math.pow(1 - Math.max(0, Math.min(1, (age - k * .07) / .5)), 3)); });
    for (i = s.top.length; i < STORE.TOP && s.top.length; i++) { var y = 160 + i * 78; c.fillStyle = 'rgba(255,255,255,.03)'; A.rr(c, 850, y - 34, 716, 68, 16); c.fill(); A.text(c, (i + 1) + '.', 872, y + 2, 38, '#4c6a5f', { al: 'left', max: 84 }); A.text(c, i === s.top.length ? 'YOU?' : '- - -', 968, y + 2, 38, i === s.top.length ? '#9fc2b4' : '#33504a', { al: 'left' }); }
    if (last) { for (i = 0; i < 3; i++) A.dot(c, 1184 + i * 24, 750, 5, '#9fc2b4'); row(810, s.news.rank, me, s.news.score, true, 1 - Math.pow(1 - Math.max(0, Math.min(1, (age - .7) / .5)), 3)); }
    else if (s.top.length) A.text(c, 'SAME FIELDS FOR EVERYONE UNTIL ' + STORE.until(), 1208, 820, 30, '#9fc2b4', { max: 680 });
    requestAnimationFrame(frame);
  }
  addEventListener('keydown', function (e) { if ((e.key || '').toLowerCase() !== 'f' || e.repeat || e.ctrlKey || e.metaKey) return; try { var p = document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen(); if (p && p.catch) p.catch(function () { /* not allowed */ }); } catch (x) { /* not allowed */ } });
  addEventListener('resize', fit); fit(); addEventListener('storage', read); setInterval(read, 1000); read(); requestAnimationFrame(frame);
})();
