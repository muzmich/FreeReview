// Global settings, shared by the options page, the content script and the engine.
export const DEFAULTS = {
  depth: 16,            // Stockfish search depth per position
  hash: 64,             // engine hash table, MB
  analyzeOnEnd: true,   // start analysing in the background the moment one of your games ends
  openOnEnd: false,     // also open the review automatically when a game ends
  autoAnalyze: false,   // analyze finished games in the background as soon as they open
  showPlayedLike: true, // "Played like" rating in the game-over popup (needs analyzeOnEnd)
  countersOpenReview: false, // clicking a move counter in the game-over popup opens Free Review on that move
  quickPass: true,      // quick depth-10 pass first, then refine to full depth
  threads: 0,           // parallel engines; 0 = auto (CPU cores - 1, max 8)
  showArrow: true,      // best-move arrow on the board
  showEvalBar: true,    // eval bar next to the board
  showBoardIcons: true, // tinted squares + classification icon on the board
  listIcons: 'notable', // 'notable' | 'all' — which moves get icons in the review move list
  showTimes: true,      // time-per-move bars in the review move list
  stepMs: 500,          // speed when Next plays through to the next key move
  sidebarButton: true,  // Free Review button under chess.com's Game Review button
  popupButton: true,    // Free Review button in the game-over popup
  listButton: true,     // Free Review buttons / accuracy on the games list page
  cacheSize: 40,        // how many analysed games to keep
};

const KEY = 'fr:settings';

export async function loadSettings() {
  try {
    const got = await chrome.storage.local.get([KEY, 'fr:depth', 'fr:opts', 'fr:auto']);
    const s = { ...DEFAULTS, ...(got[KEY] || {}) };
    if (!got[KEY]) { // migrate pre-1.1 keys
      if (got['fr:depth']) s.depth = got['fr:depth'];
      if (got['fr:auto'] != null) s.autoAnalyze = !!got['fr:auto'];
      const o = got['fr:opts'];
      if (o) { s.showArrow = o.arrow ?? s.showArrow; s.showEvalBar = o.evalbar ?? s.showEvalBar; s.showBoardIcons = o.boardIcons ?? s.showBoardIcons; }
    }
    return s;
  } catch { return { ...DEFAULTS }; }
}

export async function saveSettings(patch) {
  const cur = await loadSettings();
  const next = { ...cur, ...patch };
  await chrome.storage.local.set({ [KEY]: next });
  return next;
}

export function onSettingsChanged(cb) {
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === 'local' && changes[KEY]) cb({ ...DEFAULTS, ...changes[KEY].newValue });
  });
}
