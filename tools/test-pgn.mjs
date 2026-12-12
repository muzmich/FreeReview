import { createRequire } from 'module'; import { Chess } from 'chess.js'; import fs from 'fs';
import { Engine } from '../src/engine.js'; import { classifyGame } from '../src/classify.js';
const require = createRequire(import.meta.url);
const g0 = new Chess(); g0.loadPgn(process.argv[2]); const hist = g0.history({verbose:true});
const g = new Chess(); const fens=[g.fen()]; const moves=[];
for (const m of hist) { g.move(m); moves.push({from:m.from,to:m.to,promotion:m.promotion}); fens.push(g.fen()); }
let eng; const sf = require('stockfish')('lite-single', (l) => eng.onLine(l));
eng = new Engine((c) => sf.processCommand(c)); await eng.init();
const evals=[];
for (const f of fens) { const c=new Chess(f); evals.push(c.isCheckmate()?{mate:0,whiteMated:c.turn()==='w',line:[],second:null}: await eng.evaluate(f, +(process.argv[3]||14))); }
const r = classifyGame(fens[0], moves, evals, JSON.parse(fs.readFileSync('src/book.json','utf8')));
console.log(r.moves.map(m=>`${m.san}:${m.cls}`).join(' ')); process.exit(0);
