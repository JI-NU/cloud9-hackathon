(function (root) {
  const CB = (root.CB = root.CB || {});

  // `storage` is any object holding strings by key: window.localStorage or a plain {}.
  const PREFIX = 'clutchbeat.board3.'; // 3: the scores of the charts before this one do not compare
  const TOP_SIZE = 5;

  // Local calendar date as YYYY-MM-DD.
  function dateKey(date) {
    const pad = (n) => String(n).padStart(2, '0');
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
  }

  function entriesFor(storage, day) {
    try {
      const entries = JSON.parse(storage[PREFIX + day] || '[]');
      return Array.isArray(entries) ? entries : [];
    } catch (e) {
      return [];
    }
  }

  function nextPlayerNumber(storage, day) {
    return entriesFor(storage, day).reduce((max, e) => Math.max(max, e.player), 0) + 1;
  }

  // Keeps only the top list and the newest entry (it carries the player number),
  // so that a long day does not grow the stored list.
  function addResult(storage, day, result) {
    const entry = { ...result, player: nextPlayerNumber(storage, day) };
    const top = rank(entriesFor(storage, day).concat(entry));
    storage[PREFIX + day] = JSON.stringify(top.includes(entry) ? top : top.concat(entry));
    return entry;
  }

  // Highest score first; on a tie the earlier player stays ahead.
  function rank(entries) {
    return entries.sort((a, b) => b.score - a.score || a.player - b.player).slice(0, TOP_SIZE);
  }

  function topResults(storage, day) {
    return rank(entriesFor(storage, day));
  }

  // What `addResult` and `topResults` would give, without storing anything.
  function previewResult(storage, day, result) {
    const entry = { ...result, player: nextPlayerNumber(storage, day) };
    return { entry, top: rank(entriesFor(storage, day).concat(entry)) };
  }

  function playerLabel(number) {
    return `PLAYER ${String(number).padStart(3, '0')}`;
  }

  const api = { dateKey, nextPlayerNumber, addResult, topResults, previewResult, playerLabel };
  CB.board = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
