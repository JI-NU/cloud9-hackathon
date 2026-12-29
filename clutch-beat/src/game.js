// The ATTRACT / PLAY / RESULTS state machine (DESIGN §2), input and bot.
// Pointer positions arrive in stage units, times in performance.now() milliseconds.
(function (root) {
  const CB = (root.CB = root.CB || {});
  const { play, judge, ball, board, gallery, shape, chart: chartApi, render, screens, beachball } = CB;
  const { WIDTH, COLORS, fieldX, fieldY } = render;
  const { GRACE } = CB.audio;

  const ABANDON_MS = 12000; // PLAY: no move and no click
  const ABANDON_ASK_MS = 7000;
  const HOW_MS = 28000; // the pictures that show how to play, without a move of the mouse
  const HOW_ASK_MS = 20000;
  const HOW_DELAY = 500; // a double click on ATTRACT must not skip them
  const RESULTS_MS = 20000;
  // The demo loops the tap sections: there is always a target on screen.
  const DEMO_SECTIONS = ['warmup', 'build'];
  const DEMO_APPROACH = 3; // beats: two targets at a time
  const DEMO_FROM_BEAT = 9; // the first warm-up target appears here
  const DEMO_TO_BEAT = 68;
  const DEMO_SIZE = 0.68; // of a target in PLAY
  // Demo targets walk this path (stage units) and back. It keeps to the left of the start button:
  // the caption is below it and the leaderboard on the other side.
  const DEMO_PATH = [[0.49, 0.39], [0.2, 0.41], [0.36, 0.575], [0.165, 0.61], [0.5, 0.57]];
  const SIMULATED_RATE = 0.85; // for ?results=1
  const MILESTONES = [10, 25, 50, 100];
  const REVEAL_START = 0.8; // seconds into RESULTS
  const REVEAL_BEATS = 10;
  const SHARDS = 14;

  function createGame({ song, chart, params, audio, effects, storage, toggleFullscreen }) {
    const bot = params.auto !== null;
    const demoSpot = (i) => {
      const last = DEMO_PATH.length - 1;
      const k = i % (2 * last);
      const [x, y] = DEMO_PATH[k > last ? 2 * last - k : k];
      const { top, bottom } = shape.FIELD;
      return { x: x / WIDTH, y: (y - top) / (1 - top - bottom) };
    };
    const demoChart = {
      notes: chart.notes.filter((n) => DEMO_SECTIONS.includes(n.section))
        .map((n, i) => ({ ...n, id: i, kind: 'tap', approachBeats: DEMO_APPROACH, radiusScale: DEMO_SIZE, ...demoSpot(i) })),
      balls: [],
      golds: []
    };
    const demoFrom = chartApi.beatTime(song, DEMO_FROM_BEAT);
    const demoTo = chartApi.beatTime(song, DEMO_TO_BEAT);
    const view = {
      state: 'attract',
      now: 0,
      stateStart: 0,
      fadeStart: -Infinity,
      time: 0,
      run: null,
      bot,
      botCursor: { x: 0.5, y: 0.5 },
      cursor: { x: 0, y: 0 },
      fieldCursor: { x: 0, y: 0 },
      hasCursor: false,
      leaving: 0, // HOW and PLAY: seconds left, once the question is on the screen
      loading: false, // the song is still on its way
      pressedAt: -Infinity,
      pulseAt: -Infinity,
      milestoneAt: -Infinity,
      shakeAt: new Map(), // target -> when it was clicked too early
      board: [],
      result: null,
      revealed: 0
    };
    // Which part of the melody a shot lets through, and the note it plays.
    const phrases = play.phrases(song, chart);
    const phraseOf = new Map(phrases.map((phrase) => [phrase.target, phrase]));
    chart.golds.forEach((gold) => phraseOf.set(gold, { from: gold.time, to: phrases.find(({ to }) => to > gold.time).to }));
    const pitchOf = (note) => song.pitches[Math.round(note.beat * 2)];
    // The live object behind window.__CB.
    const status = {
      state: 'attract',
      time: 0,
      score: 0,
      combo: 0,
      maxCombo: 0,
      gold: 0,
      counts: { perfect: 0, good: 0, miss: 0 },
      rank: null
    };
    let lastActivity = 0;
    let sungTo = 0; // so far the melody is paid for
    let thrown = 0; // balls that have come out of the crowd
    let demoStart = 0;
    let pressedState = null;
    let tickStep = -1;

    const today = () => board.dateKey(new Date());
    const gameTime = (now) => audio.time(now) - params.offset / 1000;

    function sync() {
      const { state, now } = view;
      const tally = state === 'attract' || state === 'how' ? null : view.run.tally;
      status.state = state;
      status.time = state === 'play' ? Math.max(0, view.time) : (now - view.stateStart) / 1000;
      status.score = tally ? tally.score : 0;
      status.combo = tally ? tally.combo : 0;
      status.maxCombo = tally ? tally.maxCombo : 0;
      status.gold = tally ? tally.gold : 0;
      status.counts.perfect = tally ? tally.counts.PERFECT : 0;
      status.counts.good = tally ? tally.counts.GOOD : 0;
      status.counts.miss = tally ? tally.counts.MISS : 0;
      status.rank = state === 'results' ? view.result.rank : null;
    }

    function enter(state, now) {
      view.state = state;
      view.now = now;
      view.stateStart = now;
      view.time = 0;
      view.pulseAt = -Infinity;
      view.milestoneAt = -Infinity;
      view.pressedAt = -Infinity;
      view.shakeAt.clear();
      view.leaving = 0;
      view.result = null;
      view.revealed = 0;
      effects.clear();
    }

    function newDemo(now) {
      view.run = play.createRun(song, demoChart, { botRate: 1 });
      view.time = demoFrom;
      demoStart = now;
      view.botCursor.x = 0.5;
      view.botCursor.y = 0.5;
      effects.clear();
    }

    function enterAttract(now) {
      audio.stopMusic();
      enter('attract', now);
      view.board = board.topResults(storage, today());
      newDemo(now);
      sync();
    }

    // How to play, in pictures: it waits for a click.
    function enterHow(now) {
      enter('how', now);
      lastActivity = now;
      audio.sfx.start();
      sync();
    }

    function updateHow(now) {
      const idle = now - lastActivity;
      view.leaving = idle >= HOW_ASK_MS ? Math.ceil((HOW_MS - idle) / 1000) : 0;
      if (idle >= HOW_MS) enterAttract(now);
    }

    function startPlay(now) {
      enter('play', now);
      view.run = play.createRun(song, chart, { botRate: params.auto });
      view.botCursor.x = 0.5;
      view.botCursor.y = 0.5;
      lastActivity = now;
      sungTo = 0;
      thrown = 0;
      audio.startMusic(now);
      audio.sfx.start();
      sync();
    }

    // For the second screen only: a full storage must not undo the saved score.
    function keepDrawing(day, saved, run) {
      try {
        gallery.add(storage, day, saved, run.results);
      } catch (e) {
        // the second screen misses one drawing
      }
    }

    // Bot and simulated runs are ranked against the board but never saved to it.
    function record(run, entry, simulated) {
      const day = today();
      if (!run.plan && !simulated) {
        try {
          const saved = board.addResult(storage, day, entry);
          keepDrawing(day, saved, run);
          return { entry: saved, top: board.topResults(storage, day) };
        } catch (e) {
          // storage is full or blocked: show the result anyway
        }
      }
      return board.previewResult(storage, day, entry);
    }

    function showResults(now, run, simulated) {
      audio.stopMusic();
      const { score, maxCombo, gold, counts } = run.tally;
      const accuracy = judge.accuracy(counts);
      const rank = judge.rankFor(accuracy);
      const { entry, top } = record(run, { score, rank }, simulated);
      const listed = top.some((row) => row.player === entry.player);
      enter('results', now);
      view.run = run;
      view.result = {
        score,
        maxCombo,
        gold,
        counts,
        rank,
        line: judge.rankLine(rank, counts),
        accuracy,
        gaps: run.results.filter((r) => r !== 'PERFECT' && r !== 'GOOD').length, // holes in the GG
        player: entry.player,
        rows: listed ? top : top.concat(entry)
      };
      tickStep = -1;
      sync();
    }

    function shatter(combo) {
      const { now } = view;
      for (let i = 0; i < SHARDS; i++) {
        const x = WIDTH / 2 + (Math.random() - 0.5) * 0.12;
        effects.add('shard', now, x, 0.065, 0.018, i % 2 ? COLORS.white : COLORS.coral);
      }
      effects.add('number', now, WIDTH / 2, 0.062, 0.08, COLORS.coral, String(combo));
    }

    // The melody goes on from this note, and it rings. Gold may be hit after the target that follows
    // it: that one has paid for more of the melody already.
    function ring(note, sound) {
      const { from, to } = phraseOf.get(note);
      sungTo = Math.max(sungTo, to);
      audio.sing(from, sungTo);
      sound(pitchOf(note));
    }

    function celebrate(midi, combo, always = false) {
      if (!MILESTONES.includes(combo) && !always) return;
      view.milestoneAt = view.now;
      effects.add('sweep', view.now, 0, 0, 0.008, COLORS.lime);
      audio.sfx.milestone(midi);
    }

    // A click on the big ball: the sound climbs with the song, and the melody goes on for a moment. When
    // the ball is full there are no more points, but every click still strikes a golden spark.
    function showPump({ points, combo, count, sings }) {
      const { now, time } = view;
      const { from, to, paid } = ball.PUMP;
      const progress = (play.beatAt(song, time) - from) / (to - from);
      view.pulseAt = now;
      // the points jump out at both sides of the ball; at the upper right the next target will be
      const side = count % 2 === 0 ? 1 : -1;
      const x = beachball.MIDDLE.x + side * (0.4 + 0.08 * Math.random());
      const y = beachball.MIDDLE.y + 0.22 * Math.random() - (side < 0 ? 0.11 : 0);
      if (points > 0) effects.add('word', now, x, y, 0.034, COLORS.white, `+${points}`);
      else effects.add('burst', now, x, y, 0.022, COLORS.gold);
      if (count === paid) effects.add('burst', now, beachball.MIDDLE.x, beachball.MIDDLE.y, ball.GIANT.to, COLORS.gold);
      // no grace as for a late shot: the clicks have theirs already. The full ball sings on into the burst.
      sungTo = Math.max(sungTo, count < paid ? sings - GRACE : sings);
      audio.sing(time, sungTo);
      audio.sfx.pump(Math.round(progress * 20));
      if (points > 0) celebrate(song.pitches[2 * to], combo); // the combo stands still when the ball is full
    }

    // It bursts on the first beat of the chorus, or it does not.
    function showEnd({ note, type, points, lost }) {
      const { now } = view;
      const { x, y } = beachball.MIDDLE;
      if (type === 'miss') {
        effects.add('word', now, x - 0.36, y + 0.08, 0.09, COLORS.coral, 'PFFFFT'); // where it does not fly
        if (lost > 0) shatter(lost);
        audio.sfx.whizz();
        return;
      }
      effects.add('word', now, x, y, 0.09, COLORS.lime, `+${points}`);
      view.pulseAt = now;
      audio.sfx.burst();
      ring(note, () => {});
      celebrate(pitchOf(note), 0, true);
    }

    // Turns a run event into what is seen and, unless it is the demo, heard.
    function show(event, audible) {
      const { note, type } = event;
      const { now, run } = view;
      if (type === 'pump') return showPump(event);
      if (note.kind === 'pop') return showEnd(event);
      const x = fieldX(note.x);
      const y = fieldY(note.y);
      const gold = note.kind === 'gold';
      const flying = note.kind === 'ball';
      const r = play.radiusOf(note) * (gold || type === 'miss' ? 1 : 0.7);
      // words sit just above the target, never on it, and below the place of a ball: it flies off
      // upwards; in the demo not on the caption of ATTRACT either
      const word = (text, color, size = 0.028) => {
        const beside = y - (play.radiusOf(note) + 0.022) * (flying ? -1 : 1) + (flying ? 0.02 : 0);
        if (audible || Math.abs(beside - screens.CAPTION_Y) > 0.06) effects.add('word', now, x, beside, size, color, text);
      };

      if (type === 'early') {
        view.shakeAt.set(note, now);
        if (event.wrongNumber) {
          const right = run.notes[run.next];
          effects.add('burst', now, fieldX(right.x), fieldY(right.y), play.radiusOf(right) * 0.8, COLORS.white);
        } else if (event.ball) {
          // whoever clicks on the ball looks at the ball: the word stays behind it
          const { x: ballX, y: ballY, from } = event.ball;
          const behind = fieldX(ballX) + (note.x < from.x ? 0.18 : -0.18);
          effects.add('word', now, Math.min(WIDTH - 0.12, Math.max(0.12, behind)), fieldY(ballY), 0.028, COLORS.white, 'TOO EARLY');
        } else word('TOO EARLY', COLORS.white);
      } else if (type === 'hit') {
        const perfect = event.result === 'PERFECT';
        const color = gold ? COLORS.gold : perfect ? COLORS.lime : COLORS.white;
        effects.add('burst', now, x, y, r, color);
        // somebody has caught it in the air
        if (event.ball && shape.distance(event.ball, note) > ball.RADIUS) effects.add('burst', now, fieldX(event.ball.x), fieldY(event.ball.y), r, color);
        if (gold) word(`+${event.points}`, color, 0.034);
        else word(event.result, color);
        view.pulseAt = now;
        if (!audible) return;
        const { sfx } = audio;
        ring(note, gold ? sfx.gold : (midi) => (flying ? sfx.ball : sfx.hit)(perfect, midi));
        celebrate(pitchOf(note), event.combo, note.kind === 'last');
      } else if (type === 'miss' && !gold) { // gold was a present: it just fades
        effects.add('crack', now, x, y, r, COLORS.grey);
        word('MISS', COLORS.coral);
        if (event.lost > 0) shatter(event.lost);
        if (audible) audio.sfx.miss(event.lost > 0);
      }
    }

    const showPlay = (event) => show(event, true);
    const showDemo = (event) => show(event, false);

    function updateAttract(now) {
      let time = demoFrom + (now - demoStart) / 1000;
      if (time > demoTo) {
        newDemo(now);
        time = demoFrom;
      }
      view.time = time;
      view.loading = !audio.ready(now);
      play.update(view.run, time, showDemo);
      play.ghostCursor(view.run, time, view.botCursor);
    }

    function updatePlay(now) {
      const idle = bot ? 0 : now - lastActivity;
      if (idle >= ABANDON_MS) {
        view.fadeStart = now;
        enterAttract(now);
        return;
      }
      view.leaving = idle >= ABANDON_ASK_MS ? Math.ceil((ABANDON_MS - idle) / 1000) : 0;
      const raw = audio.time(now);
      view.time = raw - params.offset / 1000;
      play.update(view.run, view.time, showPlay);
      if (thrown < chart.balls.length && view.time >= chart.balls[thrown].time) {
        thrown++;
        audio.sfx.toss();
      }
      if (bot) play.ghostCursor(view.run, view.time, view.botCursor);
      if (raw >= song.resultsAt) {
        play.update(view.run, song.duration);
        showResults(now, view.run, false);
      }
    }

    // The hit dots light up over a few bars, one tick per beat.
    function updateResults(now) {
      if (now - view.stateStart >= RESULTS_MS) {
        view.fadeStart = now;
        enterAttract(now);
        return;
      }
      const elapsed = (now - view.stateStart) / 1000 - REVEAL_START;
      const progress = Math.max(0, Math.min(1, elapsed / (REVEAL_BEATS * song.beatPeriod)));
      view.revealed = Math.floor(progress * chart.notes.length);
      const step = Math.floor(elapsed / song.beatPeriod);
      if (step > tickStep && step < REVEAL_BEATS) {
        tickStep = step;
        view.pulseAt = now;
        audio.sfx.tick(step);
      }
    }

    function update(now) {
      view.now = now;
      if (view.state === 'attract') updateAttract(now);
      else if (view.state === 'how') updateHow(now);
      else if (view.state === 'play') updatePlay(now);
      else updateResults(now);
      sync();
    }

    function pointerMove(x, y, now) {
      const { cursor, fieldCursor } = view;
      if (view.hasCursor && cursor.x === x && cursor.y === y) return;
      const { top, bottom } = shape.FIELD;
      cursor.x = x;
      cursor.y = y;
      fieldCursor.x = x / WIDTH;
      fieldCursor.y = (y - top) / (1 - top - bottom);
      view.hasCursor = true;
      lastActivity = now;
    }

    const inside = (button, x, y) => Math.hypot(x - button.x, y - button.y) <= button.r * 1.05;

    // A press on one of the menu screens.
    function activate(x, y, now) {
      view.now = now;
      if (view.state === 'attract' && inside(screens.START, x, y) && audio.ready(now)) {
        enterHow(now);
      } else if (view.state === 'how') {
        if (now - view.stateStart >= HOW_DELAY) startPlay(now);
      } else if (view.state === 'results' && now - view.stateStart >= screens.AGAIN_DELAY * 1000 && inside(screens.AGAIN, x, y)) {
        startPlay(now);
      } else {
        effects.add('ripple', now, x, y, 0.03, COLORS.white);
      }
    }

    function shoot(x, y, now) {
      view.now = now;
      view.time = gameTime(now);
      // settle what expired before this click, so that the combo stays in order
      play.update(view.run, view.time, showPlay);
      const event = play.click(view.run, view.fieldCursor, view.time);
      if (event) show(event, true);
      else effects.add('ripple', now, x, y, 0.03, COLORS.white);
      sync();
    }

    // Touch and pen only unlock audio on release, so menus react to them there.
    function pointerDown(x, y, type, now) {
      pointerMove(x, y, now);
      lastActivity = now;
      view.pressedAt = now;
      pressedState = view.state;
      if (view.state === 'play') {
        if (!bot) shoot(x, y, now);
      } else if (type === 'mouse') {
        if (view.state === 'attract' && inside(screens.FULLSCREEN, x, y)) toggleFullscreen();
        else activate(x, y, now);
      }
    }

    function pointerUp(x, y, type, now) {
      if (type !== 'mouse' && pressedState === view.state && view.state !== 'play') activate(x, y, now);
      pressedState = null;
    }

    function start(now) {
      if (params.results) {
        const run = play.createRun(song, chart, { botRate: bot ? params.auto : SIMULATED_RATE });
        play.update(run, song.duration);
        view.now = now;
        showResults(now, run, true);
      } else if (params.start === 'play') {
        startPlay(now);
      } else {
        enterAttract(now);
      }
    }

    return { view, status, start, update, pointerMove, pointerDown, pointerUp };
  }

  CB.game = { createGame };
})(window);
