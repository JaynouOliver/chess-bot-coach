const MOVETIME_MS = 1500;
const HASH_MB = 256;
const THREADS = Math.min(8, Math.max(1, navigator.hardwareConcurrency - 2));

const FEN = /^[1-8pnbrqkPNBRQK/]{15,71} [wb] (?:-|[KQkq]{1,4}) (?:-|[a-h][36]) \d{1,3} \d{1,4}$/;
const MOVE = /^[a-h][1-8][a-h][1-8][qrbn]?$/;

const worker = new Worker('vendor/stockfish-19.js');
const waiting = [];
let latest = {};
let failure;

worker.onmessage = ({ data }) => {
  if (typeof data !== 'string') return;
  if (data.startsWith('bestmove')) {
    waiting.shift()?.({ ...latest, bestmove: data.split(' ')[1] });
    latest = {};
    return;
  }
  const info = /^info depth (\d+) .*?score (cp|mate) (-?\d+)/.exec(data);
  if (info) {
    latest = { depth: Number(info[1]), scoreKind: info[2], scoreValue: Number(info[3]) };
  }
};

worker.onerror = (event) => {
  failure = `Engine crashed: ${event.message}`;
  for (const resolve of waiting.splice(0)) resolve({ error: failure });
};

worker.postMessage(`setoption name Threads value ${THREADS}`);
worker.postMessage(`setoption name Hash value ${HASH_MB}`);

function positionCommand({ fen, startFen, moves }) {
  if (!FEN.test(fen)) return null;
  if (!moves?.length) return `position fen ${fen}`;
  if (!FEN.test(startFen) || !moves.every((move) => MOVE.test(move))) return null;
  return `position fen ${startFen} moves ${moves.join(' ')}`;
}

function analyze(request) {
  if (failure) return Promise.resolve({ error: failure });
  const position = positionCommand(request);
  if (!position) return Promise.resolve({ error: 'Unreadable position' });
  if (waiting.length) worker.postMessage('stop');
  worker.postMessage(position);
  worker.postMessage(`go movetime ${MOVETIME_MS}`);
  return new Promise((resolve) => waiting.push(resolve));
}

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message.target !== 'engine') return undefined;
  analyze(message).then(sendResponse);
  return true;
});
