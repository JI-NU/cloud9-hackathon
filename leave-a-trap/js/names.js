// Who is who: visitor number -> name and look. Same number, same person, all day.
(function (root) {
  'use strict';
  var ADJ = ['WOBBLY', 'SNEAKY', 'SLEEPY', 'JUMPY', 'GRUMPY', 'FANCY', 'DIZZY', 'SALTY', 'CHEEKY', 'FUZZY', 'NERVOUS', 'MIGHTY', 'TINY', 'LUCKY', 'ROWDY', 'SOGGY', 'CRUNCHY', 'MELLOW', 'SPICY', 'DRAMATIC', 'POLITE', 'RUSTY', 'BOUNCY', 'SHADY', 'HASTY'];
  var ANIMAL = ['GOOSE', 'OTTER', 'BADGER', 'LLAMA', 'PIGEON', 'RACCOON', 'WALRUS', 'FERRET', 'PENGUIN', 'MOOSE', 'GECKO', 'PANDA', 'HAMSTER', 'TOAD', 'LOBSTER', 'POSSUM', 'SLOTH', 'WEASEL', 'PUFFIN', 'YAK', 'NEWT', 'CRAB', 'MOLE', 'DUCK'];
  var STAFF = { '-1': ['THE OWNER', 13], '-2': ['GRANDMA', 10], '-3': ['THE INTERN', 12], '-4': ['THE JANITOR', 11], '-5': ['THE CHAMPION', 2], '-6': ['THE REFEREE', 5], '-7': ['THE COACH', 0], '-8': ['THE MASCOT', 7] };   // the traps of the house, and who walked through them first
  var LOOT = { donut: 'THE CHAMPION\'S DONUT', mouse: 'THE GOLDEN MOUSE', cup: 'THE BIG TROPHY' };
  var TITLE = ['CLUMSY THIEF', 'DECENT THIEF', 'CLEVER THIEF', 'MASTER THIEF', 'LEGEND'], CAT = 14;   // TITLE: by the stars of all three nights, CAT: a hat that is a cat
  var N = ADJ.length * ANIMAL.length;   // 600 names; 25 and 24 share no factor, so all of them differ
  function name(n, day) { if (n < 0) return STAFF[n][0]; var i = (n * 7 + (day || 0) * 131) % N; return ADJ[i % ADJ.length] + ' ' + ANIMAL[i % ANIMAL.length]; }
  function look(n, day) { return n < 0 ? { col: 8, hat: STAFF[n][1] } : { col: (n * 3 + (day || 0)) % 8, hat: (n * 7 + (day || 0)) % 10 }; }
  function cat(n, day) { return { col: look(n, day).col, hat: CAT }; }   // who runs the way that visitor n ran the night before
  function title(stars) { return TITLE[stars > 8 ? 4 : stars > 6 ? 3 : stars > 4 ? 2 : stars > 2 ? 1 : 0]; }
  root.WHO = { name: name, look: look, cat: cat, title: title, LOOT: LOOT, COUNT: N };
  if (typeof module !== 'undefined') module.exports = root.WHO;
})(typeof window !== 'undefined' ? window : globalThis);
