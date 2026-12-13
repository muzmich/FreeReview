import { Chess } from 'chess.js';
import { decodeTCN } from './tcn.js';
import { classifyGame, winPercent } from './classify.js';
import { ICONS, LOGO_BTN } from './icons.js';
import { ACCENT } from './theme.js';
import BOOK from './book.json';
import { DEFAULTS, loadSettings, onSettingsChanged } from './settings.js';

// ---------- constants ----------
const CLS = {
  brilliant:  { color: '#26c2a3', label: 'Brilliant' },
  great:      { color: '#749bbf', label: 'Great' },
  best:       { color: '#81b64c', label: 'Best' },
  excellent:  { color: '#81b64c', label: 'Excellent' },
  good:       { color: '#95b776', label: 'Good' },
  book:       { color: '#d5a47d', label: 'Book' },
  forced:     { color: '#757575', label: 'Forced' },
  inaccuracy: { color: '#f7c631', label: 'Inaccuracy' },
  mistake:    { color: '#ffa459', label: 'Mistake' },
  miss:       { color: '#ff7769', label: 'Miss' },
  blunder:    { color: '#fa412d', label: 'Blunder' },
};
const PHRASE = {
  brilliant: 'is %!!', great: 'is a % move', best: 'is the % move', excellent: 'is %', good: 'is %',
  book: 'is a % move', forced: 'is %', inaccuracy: 'is an %', mistake: 'is a %', miss: 'is a %', blunder: 'is a %',
};
const ORDER = ['brilliant', 'great', 'best', 'excellent', 'good', 'book', 'inaccuracy', 'mistake', 'miss', 'blunder'];
const KEY = new Set(['brilliant', 'great', 'inaccuracy', 'mistake', 'miss', 'blunder']);
const NO_BEST = new Set(['best', 'brilliant', 'great', 'book', 'forced']);
const PIECE = { p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king' };
const icon = (cls) => `<span class="ic">${ICONS[cls]}</span>`;
const BACK_SVG = '<svg data-glyph="arrow-line-left" aria-hidden="true" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path d="m20.07 10c1.6 0 1.93.33 1.93 1.93v.13c0 1.6-.33 1.93-1.93 1.93h-15.57v-4zm-8.14 11.13-.07.07c-1.13 1.13-1.6 1.13-2.73 0l-6.4-6.37c-1.73-1.77-1.73-3.9 0-5.67l6.4-6.37c1.13-1.13 1.6-1.13 2.73 0l.07.07c1.13 1.13 1.13 1.6 0 2.73l-6.37 6.4 6.37 6.4c1.13 1.13 1.13 1.6 0 2.73zm0 0" fill="currentColor"></path></svg>';
const CHEVRON_SVG = '<svg data-glyph="arrow-chevron-bottom" aria-hidden="true" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path d="m21.13 7.07.07.07c1.13 1.13 1.13 1.6 0 2.73l-6.37 6.4c-1.77 1.73-3.9 1.73-5.67 0l-6.37-6.4c-1.13-1.13-1.13-1.6 0-2.73l.07-.07c1.13-1.13 1.6-1.13 2.73 0l6.4 6.37 6.4-6.37c1.13-1.13 1.6-1.13 2.73 0zm0 0" fill="currentColor"></path></svg>';
const CLOSE_SVG = '<svg data-glyph="mark-cross" aria-hidden="true" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path d="m6.1 20.77c-1.13 1.13-1.6 1.13-2.73 0l-.13-.13c-1.13-1.13-1.13-1.6 0-2.73l5.97-5.9-5.97-6c-1.13-1.13-1.13-1.6 0-2.73l.13-.1c1.13-1.13 1.6-1.13 2.73 0l5.93 6 5.93-5.97c1.13-1.13 1.6-1.13 2.73 0l.13.13c1.13 1.13 1.13 1.6 0 2.73l-5.97 5.93 5.8 5.9c1.13 1.13 1.13 1.6 0 2.73l-.1.13c-1.13 1.13-1.6 1.13-2.73 0l-5.8-5.93zm0 0" fill="currentColor"></path></svg>';
const GEAR_SVG = '<svg data-glyph="utility-cogwheel" aria-hidden="true" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path d="m9.57 20.53-1.17 1.27c-.37.4-.67.43-1.13.17l-1.53-.87c-.47-.27-.57-.57-.43-1.07l.53-1.67c.13-.5.1-.87-.17-1.33l-1.17-2.07c-.27-.47-.57-.67-1.07-.8l-1.73-.4c-.5-.13-.7-.37-.7-.9v-1.77c0-.5.2-.73.7-.87l1.73-.4c.5-.13.8-.33 1.07-.8l1.17-2.07c.27-.47.3-.83.17-1.33l-.53-1.67c-.13-.5-.03-.8.43-1.07l1.53-.87c.47-.27.77-.23 1.13.17l1.17 1.27c.37.4.7.53 1.23.53h2.43c.5 0 .83-.13 1.2-.53l1.17-1.27c.37-.4.67-.43 1.13-.17l1.53.87c.47.27.57.57.43 1.07l-.53 1.67c-.13.5-.1.87.17 1.33l1.17 2.07c.27.47.57.67 1.07.8l1.73.4c.5.13.7.37.7.87v1.77c0 .53-.2.77-.7.9l-1.73.4c-.5.13-.8.33-1.07.8l-1.17 2.07c-.27.47-.3.83-.17 1.33l.53 1.67c.13.5.03.8-.43 1.07l-1.53.87c-.47.27-.77.23-1.13-.17l-1.17-1.27c-.37-.4-.7-.53-1.2-.53h-2.43c-.53 0-.87.13-1.23.53zm2.46-5.03c1.9 0 3.5-1.57 3.5-3.53 0-1.9-1.6-3.47-3.5-3.47-1.93 0-3.5 1.57-3.5 3.47 0 1.97 1.57 3.53 3.5 3.53zm0 0" fill="currentColor"></path></svg>';
const HEART_SVG = '<svg data-glyph="emote-heart-hollow" aria-hidden="true" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path d="m18.63 16.67-6.63 6.67-6.67-6.67c-4.53-4.53-5.33-6.63-5.33-8.77 0-4.67 3.77-6.77 6.93-6.77 1.93 0 3.8.77 5.07 2.1 1.2-1.23 3.1-2.1 5.17-2.1 3.4 0 6.83 2.2 6.83 6.63 0 1.97-.6 4.13-5.37 8.9zm-11.16-2.14 4.53 4.57 4.5-4.57c3.83-3.87 4.5-5.47 4.5-6.77 0-2.4-1.67-3.63-3.83-3.63-2.03 0-3.53 1.27-5.17 4-1.6-2.77-3.2-4-5.07-4-1.83 0-3.93 1.03-3.93 3.77 0 1.3.67 2.8 4.47 6.63zm0 0" fill="currentColor"></path></svg>';
const HEART_FILL_SVG = '<svg data-glyph="emote-heart-fill" aria-hidden="true" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path d="m18.13 15.83-6.13 6.63-6.17-6.63c-4.67-5.03-5.13-6.63-5.13-8.37 0-3.57 2.67-5.73 5.33-5.73 1.9 0 3.7.8 5.97 3.53 2.23-2.67 4-3.53 6.07-3.53 2.87 0 5.23 2.2 5.23 5.6 0 1.93-.67 3.63-5.17 8.5zm0 0" fill="currentColor"></path></svg>';
const RELOAD_SVG = '<svg data-glyph="arrow-spin-redo" aria-hidden="true" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path d="m11 22.47c-6.07 0-10.5-4.87-10.5-10.47 0-5.93 4.8-10.5 10.5-10.5 2.7 0 5.37 1.03 7.43 3.07l1.47 1.47-2.13 2.13-1.47-1.47c-1.47-1.47-3.4-2.2-5.3-2.2-4.13 0-7.5 3.37-7.5 7.5s3.37 7.5 7.5 7.5c2.57 0 4.53-1.17 6.03-3 .6-.83 1.17-.93 2.03-.37l.1.1c.87.57.97 1.13.37 1.97-2.1 2.63-4.9 4.27-8.53 4.27zm11.43-17.44.63 5.13c.13 1.03-.23 1.4-1.27 1.27l-5.17-.63c-.9-.1-1.03-.57-.4-1.2l5-5c.63-.63 1.1-.5 1.2.43zm0 0" fill="currentColor"></path></svg>';
const NEXT_SVG = BACK_SVG.replace('<svg ', '<svg style="transform:scaleX(-1)" ');
const NAV = { first: '⏮', prev: '‹', play: '▶', pause: '❚❚', next: '›', last: '⏭' };

const state = {
  gameId: null, game: null, finished: false, moves: null, fens: null, startFen: null, evals: null, result: null,
  jobId: null, currentPly: null, s: { ...DEFAULTS }, mode: 'idle', names: { w: 'White', b: 'Black' },
  top: null, graphHost: null, analyzing: false,
};

// ---------- storage ----------
const store = {
  async get(k) { try { return (await chrome.storage.local.get(k))[k]; } catch { return undefined; } },
  async set(k, v) { try { await chrome.storage.local.set({ [k]: v }); } catch {} },
};
async function cacheEvals(gameId, depth, evals) {
  const idx = (await store.get('fr:index')) || [];
  const key = `fr:${gameId}:${depth}`;
  const next = [key, ...idx.filter((k) => k !== key)];
  const keep = state.s.cacheSize;
  const drop = next.slice(keep);
  if (drop.length) await chrome.storage.local.remove(drop).catch(() => {});
  await store.set('fr:index', next.slice(0, keep));
  if (keep > 0) await store.set(key, evals);
}

// ---------- chess.com's own buttons ----------
// Favorite and New game press chess.com's buttons (hidden while our panel is open), so no API calls of our own
const nativeFavorite = () => document.querySelector('.game-icons-container-component [aria-label$="Favorites"]');
const nativeNewGame = () => [...document.querySelectorAll('.new-game-buttons-component button')].find((b) => /^New\b/.test(b.textContent.trim()));
function syncNative() {
  const root = state.top?.shadowRoot; if (!root) return;
  const fav = root.querySelector('.fav'), native = nativeFavorite();
  const label = native?.getAttribute('aria-label') || '';
  fav.style.visibility = native ? '' : 'hidden'; // keeps the title centred
  if (fav.dataset.label !== label) {
    fav.dataset.label = fav.title = label;
    const on = label.startsWith('Remove');
    fav.classList.toggle('on', on);
    fav.innerHTML = on ? HEART_FILL_SVG : HEART_SVG;
  }
  const btn = root.querySelector('.newgame'), text = nativeNewGame()?.textContent.trim() || 'New Game';
  if (btn.textContent !== text) btn.textContent = text;
}

// custom properties reach both chess.com's page (content.css) and our panel's shadow root
document.documentElement.style.setProperty('--fr-accent', ACCENT);

// ---------- routing ----------
function parseRoute() {
  // chess.com uses /game/123, /game/live/123 and /live/game/123
  const m = location.pathname.match(/^\/(?:game\/(?:(live|daily)\/)?|(live|daily)\/game\/)(\d+)/);
  return m ? { type: m[1] || m[2] || null, id: m[3] } : null;
}
let lastPath = null;
const tick = () => {
  if (location.pathname !== lastPath) { lastPath = location.pathname; onRoute(); }
  if (state.gameId) { ensureButtons(); showPlayedLike(); }
  // chess.com re-renders its sidebar while the page loads, which drops our panel: mount it again
  if (state.mode !== 'idle' && !state.top?.isConnected) setMode(state.mode);
  syncNative();
  if (state.gameId && state.awaitingEnd && !state.endCheck && document.querySelector('.game-over-modal-shell-container, .game-over-modal-content')) onGameOver();
  if (isGamesListPage()) decorateGamesList();
};
setInterval(tick, 700);
setTimeout(tick, 0); // don't wait for the first interval; runs once the whole script has been evaluated

// ---------- game history lists (profile overview, /member/<user>/games, /games/archive) ----------
// chess.com-reviewed games are left untouched. Games reviewed with FreeReview show their accuracy;
// the rest get a compact Free Review button next to chess.com's Review button.
// any page with chess.com's game-history list: /member/<user>, /member/<user>/games, /games/archive, …
const isGamesListPage = () => !!document.querySelector('.game-history-games-row');
let summaries = null; // gameId -> {w,b,depth}
async function loadSummaries() {
  const all = await chrome.storage.local.get(null).catch(() => ({}));
  summaries = new Map(Object.entries(all).filter(([k]) => k.startsWith('fr:sum:')).map(([k, v]) => [k.slice(7), v]));
}
chrome.storage.onChanged.addListener((changes, area) => {
  if (area !== 'local' || !summaries) return;
  for (const [k, c] of Object.entries(changes)) {
    if (!k.startsWith('fr:sum:')) continue;
    if (c.newValue) summaries.set(k.slice(7), c.newValue); else summaries.delete(k.slice(7));
  }
});

let loadingSummaries = false;
function decorateGamesList() {
  if (!summaries) { if (!loadingSummaries) { loadingSummaries = true; loadSummaries().then(() => { loadingSummaries = false; decorateGamesList(); }); } return; }
  for (const row of document.querySelectorAll('.game-history-games-row')) {
    const link = row.querySelector('a.game-history-games-row-link')?.getAttribute('href') || '';
    const m = link.match(/\/(?=game\/|(?:live|daily)\/game\/)(?:game\/)?(live|daily)\/(?:game\/)?(\d+)/);
    const cell = row.querySelector('.game-accuracy-component');
    if (!m || !cell) continue;
    const [, type, id] = m;
    if (!state.s.listButton) {
      cell.querySelectorAll('.fr-acc, .fr-list-btn').forEach((e) => e.remove());
      const nb = cell.querySelector('.game-accuracy-review-button'); if (nb) nb.style.display = '';
      continue;
    }
    const href = `/game/${type}/${id}?freereview=1`;
    // chess.com already reviewed it -> keep chess.com's accuracy, remove anything of ours
    if (cell.querySelector('.game-accuracy-accuracy-link:not(.fr-acc)')) { cell.querySelectorAll('.fr-acc, .fr-list-btn').forEach((e) => e.remove()); continue; }
    const native = cell.querySelector('.game-accuracy-review-button');
    const sum = summaries.get(id);
    if (sum && sum.w != null) {
      cell.querySelector('.fr-list-btn')?.remove();
      if (native) native.style.display = 'none';
      let a = cell.querySelector('.fr-acc');
      const key = `${sum.w}|${sum.b}`;
      if (!a) {
        a = document.createElement('a'); a.className = 'game-accuracy-accuracy-link fr-acc'; cell.appendChild(a);
        a.addEventListener('click', (e) => openFromList(e, type, id), true);
      }
      if (a.dataset.key !== key) {
        a.dataset.key = key;
        a.href = href;
        a.title = `Free Review accuracy (Stockfish depth ${sum.depth})`;
        a.innerHTML = `<span class="fr-vals"><span class="cc-monospace">${sum.w.toFixed(1)}</span><span class="cc-monospace game-accuracy-secondary">${sum.b.toFixed(1)}</span><span class="fr-acc-mark"></span></span>`;
      }
    } else {
      cell.querySelector('.fr-acc')?.remove();
      if (native) native.style.display = '';
      if (cell.querySelector('.fr-list-btn')) continue;
      const b = document.createElement('a');
      b.href = href;
      b.title = 'Free Review';
      b.className = native ? `${native.className.replace('game-accuracy-review-button', '')} fr-list-btn` : 'fr-list-btn fr-list-fallback';
      if (native) for (const at of native.attributes) if (at.name.startsWith('data-')) b.setAttribute(at.name, at.value);
      b.innerHTML = `<span class="fr-btn-logo">${ICONS.brilliant}</span>`;
      b.addEventListener('click', (e) => openFromList(e, type, id), true);
      if (native) native.after(b); else cell.appendChild(b);
    }
  }
}

async function onRoute() {
  const r = parseRoute();
  if (r && r.id === state.gameId) return; // same game, chess.com only rewrote the address
  teardown();
  if (!r) return;
  state.gameId = r.id;
  state.s = await loadSettings();
  await loadGame(r);
}

function teardown() {
  if (state.analyzing) chrome.runtime.sendMessage({ from: 'content', type: 'cancel' }).catch(() => {});
  setMode('idle');
  document.querySelectorAll('.fr-btn, .fr-played-like').forEach((b) => b.remove());
  Object.assign(state, { gameId: null, game: null, finished: false, moves: null, fens: null, evals: null, result: null, jobId: null, currentPly: null, analyzing: false, awaitingEnd: false, sawUnfinished: false, jumpTo: null });
}

// The game just ended (game-over popup appeared): re-fetch until chess.com reports it finished, then load + analyse.
async function onGameOver() {
  state.endCheck = true;
  state.sawUnfinished = true; // the popup says it just ended, even if no earlier request got through
  const id = state.gameId;
  for (let i = 0; i < 15 && state.gameId === id && !state.finished; i++) {
    await loadGame(state.route);
    if (state.finished) break;
    await new Promise((r) => setTimeout(r, 800));
  }
  state.endCheck = false;
}

// ---------- game data ----------
async function fetchGame({ type, id }) {
  for (const t of type ? [type] : ['live', 'daily']) {
    const r = await fetch(`/callback/${t}/game/${id}`, { credentials: 'include' }).catch(() => null);
    if (r && r.ok) { const j = await r.json().catch(() => null); if (j?.game) return j; }
  }
  return null;
}

async function loadGame(route) {
  const data = await fetchGame(route);
  // state.finished: another call (poll or popup check) has already loaded this game
  if (state.gameId !== route.id || state.finished) return;
  // While a game is being played the request can fail or come back empty: keep waiting for the end either way
  const wait = () => {
    state.awaitingEnd = true;
    state.route = route;
    clearTimeout(state.pollTimer);
    state.pollTimer = setTimeout(() => { if (state.gameId === route.id && !state.finished) loadGame(route); }, 15000);
  };
  if (!data) return wait();
  const g = data.game;
  state.game = data;
  state.finished = !!g.isFinished && (!g.type || g.type === 'chess');
  if (!g.isFinished) {
    // game in progress: nothing is analysed. We only wait for it to end (game-over popup, or a slow poll as fallback).
    state.sawUnfinished = true;
    return wait();
  }
  state.awaitingEnd = false;
  if (!state.finished) return;
  const justEnded = !!state.sawUnfinished;
  state.sawUnfinished = false;

  const startFen = g.pgnHeaders?.FEN || new Chess().fen();
  const moves = decodeTCN(g.moveList || '');
  const chess = new Chess(startFen);
  const fens = [chess.fen()];
  for (const m of moves) { chess.move(m); fens.push(chess.fen()); }
  const h = g.pgnHeaders || {};
  const players = { w: {}, b: {} };
  for (const p of Object.values(data.players || {})) if (p && p.color) players[p.color[0]] = p;
  // seconds spent per ply from the clock readings (tenths of a second remaining after each ply)
  const ts = (g.moveTimestamps || '').split(',').filter(Boolean).map(Number);
  const base = +g.baseTime1 || 0, inc = +g.timeIncrement1 || 0;
  const times = ts.length >= moves.length ? moves.map((_, i) => {
    const prev = i >= 2 ? ts[i - 2] : base;
    return Math.max(0, (prev - ts[i] + inc) / 10);
  }) : null;
  Object.assign(state, {
    moves, fens, startFen, times, players,
    names: { w: h.White || 'White', b: h.Black || 'Black' }, elo: { w: h.WhiteElo, b: h.BlackElo },
    result_: { pgn: h.Result, term: h.Termination },
  });

  const cached = await store.get(`fr:${route.id}:${state.s.depth}`);
  if (cached && cached.length === fens.length) { state.evals = cached; state.result = classifyGame(startFen, moves, cached, BOOK); saveSummary(); }
  // opened from a game list / a ?freereview link -> the engine starts now, the panel follows when the sidebar is there
  const requested = await consumeAutoOpen(route.id);
  if (state.gameId !== route.id) return;
  if (!state.result && (requested || state.s.autoAnalyze || (justEnded && state.s.analyzeOnEnd))) analyze();
  ensureButtons();
  if (justEnded && state.s.openOnEnd) {
    await waitFor(() => document.querySelector('#board-layout-sidebar .sidebar-content'), 10000);
    if (state.gameId === route.id) openReview();
    return;
  }
  if (requested) {
    await waitFor(() => document.querySelector('#board-layout-sidebar .sidebar-content'), 15000);
    if (state.gameId !== route.id) return;
    openReview();
    // chess.com's game-over popup can appear after this; close it so it doesn't cover the board
    const close = await waitFor(() => document.querySelector('.board-modal-component [aria-label="Close"]'), 8000);
    if (state.gameId === route.id) close?.click();
  }
}

function waitFor(fn, timeout) {
  return new Promise((resolve) => {
    const t0 = Date.now();
    const tick = () => { const v = fn(); if (v) return resolve(v); if (Date.now() - t0 > timeout) return resolve(null); setTimeout(tick, 300); };
    tick();
  });
}

// chess.com strips unknown query params right after load, so the list buttons leave a short-lived note instead
const INITIAL_SEARCH = location.search; // captured as early as possible, for hand-made ?freereview links
async function consumeAutoOpen(id) {
  const note = await store.get('fr:autoopen');
  const fromNote = note && note.id === id && Date.now() - note.t < 60000;
  if (fromNote) await chrome.storage.local.remove('fr:autoopen').catch(() => {});
  let early = null;
  try { early = sessionStorage.getItem('fr:autoopen'); sessionStorage.removeItem('fr:autoopen'); } catch {}
  const fromUrl = (/[?&]freereview\b/.test(INITIAL_SEARCH) || (early && early.includes(id))) && location.pathname.includes(id);
  return fromNote || fromUrl;
}
function openFromList(e, type, id) {
  e.preventDefault();
  e.stopPropagation();
  e.stopImmediatePropagation();
  store.set('fr:autoopen', { id, t: Date.now() }).then(() => {
    const url = `/game/${type}/${id}?freereview=1`;
    if (e.ctrlKey || e.metaKey || e.button === 1) window.open(url, '_blank'); else location.href = url;
  });
}

// small per-game summary used by the games list page
function saveSummary() {
  const r = state.result;
  if (!r || !state.gameId) return;
  store.set(`fr:sum:${state.gameId}`, { w: r.accuracy.w, b: r.accuracy.b, depth: state.s.depth, t: Date.now() });
}

// ---------- Free Review buttons (next to chess.com's Game Review buttons) ----------
// The button is a clone of chess.com's own Game Review button (same classes + data attributes, so same size,
// font, radius and hover), recoloured via a hue shift. Falls back to our own styling if no native button is found.
function makeButton(ref) {
  const b = document.createElement('button');
  b.type = 'button';
  if (ref) {
    b.className = `${ref.className} fr-btn fr-clone`;
    for (const a of ref.attributes) if (a.name.startsWith('data-')) b.setAttribute(a.name, a.value);
    b.innerHTML = `<span class="fr-btn-logo">${LOGO_BTN}</span><span class="fr-btn-txt">Free Review</span>`;
  } else {
    b.className = 'fr-btn fr-fallback';
    b.innerHTML = `<span class="fr-btn-logo">${LOGO_BTN}</span><span>Free Review</span>`;
  }
  b.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); openReview(); });
  return b;
}
function ensureButtons() {
  const spots = [
    // [container, where to put it relative to chess.com's button, enabled]
    [document.querySelector('.game-review-buttons-component'), 'after', state.s.sidebarButton],
    [document.querySelector('.game-over-modal-shell-buttons'), 'after', state.s.popupButton],
  ];
  for (const [spot, where, enabled] of spots) {
    if (!spot) continue;
    let b = spot.querySelector(':scope > .fr-btn');
    if (!enabled) { b?.remove(); continue; }
    if (!b) {
      const ref = [...spot.querySelectorAll(':scope > a, :scope > button')].find((e) => /game review/i.test(e.textContent));
      b = makeButton(ref);
      if (ref && where === 'before') ref.before(b);
      else if (ref) ref.after(b);
      else spot.appendChild(b);
    }
    b.disabled = !state.finished;
    b.title = state.finished ? 'Free Stockfish review' : 'Available once the game is finished';
  }
}

