const SVG_NS = 'http://www.w3.org/2000/svg';

const panel = document.createElement('div');
panel.id = 'bot-coach-panel';
panel.innerHTML =
  '<strong>Bot Coach</strong><span class="bc-move"></span><span class="bc-eval"></span><button type="button"></button>';
const [, moveLabel, evalLabel, toggle] = panel.children;

const arrow = document.createElementNS(SVG_NS, 'svg');
arrow.id = 'bot-coach-arrow';
arrow.setAttribute('viewBox', '0 0 8 8');
arrow.innerHTML =
  '<defs><marker id="bot-coach-head" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="3" markerHeight="3" orient="auto"><path d="M0 0L10 5L0 10z"/></marker></defs><line marker-end="url(#bot-coach-head)"/>';
const arrowLine = arrow.querySelector('line');

let state = null;
let hintsOn = true;

function squareCenter(square) {
  return [square.charCodeAt(0) - 96.5, 8.5 - Number(square[1])];
}

function drawArrow(board, bestmove) {
  if (!bestmove) {
    arrow.remove();
    return;
  }
  const [x1, y1] = squareCenter(bestmove.slice(0, 2));
  const [x2, y2] = squareCenter(bestmove.slice(2, 4));
  arrowLine.setAttribute('x1', x1);
  arrowLine.setAttribute('y1', y1);
  arrowLine.setAttribute('x2', x2);
  arrowLine.setAttribute('y2', y2);
  board.append(arrow);
}

function show(moveText, evalText = '', bestmove = null) {
  const board = state && document.querySelector('wc-chess-board');
  if (!board) {
    panel.remove();
    arrow.remove();
    return;
  }
  moveLabel.textContent = moveText;
  evalLabel.textContent = evalText;
  toggle.textContent = hintsOn ? 'Hide' : 'Show';
  if (panel.parentNode !== board.parentElement) board.parentElement.append(panel);
  drawArrow(board, bestmove);
}

function idleText() {
  if (!hintsOn) return 'Hints off';
  if (state.over) return 'Game over';
  if (state.playingAs == null) return 'Start a bot game';
  return "Bot's turn";
}

function formatMove(bestmove) {
  const promotion = bestmove[4] ? `=${bestmove[4].toUpperCase()}` : '';
  return `${bestmove.slice(0, 2)} \u2192 ${bestmove.slice(2, 4)}${promotion}`;
}

function formatEval({ scoreKind, scoreValue, depth }) {
  const score =
    scoreKind === 'mate'
      ? `${scoreValue > 0 ? '' : '-'}M${Math.abs(scoreValue)}`
      : `${scoreValue > 0 ? '+' : ''}${(scoreValue / 100).toFixed(2)}`;
  return `${score} \u00b7 depth ${depth}`;
}

async function update() {
  const position = state;
  const myTurn =
    position && !position.over && position.playingAs != null && position.turn === position.playingAs;
  if (!hintsOn || !myTurn) {
    show(position ? idleText() : '');
    return;
  }
  show('Thinking\u2026');
  let result;
  try {
    result = await chrome.runtime.sendMessage({
      target: 'background',
      fen: position.fen,
      startFen: position.startFen,
      moves: position.moves,
    });
  } catch {
    result = { error: 'Extension was reloaded - refresh this page' };
  }
  if (state !== position || !hintsOn) return;
  if (!result || result.error || !/^[a-h][1-8][a-h][1-8]/.test(result.bestmove)) {
    show(result?.error ?? 'No move found');
    return;
  }
  show(formatMove(result.bestmove), formatEval(result), result.bestmove);
}

toggle.addEventListener('click', () => {
  hintsOn = !hintsOn;
  update();
});

window.addEventListener('message', (event) => {
  if (event.source !== window || event.data?.source !== 'bot-coach-bridge') return;
  state = event.data.state;
  update();
});

window.postMessage({ source: 'bot-coach-overlay' }, location.origin);
