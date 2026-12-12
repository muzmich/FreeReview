# FreeReview

Free game review on chess.com game pages. It runs Stockfish 19 (lite, WASM) locally in your browser, then shows accuracy, an eval graph and chess.com-style move classifications. The badges are also added to chess.com's own move list.

Clicking **Free Review** (under chess.com's Game Review button, or in the game-over popup) replaces the whole right sidebar with a review view, like chess.com's review page:
- **Summary:** a comment bubble, the eval graph, player avatars, accuracy, classification counts (the chevron expands the full list and flips to close it), an estimated Game Rating, and Advanced Stats (opening, tactics, strategy, endgame), with a Start Review button.
- **Review:** a comment bubble for each move, Previous (jumps back to the previous key move) and Next (plays through the moves and stops just before the next key move; press again to see it), its own move list with icons and time spent per move, and the graph. Hovering either graph shows the eval at that point; clicking jumps to the move. chess.com's own navigation bar and New game / Rematch buttons stay at the bottom of the sidebar.
- **On the board:** the move's squares are tinted, an icon sits on the destination square, a best-move arrow is drawn (in chess.com's own arrow layer) and an eval bar is shown, styled like chess.com's.
- ✕ closes the review and brings chess.com's sidebar back.

**Game lists** (your profile's Game History, `chess.com/member/<you>/games`, the archive): games chess.com has already reviewed are left untouched. Games you've reviewed with FreeReview show their accuracy, marked with a small teal dot. Every other game gets a compact Free Review button next to chess.com's Review, which opens the game and starts the review.

**Speed:**
- **Start on game end:** analysis starts as soon as the game-over popup appears ("Start analysis when a game ends", on by default). Nothing runs during play.
- **Quick pass:** a quick depth-10 pass makes the review usable within seconds, then it refines to your chosen depth in the background.
- **Parallel engines:** positions are split across several single-threaded Stockfish workers (auto = CPU cores − 1, at most 8).

**Game Rating** comes from a piecewise map of accuracy to rating (`RATING_ANCHORS` in `src/classify.js`). It's a rough guide, not chess.com's model.

It only analyses **finished** games. On a game in progress, the panel says to wait until it ends.

## Install (unpacked)
1. Build the extension (see [Develop](#develop)), or unzip a release somewhere permanent.
2. Go to `chrome://extensions`, turn on **Developer mode**, click **Load unpacked** and pick the `extension/` folder.
3. Open a finished game on chess.com and click **Free Review**.

## Updating
1. Rebuild, or unzip the new version **into the same folder**.
2. On `chrome://extensions`, click ↻ on the FreeReview card.
3. Refresh any open chess.com tabs. An open page keeps running the old script until you do.

The manifest has no `key` field (the Chrome Web Store rejects uploads that include one), so an unpacked install gets its ID from the folder path. Keep the folder where it is to keep your settings and cached analyses.

## Settings
Open the settings by clicking the toolbar icon, choosing **Details → Extension options**, or using ⚙ in the review sidebar. They cover engine depth, hash size, auto-analyze, the board overlays (icons, arrow, eval bar), the review list (icons, move times, autoplay speed), which buttons are shown, and the cache. Changes apply live.

## How it works
- **Game data:** fetched from chess.com's `/callback/{live|daily}/game/{id}` endpoint (the same one the page uses). The TCN move list is decoded in `src/tcn.js`.
- **Engine:** Stockfish runs in an MV3 offscreen document inside a Web Worker, with MultiPV 2 at the depth you pick. Results are cached per game and depth (last 40 games).
- **Classification** (`src/classify.js`): evals are converted to win% (Lichess model). Each move is labelled by how much win% the mover lost:
  - Best (engine top move), Excellent <2, Good <5, Inaccuracy <10, Mistake <20, Blunder ≥20.
  - **Book:** the position is in the Lichess opening database.
  - **Brilliant:** a sound material sacrifice of at least 2 points. It counts if the moved piece is left en prise, or if material is still down after the engine's continuation.
  - **Great:** the only good move (the 2nd-best line is ≥20% worse), excluding plain recaptures.
  - **Miss:** the opponent just erred and you didn't punish it.
  - **Forced:** the only legal move.
- **Accuracy:** Lichess's formula (volatility-weighted mean plus harmonic mean of per-move accuracy).

## Develop
Needs Node.js (developed on 22).

```
npm install                                 # once
npm run build                               # bundles src/ -> extension/
npm test                                    # engine + classifier on a sample game (depth 12)
node tools/test.mjs 14                      # same, at another depth
node tools/test-pgn.mjs "1.e4 e5 ..." 14    # classify any PGN
node tools/build-book.mjs <chess-openings-dir> src/book.json
```
`npm run build` runs `tools/build.mjs`, plain Node, so it works from PowerShell, cmd or bash.

### What to edit
| File | Contents |
|---|---|
| `src/content.js` | Review panel, board overlays, class colors (`CLS`), panel CSS |
| `src/icons.js` | Classification icons and the button logo |
| `src/theme.js` | Accent color (`ACCENT`): Free Review buttons, their logo and the settings gear |
| `src/classify.js` | Thresholds, accuracy, Game Rating |
| `extension/content.css` | Styles for elements added to chess.com's page (buttons, eval bar, board overlays) |
| `extension/manifest.json`, `options.html`, `offscreen.html` | Edited directly |

The `.js` files in `extension/` are build output. Edit the ones in `src/`.

### Releasing
```
npm run publish             # patch: 1.5.1 -> 1.5.2
npm run publish -- minor    # 1.5.1 -> 1.6.0
npm run publish -- major    # 1.5.1 -> 2.0.0
npm run build
```
`publish` only bumps the version. `extension/manifest.json` is the source of truth and `package.json` follows it. It doesn't build, zip or upload. Use `npm run publish`, not `npm publish` (npm's own registry upload). `tools/bump.sh` bumps only the manifest, so avoid it.

For the Chrome Web Store, zip the **contents** of `extension/` and upload that. Keep `extension.pem` private: it's the signing key for the `.crx`, so never put it in a zip, a repository or a message.

### Icons
- Each classification is one inline SVG string in `ICONS`: round, on a square `viewBox` (`-0.5 0 19 19`), with no `width`/`height`, so CSS sizes it.
- Use backtick strings: pasted SVG spans several lines and breaks a quoted string.
- Run new SVGs through [SVGO](https://github.com/svg/svgo), keeping the `viewBox`. It also inlines `<style>` blocks, whose class names would otherwise leak onto chess.com's page.
- `LOGO_BTN` (white badge, accent-colored `!!`) is used on the Free Review buttons only, so it stands out against them. The panel title and coach avatar use the Brilliant icon.
- The toolbar icons are `extension/icon48.png` and `icon128.png`, separate from `src/icons.js`.

### Colors
`CLS` in `src/content.js` matches the icon backgrounds, which are chess.com's colors. Change both together.

| Class | Color | Class | Color |
|---|---|---|---|
| Brilliant | `#26c2a3` | Forced | `#757575` |
| Great | `#749bbf` | Inaccuracy | `#f7c631` |
| Best | `#81b64c` | Mistake | `#ffa459` |
| Excellent | `#81b64c` | Miss | `#ff7769` |
| Good | `#95b776` | Blunder | `#fa412d` |
| Book | `#d5a47d` | | |

### Matching chess.com
Values measured on chess.com's Game Review page in December 2026:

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

chess.com only loads its own eval bar component on analysis pages, not on `/game/` pages, so the extension draws its own.

### chess.com hooks
Tune these in `src/content.js` if chess.com changes its markup: `#board-layout-sidebar`, `#live-game-tab-scroll-container`, `wc-simple-move-list`, `[data-node="0-N"] .node-highlight-content`, and the board's `svg.arrows` layer.

## Licences
Stockfish is GPLv3 (see `extension/stockfish/COPYING.txt`). The opening names come from lichess-org/chess-openings (CC0).
