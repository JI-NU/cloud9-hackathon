// Tea time: when the visitor falls far behind, the ghost picks up a cup of tea and plays with one hand.
// A wrapper around a ghost player: for the rounds with tea it moves and shoots later, and what comes too
// late gets away. The points follow the same rules as everybody's. No DOM, no randomness.
(function (root) {
  var HTA = root.HTA = root.HTA || {};
  var Duel = HTA.Duel || require('./duel.js'), Site = HTA.Site || require('./site.js'), Schedule = HTA.Schedule || require('./schedule.js');

  // How far behind (points) before a round, and how many ticks later the ghost then is.
  var CUPS = [{ behind: 400, late: 36 }, { behind: 150, late: 28 }, { behind: 50, late: 14 }];

  function wrap(player, schedule) {
    var late = {}, cups = 0;
    // On a runner, who stays out longer than a peek of the round, it is later in proportion.
    function lateFor(index) { var s = schedule.slots[index]; return s && s.kind !== 'friendly' ? Math.round((late[s.round] || 0) * s.expose / Schedule.ROUNDS[s.round].expose) : 0; }
    // The shot that scored, as recorded: 'head', 'body' or null.
    function zoneOf(index) { var z = player.shots(index, 0, Infinity).filter(function (s) { return s[1] === 'head' || s[1] === 'body'; })[0]; return z ? z[1] : null; }
    // Too late: the target is gone, or on its way back so that the shot would be shown beside it.
    function escaped(index, rt) { var h = Site.headAt(schedule.slots[index], rt); return !h.live || h.out < 1; }

    return {
      slotCount: player.slotCount,
      // Called by the duel when a round starts. Answers how late the ghost will be in it (0 = no tea).
      round: function (index, you, ghost) {
        var c = index === 0 ? null : CUPS.filter(function (x) { return ghost - you >= x.behind; })[0];
        late[index] = c ? c.late : 0; if (c) cups++;
        return late[index];
      },
      cups: function () { return cups; },
      info: function (index) {
        var s = player.info(index), L = lateFor(index), zone = L && s && s.rt >= 0 ? zoneOf(index) : null;
        if (!zone) return s;
        var slot = schedule.slots[index], rest = s.points - Duel.shotPoints(slot, zone, s.rt, s.held), gone = escaped(index, s.rt + L);
        return { points: gone ? rest : rest + Duel.shotPoints(slot, zone, s.rt + L, s.held), rt: gone ? -1 : s.rt + L, held: gone ? false : s.held, appear: s.appear, ax: s.ax, ay: s.ay };
      },
      at: function (index, tick) {
        // The extra delay on a runner builds up once he is out, before the earliest possible hit is shown;
        // from the start it would leave the crosshair where the last peek was until he runs.
        var L = lateFor(index), s = L && player.info(index);
        return player.at(index, tick - (s ? Math.min(L, late[schedule.slots[index].round] + Math.max(0, tick - s.appear) * 0.6) : 0));
      },
      shots: function (index, from, to) {
        var L = lateFor(index), list = player.shots(index, from - L, to - L); if (!L) return list;
        var s = player.info(index), gone = s && s.rt >= 0 && escaped(index, s.rt + L);
        return list.filter(function (x) { return !gone || x[1] === 'wild'; });
      }
    };
  }

  HTA.Tea = { wrap: wrap, CUPS: CUPS };
  if (typeof module !== 'undefined' && module.exports) module.exports = HTA.Tea;
})(typeof window !== 'undefined' ? window : globalThis);
