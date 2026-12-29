// The drawings of the last players, for the second screen (board.html).
(function (root) {
  const CB = (root.CB = root.CB || {});

  const PREFIX = 'clutchbeat.gallery3.'; // 3: one character per note of this chart
  const SIZE = 7;

  // One character per note: 1 = the shot landed, 0 = a hole in the drawing.
  const pack = (results) => results.map((r) => (r === 'PERFECT' || r === 'GOOD' ? '1' : '0')).join('');

  const valid = (e) =>
    !!e && Number.isInteger(e.player) && Number.isFinite(e.score) && typeof e.rank === 'string' &&
    typeof e.hits === 'string' && /^[01]+$/.test(e.hits);

  // Newest first.
  function list(storage, day) {
    try {
      const entries = JSON.parse(storage[PREFIX + day] || '[]');
      return Array.isArray(entries) ? entries.filter(valid) : [];
    } catch (e) {
      return [];
    }
  }

  function add(storage, day, { player, score, rank }, results) {
    const entry = { player, score, rank, hits: pack(results) };
    storage[PREFIX + day] = JSON.stringify([entry].concat(list(storage, day)).slice(0, SIZE));
    return entry;
  }

  const api = { SIZE, pack, list, add };
  CB.gallery = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
