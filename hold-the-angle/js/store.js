// Everything kept between plays: the latest ghost, today's board, counters.
// localStorage only (no network). Every read is validated; if storage is blocked the game
// keeps working from memory until the page is reloaded.
(function (root) {
  var HTA = root.HTA = root.HTA || {};
  // v2: runners became slower. A v1 ghost was recorded on other ticks and v1 scores do not compare.
  var K_GHOST = 'hta.ghost.v2', K_DAY = 'hta.day.v2.';
  var mem = {};

  function get(k) { try { var v = root.localStorage.getItem(k); return v == null ? (k in mem ? mem[k] : null) : v; } catch (e) { return k in mem ? mem[k] : null; } }
  function set(k, v) { mem[k] = v; try { root.localStorage.setItem(k, v); } catch (e) { /* memory only */ } }
  function del(k) { delete mem[k]; try { root.localStorage.removeItem(k); } catch (e) { /* ignore */ } }

  function today() {
    var d = new Date(), p = function (n) { return (n < 10 ? '0' : '') + n; };
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
  }
  function int(v, lo, hi) { return typeof v === 'number' && isFinite(v) && Math.floor(v) === v && v >= lo && v <= hi; }

  // Current ghost: the stored one if it is valid, otherwise the bundled house ghost.
  function loadGhost() {
    var g = HTA.Ghost.decode(get(K_GHOST));
    if (g && g.slots.length === 26) return { ghost: g, house: false };
    return { ghost: HTA.Ghost.decode(HTA.DEFAULT_GHOST), house: true };
  }
  function saveGhost(g) { set(K_GHOST, HTA.Ghost.encode(g)); }

  function emptyDay() { return { players: 0, beat: 0, held: 0, top: [], last: null }; }
  function loadDay() {
    var d;
    try { d = JSON.parse(get(K_DAY + today())); } catch (e) { d = null; }
    if (!d || typeof d !== 'object' || !int(d.players, 0, 99999) || !int(d.beat, 0, 99999) || !int(d.held, 0, 99999) || !Array.isArray(d.top)) return emptyDay();
    var top = d.top.filter(function (e) {
      return e && int(e.no, 1, 99999) && int(e.score, -99999, 99999) && typeof e.rank === 'string' && /^[SABCD]$/.test(e.rank);
    }).slice(0, 5);
    var last = d.last && int(d.last.no, 1, 99999) && int(d.last.score, -99999, 99999) ? d.last : null;
    return { players: d.players, beat: d.beat, held: d.held, top: top, last: last };
  }
  // Records a finished play. Returns { no, place (1-5 or 0), day }.
  function addPlay(score, rank, win) {
    var d = loadDay();
    d.players++;
    if (win) d.beat++; else d.held++;
    var e = { no: d.players, score: score, rank: rank, win: !!win };
    d.top.push(e);
    d.top.sort(function (a, b) { return b.score - a.score || a.no - b.no; });
    d.top = d.top.slice(0, 5);
    d.last = e;
    set(K_DAY + today(), JSON.stringify(d));
    prune();
    return { no: e.no, place: d.top.indexOf(e) + 1, day: d };
  }
  function drop(unwanted) {
    try {
      var ls = root.localStorage, kill = [];
      for (var i = 0; i < ls.length; i++) { var k = ls.key(i); if (k && unwanted(k)) kill.push(k); }
      kill.forEach(function (k) { ls.removeItem(k); });
    } catch (e) { /* ignore */ }
  }
  // Drop boards of other days so storage never grows.
  function prune() { var keep = K_DAY + today(); drop(function (k) { return k.indexOf(K_DAY) === 0 && k !== keep; }); }
  drop(function (k) { return k === 'hta.ghost.v1' || k.indexOf('hta.day.v1.') === 0; });
  function reset() { del(K_GHOST); del(K_DAY + today()); }
  function label(no) { return 'PLAYER ' + (no < 10 ? '00' : no < 100 ? '0' : '') + no; }

  HTA.Store = { loadGhost: loadGhost, saveGhost: saveGhost, loadDay: loadDay, addPlay: addPlay, reset: reset, label: label, K_GHOST: K_GHOST, K_DAY: K_DAY };
  if (typeof module !== 'undefined' && module.exports) module.exports = HTA.Store;
})(typeof window !== 'undefined' ? window : globalThis);
