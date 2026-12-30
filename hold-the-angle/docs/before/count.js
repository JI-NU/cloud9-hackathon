'use strict';
// How often did the picture lie? site.js, schedule.js, duel.js and ghost.js are the files as Junie found them on 23 December 2026, before
// it reviewed them (from Junie CLI's own session data; rng.js has never changed). default_ghost.js is THE HOUSE of that day, the ghost
// that waits for the first visitor: a run of a bot, made again with the code of that day. It has the 3,694 points of Junie's record.
// Here it plays 1,000 duels, and whenever it gets points for a hit, the script looks where its crosshair is on the screen.
//   node docs/before/count.js
const Site = require('./site.js'), Ghost = require('./ghost.js'), Duel = require('./duel.js');
require('./default_ghost.js');
const ghost = Ghost.decode(globalThis.HTA.DEFAULT_GHOST);
let right = 0, duels = 0, hits = 0, beside = 0;
for (let layout = 1; layout <= 1000; layout++) {
  const duel = Duel.create({ seed: layout, ghost: Ghost.createPlayer(ghost) }); let wrong = 0;
  while (!duel.done) {
    duel.step({ x: 800, y: 40, fire: false });   // the visitor does nothing
    for (const e of duel.events) if (e.type === 'ghostShot' && (e.outcome === 'head' || e.outcome === 'body')) {
      const head = Site.headAt(e.slot, duel.tick - 1 - e.slot.appear); hits++;
      if (Site.hitZone(e.slot, head, e.x, e.y) === null) wrong++;   // neither on the head nor on the body
    }
  }
  if (duel.ghost.total === ghost.total) right++;
  if (wrong) duels++;
  beside += wrong;
}
console.log(`1000 duels against ${ghost.name}: the score was right in ${right}, and in ${duels} a hit was shown beside its target (${beside} of ${hits} hits)`);
