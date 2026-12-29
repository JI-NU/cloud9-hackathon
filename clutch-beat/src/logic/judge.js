(function (root) {
  const CB = (root.CB = root.CB || {});

  // Seconds. A click that comes early counts for a while: whoever is there first and does not wait
  // for the ring plays the song too, only not as well.
  const WINDOWS = { PERFECT: 0.1, GOOD: 0.3, EARLY: 0.4 };
  const EPSILON = 1e-9;
  const WORTH = { PERFECT: 1, GOOD: 0.5, MISS: 0 };
  const RANKS = [
    { rank: 'S', min: 0.93 },
    { rank: 'A', min: 0.78 },
    { rank: 'B', min: 0.62 },
    { rank: 'C', min: 0.42 },
    { rank: 'D', min: 0 }
  ];
  const RANK_LINES = { S: 'ON FIRE', A: 'CLUTCH', B: 'SOLID', C: 'WARMING UP', D: 'GG, GO NEXT' };

  // Heat says how well it is going right now. Hits add to it. Gold of level 1, 2 and 3 only comes
  // from `levels` on. Gold that gets away takes the heat below its level, so that it stops for a few
  // targets, and for more of them with every gold in a row that is left alone. A real miss takes the
  // heat far below the first level. Hits on `easy` kinds add nothing: nearly everybody keeps the balls
  // up, and would come out of that part so hot that the gold after it is too fast for him.
  const HEAT = { PERFECT: 2, GOOD: 1, levels: [16, 32, 54], lostGold: 6, lostNote: 12, easy: ['ball', 'pump', 'pop'] };

  // dtSeconds = click time - note time. EARLY is not a result: the note stays alive.
  function judgeTap(dtSeconds) {
    if (Math.abs(dtSeconds) <= WINDOWS.PERFECT + EPSILON) return 'PERFECT';
    if (dtSeconds < -WINDOWS.EARLY - EPSILON) return 'EARLY';
    return dtSeconds <= WINDOWS.GOOD + EPSILON ? 'GOOD' : 'MISS';
  }

  // The combo passed in already includes the current hit.
  function multiplier(combo) {
    return (10 + Math.min(10, Math.floor(combo / 10))) / 10;
  }

  function initialState() {
    return { score: 0, combo: 0, maxCombo: 0, heat: 0, golden: false, gold: 0, ignored: 0, counts: { PERFECT: 0, GOOD: 0, MISS: 0 } };
  }

  function heatAfter(heat, note, result, ignored) {
    if (result !== 'MISS') return HEAT.easy.includes(note.kind) ? heat : heat + HEAT[result];
    if (note.kind === 'gold') return Math.max(0, Math.min(heat, HEAT.levels[note.level - 1] - HEAT.lostGold * ignored));
    return Math.max(0, Math.min(heat, HEAT.levels[0]) - HEAT.lostNote);
  }

  // `note.value` is the PERFECT base value; GOOD is worth half of it. `counts` are the shots at the
  // targets everybody gets. The clicks on the big ball and the gold only make score and combo, and gold
  // that gets away does not even break the combo. `ignored` counts the golds in a row that were left
  // alone; `golden` is what the player sees of the heat: it only ends with a real miss.
  function applyResult(state, note, result) {
    if (!(result in WORTH)) return state;
    const gold = note.kind === 'gold';
    const missed = result === 'MISS';
    const ignored = !gold ? state.ignored : missed ? state.ignored + 1 : 0;
    const heat = heatAfter(state.heat, note, result, ignored);
    if (gold && missed) return { ...state, heat, ignored };
    const combo = missed ? 0 : state.combo + 1;
    const counted = !gold && note.kind !== 'pump';
    return {
      score: state.score + Math.round(note.value * WORTH[result] * multiplier(combo)),
      combo,
      maxCombo: Math.max(state.maxCombo, combo),
      heat,
      golden: !(missed && counted) && (state.golden || heat >= HEAT.levels[0]),
      ignored,
      gold: state.gold + (gold ? 1 : 0),
      counts: counted ? { ...state.counts, [result]: state.counts[result] + 1 } : state.counts
    };
  }

  // Share of the possible hit quality, 0..1. The rank follows from it alone.
  function accuracy(counts) {
    const total = counts.PERFECT + counts.GOOD + counts.MISS;
    return total ? (counts.PERFECT + counts.GOOD * WORTH.GOOD) / total : 0;
  }

  function rankFor(share) {
    return RANKS.find((r) => share >= r.min - EPSILON).rank;
  }

  function rankLine(rank, counts) {
    return rank === 'S' && counts.MISS === 0 ? 'FLAWLESS' : RANK_LINES[rank];
  }

  const api = { WINDOWS, HEAT, RANK_LINES, judgeTap, multiplier, initialState, applyResult, accuracy, rankFor, rankLine };
  CB.judge = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
