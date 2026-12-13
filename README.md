# FreeReview

A Chrome extension that gives you a free game review on chess.com. Stockfish runs locally in your browser and shows accuracy, move classifications, an eval graph and an estimated game rating.

| Game over | Summary | Move by move |
|---|---|---|
| <img src="docs/game-over.png" width="260" alt="Game-over popup with the Free Review button and Played like rating"> | <img src="docs/summary.png" width="260" alt="Review summary with accuracy, move counts and game rating"> | <img src="docs/move-review.png" width="260" alt="Move-by-move review with a comment, move list and graph"> |

## Features
- **Free Review** button under chess.com's Game Review button and in the game-over popup.
- **Summary:** accuracy, move counts, Game Rating and stats by phase and skill.
- **Move by move:** a comment on each move, best-move arrow, eval bar, icons on the board, time per move. **Previous** steps back one move; **Next** plays up to the next key move.
- **Game history:** shows accuracy for games you've reviewed, and a Free Review button on the others.
- **"Played like" rating** in the game-over popup.
- Analysis can start as soon as your game ends. Nothing is analysed while you're playing.

Ratings are estimates from accuracy, not chess.com's model.

## Install
**[Get FreeReview from the Chrome Web Store](https://chromewebstore.google.com/detail/freereview-%E2%80%93-100%25-free-ch/goiagldmhfdddmhbpgkadmieegdmlmhd)**, then open a finished game on chess.com and click **Free Review**.

To run it from source instead:
1. Build it (`npm install`, then `npm run build`), or unzip a release somewhere permanent.
2. Open `chrome://extensions`, turn on **Developer mode**, click **Load unpacked** and pick the `extension/` folder.
3. Open a finished game on chess.com and click **Free Review**.

To update, rebuild (or unzip into the same folder), click ↻ on the extension's card, then refresh your chess.com tabs. Moving the folder loses your settings and saved analyses.

## Settings
Click the extension's toolbar icon, or ⚙ in the review panel. You can set engine depth and memory, what happens when a game ends, what's shown on the board and in the move list, and which buttons appear.

One option is off by default and worth knowing: **Move counters open Free Review** makes the Great / Best / Brilliant counters in the game-over popup open Free Review on that move.

## Development
Needs Node.js 22.

```
npm install
npm run build                  # src/ -> extension/
npm test                       # engine and classifier on a sample game
npm run publish [-- minor|major]   # bump the version (patch by default)
```

`npm run publish` only changes the version number. For the Chrome Web Store, build, then zip the **contents** of `extension/`. Keep `extension.pem` private: it is the signing key.

Internals and conventions are in [CLAUDE.md](CLAUDE.md).

## Licences
Stockfish is GPLv3 (see `extension/stockfish/COPYING.txt`). Opening names come from lichess-org/chess-openings (CC0).