// you sit at the bottom of the board; chess.com's names tell us which color that is
function myColor() {
  const me = document.querySelector('.player-component.player-bottom .cc-user-username-component')?.textContent.trim();
  return me === state.names.w ? 'w' : me === state.names.b ? 'b' : null;
}

// chess.com's move counters in the game-over popup are one link to its Game Review; with the option on,
// clicking a counter opens Free Review on your first move of that type instead
const TALLY_CLS = { greatfind: 'great', missedwin: 'miss' };
function onTallyClick(e) {
  const item = e.target.closest?.('.quick-analysis-animated-tally-item');
  if (!item || !state.s?.countersOpenReview || !state.finished || !state.fens) return;
  if (e.ctrlKey || e.metaKey || e.shiftKey) return;
  e.preventDefault();
  e.stopImmediatePropagation();
  const kind = [...item.classList].map((c) => c.match(/^quick-analysis-animated-tally-(?!item$)(\w+)$/)?.[1]).find(Boolean);
  const color = myColor(); // read before openReview closes the popup
  openReview();
  state.jumpTo = { cls: TALLY_CLS[kind] || kind, color };
  jumpToCounted();
}
// waits on the summary while results are still coming in; Stockfish may find none where chess.com did
function jumpToCounted() {
  const want = state.jumpTo;
  if (!want) return;
  if (state.mode !== 'summary') { state.jumpTo = null; return; }
  const move = state.result?.moves.find((m) => m.cls === want.cls && (!want.color || m.color === want.color));
  if (!move) { if (!state.analyzing) state.jumpTo = null; return; }
  state.jumpTo = null;
  setMode('review');
  goToPly(move.ply);
  holdPly(move.ply);
}
// closing the game-over popup makes chess.com rewind to the start a moment later, which can undo the jump
function holdPly(ply, tries = 10) {
  setTimeout(() => {
    if (!tries || state.mode !== 'review' || state.currentPly !== ply) return;
    const n = nodeFor(ply);
    if (n && !n.matches('.selected') && !n.querySelector('.selected')) goToPly(ply);
    holdPly(ply, tries - 1);
  }, 250);
}
document.addEventListener('click', onTallyClick, true);

