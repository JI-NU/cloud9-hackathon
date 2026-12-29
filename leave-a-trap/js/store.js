// The room of the day, kept in this browser. A new calendar day starts with the eight traps of the house.
(function (root) {
  'use strict';
  var DEMO = !!root.SAMPLE && typeof location !== 'undefined' && /[?&]sample=1/.test(location.search), KEY = DEMO ? 'leaveatrap9-sample' : 'leaveatrap9', T = root.LT || (typeof require !== 'undefined' ? require('./core.js') : null), WALKS = root.WALKS || (typeof require !== 'undefined' ? require('./walks.js') : []), CCTV = root.CCTV || (typeof require !== 'undefined' ? require('./cctv.js') : null);
  var GONE_MAX = 300;   // retired traps remembered per day
  function today() { var d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
  function copy(v) { return JSON.parse(JSON.stringify(v)); }
  function blank() {
    var s = { day: today(), plays: 0, falls: 0, room: T.house(T.MAX), gone: [], marks: [], feed: [], last: null, walks: copy(WALKS), clips: [], open: null };   // walks: the ways in of the last eight thieves, clips: the best falls of the day for the security camera, open: how things stood before the game that is going on
    if (DEMO) Object.assign(s, copy(root.SAMPLE)); return s;
  }
  function num(v) { return typeof v === 'number' && isFinite(v); }
  function trap(p) { return !!p && typeof p === 'object' && Object.prototype.hasOwnProperty.call(T.KINDS, p.k) && num(p.n) && p.n >= -T.MAX && ['kills', 'seen', 't', 'e', 'w', 'f', 'm', 's'].every(function (k) { return num(p[k]); }) && typeof p.h === 'string' && /^[01]*$/.test(p.h); }
  function way(s, least) { return typeof s === 'string' && s.length >= least && s.length <= 9000 && s.length % 4 === 0 && /^[0-9a-z]*$/.test(s); }
  function tapes(a) { return Array.isArray(a) && a.length <= CCTV.KEEP && a.every(CCTV.valid); }
  function valid(s) {
    return !!s && s.day === today() && num(s.plays) && num(s.falls) && [s.room, s.gone, s.marks, s.feed].every(Array.isArray) &&
      s.room.length === T.MAX && s.room.every(function (p) { return trap(p) && num(p.x) && num(p.y); }) && s.gone.every(trap) &&
      s.marks.every(function (m) { return m && num(m.x) && num(m.y); }) && s.feed.every(function (f) { return f && num(f.v) && num(f.n) && !!T.KINDS[f.k]; }) &&
      (s.last === null || (typeof s.last === 'object' && num(s.last.n) && Array.isArray(s.last.w) && ['t', 's', 'falls', 'cash'].every(function (k) { return num(s.last[k]); }))) &&
      Array.isArray(s.walks) && s.walks.length > 0 && s.walks.length <= T.KEEP && s.walks.every(function (w) { return w && num(w.n) && way(w.a, 8); }) && tapes(s.clips) &&
      (s.open === null || (typeof s.open === 'object' && num(s.open.plays) && num(s.open.falls) && tapes(s.open.clips) && Array.isArray(s.open.feed) && Array.isArray(s.open.marks) && Array.isArray(s.open.room)));
  }
  function load() { try { var s = JSON.parse(localStorage.getItem(KEY)); if (valid(s)) return s; } catch (e) { /* damaged or blocked: fresh day */ } return blank(); }
  function save(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); return true; } catch (e) { return false; } }
  function dayNumber(s) { var a = s.day.split('-').map(Number); return a[0] * 372 + a[1] * 31 + a[2]; }
  // A game that is broken off (walked away, page reloaded) leaves no trace, on whichever night. Otherwise catches could be collected by starting over and over.
  function open(s) { s.open = { plays: s.plays, falls: s.falls, feed: s.feed.slice(), clips: s.clips.slice(), marks: s.marks.slice(), room: s.room.map(function (p) { return [p.n, p.kills, p.seen, p.h, p.e]; }) }; }
  function settle(s) {
    var o = s.open; if (!o) return s; s.open = null; s.plays = o.plays; s.falls = o.falls; s.feed = o.feed; s.clips = o.clips; s.marks = o.marks;
    s.room.forEach(function (p) { o.room.forEach(function (q) { if (q[0] === p.n) { p.kills = q[1]; p.seen = q[2]; p.h = q[3]; p.e = q[4]; } }); }); return s;
  }
  function walked(s, n, a) { s.walks.push({ n: n, a: a }); while (s.walks.length > T.KEEP) s.walks.shift(); }
  function retire(s, p) { if (p && p.n > 0) { s.gone.push({ k: p.k, n: p.n, kills: p.kills, seen: p.seen, h: '', t: p.t, e: p.e, w: p.w, f: p.f, m: p.m, s: p.s }); while (s.gone.length > GONE_MAX) s.gone.splice(low(s.gone), 1); } }
  // Which one to forget on a very busy day: never the best of the morning, but the one with the least to show.
  function low(a) { function worth(p) { return p.w ? T.reward(p) : p.kills - 1e5; } var i, l = 0; for (i = 1; i < a.length; i++) if (worth(a[i]) < worth(a[l])) l = i; return l; }
  // Everything visitors left today, still standing or not. The traps of the house are not in the race.
  function all(s) { return s.room.filter(function (p) { return p.n > 0; }).concat(s.gone); }
  // The wall: only who stole something is wanted. The highest reward first, then who caught more, then who was first.
  function wanted(s, n) { var a = all(s).filter(function (p) { return p.w > 0; }).sort(function (a, b) { return T.reward(b) - T.reward(a) || b.t + b.e - a.t - a.e || a.n - b.n; }); return n ? a.slice(0, n) : a; }
  function rank(s, n) { var a = wanted(s), i; for (i = 0; i < a.length; i++) if (a[i].n === n) return [i + 1, a.length]; return [0, a.length]; }   // 0: not on the wall
  root.STORE = { demo: DEMO, open: open, settle: settle, walked: walked, wanted: wanted, rank: rank, load: load, save: save, blank: blank, valid: valid, retire: retire, all: all, dayNumber: dayNumber };
  if (typeof module !== 'undefined') module.exports = root.STORE;
})(typeof window !== 'undefined' ? window : globalThis);
