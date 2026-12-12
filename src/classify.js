// Move classification + accuracy, chess.com-style, built on win% (Lichess model).
import { Chess } from 'chess.js';

export const VALUES = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };

/** Engine eval (white POV) -> white win % (0..100). eval = {cp} | {mate} */
export function winPercent(ev) {
  if (ev.mate !== undefined && ev.mate !== null) {
    if (ev.mate > 0) return 100;
    if (ev.mate < 0) return 0;
    return ev.whiteMated ? 0 : 100; // mate 0 = side to move is mated
  }
  const cp = Math.max(-1000, Math.min(1000, ev.cp));
  return 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * cp)) - 1);
}
const forColor = (w, color) => (color === 'w' ? w : 100 - w);

function material(chess) {
  let w = 0, b = 0;
  for (const row of chess.board()) for (const p of row) if (p) (p.color === 'w' ? (w += VALUES[p.type]) : (b += VALUES[p.type]));
  return { w, b };
}
const balance = (chess, color) => { const m = material(chess); return color === 'w' ? m.w - m.b : m.b - m.w; };

function uciMove(chess, uci) {
  try { return chess.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] }); } catch { return null; }
}

/** Is the piece that just moved (on `to`) left en prise? Returns material at risk minus what was captured. */
function enPriseRisk(after, to, captured) {
  const piece = after.get(to);
  if (!piece || piece.type === 'k') return 0;
  const v = VALUES[piece.type];
  const captures = after.moves({ verbose: true }).filter((m) => m.to === to && m.captured);
  if (!captures.length) return 0;
  const cheapest = Math.min(...captures.map((m) => VALUES[m.piece]));
  // defended? play the cheapest capture and see if we can recapture on `to`
  const t = new Chess(after.fen());
  const cap = captures.find((m) => VALUES[m.piece] === cheapest);
  t.move(cap);
  const defended = t.moves({ verbose: true }).some((m) => m.to === to && m.captured);
  const risk = defended ? v - cheapest : v;
  return risk - (captured ? VALUES[captured] : 0);
}

/** Material sacrificed according to the engine's continuation after the move. */
function pvSacrifice(before, move, pv, color) {
  const m0 = balance(before, color);
  const t = new Chess(before.fen());
  t.move(move);
  const deficits = [];
  for (let i = 0; i < Math.min(pv.length, 4); i++) {
    if (!uciMove(t, pv[i])) break;
    if (i % 2 === 0) deficits.push(m0 - balance(t, color)); // after each opponent reply
  }
  if (!deficits.length) return 0;
  return Math.min(...deficits);
}

/**
 * @param startFen
 * @param moves   [{from,to,promotion}]
 * @param evals   per position (moves.length+1): {cp|mate, best, pv:[uci], second:{cp|mate}|null} white POV
 * @param book    {epdKey: name}
 */