// badge for "Played like": how far the game was above or below your actual rating
const playedLikeClass = (diff) => diff >= 300 ? 'brilliant' : diff >= 150 ? 'great' : diff > -150 ? 'excellent'
  : diff > -300 ? 'inaccuracy' : diff > -500 ? 'mistake' : 'blunder';

// "Played like" card under your rating in the game-over popup (only with "Start analysis when a game ends" on)
function showPlayedLike() {
  const stats = document.querySelector('.game-over-stats-component');
  if (!stats) return;
  const color = state.names ? myColor() : null;
  const rating = state.s.showPlayedLike && state.s.analyzeOnEnd && !state.analyzing && color ? state.result?.rating[color] : null;
  const actual = +state.elo?.[color] || null;
  let el = stats.parentElement.querySelector(':scope > .fr-played-like');
  if (!rating) { el?.remove(); return; }
  if (!el) {
    el = document.createElement('div');
    el.className = 'fr-played-like';
    el.title = "Free Review's estimate from your accuracy, not chess.com's model";
    stats.after(el);
  }
  // without a known rating there is nothing to compare with, so no badge
  const cls = actual ? playedLikeClass(rating - actual) : '';
  const key = `${rating}|${cls}`;
  if (el.dataset.key !== key) {
    el.dataset.key = key;
    el.innerHTML = `${cls ? `<span class="fr-pl-icon">${ICONS[cls]}</span>` : ''}<span class="fr-pl-text"><b>${Number(rating)}</b><span>Played like</span></span>`;
  }
}

function closeGameOverModal() {
  const modal = document.querySelector('.board-modal-component');
  const close = modal?.querySelector('[aria-label="Close"], [data-cy="close-board-modal"], .board-modal-header-close, button[class*="close"]');
  close?.click();
}

function openReview() {
  if (!state.finished || !state.fens) return;
  closeGameOverModal();
  setMode('summary');
  if (!state.result && !state.analyzing) analyze();
}

