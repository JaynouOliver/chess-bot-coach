# Bot Coach for chess.com

A Chrome extension that shows Stockfish's best move while you play chess.com's
computer bots. It draws a green arrow on the board and shows the evaluation in
a small panel under the board.

![The hint arrow and panel during a bot game](docs/overlay.png)

It only runs on `chess.com/play/computer` (bot games). It does nothing on live
or daily games against other people.

## Install

1. Open `chrome://extensions` (works the same in Brave, Edge and Arc).
2. Turn on **Developer mode** (top right).
3. Click **Load unpacked** and pick this folder.
4. Open <https://www.chess.com/play/computer>, pick a bot and press **Play**.

If the page was already open before you loaded the extension, refresh it.

## Use

- On your turn the panel shows `Thinking...`, then the move (for example
  `g1 -> f3`), the evaluation from your side, and the search depth. The arrow
  on the board shows the same move.
- `+1.50` means you are ahead by about a pawn and a half. `M3` means you have
  mate in 3; `-M3` means the bot does.
- **Hide** turns hints off (and stops the engine) so you can think first, then
  **Show** to compare.
- Stepping back through the move list shows the best move for the position you
  are looking at.

## How it works

No screenshots or image recognition. chess.com keeps the game in a
`wc-chess-board` element whose `game` object already knows the exact position.

| File | Runs in | Job |
| --- | --- | --- |
| `bridge.js` | the page | Reads position, side to move, your colour and move history from the board every 200 ms and posts it when it changes. |
| `overlay.js`, `overlay.css` | content script | Asks the engine for the best move on your turn and draws the arrow and panel. |
| `background.js` | service worker | Starts the engine page on first use and forwards requests to it. |
| `engine.html`, `engine.js` | offscreen page | Runs Stockfish in worker threads and answers with the best move, score and depth. |
| `vendor/stockfish-19.*` | worker | Stockfish 19, full network, multi-threaded WebAssembly build. |

The engine runs at full strength (Skill Level 20, no Elo limit). The full move
history is sent with each position so the engine can see repetitions.

Settings are constants at the top of `engine.js`: `MOVETIME_MS` (think time per
move, default 1500), `THREADS` (default: cores minus 2, at most 8) and
`HASH_MB` (default 256). Reload the extension after changing them.

## Notes

- Everything runs locally; the extension makes no network requests.
- It depends on chess.com's page internals. If chess.com changes them the panel
  will stop appearing; check the page console for errors from `bridge.js`.
- The engine file is about 95 MB.

## Licence

Stockfish and the stockfish.js build in `vendor/` are GPL-3.0; see
`vendor/LICENSE-stockfish.txt`. Source: <https://github.com/nmrugg/stockfish.js>.