export function classifyGame(startFen, moves, evals, book = {}) {
  const chess = new Chess(startFen);
  const wins = evals.map(winPercent);
  const out = [];
  let inBook = true;
  let opening = '';

  for (let i = 0; i < moves.length; i++) {
    const color = chess.turn();
    const before = new Chess(chess.fen());
    const legal = before.moves().length;
    const inCheck = before.inCheck();
    const mv = chess.move(moves[i]);
    const uci = mv.from + mv.to + (mv.promotion || '');
    const key = chess.fen().split(' ').slice(0, 2).join(' ');

    const winBefore = forColor(wins[i], color);
    const winAfter = forColor(wins[i + 1], color);
    const loss = Math.max(0, winBefore - winAfter);
    const ev = evals[i];
    const isBest = ev.best === uci;
    let cls;
    let sacPieceType = null;

    if (inBook && key in book) {
      cls = 'book';
      if (book[key]) opening = book[key];
    } else {
      inBook = false;
      if (legal === 1) cls = 'forced';
      else if (isBest || loss < 0.5) cls = 'best';
      else if (loss < 2) cls = 'excellent';
      else if (loss < 5) cls = 'good';
      else if (loss < 10) cls = 'inaccuracy';
      else if (loss < 20) cls = 'mistake';
      else cls = 'blunder';

      // Miss: opponent just erred and we let it go
      const prev = out[i - 1];
      if (prev && prev.loss >= 10 && (cls === 'inaccuracy' || cls === 'mistake') && winBefore >= 60) cls = 'miss';

      if (cls === 'best' || cls === 'excellent') {
        // Brilliant: a good sacrifice, not already completely winning, not losing after
        const after = new Chess(chess.fen());
        sacPieceType = mv.piece;
        const sac = Math.max(
          enPriseRisk(after, mv.to, mv.captured),
          pvSacrifice(before, moves[i], evals[i + 1].line || [], color)
        );
        const isPromotion = !!mv.promotion;
        const keepsMate = ev.mate !== undefined && evals[i + 1].mate !== undefined && Math.sign(ev.mate) === Math.sign(evals[i + 1].mate) && (color === 'w') === (ev.mate > 0);
        if (sac >= 2 && !isPromotion && (winBefore < 97 || keepsMate) && winAfter >= 50 && loss < 2) cls = 'brilliant';
        // Great: the only good move (second-best line is much worse), not a trivial recapture
        else if (isBest && ev.second) {
          const win2 = forColor(winPercent(ev.second), color);
          const lastTo = i > 0 ? moves[i - 1].to : null;
          const recapture = mv.captured && mv.to === lastTo;
          if (winBefore - win2 >= 20 && !recapture && !inCheck && winBefore < 95 && winAfter >= 40) cls = 'great';
        }
      }
    }
    const evA = evals[i + 1];
    const moverMate = (e) => (e.mate !== undefined && e.mate !== 0 && (e.mate > 0) === (color === 'w') ? Math.abs(e.mate) : null);
    const oppMate = (e) => (e.mate !== undefined && e.mate !== 0 && (e.mate > 0) !== (color === 'w') ? Math.abs(e.mate) : null);
    const afterPos = new Chess(chess.fen());
    let oppBestSan = null, oppBestCaptured = null;
    if (evA.best) { const t = new Chess(afterPos.fen()); const r = uciMove(t, evA.best); if (r) { oppBestSan = r.san; oppBestCaptured = r.captured || null; } }
    // material the mover loses along the opponent's best line (up to 3 plies, ending on an opponent move)
    let matLoss = 0;
    const oppLine = lineSan(afterPos, evA.line || [], 4);
    { const t = new Chess(afterPos.fen()); const b0 = balance(t, color); let worst = 0;
      for (const [k, u] of (evA.line || []).slice(0, 3).entries()) { if (!uciMove(t, u)) break; if (k % 2 === 0) worst = b0 - balance(t, color); }
      matLoss = Math.max(0, worst); }
    const cpOf = (e) => (e.mate !== undefined ? (e.mate === 0 ? (e.whiteMated ? -1000 : 1000) : Math.sign(e.mate) * 1000) : Math.max(-1000, Math.min(1000, e.cp)));
    const sgn = color === 'w' ? 1 : -1;
    const cpLoss = Math.max(0, sgn * (cpOf(ev) - cpOf(evA)));
    const moveAcc = winAfter >= winBefore ? 100 : Math.max(0, Math.min(100, 103.1668 * Math.exp(-0.04354 * (winBefore - winAfter)) - 3.1669 + 1));
    out.push({
      ply: i, san: mv.san, uci, from: mv.from, to: mv.to, color, cls, loss, winBefore, winAfter, cpLoss, acc: moveAcc,
      best: ev.best, bestSan: sanOf(before, ev.best), bestLine: lineSan(before, ev.line || []),
      mateBefore: moverMate(ev), mateAfterFor: moverMate(evA), mateAgainst: oppMate(evA),
      oppBestSan, oppBestCaptured, oppLine, matLoss, sacPiece: cls === 'brilliant' ? sacPieceType : null,
      phase: phaseOf(before, cls),
      tactical: !!(mv.captured || mv.san.includes('+') || before.inCheck() || evA.mate !== undefined || ev.mate !== undefined
        || (ev.second && Math.abs(winPercent(ev) - winPercent(ev.second)) >= 10)),
    });
  }

  return { moves: out, accuracy: accuracy(wins, out), opening, counts: counts(out), wins, phases: phases(out), rating: estRating(accuracy(wins, out)) };
}

function sanOf(chess, uci) {
  if (!uci) return null;
  const t = new Chess(chess.fen());
  const m = uciMove(t, uci);
  return m ? m.san : null;
}