// ---------- analysis ----------
function terminalEval(fen) {
  const c = new Chess(fen);
  if (c.isCheckmate()) return { mate: 0, whiteMated: c.turn() === 'w', best: null, line: [], pv: [], second: null };
  if (c.isDraw() || c.isStalemate()) return { cp: 0, best: null, line: [], pv: [], second: null };
  return null;
}

// Two passes: a quick shallow pass so the review is usable within seconds, then the full-depth pass refines it.
const QUICK_DEPTH = 10;
function analyze() {
  if (!state.fens) return;
  state.result = null;
  state.evals = new Array(state.fens.length).fill(null);
  const positions = [];
  state.fens.forEach((fen, index) => {
    const t = terminalEval(fen);
    if (t) state.evals[index] = t; else positions.push({ index, fen });
  });
  state.positions = positions;
  state.passes = state.s.quickPass && state.s.depth > QUICK_DEPTH ? [QUICK_DEPTH, state.s.depth] : [state.s.depth];
  state.pass = 0;
  state.analyzing = true;
  startPass();
  renderSummary();
}

function startPass() {
  state.jobId = Math.random().toString(36).slice(2);
  state.remaining = state.total = state.positions.length;
  state.passDepth = state.passes[state.pass];
  state.refining = state.pass > 0;
  setProgress(0);
  chrome.runtime.sendMessage({ from: 'content', type: 'analyze', jobId: state.jobId, depth: state.passDepth,
    hash: state.s.hash, threads: state.s.threads, positions: state.positions });
}

let reclassifyTimer = null;
function reclassifySoon() {
  if (reclassifyTimer) return;
  reclassifyTimer = setTimeout(() => {
    reclassifyTimer = null;
    if (!state.refining || !state.evals.every(Boolean)) return;
    state.result = classifyGame(state.startFen, state.moves, state.evals, BOOK);
    if (state.mode !== 'idle') { renderSummary(); renderMoveList(); refresh(); }
  }, 1500);
}

chrome.runtime.onMessage.addListener((msg) => {
  if (msg.jobId !== state.jobId) return;
  if (msg.type === 'progress') {
    state.evals[msg.index] = msg.eval;
    state.remaining--;
    setProgress(1 - state.remaining / state.total);
    if (state.refining) reclassifySoon(); else drawGraphs();
  } else if (msg.type === 'done') {
    state.result = classifyGame(state.startFen, state.moves, state.evals, BOOK);
    if (state.pass < state.passes.length - 1) {
      state.pass += 1;
      startPass();
    } else {
      state.analyzing = false; state.refining = false;
      setProgress(null);
      cacheEvals(state.gameId, state.s.depth, state.evals);
      saveSummary();
    }
    if (state.mode !== 'idle') { renderSummary(); renderMoveList(); refresh(); }
    jumpToCounted();
  }
});

// ---------- modes ----------
// The review takes over the whole right sidebar (like chess.com's review page). chess.com's own sidebar stays
// in the DOM underneath, so its (hidden) move list still drives the board and keyboard navigation.
const sidebarEl = () => document.querySelector('#board-layout-sidebar');

function setMode(mode) {
  state.mode = mode;
  stopAutoplay();
  if (mode === 'idle') {
    state.top?.remove(); state.top = null;
    sidebarEl()?.classList.remove('fr-active', 'fr-summary');
    clearBoard();
    moveListObserver?.disconnect(); boardObserver?.disconnect(); boardResize?.disconnect();
    return;
  }
  ensureApp();
  if (!state.top) return;
  sidebarEl()?.classList.add('fr-active');
  sidebarEl()?.classList.toggle('fr-summary', mode === 'summary');
  const root = state.top.shadowRoot;
  root.querySelector('.app').dataset.mode = mode;
  if (mode === 'summary') { clearBoard(); renderSummary(); root.querySelector('.scroll').scrollTop = 0; }
  if (mode === 'review') { watchMoveList(); watchBoard(); renderMoveList(); }
  syncNative();
  refresh();
}

function esc(s) { return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }

function ensureApp() {
  if (state.top?.isConnected) return;
  const sb = sidebarEl();
  const content = sb?.querySelector('.sidebar-content');
  if (!content) return;
  const host = document.createElement('div');
  host.className = 'fr-app-host';
  const root = host.attachShadow({ mode: 'open' });
  root.innerHTML = `<style>${CSS}</style>
  <div class="app" data-mode="summary">
    <header>
      <button class="ib only-summary" data-act="close" title="Close">${CLOSE_SVG}</button>
      <button class="ib only-review" data-act="back" title="Back to summary">${BACK_SVG}</button>
      <button class="ib fav" data-act="favorite"></button>
      <div class="ttl"><span class="logo">${ICONS.brilliant}</span>Free Review</div>
      <button class="ib only-summary" data-act="reanalyze" title="Re-analyze">${RELOAD_SVG}</button>
      <button class="ib" data-act="settings" title="Settings">${GEAR_SVG}</button>
      <button class="ib only-review" data-act="close" title="Close">${CLOSE_SVG}</button>
    </header>

    <div class="progress"><div></div><span class="ptxt"></span></div>
    <div class="top only-review">
      <div class="coach"><div class="avatar">${ICONS.brilliant}</div><div class="bubble rv"></div></div>
      <div class="actions"><button class="btn2" data-act="prevkey">${BACK_SVG} Previous</button><button class="btn1" data-act="next">${NEXT_SVG} Next</button></div>
    </div>

    <div class="scroll">
      <div class="only-summary">
        <div class="coach"><div class="avatar">${ICONS.brilliant}</div><div class="bubble sm"></div></div>
        <div class="gwrap"><svg class="graph" viewBox="0 0 300 64" preserveAspectRatio="none"></svg><div class="gcross"></div><div class="gdot"></div><div class="gtip"></div><div class="gload"><span></span><i></i></div></div>
        <div class="summary"></div>
        <button class="newgame" data-act="newgame">New Game</button>
      </div>
      <div class="only-review movelist"></div>
    </div>

    <footer>
      <div class="only-summary"><button class="start" data-act="start">Start Review</button></div>
      <div class="only-review">
        <div class="gwrap"><svg class="graph" viewBox="0 0 300 64" preserveAspectRatio="none"></svg><div class="gcross"></div><div class="gdot"></div><div class="gtip"></div></div>
      </div>
    </footer>
  </div>`;
  content.prepend(host);
  state.top = host;

  root.addEventListener('click', (e) => {
    const t = e.target.closest('[data-act],[data-nav],[data-ply]');
    if (!t) return;
    if (t.dataset.nav) return nav(t.dataset.nav);
    if (t.dataset.ply) return goToPly(+t.dataset.ply);
    const act = t.dataset.act;
    if (act === 'close') setMode('idle');
    else if (act === 'back') setMode('summary');
    else if (act === 'settings') chrome.runtime.sendMessage({ from: 'content', type: 'openOptions' });
    else if (act === 'reanalyze') analyze();
    else if (act === 'favorite') { nativeFavorite()?.click(); setTimeout(syncNative, 300); }
    else if (act === 'newgame') { const n = nativeNewGame(); if (n) n.click(); else location.assign('/play/online'); }
    else if (act === 'start') { setMode('review'); goToPly(0); }
    else if (act === 'next') nav('next');
    else if (act === 'prevkey') nav('prevkey');
    else if (act === 'more') { root.querySelector('.summary').classList.toggle('all'); }
  });
  root.querySelectorAll('.graph').forEach((g) => {
    g.addEventListener('click', onGraphClick);
    g.addEventListener('pointermove', onGraphHover);
    g.addEventListener('pointerleave', (e) => e.currentTarget.parentElement.classList.remove('hover'));
  });
}

// eval bubble, guide line and point marker for the position under the pointer, like chess.com's chart
function onGraphHover(e) {
  const g = e.currentTarget, wrap = g.parentElement;
  const n = state.evals?.length;
  const rect = g.getBoundingClientRect();
  const i = n ? Math.max(0, Math.min(n - 1, Math.round(((e.clientX - rect.left) / rect.width) * (n - 1)))) : -1;
  const ev = state.evals?.[i];
  wrap.classList.toggle('hover', !!ev);
  if (!ev) return;
  const x = n <= 1 ? 0 : (i / (n - 1)) * rect.width;
  const y = (1 - winPercent(ev) / 100) * rect.height;
  wrap.querySelector('.gcross').style.left = `${x}px`;
  const dot = wrap.querySelector('.gdot');
  dot.style.left = `${x}px`; dot.style.top = `${y}px`;
  dot.style.background = CLS[state.result?.moves[i - 1]?.cls]?.color || '#81b64c';
  const tip = wrap.querySelector('.gtip');
  tip.textContent = fmtEval(ev);
  const half = tip.offsetWidth / 2, left = Math.max(half, Math.min(rect.width - half, x));
  const below = y < tip.offsetHeight + 12;
  tip.classList.toggle('below', below);
  tip.style.left = `${left}px`;
  tip.style.top = `${below ? y + 10 : y - tip.offsetHeight - 10}px`;
  tip.style.setProperty('--arrow', `${x - left + half}px`);
}

function onGraphClick(e) {
  if (!state.fens || !state.result) return;
  const rect = e.currentTarget.getBoundingClientRect();
  const ply = Math.round(((e.clientX - rect.left) / rect.width) * (state.fens.length - 1)) - 1;
  if (state.mode === 'summary') setMode('review');
  goToPly(Math.max(0, ply));
}

