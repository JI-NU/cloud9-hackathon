// Today's scores and front page, kept in this browser only. Shared by index.html and board.html.
(function (root) {
  'use strict';
  var KEY = 'timeout6', TOP = 8;   // TOP: rows kept for the second screen
  // Names for the coaches of a day: nobody has to type, and everybody finds their own on the second screen.
  var NAMES = ('WAFFLES PICKLES BANJO TURNIP MUFFIN CACTUS WALRUS PRETZEL KAZOO BISCUIT MUSTARD PENGUIN NOODLE TEAPOT LLAMA CRUMPET BADGER TROMBONE PANCAKE FERRET SPROUT YODEL HAMSTER NACHO TUBA MOOSE DUMPLING ACORN PELICAN RAVIOLI ' +
    'SLIPPER WOMBAT GRAVY UKULELE BUTTON MANGO DOODLE OTTER BROCCOLI POTATO GOOSE KETCHUP CLARINET SARDINE MARMOT BAGEL TULIP WALNUT OMELETTE JELLY SQUID PAPRIKA UMBRELLA DOLPHIN RADISH BUBBLES PUFFIN LASAGNA MITTEN NUTMEG ' +
    'TOASTER ALPACA CUSTARD BONGO PARSNIP SNORKEL TOUCAN COOKIE PAJAMA IGUANA STRUDEL MAGPIE TADPOLE GECKO SNOWSHOE FLAMINGO TOFFEE HEDGEHOG CROUTON PARROT').split(' ');
  function hash(x) { var h = 7, i; for (i = 0; i < x.length; i++) h = (h * 31 + x.charCodeAt(i)) >>> 0; return h; }
  // code: which name it is, whatever the day. A phone knows the names, but not the day they were given out.
  function code(n) { var k = NAMES.length; return ((n - 1) * 37 + hash(day())) % k + Math.floor((n - 1) / k) * k; }   // 37 and k have no common factor: no name twice before all are used
  function called(x) { var k = NAMES.length, round = Math.floor(x / k); return NAMES[x % k] + (round ? ' ' + (round + 1) : ''); }
  function name(n) { return called(code(n)); }
  // Everybody meets the same three fields within an hour, so scores can be compared and the queue can learn by watching.
  function field(list, now) { var d = now || new Date(); return list[Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 3600000) % list.length]; }
  function until(now) { var d = new Date((now || new Date()).getTime() + 3600000); return String(d.getHours()).padStart(2, '0') + ':00'; }
  function day() { var d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
  function blank() { return { day: day(), plays: 0, top: [], all: [], news: null }; }   // all: every score of the day, for the rank
  function num(x) { return typeof x === 'number' && isFinite(x) && x >= 0; }
  function valid(s) {
    return !!s && s.day === day() && num(s.plays) && Array.isArray(s.top) && s.top.length <= TOP && s.top.every(function (r) { return r && num(r.n) && num(r.s); }) &&
      Array.isArray(s.all) && s.all.every(num) && (s.news === null || (typeof s.news === 'object' && typeof s.news.head === 'string' && typeof s.news.photo === 'string' && (s.news.ticket === undefined || typeof s.news.ticket === 'string')));
  }
  function load() { try { var s = JSON.parse(root.localStorage.getItem(KEY)); if (valid(s)) return s; } catch (e) { /* damaged or blocked: start a fresh day */ } return blank(); }
  function save(s) { try { root.localStorage.setItem(KEY, JSON.stringify(s)); return true; } catch (e) { return false; } }
  // Adds a score. Answers the coach's number, the rank of the day (whoever was first wins a tie), how many have played,
  // and how many points were missing for one place higher.
  function add(s, score) {
    var n = ++s.plays, above = s.all.filter(function (x) { return x >= score; }), gap = above.length ? Math.min.apply(null, above) - score + 1 : 0; s.all.push(score); s.top.push({ n: n, s: score });
    s.top.sort(function (a, b) { return b.s - a.s || a.n - b.n; }); s.top = s.top.slice(0, TOP); return { n: n, rank: above.length + 1, of: s.all.length, gap: gap };
  }
  root.STORE = { name: name, code: code, called: called, field: field, until: until, NAMES: NAMES, load: load, save: save, valid: valid, blank: blank, add: add, TOP: TOP };
  if (typeof module !== 'undefined') module.exports = root.STORE;
})(typeof window !== 'undefined' ? window : globalThis);