function counts(moves) {
  const c = { w: {}, b: {} };
  for (const m of moves) c[m.color][m.cls] = (c[m.color][m.cls] || 0) + 1;
  return c;
}

// Lichess game accuracy: mean of volatility-weighted mean and harmonic mean of per-move accuracy
function accuracy(wins, moves) {
  const n = moves.length;
  if (!n) return { w: null, b: null };
  const winSize = Math.max(2, Math.min(8, Math.floor(wins.length / 10)));
  const windows = [];
  const first = wins.slice(0, winSize);
  for (let i = 0; i < Math.min(winSize, wins.length) - 2; i++) windows.push(first);
  for (let i = 0; i + winSize <= wins.length; i++) windows.push(wins.slice(i, i + winSize));
  const std = (a) => { const m = a.reduce((s, x) => s + x, 0) / a.length; return Math.sqrt(a.reduce((s, x) => s + (x - m) ** 2, 0) / a.length); };
  const weights = windows.map((w) => Math.max(0.5, Math.min(12, std(w))));

  const res = {};
  for (const color of ['w', 'b']) {
    let ws = 0, wsum = 0, hs = 0, hn = 0;
    moves.forEach((m, i) => {
      if (m.color !== color) return;
      const acc = m.winAfter >= m.winBefore ? 100
        : Math.max(0, Math.min(100, 103.1668 * Math.exp(-0.04354 * (m.winBefore - m.winAfter)) - 3.1669 + 1));
      const w = weights[i] ?? 1;
      ws += acc * w; wsum += w;
      hs += 1 / Math.max(acc, 10); hn++;
    });
    res[color] = hn ? ((ws / wsum) + (hn / hs)) / 2 : null;
  }
  return res;
}

function lineSan(chess, line, max = 6) {
  const t = new Chess(chess.fen());
  const res = [];
  for (const u of line.slice(0, max)) { const m = uciMove(t, u); if (!m) break; res.push(m.san); }
  return res;
}

// opening while in book or the first 10 moves; endgame once <= 6 pieces (N,B,R,Q) remain
function phaseOf(chess, cls) {
  let pieces = 0;
  for (const row of chess.board()) for (const p of row) if (p && 'nbrq'.includes(p.type)) pieces++;
  if (pieces <= 6) return 'endgame';
  const moveNo = +chess.fen().split(' ')[5];
  if (cls === 'book' || moveNo <= 10) return 'opening';
  return 'middlegame';
}

function phases(moves) {
  const res = {};
  const pick = {
    opening: (m) => m.phase === 'opening',
    middlegame: (m) => m.phase === 'middlegame',
    endgame: (m) => m.phase === 'endgame',
    tactics: (m) => m.tactical && m.cls !== 'book',
    strategy: (m) => !m.tactical && m.cls !== 'book' && m.phase !== 'opening',
  };
  for (const ph of Object.keys(pick)) {
    res[ph] = {};
    for (const c of ['w', 'b']) {
      const ms = moves.filter((m) => pick[ph](m) && m.color === c);
      res[ph][c] = ms.length ? ms.reduce((s, m) => s + m.acc, 0) / ms.length : null;
    }
  }
  return res;
}

// Rough "game rating": piecewise-linear map from game accuracy to rating.
// Anchors are a hand-fitted guess (chess.com's own model is not public) — tune freely.
const RATING_ANCHORS = [[40, 250], [50, 450], [60, 750], [70, 1100], [75, 1300], [80, 1550], [85, 1850], [90, 2200], [94, 2500], [97, 2800], [100, 3100]];
export function ratingFromAccuracy(acc) {
  if (acc == null) return null;
  const A = RATING_ANCHORS;
  if (acc <= A[0][0]) return A[0][1];
  for (let i = 1; i < A.length; i++) {
    if (acc <= A[i][0]) {
      const [a0, r0] = A[i - 1], [a1, r1] = A[i];
      return Math.round((r0 + ((acc - a0) / (a1 - a0)) * (r1 - r0)) / 50) * 50;
    }
  }
  return A[A.length - 1][1];
}
function estRating(acc) {
  return { w: ratingFromAccuracy(acc.w), b: ratingFromAccuracy(acc.b) };
}
