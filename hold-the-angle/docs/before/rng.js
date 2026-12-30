// Seeded pseudo-random generator (mulberry32). Pure; no Math.random anywhere in js/core.
(function (root) {
  var HTA = root.HTA = root.HTA || {};
  function create(seed) {
    var a = (seed >>> 0) || 1;
    function next() {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    }
    return {
      next: next,
      int: function (lo, hi) { return lo + Math.floor(next() * (hi - lo + 1)); },
      pick: function (arr) { return arr[Math.floor(next() * arr.length)]; }
    };
  }
  HTA.Rng = { create: create };
  if (typeof module !== 'undefined' && module.exports) module.exports = HTA.Rng;
})(typeof window !== 'undefined' ? window : globalThis);