function setProgress(p) {
  const bar = state.top?.shadowRoot.querySelector('.progress'); if (!bar) return;
  const loading = p != null && !state.result;
  const wrap = state.top.shadowRoot.querySelector('.scroll .gwrap');
  wrap.classList.toggle('loading', loading);
  if (loading) {
    wrap.querySelector('.gload span').textContent = `${Math.round(p * 100)}%`;
    wrap.querySelector('.gload i').style.width = `${p * 100}%`;
  }
  bar.style.display = p == null || loading ? 'none' : 'block';
  if (p != null) {
    bar.firstElementChild.style.width = `${Math.round(p * 100)}%`;
    bar.querySelector('.ptxt').textContent = state.refining
      ? `Refining at depth ${state.passDepth}… ${Math.round(p * 100)}%`
      : `${state.passes?.length > 1 ? 'Quick look' : `Analyzing at depth ${state.passDepth}`}… ${Math.round(p * 100)}%`;
  }
}

// ---------- summary ----------
function phaseIcon(acc) {
  if (acc == null) return '<span class="muted">–</span>';
  const cls = acc >= 95 ? 'best' : acc >= 85 ? 'excellent' : acc >= 75 ? 'good' : acc >= 65 ? 'inaccuracy' : acc >= 50 ? 'mistake' : 'blunder';
  return `<span class="pi" title="${acc.toFixed(0)}% accuracy">${icon(cls)}<small>${acc.toFixed(0)}</small></span>`;
}

function summaryText(r) {
  const a = r.accuracy, n = state.names;
  const term = state.result_?.term || '';
  const bl = (c) => (r.counts[c].blunder || 0);
  const br = (r.counts.w.brilliant || 0) + (r.counts.b.brilliant || 0);
  const better = a.w >= a.b ? 'w' : 'b';
  const parts = [];
  if (Math.abs(a.w - a.b) < 2) parts.push(`An evenly played game: ${a.w.toFixed(1)} vs ${a.b.toFixed(1)} accuracy.`);
  else parts.push(`${esc(n[better])} played more accurately (${a[better].toFixed(1)} vs ${a[better === 'w' ? 'b' : 'w'].toFixed(1)}).`);
  if (br) parts.push(`${br} brilliant move${br > 1 ? 's' : ''}!`);
  else if (bl('w') + bl('b')) parts.push(`${bl('w') + bl('b')} blunder${bl('w') + bl('b') > 1 ? 's' : ''} decided the swings.`);
  if (term) parts.push(esc(term) + '.');
  return parts.join(' ');
}

// placeholder shown until the first Stockfish pass is done; each block pulses with its own delay
function skeletonTable(avatar) {
  let n = 0;
  // negative delays: every block is already mid-cycle, each at a different point
  const delay = () => `animation-delay:-${((n++ * 0.37) % 1.6).toFixed(2)}s`;
  const chip = (c) => `<span class="chip ${c} sk" style="${delay()}"></span>`;
  const dot = (k) => `<span class="skdot sk" style="background:${CLS[k].color};${delay()}"></span>`;
  const rows = ['brilliant', 'great', 'best', 'excellent', 'mistake', 'miss', 'blunder'].map((k) =>
    `<tr><td class="lbl">${CLS[k].label}</td><td class="n" style="color:${CLS[k].color}">0</td><td class="mid">${dot(k)}</td><td class="n" style="color:${CLS[k].color}">0</td></tr>`).join('');
  const adv = [['Opening', 'brilliant'], ['Tactics', 'great'], ['Strategy', 'good'], ['Endgame', 'blunder']].map(([name, k]) =>
    `<tr><td class="lbl">${name}</td><td class="n">${dot(k)}</td><td></td><td class="n">${dot(k)}</td></tr>`).join('');
  return `<table class="table">
      <tr class="players"><td class="lbl">Players</td><td class="n">${avatar('w')}</td><td></td><td class="n">${avatar('b')}</td></tr>
      <tr><td class="lbl">Accuracy</td><td class="n">${chip('w')}</td><td></td><td class="n">${chip('b')}</td></tr>
      <tr class="sep"><td colspan="4"></td></tr>
      ${rows}
      <tr class="sep"><td colspan="4"></td></tr>
      <tr class="rating"><td class="lbl">Game Rating</td><td class="n">${chip('w')}</td><td></td><td class="n">${chip('b')}</td></tr>
      ${adv}
    </table>`;
}

function renderSummary() {
  const root = state.top?.shadowRoot; if (!root) return;
  const r = state.result;
  setProgress(state.analyzing ? 1 - state.remaining / state.total : null);
  root.querySelector('[data-act="start"]').disabled = !r;
  root.querySelector('.bubble.sm').innerHTML = r
    ? summaryText(r) + (state.refining ? ' <span class="muted">(quick look; refining…)</span>' : '')
    : (state.analyzing ? 'Analyzing your game with Stockfish, running locally in your browser…' : 'Ready to review.');
  const el = root.querySelector('.summary');
  const avatar = (c) => {
    const p = state.players?.[c] || {};
    const winner = (state.result_?.pgn === '1-0' && c === 'w') || (state.result_?.pgn === '0-1' && c === 'b');
    return `<div class="pname">${esc(state.names[c])}</div>${p.avatarUrl ? `<img class="av ${winner ? 'win' : ''}" src="${esc(p.avatarUrl)}" alt="">` : `<div class="av ${winner ? 'win' : ''}"></div>`}`;
  };
  if (!r) { el.innerHTML = state.analyzing ? skeletonTable(avatar) : ''; drawGraphs(); return; }

  const chip = (c, v) => `<span class="chip ${c}">${v ?? '–'}</span>`;
  const rows = ORDER.map((k) => {
    const w = r.counts.w[k] || 0, b = r.counts.b[k] || 0;
    const core = ['great', 'best', 'excellent', 'mistake', 'miss', 'blunder', 'brilliant'].includes(k) && w + b > 0;
    return `<tr data-cls="${k}" class="${core ? '' : 'extra'} ${w + b ? '' : 'zero'}"><td class="lbl">${CLS[k].label}</td><td class="n" style="color:${CLS[k].color}">${w}</td>
      <td class="mid">${icon(k)}</td><td class="n" style="color:${CLS[k].color}">${b}</td></tr>`;
  }).join('');
  const P = r.phases;
  const adv = (name, key) => `<tr><td class="lbl">${name}</td><td class="n">${phaseIcon(P[key].w)}</td><td></td><td class="n">${phaseIcon(P[key].b)}</td></tr>`;
  el.innerHTML = `<table class="table">
      <tr class="players"><td class="lbl">Players</td><td class="n">${avatar('w')}</td><td></td><td class="n">${avatar('b')}</td></tr>
      <tr><td class="lbl">Accuracy</td><td class="n">${chip('w', r.accuracy.w?.toFixed(1))}</td><td></td><td class="n">${chip('b', r.accuracy.b?.toFixed(1))}</td></tr>
      <tr class="sep"><td colspan="4"></td></tr>
      ${rows}
      <tr><td colspan="4" class="center"><button class="more" data-act="more" title="Show all">${CHEVRON_SVG}</button></td></tr>
      <tr class="sep"><td colspan="4"></td></tr>
      <tr class="rating"><td class="lbl" title="Estimated from accuracy — a rough guide, not chess.com's model">Game Rating <span class="est">est.</span></td><td class="n">${chip('w', r.rating.w)}</td><td></td><td class="n">${chip('b', r.rating.b)}</td></tr>
      <tr class="sep tight"><td colspan="4"></td></tr>
      <tr><td colspan="4" class="h">Advanced Stats</td></tr>
      ${adv('Opening', 'opening')}${adv('Tactics', 'tactics')}${adv('Strategy', 'strategy')}${adv('Endgame', 'endgame')}
    </table>
    ${r.opening ? `<div class="muted center op">${esc(r.opening)}</div>` : ''}`;
  el.querySelectorAll('tr[data-cls]').forEach((tr) => tr.addEventListener('click', () => {
    const list = r.moves.filter((m) => m.cls === tr.dataset.cls);
    if (!list.length) return;
    setMode('review');
    goToPly((list.find((m) => m.ply > (state.currentPly ?? -1)) || list[0]).ply);
  }));
  drawGraphs();
}

// ---------- review: own move list ----------
function renderMoveList() {
  const el = state.top?.shadowRoot.querySelector('.movelist');
  if (!el || !state.result) return;
  const ms = state.result.moves;
  const lastBook = Math.max(-1, ...ms.filter((m) => m.cls === 'book').map((m) => m.ply));
  const maxT = state.times ? Math.max(1, ...state.times) : 1;
  const cell = (m) => {
    if (!m) return '<td class="mv"></td>';
    const show = state.s.listIcons === 'all' || KEY.has(m.cls) || m.ply === lastBook;
    const col = show ? `style="color:${CLS[m.cls].color}"` : '';
    return `<td class="mv"><span class="san" data-ply="${m.ply}" ${col}>${show ? icon(m.cls) : '<span class="ic sp"></span>'}<span class="mt">${esc(m.san)}</span></span></td>`;
  };
  const tbar = (i) => {
    if (!state.s.showTimes || !state.times || state.times[i] == null) return '';
    const t = state.times[i];
    return `<div class="tb ${i % 2 ? 'b' : 'w'}"><i style="width:${Math.max(2, (t / maxT) * 36)}px"></i>${t.toFixed(1)}s</div>`;
  };
  let html = '<table class="ml">';
  for (let i = 0; i < ms.length; i += 2) {
    html += `<tr class="${(i / 2) % 2 ? 'odd' : ''}"><td class="no">${i / 2 + 1}.</td>${cell(ms[i])}${cell(ms[i + 1])}<td class="times">${tbar(i)}${ms[i + 1] ? tbar(i + 1) : ''}</td></tr>`;
  }
  el.innerHTML = html + '</table>';
  markCurrent();
}

