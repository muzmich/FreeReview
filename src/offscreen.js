import { Engine } from './engine.js';

// A pool of single-threaded Stockfish workers. Positions of a game are independent, so N engines
// analysing different positions in parallel gives a near-linear speed-up with CPU cores.
const pool = []; // { engine, ready: Promise }
let hashPerEngine = 32;

function autoSize() {
  const cores = navigator.hardwareConcurrency || 2;
  return Math.max(1, Math.min(8, cores - 1));
}

function spawn() {
  const worker = new Worker(chrome.runtime.getURL('stockfish/stockfish-19-lite-single.js'));
  const engine = new Engine((cmd) => worker.postMessage(cmd));
  worker.onmessage = (e) => engine.onLine(e.data);
  const slot = { engine, worker, ready: engine.init() };
  pool.push(slot);
  return slot;
}

async function ensurePool(size, hashTotal) {
  while (pool.length < size) spawn();
  while (pool.length > size) pool.pop().worker.terminate();
  await Promise.all(pool.map((s) => s.ready));
  const per = Math.max(8, Math.floor(hashTotal / size));
  if (per !== hashPerEngine) {
    hashPerEngine = per;
    for (const s of pool) s.engine.send(`setoption name Hash value ${per}`);
  }
}

const queue = [];
let running = false;
let current = null;

async function runJob(job) {
  const size = job.threads > 0 ? Math.min(job.threads, 8) : autoSize();
  await ensurePool(Math.min(size, Math.max(1, job.positions.length)), job.hash || 64);
  for (const s of pool) s.engine.send('ucinewgame');
  let next = 0;
  const worker = async (slot) => {
    while (!job.cancelled && next < job.positions.length) {
      const { index, fen } = job.positions[next++];
      const ev = await slot.engine.evaluate(fen, job.depth);
      if (job.cancelled) return;
      chrome.runtime.sendMessage({ target: 'bg', type: 'progress', tabId: job.tabId, jobId: job.jobId, index, eval: ev });
    }
  };
  await Promise.all(pool.map(worker));
  if (!job.cancelled) chrome.runtime.sendMessage({ target: 'bg', type: 'done', tabId: job.tabId, jobId: job.jobId, engines: pool.length });
}

async function run() {
  if (running) return;
  running = true;
  while (queue.length) {
    const job = queue.shift();
    if (job.cancelled) continue;
    current = job;
    await runJob(job);
    current = null;
  }
  running = false;
}

chrome.runtime.onMessage.addListener((msg) => {
  if (msg.target !== 'offscreen') return;
  if (msg.type === 'analyze') {
    for (const j of queue) if (j.tabId === msg.tabId) j.cancelled = true;
    if (current && current.tabId === msg.tabId) current.cancelled = true;
    queue.push({ ...msg });
    run();
  } else if (msg.type === 'cancel') {
    for (const j of queue) if (j.tabId === msg.tabId) j.cancelled = true;
    if (current && current.tabId === msg.tabId) current.cancelled = true;
  }
});
