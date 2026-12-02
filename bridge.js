(() => {
  const POLL_MS = 200;
  let lastKey;

  function readState(game) {
    const mainLine = game.getRawLines()[0] ?? [];
    return {
      fen: game.getFEN(),
      turn: game.getTurn(),
      playingAs: game.getPlayingAs(),
      over: game.isGameOver(),
      startFen: mainLine[0]?.beforeFen,
      moves: game.isAtEndOfLine()
        ? mainLine.map((move) => move.from + move.to + (move.promotion ?? '').toLowerCase())
        : [],
    };
  }

  function publishIfChanged() {
    const game = document.querySelector('wc-chess-board')?.game;
    const active = Boolean(game) && location.pathname.startsWith('/play/computer');
    const key = active
      ? [game.getFEN(), game.getPlayingAs(), game.isGameOver()].join('|')
      : '';
    if (key === lastKey) return;
    lastKey = key;
    window.postMessage(
      { source: 'bot-coach-bridge', state: active ? readState(game) : null },
      location.origin,
    );
  }

  window.addEventListener('message', (event) => {
    if (event.source === window && event.data?.source === 'bot-coach-overlay') {
      lastKey = undefined;
    }
  });

  setInterval(publishIfChanged, POLL_MS);
})();