function markCurrent() {
  const root = state.top?.shadowRoot; if (!root) return;
  root.querySelectorAll('.san.cur').forEach((s) => s.classList.remove('cur'));
  const s = root.querySelector(`.san[data-ply="${state.currentPly}"]`);
  if (s) {
    s.classList.add('cur');
    const sc = root.querySelector('.scroll');
    const r = s.getBoundingClientRect(), R = sc.getBoundingClientRect();
    if (r.top < R.top + 4 || r.bottom > R.bottom - 4) sc.scrollTop += r.top - R.top - R.height / 2;
  }
}

function drawGraphs() {
  if (!state.evals || !state.top) return;
  const n = state.evals.length;
  const W = 300, H = 64;
  const x = (i) => (n <= 1 ? 0 : (i / (n - 1)) * W);
  let last = 50;
  const ys = state.evals.map((e) => { if (e) last = winPercent(e); return H - (last / 100) * H; });
  const pts = ys.map((y, i) => `${x(i).toFixed(1)},${y.toFixed(1)}`).join(' ');
  let dots = '';
  if (state.result) for (const m of state.result.moves) {
    if (!KEY.has(m.cls)) continue;
    dots += `<circle cx="${x(m.ply + 1)}" cy="${ys[m.ply + 1]}" r="2.6" fill="${CLS[m.cls].color}"/>`;
  }
  const cp = state.mode === 'review' ? state.currentPly : null;
  const cur = cp != null ? `<line x1="${x(cp + 1)}" x2="${x(cp + 1)}" y1="0" y2="${H}" stroke="#e8a33d" stroke-width="2" vector-effect="non-scaling-stroke"/>` : '';
  const html = `<rect width="${W}" height="${H}" fill="#403d39"/><polygon points="0,${H} ${pts} ${W},${H}" fill="#fff"/>
    <line x1="0" x2="${W}" y1="${H / 2}" y2="${H / 2}" stroke="#aaa" stroke-width="0.6" vector-effect="non-scaling-stroke"/>${cur}${dots}`;
  state.top.shadowRoot.querySelectorAll('.graph').forEach((g) => { g.innerHTML = html; });
}

function fmtEval(e) {
  if (!e) return '';
  if (e.mate !== undefined) return e.mate === 0 ? '#' : `${e.mate > 0 ? '+' : '-'}M${Math.abs(e.mate)}`;
  const v = e.cp / 100;
  return (v > 0 ? '+' : '') + v.toFixed(2);
}

function explain(m) {
  const r = state.result;
  const best = m.bestSan ? `<b class="best">${esc(m.bestSan)}</b>` : '';
  switch (m.cls) {
    case 'brilliant': return `A sound ${PIECE[m.sacPiece] || 'piece'} sacrifice${m.mateAfterFor ? `, and it leads to mate in ${m.mateAfterFor}` : ' that keeps the position winning'}.`;
    case 'great': return m.winBefore >= 60 ? 'The only move that keeps the advantage. Every other move throws it away.'
      : m.winBefore >= 40 ? 'The only move that holds the balance.' : 'The only move that keeps the game alive.';
    case 'best': return m.mateAfterFor ? `The strongest move: forced mate in ${m.mateAfterFor}.` : 'The strongest move in the position.';
    case 'excellent': return `Nearly as good as the top move ${best}.`;
    case 'good': return `A reasonable move, but ${best} was stronger.`;
    case 'book': return r.opening ? esc(r.opening.replace(/^[A-E]\d\d /, '')) : 'A known opening move.';
    case 'forced': return 'The only legal move.';
  }
  const parts = [];
  if (m.mateAgainst) parts.push(`This allows mate in ${m.mateAgainst}${m.oppBestSan ? `, starting with ${esc(m.oppBestSan)}` : ''}.`);
  else if (m.mateBefore && !m.mateAfterFor) parts.push(`This misses a forced mate in ${m.mateBefore}.`);
  else if (m.cls === 'miss') parts.push("This misses the chance to punish the opponent's mistake.");
  else if (m.matLoss >= 2 && (m.cls === 'mistake' || m.cls === 'blunder'))
    parts.push(`This drops ${m.matLoss >= 3 ? 'a piece' : 'material'}: ${esc(m.oppLine.slice(0, 3).join(' '))}.`);
  else if (m.oppBestSan) parts.push(`It lets the opponent play ${esc(m.oppBestSan)}.`);
  parts.push(`Winning chances drop by about ${Math.round(m.loss)}%.`);
  return parts.join(' ');
}

function renderBubble() {
  const el = state.top?.shadowRoot.querySelector('.bubble.rv');
  if (!el || !state.result) return;
  if (state.inVariation) {
    el.innerHTML = `<div class="hl"><span>Exploring your own line</span></div><div class="tx">This position isn't from the game. Pick a move in the list, or press <b>Next</b> / <b>Previous</b>, to go back to the game.</div>`;
    return;
  }
  const m = state.result.moves[state.currentPly];
  if (!m) { el.innerHTML = `<div class="hl"><span>Starting position</span></div><div class="tx">Press <b>Next</b> or use the arrow keys to step through the game.</div>`; return; }
  const c = CLS[m.cls];
  const ev = state.evals[m.ply + 1];
  const neg = ev && ((ev.mate ?? ev.cp) < 0 || (ev.mate === 0 && ev.whiteMated));
  const showBest = m.bestSan && !NO_BEST.has(m.cls);
  el.innerHTML = `<div class="hl">${icon(m.cls)}
      <span><b>${esc(m.san)}</b> ${PHRASE[m.cls].replace('%', `<b style="color:${c.color}">${c.label.toLowerCase()}</b>`)}</span>
      <span class="ev ${neg ? 'neg' : ''}">${fmtEval(ev)}</span></div>
    <div class="tx">${explain(m)}</div>
    ${showBest ? `<div class="bestrow">${icon('best')}<span><b class="best">${esc(m.bestSan)}</b> is best</span><span class="ev">${fmtEval(state.evals[m.ply])}</span>
      <div class="line">${esc(m.bestLine.join(' '))}</div></div>` : ''}`;
}

function refresh() {
  if (state.mode === 'idle') return;
  drawGraphs();
  if (state.mode === 'review') { renderBubble(); markCurrent(); }
  renderBoard();
}

// ---------- navigation ----------
// "Next" works like chess.com's review: it plays through the moves one by one and stops on the next key move.
let autoplay = null;
function setNextLabel(playing) {
  const b = state.top?.shadowRoot.querySelector('[data-act="next"]');
  if (b) b.innerHTML = playing ? '❚❚ Pause' : `${NEXT_SVG} Next`;
}
function stopAutoplay() {
  if (autoplay) clearInterval(autoplay);
  autoplay = null;
  setNextLabel(false);
}
function nav(kind) {
  if (!state.result) return;
  const ms = state.result.moves;
  const n = ms.length;
  const cur = state.currentPly ?? -1;
  if (kind === 'next') {
    if (autoplay) return stopAutoplay(); // second click pauses
    if (cur >= n - 1) return;
    // play up to the position just before the next key move; if we're already there, play the key move itself
    const key = ms.find((m) => m.ply > cur && KEY.has(m.cls));
    let target = key ? key.ply - 1 : n - 1;
    if (target <= cur) target = key ? key.ply : n - 1;
    goToPly(cur + 1);
    if (target === cur + 1) return;
    let expected = cur + 1;
    setNextLabel(true);
    autoplay = setInterval(() => {
      // stop if the user navigated somewhere else meanwhile
      if (state.currentPly !== expected || expected >= target) return stopAutoplay();
      expected += 1;
      goToPly(expected);
      if (expected >= target) stopAutoplay();
    }, state.s.stepMs);
  } else if (kind === 'prevkey') {
    stopAutoplay();
    const prev = [...ms].reverse().find((m) => m.ply < cur && KEY.has(m.cls));
    goToPly(prev ? prev.ply : 0);
  }
}

// chess.com's own (now covered) move list still drives the board
const nodeFor = (ply) => document.querySelector(`[data-node="0-${ply}"]`);
function goToPly(ply) {
  state.inVariation = false;
  const n = nodeFor(ply);
  (n?.querySelector('.node-highlight-content') || n)?.click();
  state.currentPly = ply; refresh();
}

let moveListObserver = null;
// what chess.com's move list has selected: a main-line ply, or a variation the user is exploring on the board
function readSelection(list) {
  const node = list.querySelector('.node .selected, .node.selected')?.closest('[data-node]');
  if (!node) return { ply: undefined, variation: false };
  if (!node.dataset.node.startsWith('0-')) return { ply: undefined, variation: true };
  return { ply: +node.dataset.node.split('-')[1], variation: false };
}
function watchMoveList() {
  moveListObserver?.disconnect();
  const list = document.querySelector('wc-simple-move-list, .move-list');
  if (!list) return;
  let scheduled = false;
  moveListObserver = new MutationObserver(() => {
    if (scheduled) return;
    scheduled = true;
    setTimeout(() => {
      scheduled = false;
      const sel = readSelection(list);
      const plyChanged = !sel.variation && sel.ply !== undefined && sel.ply !== state.currentPly;
      if (sel.variation !== !!state.inVariation || plyChanged) {
        state.inVariation = sel.variation;
        if (plyChanged) state.currentPly = sel.ply;
        if (sel.variation) stopAutoplay();
        refresh();
      }
    });
  });
  moveListObserver.observe(list, { subtree: true, childList: true, attributes: true, attributeFilter: ['class'] });
  const sel = readSelection(list);
  state.inVariation = sel.variation;
  if (sel.ply !== undefined) state.currentPly = sel.ply;
}

