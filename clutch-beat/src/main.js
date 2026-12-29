// Boot: URL parameters (DESIGN §8), pointer events and the frame loop.
(function (root) {
  const { chart, render, screens, audio: audioApi, game: gameApi } = root.CB;
  const song = root.CB_SONG;

  function readParams(search) {
    const query = new URLSearchParams(search);
    const autoText = query.get('auto');
    const auto = autoText === null ? null : Number(autoText === '' ? 1 : autoText);
    return {
      auto: auto === null || Number.isNaN(auto) ? null : Math.max(0, Math.min(1, auto)),
      start: query.get('start'),
      results: query.get('results') === '1',
      offset: Number(query.get('offset')) || 0,
      mute: query.get('mute') === '1'
    };
  }

  // Some browsers block localStorage for file:// pages; then the board lasts until reload.
  function openStorage() {
    try {
      return window.localStorage || {};
    } catch (e) {
      return {};
    }
  }

  // Booth convenience only: a browser that refuses or lacks the API changes nothing.
  function toggleFullscreen() {
    try {
      const { document } = window;
      const done = document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();
      if (done && done.catch) done.catch(() => {});
    } catch (e) {
      // not supported
    }
  }

  const params = readParams(window.location.search);
  const canvas = document.getElementById('game');
  const stage = render.createStage(canvas);
  const painter = render.createPainter(stage);
  const effects = render.createEffects();
  const audio = audioApi.createAudio({ song, mute: params.mute });
  const game = gameApi.createGame({
    song,
    chart: chart.buildChart(song),
    params,
    audio,
    effects,
    storage: openStorage(),
    toggleFullscreen
  });
  window.__CB = game.status;

  const stageX = (event) => (event.clientX - stage.x) / stage.h;
  const stageY = (event) => (event.clientY - stage.y) / stage.h;

  canvas.addEventListener('pointerdown', (event) => {
    event.preventDefault();
    audio.unlock();
    game.pointerDown(stageX(event), stageY(event), event.pointerType, performance.now());
  });
  window.addEventListener('pointerup', (event) => {
    audio.unlock();
    game.pointerUp(stageX(event), stageY(event), event.pointerType, performance.now());
  });
  window.addEventListener('pointermove', (event) => {
    game.pointerMove(stageX(event), stageY(event), performance.now());
  });
  window.addEventListener('contextmenu', (event) => event.preventDefault());
  window.addEventListener('resize', () => stage.resize());

  let cursorStyle = '';

  function frame() {
    // asked for first: one failed frame must not freeze an unattended booth
    requestAnimationFrame(frame);
    game.update(performance.now());
    const style = game.view.state === 'play' ? 'none' : 'default';
    if (style !== cursorStyle) {
      cursorStyle = style;
      canvas.style.cursor = style;
    }
    stage.begin();
    screens.draw(painter, game.view, effects);
    stage.end();
  }

  game.start(performance.now());
  requestAnimationFrame(frame);
})(window);
