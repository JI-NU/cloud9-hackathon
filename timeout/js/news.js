// Turns what happened in three rounds into tomorrow's headline. Pure logic, tested in tests/news.test.js.
(function (root) {
  'use strict';
  // log: one entry per round, { n: squad size, home, ev: { event name: count }, slept, starCaught, dragged, saved: how many were in trouble when the timeout was called and still got home, strike: most players hit by one ball }
  function sum(log, k) { return log.reduce(function (a, d) { return a + (d.ev[k] || 0); }, 0); }
  function any(log, k) { return log.some(function (d) { return !!d[k]; }); }
  function everybody(l) { return l.every(function (d) { return d.home === d.n; }); }
  var STORIES = [   // the order is what a printed code says (js/ticket.js): only ever add at the end. shot: the photo that belongs to it. top: rare, beats the others
    { id: 'perfect', shot: 'party', top: true, when: everybody, head: 'THEY ACTUALLY LISTENED!', cap: 'Every player home, three rounds in a row. Experts are baffled.' },
    { id: 'perfect2', shot: 'party', top: true, when: everybody, head: 'ALL TWELVE COME HOME', cap: 'Even the sleepy one. Nobody knows how, least of all him.' },
    { id: 'perfect3', shot: 'party', top: true, when: everybody, head: 'COACH FORGETS NOBODY', cap: 'The bus driver counted three times, then cried.' },
    { id: 'perfect4', shot: 'party', top: true, when: everybody, head: 'PERFECT DAY, GUARDS FURIOUS', cap: 'Not one caught. Their boss would like a word.' },
    { id: 'return', shot: 'return', top: true, when: function (l) { return sum(l, 'return') > 0; }, head: 'PLAYER KICKS BOWLING BALL BACK', cap: 'It came in fast. It went out faster.' },
    { id: 'friendly', shot: 'friendly', top: true, when: function (l) { return sum(l, 'friendly') > 0; }, head: 'RIVALS BOWL THEIR OWN GUARD', cap: 'Nobody had told him the lane was in use.' },
    { id: 'big', shot: 'big', top: true, when: function (l) { return sum(l, 'big') > 0 && any(l, 'grown'); }, head: 'PLAYER EATS DONUT, GROWS', cap: 'Doctors advise against it. The team does not.' },
    { id: 'cower', shot: 'cower', top: true, when: function (l) { return sum(l, 'cower') > 0; }, head: 'DOG HIDES FROM PLAYER', cap: 'He had just eaten a donut. The player, that is.' },
    { id: 'strike', shot: 'strike', top: true, when: function (l) { return l.some(function (d) { return d.strike >= 3; }); }, head: 'STRIKE! THREE PLAYERS DOWN', cap: 'They ran together. They fell together.' },
    { id: 'dog', shot: 'bite', when: function (l) { return sum(l, 'bite') > 0; }, head: 'DOG 1, TEAM 0', cap: 'Witnesses describe him as a very good boy.' },
    { id: 'drag', shot: 'drag', when: function (l) { return any(l, 'dragged'); }, head: 'PLAYER GETS HOME WHILE ASLEEP', cap: 'A buddy did the running. The snoring was a team effort.' },
    { id: 'timeout', shot: 'timeout', when: function (l) { return any(l, 'saved'); }, head: 'COACH STOPS TIME, SAVES PLAYER', cap: 'Doomed at one moment, home the next. The guards want a word.' },
    { id: 'trade', shot: 'trade', when: function (l) { return sum(l, 'trade') > 0; }, head: 'HEADBUTT ENDS IN A DRAW', cap: 'Both sides claim the harder head.' },
    { id: 'star', shot: 'pose', when: function (l) { return any(l, 'starCaught'); }, head: 'STAR STOPS TO POSE, GETS CAUGHT', cap: 'The photo came out great, though.' },
    { id: 'nap', shot: 'sleep', when: function (l) { return any(l, 'slept'); }, head: 'PLAYER STILL ASLEEP ON FIELD', cap: 'The ground staff will mow around the problem.' },
    { id: 'flee', shot: 'flee', when: function (l) { return sum(l, 'flee') > 0; }, head: 'BRAVE PLAYER RUNS. WRONG WAY.', cap: 'The guard was only asking for directions.' },
    { id: 'donut', shot: 'eat', when: function (l) { return sum(l, 'eat') > 0; }, head: 'DONUT 1, GAME PLAN 0', cap: 'The snack was unguarded. The goal was not.' },
    { id: 'bonk', shot: 'bonk', when: function (l) { return sum(l, 'bonk') >= 3; }, head: 'GUARDS SENT FLYING BY TEAMWORK', cap: 'Two heads turn out to be harder than one.' },
    { id: 'plain', shot: null, when: function () { return true; }, head: 'COACH DRAWS LINE. TEAM SHRUGS.', cap: 'A plan was made. Then other things happened.' }
  ];
  var QUOTES = [[.95, "I'd like to thank the arrows."], [.75, 'That was the plan. Mostly.'], [.5, 'I said left. I clearly said left.'], [0, 'I drew a very clear line.']];
  // `has(shot)` tells whether a photo of that moment exists; stories with a photo are preferred.
  // `last` is the headline of the coach before: the same story is not printed twice in a row if there is another.
  function pick(log, seed, has, last) {
    var ok = STORIES.filter(function (s) { return s.id !== 'plain' && s.when(log); }), list = ok.filter(function (s) { return s.when === everybody && s.head !== last; }); if (list.length) return list[Math.abs(seed) % list.length];
    ok = ok.filter(function (s) { return s.top || !has || has(s.shot); });
    [function (s) { return s.top && s.head !== last; }, function (s) { return !s.top && s.head !== last; }, function () { return true; }].some(function (f) { list = ok.filter(f); return list.length; });
    return list.length ? list[Math.abs(seed) % list.length] : STORIES.filter(function (s) { return s.id === 'plain'; })[0];
  }
  function quote(home, total) { var r = home / total; return QUOTES.filter(function (q) { return r >= q[0]; })[0][1]; }
  function stars(score) { return 1 + [1500, 2300, 3000, 3600].filter(function (n) { return score >= n; }).length; }   // of simulated coaches who answer the calls one in four gets five, half of them get four or more
  root.NEWS = { pick: pick, quote: quote, stars: stars, STORIES: STORIES };
  if (typeof module !== 'undefined') module.exports = root.NEWS;
})(typeof window !== 'undefined' ? window : globalThis);
