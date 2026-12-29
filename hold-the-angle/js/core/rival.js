// The ghost's personality: which face it makes, what it says, and who is on a streak.
// It only reads the duel's events; it never changes the duel. No DOM, no drawing.
(function (root) {
  var HTA = root.HTA = root.HTA || {};

  var LINES = {
    round: ['SHOW ME WHAT YOU HAVE.', 'HEADS UP. OR DOWN.', "DON'T SHOOT MY FRIENDS.", "THEY RUN. CAN'T CATCH THEM?", 'DOUBLE POINTS. SCARED?'],
    roundBehind: ['SHOW ME WHAT YOU HAVE.', 'I WAS ONLY WARMING UP.', 'OK. NOW FOR REAL.', 'THEY RUN. YOU WILL MISS.', 'DOUBLE POINTS. NOT OVER YET!'],
    tea: ['TEA TIME. ONE HAND WILL DO.', 'MORE TEA. TAKE YOUR TIME.', 'TWO SUGARS, PLEASE.', 'MMM. STILL WINNING.'],
    teaOver: ['OK. CUP DOWN. FOR REAL NOW.', 'YOU MADE ME SPILL IT!'],
    beaten: ['HEY!', 'LUCKY!', 'WHAT?!', 'MY ANGLE!', 'I SAW THAT.', 'THAT WAS CLOSE!', 'BEGINNER LUCK.'],
    held: ['YOU WERE WAITING?!', 'HOW DID YOU KNOW?!', 'NO FAIR!', 'THAT SPOT WAS MINE!', 'YOU CAMPER!'],
    won: ['TOO SLOW!', 'MINE!', 'EASY.', 'DID YOU BLINK?', 'NEXT!', 'WAKE UP!'],
    friendly: ["THAT'S A FRIEND!", 'HA HA HA!', 'WRONG ONE!'],
    oops: ['OOPS.', 'NOBODY SAW THAT.', 'MY MOUSE SLIPPED.'],
    both: ['WE BOTH MISSED.', 'LET US NEVER SPEAK OF THIS.', '...'],
    leadLost: ['GIVE THAT BACK!', 'HEY, MY LEAD!'],
    leadWon: ['BYE BYE!', 'MY LEAD NOW.'],
    youStreak: ['STOP THAT!', 'IMPOSSIBLE!', 'HELP!', 'WHO ARE YOU?!'],
    ghostStreak: ['I CAN DO THIS ALL DAY.', 'STILL THERE?', 'HOLD THE ANGLE. HOLD IT!']
  };
  var FACE = { round: 'smug', beaten: 'angry', held: 'shock', won: 'laugh', friendly: 'laugh', oops: 'oops', both: 'oops', leadLost: 'shock', leadWon: 'laugh', youStreak: 'angry', ghostStreak: 'smug' };
  var URGENT = { round: 1, held: 1, friendly: 1, oops: 1, leadLost: 1, leadWon: 1, youStreak: 1, ghostStreak: 1 };
  var FACE_TICKS = 70, LINE_TICKS = 84, QUIET_TICKS = 170, AHEAD = 250;

  function create(opt) {
    var seed = (opt && opt.seed) || 1, used = {}, now = 0, faceUntil = 0, quietUntil = 0, lead = 0, slotHeld = false, slotBad = null, roundAt = -1, cups = 0;
    var r = { tea: false, mood: 'calm', line: '', lineAge: 0, lineLeft: 0, streak: { who: null, n: 0 } };

    // Goes through each list in an order that depends on the seed, so nothing repeats at once.
    function pick(kind) {
      var list = LINES[kind];
      if (!(kind in used)) used[kind] = seed % list.length;
      return list[used[kind]++ % list.length];
    }
    function say(text, ticks) { r.line = text; r.lineAge = 0; r.lineLeft = ticks || LINE_TICKS; quietUntil = now + QUIET_TICKS; }
    function base(diff) { return diff > AHEAD ? 'worried' : diff < -AHEAD ? 'smug' : 'calm'; }

    // `totals`: { you, ghost }. Returns { face, said, callout } for this event (all optional).
    r.event = function (e, totals) {
      var out = { face: null, said: false, callout: null }, kind = null;
      if (e.type === 'round') {
        var behind = totals.you > totals.ghost, list = behind ? LINES.roundBehind : LINES.round;
        var had = r.tea, text = list[e.round.index % list.length]; r.tea = e.tea > 0;   // tea.js: far ahead, so it slows down
        if (r.tea) text = LINES.tea[cups++ % LINES.tea.length]; else if (had) text = LINES.teaOver[seed % LINES.teaOver.length];
        r.mood = r.tea ? 'smug' : behind || had ? 'angry' : FACE.round; faceUntil = now + 110; roundAt = now; say(text, 126);
        return { face: r.mood, said: true, callout: null };
      }
      if (e.type === 'cue') { slotHeld = false; slotBad = null; return out; }
      if (e.type === 'shot') { if (e.held) slotHeld = true; if (e.outcome === 'friendly') slotBad = 'friendly'; return out; }
      if (e.type === 'ghostShot') { if (e.outcome === 'friendly' && slotBad !== 'friendly') slotBad = 'oops'; return out; }
      if (e.type !== 'slotEnd') return out;

      if (e.winner !== 'draw') {
        if (r.streak.who === e.winner) r.streak.n++; else r.streak = { who: e.winner, n: 1 };
        if (r.streak.n >= 3) out.callout = { who: e.winner, n: r.streak.n };
      }
      var diff = totals.you - totals.ghost, side = diff > 0 ? 1 : diff < 0 ? -1 : lead;
      if (slotBad) kind = slotBad;
      else if (lead !== 0 && side !== lead) kind = side > 0 ? 'leadLost' : 'leadWon';
      else if (r.streak.n >= 3 && e.winner !== 'draw') kind = e.winner === 'you' ? 'youStreak' : 'ghostStreak';
      else if (e.winner === 'you') kind = slotHeld ? 'held' : 'beaten';
      else if (e.winner === 'ghost') kind = 'won';
      else if (e.you === 0 && e.ghost === 0) kind = 'both';
      lead = side;
      if (roundAt === now) return out;   // the last peek of a round ends as the next round is announced
      if (!kind) { r.mood = base(diff); return out; }
      r.mood = out.face = FACE[kind]; faceUntil = now + FACE_TICKS;
      if (URGENT[kind] || now >= quietUntil) { say(pick(kind)); out.said = true; }
      return out;
    };
    r.tick = function (totals) {
      now++;
      if (r.lineLeft > 0) { r.lineLeft--; r.lineAge++; if (r.lineLeft === 0) r.line = ''; }
      if (now >= faceUntil) r.mood = base(totals.you - totals.ghost);
    };
    return r;
  }

  HTA.Rival = { create: create, LINES: LINES, FACE: FACE };
  if (typeof module !== 'undefined' && module.exports) module.exports = HTA.Rival;
})(typeof window !== 'undefined' ? window : globalThis);