// ---------- board overlay ----------
let boardObserver = null, boardResize = null;
const board = () => document.querySelector('wc-chess-board');

function watchBoard() {
  boardObserver?.disconnect(); boardResize?.disconnect();
  const b = board(); if (!b) return;
  let scheduled = false;
  boardObserver = new MutationObserver(() => {
    if (scheduled) return; scheduled = true;
    setTimeout(() => { scheduled = false; renderBoard(); });
  });
  boardObserver.observe(b, { attributes: true, attributeFilter: ['class'], childList: true });
  boardResize = new ResizeObserver(() => renderBoard());
  boardResize.observe(b);
}

function sqPos(sq, flipped) {
  const f = sq.charCodeAt(0) - 97, r = +sq[1] - 1;
  return flipped ? { x: (7 - f) * 12.5, y: r * 12.5 } : { x: f * 12.5, y: (7 - r) * 12.5 };
}
function layer(b, cls, beforeEl) {
  let el = b.querySelector(`:scope > .${cls}`);
  if (!el) {
    el = document.createElement('div');
    el.className = cls;
    if (beforeEl) b.insertBefore(el, beforeEl); else b.appendChild(el);
  }
  return el;
}
function clearBoard() {
  document.querySelectorAll('.fr-board-low, .fr-board-high, .fr-evalbar, #fr-best-arrow').forEach((e) => e.remove());
  lastBoardSig = '';
}

let lastBoardSig = '';
function renderBoard(force) {
  const b = board();
  if (!b || !state.result || state.mode === 'idle') return;
  // chess.com lightens the board (analysis-overlay) once you play your own move, and keeps it even after you go back
  // to the game; restore the normal board whenever we're on the game's main line again
  if (!state.inVariation && b.classList.contains('analysis-overlay')) b.classList.remove('analysis-overlay');
  const flipped = b.classList.contains('flipped');
  const ply = state.mode === 'review' && !state.inVariation ? state.currentPly : null;
  const m = ply != null ? state.result.moves[ply] : null;
  const ev = state.evals[(ply ?? -1) + 1];
  const wantArrow = m && state.s.showArrow && m.best && !NO_BEST.has(m.cls) ? m.best : null;
  const present = ['.fr-board-high', '.fr-board-low', '.fr-evalbar'].every((s) => b.querySelector(`:scope > ${s}`))
    && (!wantArrow || !!b.querySelector('#fr-best-arrow'));
  const sig = [ply, !!state.inVariation, flipped, b.clientWidth, JSON.stringify(state.s), present].join('|');
  if (sig === lastBoardSig && !force) return;

  const low = layer(b, 'fr-board-low', b.querySelector(':scope > .piece'));
  const high = layer(b, 'fr-board-high');
  const bar = layer(b, 'fr-evalbar');
  lastBoardSig = [ply, !!state.inVariation, flipped, b.clientWidth, JSON.stringify(state.s), true].join('|');

  low.innerHTML = ''; high.innerHTML = '';
  if (m && state.s.showBoardIcons) {
    const c = CLS[m.cls];
    for (const sq of [m.from, m.to]) {
      const p = sqPos(sq, flipped);
      low.insertAdjacentHTML('beforeend', `<div class="fr-sq" style="left:${p.x}%;top:${p.y}%;background:${c.color}"></div>`);
    }
    const p = sqPos(m.to, flipped);
    const size = b.clientWidth * 0.05;
    high.insertAdjacentHTML('beforeend', `<div class="fr-icon" style="left:calc(${p.x + 12.5}% - ${size * 0.68}px);top:calc(${p.y}% - ${size * 0.32}px);width:${size}px;height:${size}px">${ICONS[m.cls]}</div>`);
  }
  drawBestArrow(b, wantArrow);
  bar.style.display = state.s.showEvalBar && !state.inVariation ? '' : 'none';
  const w = ev ? winPercent(ev) : 50;
  // keep the elements between renders so the fill slides like chess.com's bar
  if (!bar.firstElementChild) bar.innerHTML = '<div class="fr-eb-white" style="height:50%"></div><span class="fr-eb-txt"></span>';
  const [fill, txt] = bar.children;
  fill.style.top = flipped ? '0' : 'auto';
  fill.style.bottom = flipped ? 'auto' : '0';
  fill.style.height = `${w}%`;
  // score sits at the winning side's end, unsigned, one decimal
  const atBottom = (w >= 50) !== flipped;
  txt.className = `fr-eb-txt ${w >= 50 ? 'w' : 'b'}`;
  txt.style.top = atBottom ? 'auto' : '0';
  txt.style.bottom = atBottom ? '0' : 'auto';
  txt.textContent = ev ? fmtEval(ev).replace(/^[+-]/, '').replace(/(\.\d)\d$/, '$1') : '';
}

// Best-move arrow drawn exactly like chess.com's own arrows: a polygon in the board's svg.arrows layer
// (board coordinates, white at the bottom; chess.com flips the layer itself), shaft 2.75 wide, head 6.5 x 4.5.
function drawBestArrow(b, uci) {
  b.querySelector('#fr-best-arrow')?.remove();
  const layer = b.querySelector('svg.arrows');
  if (uci && layer) layer.appendChild(nativeArrow(uci));
}

function nativeArrow(uci) {
  const c = (sq) => ({ x: (sq.charCodeAt(0) - 97) * 12.5 + 6.25, y: (8 - +sq[1]) * 12.5 + 6.25 });
  const a = c(uci.slice(0, 2)), z = c(uci.slice(2, 4));
  const d = Math.hypot(z.x - a.x, z.y - a.y);
  const ang = (Math.atan2(z.y - a.y, z.x - a.x) * 180) / Math.PI - 90;
  const { x, y } = a, h = y + d - 4.5;
  const pts = [[x - 1.375, y + 4.5], [x - 1.375, h], [x - 3.25, h], [x, y + d], [x + 3.25, h], [x + 1.375, h], [x + 1.375, y + 4.5]];
  const p = document.createElementNS('http://www.w3.org/2000/svg', 'polygon');
  p.id = 'fr-best-arrow';
  p.setAttribute('class', 'arrow');
  p.setAttribute('data-arrow', uci.slice(0, 4));
  p.setAttribute('transform', `rotate(${ang} ${x} ${y})`);
  p.setAttribute('points', pts.map((q) => q.join(' ')).join(', '));
  p.setAttribute('style', 'fill: rgb(150, 190, 70); opacity: 0.8;');
  return p;
}

