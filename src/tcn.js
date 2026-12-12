// Decoder for chess.com's compact "TCN" move-list encoding (2 chars per move).
const T = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!?{~}(^)[_]@#$,./&-*++=';
const FILES = 'abcdefgh';
const PROMO = 'qnrbkp';

const sq = (i) => FILES[i % 8] + (Math.floor(i / 8) + 1);

/** @returns {{from:string,to:string,promotion?:string}[]} */
export function decodeTCN(tcn) {
  const moves = [];
  for (let i = 0; i + 1 < tcn.length; i += 2) {
    const a = T.indexOf(tcn[i]);
    let b = T.indexOf(tcn[i + 1]);
    const m = {};
    if (b > 63) {
      m.promotion = PROMO[Math.floor((b - 64) / 3)];
      b = a + (a < 16 ? -8 : 8) + ((b - 1) % 3) - 1;
    }
    if (a > 75) throw new Error('Drop moves (variants) are not supported');
    m.from = sq(a);
    m.to = sq(b);
    moves.push(m);
  }
  return moves;
}
