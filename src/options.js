import { DEFAULTS, loadSettings, saveSettings } from './settings.js';

const $ = (id) => document.getElementById(id);
const BOOL = ['analyzeOnEnd', 'openOnEnd', 'quickPass', 'autoAnalyze', 'showPlayedLike', 'countersOpenReview', 'showBoardIcons', 'showArrow', 'showEvalBar', 'showTimes', 'sidebarButton', 'popupButton', 'listButton'];
const NUM = ['depth', 'hash', 'threads', 'stepMs', 'cacheSize'];
const STR = ['listIcons'];

let toastTimer;
function toast(text = 'Saved') {
  const t = $('saved'); t.textContent = text; t.classList.add('on');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('on'), 1200);
}

function paint(s) {
  for (const k of BOOL) $(k).checked = !!s[k];
  for (const k of [...NUM, ...STR]) $(k).value = String(s[k]);
  $('depthVal').textContent = s.depth;
  $('autoplayVal').textContent = `${(s.stepMs / 1000).toFixed(2)} s`;
}

async function cacheInfo() {
  const { 'fr:index': idx = [] } = await chrome.storage.local.get('fr:index');
  const bytes = await chrome.storage.local.getBytesInUse(null).catch(() => 0);
  $('cacheInfo').textContent = `Currently ${idx.length} game${idx.length === 1 ? '' : 's'}, ${(bytes / 1024 / 1024).toFixed(1)} MB.`;
}

async function save(patch) { paint(await saveSettings(patch)); toast(); }

(async () => {
  const cores = navigator.hardwareConcurrency || 2;
  $('ver').textContent = `Version ${chrome.runtime.getManifest().version} · Stockfish 19 lite (WASM, runs locally) · ${cores} CPU cores`;
  const th = $('threads');
  th.innerHTML = `<option value="0">Auto (${Math.max(1, Math.min(8, cores - 1))})</option>` + Array.from({ length: 8 }, (_, i) => `<option value="${i + 1}">${i + 1}</option>`).join('');
  paint(await loadSettings());
  cacheInfo();

  for (const k of BOOL) $(k).addEventListener('change', () => save({ [k]: $(k).checked }));
  for (const k of STR) $(k).addEventListener('change', () => save({ [k]: $(k).value }));
  for (const k of NUM) {
    $(k).addEventListener('input', () => {
      if (k === 'depth') $('depthVal').textContent = $(k).value;
      if (k === 'stepMs') $('autoplayVal').textContent = `${(+$(k).value / 1000).toFixed(2)} s`;
    });
    $(k).addEventListener('change', () => save({ [k]: Math.max(+$(k).min || 0, Math.min(+$(k).max || 1e9, +$(k).value)) }));
  }

  $('clear').addEventListener('click', async () => {
    const all = await chrome.storage.local.get(null);
    const keys = Object.keys(all).filter((k) => /^fr:\d+:\d+$/.test(k) || k.startsWith('fr:sum:') || k === 'fr:index');
    await chrome.storage.local.remove(keys);
    cacheInfo(); toast('Cache cleared');
  });
  $('reset').addEventListener('click', () => save({ ...DEFAULTS }));
})();
