// A bot that plays the duel through the same input as a person (x, y, fire per tick).
// Used for the bundled house ghost, for automated checks (?auto=) and for the rank simulation.
//   Bot.create({ skill: 0..1, seed, persona: 'perfect' | 'human' | 'house' })
(function (root) {
  var HTA = root.HTA = root.HTA || {};
  var Rng = HTA.Rng || require('./rng.js');
  var Site = HTA.Site || require('./site.js');

  function create(opt) {
    var skill = opt.skill == null ? 1 : opt.skill, persona = opt.persona || (skill >= 1 ? 'perfect' : 'human');
    var rng = Rng.create((opt.seed || 7) * 2654435761 >>> 0);
    var b = { x: 800, y: 450 };
    var plan = null, planSlot = -1;

    function makePlan(d, s) {
      var sp = Site.spots[s.spot], p = { fireAt: -1, guessY: sp.y, guessX: sp.x, shoot: true, jx: 0, jy: 0, wild: -1 };
      if (persona === 'perfect') {
        p.fireAt = s.kind === 'swing' ? 4 : Site.SLIDE;   // as soon as it is live
        p.shoot = s.kind !== 'friendly';
        return p;
      }
      var hit = rng.next() < skill;
      var wrongHeight = sp.body && rng.next() < 0.45;
      p.guessY = wrongHeight ? (sp.y === 520 ? 640 : 520) : sp.y;
      p.jx = (rng.next() - 0.5) * 30; p.jy = (rng.next() - 0.5) * 26;
      var slow = persona === 'house' ? 12 : 0;   // the house ghost is beatable on purpose
      var rt = 15 + slow + rng.int(0, 8) + (wrongHeight ? 9 + rng.int(0, 6) : 0) + (s.kind === 'swing' ? 4 : 0);
      p.fireAt = Math.min(rt, s.expose - 3);
      if (s.kind === 'friendly') { p.shoot = rng.next() > skill + 0.05; p.fireAt = 22; }
      else p.shoot = hit;
      if (persona === 'house') {
        // Hand-tuned habits of the bundled ghost: two peeks and the first runner get away, falls for the second friendly.
        p.shoot = s.kind !== 'friendly';
        if ([7, 11, 16, 23].indexOf(s.index) >= 0) p.shoot = false;   // 11 is a friendly, 16 the first runner: a good moment for the visitor to win
        if (s.index === 13) { p.shoot = true; p.fireAt = 24; }         // shoots the team-mate once
        if (s.index === 5 || s.index === 22) p.wild = s.cue - 14;       // jumpy trigger
      }
      return p;
    }

    b.input = function (d) {
      var c = d.cur, fire = false;
      if (!c) { plan = null; planSlot = -1; return { x: b.x, y: b.y, fire: false }; }
      var s = c.slot, ts = d.tick - s.start, ta = ts - s.cue;
      if (planSlot !== s.index) { plan = makePlan(d, s); planSlot = s.index; }
      var sp = Site.spots[s.spot], tx, ty;
      var head = Site.headAt(s, ta);
      if (ta < 0) {
        // Waiting: go to where we think the head will be.
        tx = sp.x + (s.kind === 'swing' ? sp.dir * 70 : 0) + plan.jx; ty = plan.guessY + plan.jy;
      } else if (ta >= s.expose || c.hit) {
        tx = b.x; ty = b.y;                    // it is over: rest where we are
      } else if (persona === 'perfect') {
        tx = s.kind === 'swing' ? head.x : sp.x; ty = sp.y;
      } else {
        // Seen it: correct towards the head (ahead of a runner).
        tx = Site.headAt(s, s.kind === 'swing' ? ta + 2 : ta).x + plan.jx * 0.3; ty = head.y + plan.jy * 0.3;
        if (ta < 9) { tx = b.x; ty = b.y; }   // human delay before the hand moves
      }
      if (persona === 'perfect') { b.x = tx; b.y = ty; }
      else {
        var rate = ta < 0 ? 0.11 : 0.34;
        b.x += (tx - b.x) * rate; b.y += (ty - b.y) * rate;
      }
      if (plan.shoot && !c.hit && ta >= plan.fireAt && ta >= 0 && head.live && d.lock === 0) {
        if (persona === 'perfect' || Site.hitZone(s, head, b.x, b.y)) fire = true;
      }
      if (plan.wild >= 0 && ts === plan.wild) fire = true;
      return { x: b.x, y: b.y, fire: fire };
    };
    return b;
  }

  // Run a whole duel with a bot. Returns the finished duel.
  function run(Duel, opt) {
    var d = Duel.create({ seed: opt.seed, ghost: opt.ghost || null, recorder: opt.recorder || null });
    var bot = create(opt), guard = 0;
    while (!d.done && guard++ < 100000) d.step(bot.input(d));
    return d;
  }

  HTA.Bot = { create: create, run: run };
  if (typeof module !== 'undefined' && module.exports) module.exports = HTA.Bot;
})(typeof window !== 'undefined' ? window : globalThis);
