# FreeReview: notes for coding agents

MV3 Chrome extension that adds a local Stockfish review to chess.com. User-facing docs are in `README.md`.

## Working here
- Edit `src/`. The `.js` files in `extension/` are build output. `content.css`, `manifest.json`, `options.html` and `offscreen.html` in `extension/` are edited directly.
- `npm run build` runs `tools/build.mjs`. Don't rely on the `.sh` scripts: on this Windows machine `bash` can resolve to the WSL stub. `tools/bump.sh` bumps only the manifest, so don't use it.
- `extension/manifest.json` holds the real version; `npm run publish` keeps `package.json` in step. Don't use `npm publish`.
- The manifest must not have a `key` field (the Web Store rejects it). Never commit or share `extension.pem`.
- Source files use CRLF line endings.
- After a change, the user has to reload the extension at `chrome://extensions` and refresh the chess.com tab.

## Layout
| File | Contents |
|---|---|
| `src/content.js` | Routing, review panel and its CSS, board overlays, popup and list additions, class colors (`CLS`) |
| `src/classify.js` | Move classes, accuracy, Game Rating (`RATING_ANCHORS`) |
| `src/offscreen.js`, `src/engine.js` | Stockfish workers in the offscreen document |
| `src/settings.js`, `src/options.js` | Defaults and the options page. A new on/off setting needs `DEFAULTS`, `BOOL` and a row in `options.html` |
| `src/icons.js`, `src/theme.js` | Icons, accent color |
| `extension/content.css` | Styles for elements added to chess.com's own page |
| `tools/test-pgn.mjs` | `node tools/test-pgn.mjs "1.e4 e5 ..." 14` classifies a PGN |
| `tools/build-book.mjs` | `node tools/build-book.mjs <chess-openings-dir> src/book.json` |

## How it works
- Game data comes from `/callback/{live|daily}/game/{id}`. The TCN move list is decoded in `src/tcn.js`.
- Engine: MultiPV 2, positions split across single-threaded workers. A depth-10 pass comes first, then full depth. Results are cached per game and depth.
- Classes come from win% lost (Lichess model): Excellent <2, Good <5, Inaccuracy <10, Mistake <20, Blunder ≥20; Best is the engine's move. Book: position is in the opening database. Brilliant: a sound sacrifice of 2+ points. Great: the only good move (2nd line ≥20% worse), not a plain recapture. Miss: failed to punish the opponent's error. Forced: only legal move.
- Accuracy is Lichess's formula.
- Moving on the board is done by clicking chess.com's own hidden move list.

## chess.com behaviour to know about
- Game pages have several address forms: `/game/{id}`, `/game/live/{id}`, `/live/game/{id}` (same for `daily`). chess.com can rewrite one into another on the same game, and adds `?move=N`.
- Closing the game-over popup rewinds the board to `?move=0` a few hundred ms later. A jump made at the same moment has to be re-asserted (`holdPly`).
- While a game is being played, the data request can fail or return nothing. Keep waiting for the end.
- chess.com re-renders its sidebar during load, which can drop our panel; the tick remounts it.
- The popup's move counters are one link to chess.com's Game Review. Opening it can use up the user's daily free review, so don't click it when testing without blocking it.
- The favorite heart only exists on games the signed-in account played.
- The eval bar is our own: chess.com loads its component only on analysis pages.
- Selectors to check if chess.com changes its markup: `#board-layout-sidebar`, `wc-simple-move-list`, `[data-node="0-N"] .node-highlight-content`, `wc-chess-board svg.arrows`, `.game-over-modal-shell-buttons`, `.game-over-stats-component`, `.quick-analysis-animated-tally-item`, `.game-history-games-row`.

## Visual conventions
The goal is to look like chess.com's own Game Review. Check the native page before styling.

Measured in December 2026:

| Element | Value |
|---|---|
| Font | `-apple-system, BlinkMacSystemFont, "Segoe UI", system-ui, Helvetica, Arial` |
| Sidebar | 500px wide, 24px side padding; title 17px/600 |
| Coach bubble | padding 12px 16px; text 15px; eval badge 15px/700 |
| Summary | labels 14px/600, counts 17px/700, rows 40px, accuracy and rating boxes 64×36 |
| Move list | rows 30px, text 13px (numbers 600, moves 700), alternate rows `rgba(255,255,255,.02)` |
| Buttons | Next 40px high, 14px/600; Start Review 22px/800 |
| Graph | 80px high, 5px radius; hover shows only the eval |
| Eval bar | 30px wide, 10px left of the board, 2px radius, score 10px/600 unsigned, 1s ease-in |

**Colors** (`CLS`) are chess.com's and match the icon backgrounds, so change both together. The accent `#26c2a3` is set once in `src/theme.js`.

| Class | Color | Class | Color |
|---|---|---|---|
| Brilliant | `#26c2a3` | Forced | `#757575` |
| Great | `#749bbf` | Inaccuracy | `#f7c631` |
| Best | `#81b64c` | Mistake | `#ffa459` |
| Excellent | `#81b64c` | Miss | `#ff7769` |
| Good | `#95b776` | Blunder | `#fa412d` |
| Book | `#d5a47d` | | |

**Icons** are inline SVG strings in `ICONS`: round, square `viewBox` (`-0.5 0 19 19`), no `width`/`height`, backtick strings, run through SVGO with the `viewBox` kept (it also inlines `<style>` blocks, whose class names would leak onto the page). `LOGO_BTN` is only for the Free Review buttons. Toolbar icons are `extension/icon48.png` and `icon128.png`.
