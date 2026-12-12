// Thin UCI wrapper. `send(cmd)` posts to the engine; call `onLine(line)` for every engine output line.
export class Engine {
  constructor(send) {
    this.send = send;
    this.waiters = [];
    this.lines = [];
  }

  onLine(line) {
    if (typeof line !== 'string') return;
    for (const w of [...this.waiters]) if (w.test(line)) { this.waiters.splice(this.waiters.indexOf(w), 1); w.resolve(line); }
    if (this.collect) this.collect(line);
  }

  waitFor(re) {
    return new Promise((resolve) => this.waiters.push({ test: (l) => re.test(l), resolve }));
  }

  async init() {
    const ok = this.waitFor(/^uciok/);
    this.send('uci');
    await ok;
    this.send('setoption name MultiPV value 2');
    this.send('setoption name Hash value 32');
    this.send('ucinewgame');
    const ready = this.waitFor(/^readyok/);
    this.send('isready');
    await ready;
  }

  /** Evaluate a FEN. Returns white-POV {cp|mate, best, pv, second} */
  async evaluate(fen, depth) {
    const turn = fen.split(' ')[1];
    const sign = turn === 'w' ? 1 : -1;
    const lines = {};
    this.collect = (l) => {
      if (!l.startsWith('info') || !l.includes(' pv ')) return;
      const mpv = +(l.match(/ multipv (\d+)/)?.[1] || 1);
      const cp = l.match(/ score cp (-?\d+)/);
      const mate = l.match(/ score mate (-?\d+)/);
      const pv = l.split(' pv ')[1].trim().split(' ');
      lines[mpv] = cp ? { cp: sign * +cp[1], pv } : { mate: sign * +mate[1], pv };
    };
    const done = this.waitFor(/^bestmove/);
    this.send(`position fen ${fen}`);
    this.send(`go depth ${depth}`);
    const bm = await done;
    this.collect = null;
    const best = bm.split(' ')[1];
    const l1 = lines[1] || { cp: 0, pv: [] };
    const res = { best, pv: l1.pv.slice(1) }; // pv after the best move
    if (l1.mate !== undefined) res.mate = l1.mate; else res.cp = l1.cp;
    res.second = lines[2] ? (lines[2].mate !== undefined ? { mate: lines[2].mate } : { cp: lines[2].cp }) : null;
    res.line = l1.pv; // full best line
    return res;
  }
}