const CSS = `
:host{all:initial}
*{box-sizing:border-box}
.app{position:absolute;inset:0;border-radius:5px 5px 0 0;display:flex;flex-direction:column;background:#262522;color:#fff;overflow:hidden;
  font:14px/20px -apple-system,BlinkMacSystemFont,"Segoe UI",system-ui,Helvetica,Arial,sans-serif}
.app[data-mode="summary"] .only-review,.app[data-mode="review"] .only-summary{display:none !important}
header{display:flex;align-items:center;height:48px;padding:0;background:#21201d;flex:none}
.ttl{flex:1;display:flex;align-items:center;justify-content:center;gap:8px;font-family:"Chess Sans",-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;font-weight:600;font-size:17px;color:rgba(255,255,255,.85)}
.logo{width:24px;height:24px;display:inline-block}
.logo svg,.ic svg,.avatar svg{width:100%;height:100%;display:block}
.ib{display:flex;align-items:center;justify-content:center;flex:none;width:44px;height:48px;padding:0;background:none;border:0;color:rgba(255,255,255,.5);font-size:20px;cursor:pointer}
.ib:hover{color:rgba(255,255,255,.85)}
.ib.fav.on{color:#f0556a}
.ib[data-act="settings"]{color:var(--fr-accent)}
.ib[data-act="settings"]:hover{filter:brightness(1.2)}
.ib svg{width:20px;height:20px;display:block}
select{font:inherit;color:#e8e6e3;background:#3a3835;border:1px solid #4b4946;border-radius:4px;padding:1px 4px}
button.small{font-family:inherit;font-weight:600;font-size:12px;color:#e8e6e3;background:#3a3835;border:1px solid #4b4946;border-radius:4px;padding:4px 10px;cursor:pointer}
.scroll{flex:1;overflow-y:auto;padding:14px 24px 10px}
.scroll::-webkit-scrollbar{width:8px}.scroll::-webkit-scrollbar-thumb{background:#4b4946;border-radius:4px}
.top{flex:none;padding:14px 24px 0}
footer{flex:none;padding:10px 24px 16px;background:#262522}
.app[data-mode="summary"] footer{padding-top:2px;padding-bottom:22px}

/* coach */
.coach{display:flex;align-items:flex-start;gap:12px;margin-bottom:14px}
.avatar{width:64px;height:64px;flex:none;border-radius:50%;overflow:hidden}
.bubble{position:relative;flex:1;background:#fff;color:#312e2b;border-radius:10px;padding:12px 16px;min-height:64px;font-size:15px;font-weight:500}
.bubble::before{content:"";position:absolute;left:-8px;top:22px;border:8px solid transparent;border-right-color:#fff;border-left:0}
.hl{display:flex;align-items:center;gap:6px;font-size:15px;font-weight:600}
.hl .ic{width:20px;height:20px}
.ev{margin-left:auto;background:#e7e6e5;color:#312e2b;padding:1px 4px;min-width:54px;text-align:center;border-radius:3px;font-size:15px;line-height:24px;font-weight:700;flex:none}
.ev.neg{background:#403d39;color:#fff}
.tx{margin-top:6px;font-size:14px;color:#4b4946}
.bestrow{margin-top:10px;padding-top:10px;border-top:1px solid #e6e5e3;display:flex;align-items:center;gap:8px;flex-wrap:wrap;font-size:15px}
.best{color:#3f8a2c}
.line{width:100%;color:#8b8987;font-size:12px}
.actions{display:flex;gap:8px;margin-bottom:6px}
.actions button svg{width:18px;height:18px;flex:none}
.actions button{display:flex;align-items:center;justify-content:center;gap:8px;flex:1;height:40px;border:0;border-radius:5px;font-family:inherit;font-weight:600;font-size:14px;cursor:pointer;color:#fff}
.btn1{background:#81b64c;box-shadow:0 4px 0 #45753c}.btn1:hover{background:#95c562}
.btn2{background:#3a3835;box-shadow:0 4px 0 #262421}.btn2:hover{background:#45423e}

/* summary */
.progress{display:none;position:relative;height:22px;background:#3a3835;overflow:hidden;flex:none}
.progress div{position:absolute;inset:0 auto 0 0;width:0;background:#4f7a34;transition:width .2s}
.ptxt{position:relative;display:block;text-align:center;font-size:12px;line-height:22px;font-weight:600}
.graph{width:100%;height:80px;display:block;border-radius:5px;cursor:pointer;margin-bottom:8px}
footer .graph{height:80px;margin-bottom:0}
.gwrap{position:relative}
.gcross,.gdot,.gtip{position:absolute;pointer-events:none;visibility:hidden}
.gwrap.hover .gcross,.gwrap.hover .gdot,.gwrap.hover .gtip{visibility:visible}
.gcross{top:0;width:2px;margin-left:-1px;background:rgba(127,127,127,.35)}
.gcross{height:80px}
footer .gcross{height:80px}
.gdot{width:10px;height:10px;margin:-5px 0 0 -5px;border-radius:50%;box-shadow:0 0 0 1px rgba(0,0,0,.35)}
.gtip{z-index:2;padding:6px 9px;border-radius:3px;background:rgba(247,247,247,.95);color:#333;font-size:12px;font-weight:700;line-height:1;white-space:nowrap;transform:translateX(-50%);box-shadow:0 1px 4px rgba(0,0,0,.4)}
.gtip::after{content:'';position:absolute;left:var(--arrow,50%);top:100%;margin-left:-5px;border:5px solid transparent;border-top-color:rgba(247,247,247,.95)}
.gtip.below::after{top:auto;bottom:100%;border-top-color:transparent;border-bottom-color:rgba(247,247,247,.95)}
.table{width:100%;border-collapse:collapse}
.table td{padding:8px 0;vertical-align:middle}
.table tr[data-cls]{cursor:pointer}
.summary:not(.all) tr.extra{display:none}
.table tr.zero td.n{opacity:.5}
.table td.lbl{font-weight:600;font-size:14px}
.table td.n{width:110px;text-align:center;font-weight:700;font-size:17px}
.table td.mid{width:40px;text-align:center}
/* dividers as on chess.com: 16px above the line, 16px (+8px row padding) below */
.table tr.sep td{height:25px;padding:0;background:linear-gradient(rgba(255,255,255,.1),rgba(255,255,255,.1)) 0 8px/100% 1px no-repeat}
.table tr.sep.tight td{height:17px}
.table tr.rating td{padding:8px 0}
.table td.h{text-align:center;font-weight:800;font-size:17px;padding:8px 0}
.est{font-size:10px;color:#8b8987;font-weight:600;vertical-align:2px}
.players .pname{font-size:13px;font-weight:700;margin-bottom:5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.av{width:62px;height:62px;border-radius:5px;display:block;margin:0 auto;background:#3a3835;object-fit:cover;border:3px solid transparent}
.av.win{border-color:#81b64c}
.chip{display:inline-block;width:64px;height:36px;line-height:36px;border-radius:5px;font-size:17px}
.chip.w{background:#fff;color:#312e2b}.chip.b{background:rgba(255,255,255,.05);color:#fff}
.ic{display:inline-block;width:24px;height:24px;vertical-align:middle;flex:none}
.pi{display:inline-flex;align-items:center;gap:5px}.pi small{font-size:12px;color:#a7a6a2;font-weight:600}
.more{background:none;border:0;color:#a7a6a2;font-size:22px;cursor:pointer;line-height:1}
.more svg{width:20px;height:20px;display:block}
.summary.all .more svg{transform:scaleY(-1)}
.muted{color:#a7a6a2;font-size:12px}
.center{text-align:center}
.op{margin:10px 0 4px}
/* footer buttons: values copied from chess.com's Start Review and New game */
.start,.newgame{display:flex;align-items:center;justify-content:center;gap:8px;width:100%;border:0;color:#fff;font-family:inherit;cursor:pointer}
.start{height:64px;padding:0 16px;border-radius:10px;background:linear-gradient(#81b64c,#5d9948);font-weight:800;font-size:22px;text-shadow:0 1px 0 rgba(0,0,0,.2);
  box-shadow:inset 0 1px 0 rgba(178,224,104,.4),inset 0 -1px 0 #45753c,inset 0 2px 4px rgba(178,224,104,.5),inset 0 -2px 4px rgba(69,117,60,.5),0 1px 2px rgba(0,0,0,.14),0 2px 4px rgba(0,0,0,.1)}
.newgame{height:48px;flex:none;margin-top:auto;padding:4px 16px;border-radius:8px;background:linear-gradient(rgba(255,255,255,.1),rgba(255,255,255,.05));color:rgba(255,255,255,.85);font-weight:700;font-size:17px;text-shadow:0 1px 0 rgba(0,0,0,.1);
  box-shadow:inset 0 1px 0 rgba(255,255,255,.08),0 1px 2px rgba(0,0,0,.14),0 2px 4px rgba(0,0,0,.1)}
/* summary fills the scroll area, so New game sits at its bottom even when the content is short */
.scroll>.only-summary{display:flex;flex-direction:column;min-height:100%}
.summary{margin-bottom:14px}
/* placeholders while Stockfish is working */
.gload{display:none;position:absolute;left:0;right:0;top:0;height:80px;border-radius:5px;background:#33312d;overflow:hidden}
.gwrap.loading .gload{display:block}
.gload span{display:block;text-align:center;padding-top:12px;font-weight:700;font-size:14px}
.gload i{position:absolute;left:0;bottom:0;height:50%;width:0;background:#cfcecc;transition:width .2s}
.sk{animation:sk-fade 1.6s ease-in-out infinite}
.chip.sk{vertical-align:middle}.chip.w.sk{background:#e9e9e7}
.skdot{display:inline-block;width:24px;height:24px;border-radius:50%;vertical-align:middle}
@keyframes sk-fade{0%,100%{opacity:.6}50%{opacity:.25}}
@media (prefers-reduced-motion:reduce){.sk{animation:none;opacity:.45}}
.start:hover,.newgame:hover{filter:brightness(1.1)}
.start:disabled{opacity:.45;cursor:default;filter:none}

/* review move list */
.ml{width:100%;border-collapse:collapse;font-size:13px}
.ml tr.odd{background:rgba(255,255,255,.02)}
.ml td{padding:0;height:30px}
.ml td.no{width:40px;padding-left:15px;font-weight:600;color:rgba(255,255,255,.5)}
.ml td.mv{width:100px}
.san{display:inline-flex;align-items:center;gap:2px;height:24px;cursor:pointer;font-weight:700;padding-left:4px;color:rgba(255,255,255,.72)}
.san .mt{height:24px;line-height:24px;padding:0 4px;border-radius:3px}
.san:hover .mt{background:#3a3835}
.san.cur .mt{background:#4b4946;box-shadow:inset 0 -2px 0 rgba(255,255,255,.1)}
.san .ic{width:18px;height:18px}
.ic.sp{width:18px;height:18px}
.times{text-align:right;padding-right:15px !important}
.tb{display:flex;align-items:center;justify-content:flex-end;gap:4px;font-size:11px;color:#a7a6a2;line-height:13px}
.tb i{display:inline-block;height:9px;border-radius:2px}
.tb.w i{background:#e8e6e3}.tb.b i{background:#6b6966}
.nav{display:flex;gap:8px}
.nav button{flex:1;height:48px;border:0;border-radius:6px;background:#3a3835;color:#e8e6e3;font-size:22px;cursor:pointer;box-shadow:0 3px 0 #1f1e1b}
.nav button:hover{background:#45423e}
`;

onSettingsChanged(async (next) => {
  const depthChanged = next.depth !== state.s.depth;
  state.s = next;
  ensureButtons();
  if (state.mode === 'idle' || !state.fens) return;
  if (depthChanged && !state.analyzing) {
    const cached = await store.get(`fr:${state.gameId}:${next.depth}`);
    if (cached && cached.length === state.fens.length) { state.evals = cached; state.result = classifyGame(state.startFen, state.moves, cached, BOOK); }
  }
  renderSummary(); renderMoveList(); renderBoard(true); refresh();
});

loadSettings().then((s) => { state.s = s; });
lastPath = location.pathname;
onRoute();
