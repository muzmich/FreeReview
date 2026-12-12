import { Chess } from 'chess.js';
import fs from 'fs';
const dir = process.argv[2];
const book = {}; // key -> name ('' for intermediate)
const key = fen => fen.split(' ').slice(0, 2).join(' ');
for (const f of ['a','b','c','d','e']) {
  const lines = fs.readFileSync(`${dir}/${f}.tsv`, 'utf8').trim().split('\n').slice(1);
  for (const l of lines) {
    const [eco, name, pgn] = l.split('\t');
    const g = new Chess();
    const sans = pgn.replace(/\d+\.(\.\.)?/g, ' ').trim().split(/\s+/);
    for (const s of sans) { g.move(s); const k = key(g.fen()); if (!(k in book)) book[k] = ''; }
    book[key(g.fen())] = `${eco} ${name}`;
  }
}
fs.writeFileSync(process.argv[3], JSON.stringify(book));
console.log(Object.keys(book).length, 'positions');
