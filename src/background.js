const OFFSCREEN = 'offscreen.html';
let creating = null;

async function ensureOffscreen() {
  const existing = await chrome.runtime.getContexts({ contextTypes: ['OFFSCREEN_DOCUMENT'] });
  if (existing.length) return;
  if (!creating) {
    creating = chrome.offscreen.createDocument({
      url: OFFSCREEN,
      reasons: ['WORKERS'],
      justification: 'Run the Stockfish WASM engine in a worker for game analysis',
    }).finally(() => { creating = null; });
  }
  await creating;
}

chrome.runtime.onMessage.addListener((msg, sender) => {
  if (msg.target === 'bg') {
    // from offscreen -> forward to the tab
    chrome.tabs.sendMessage(msg.tabId, msg).catch(() => {
      chrome.runtime.sendMessage({ target: 'offscreen', type: 'cancel', tabId: msg.tabId });
    });
    return;
  }
  if (msg.from === 'content' && msg.type === 'openOptions') { chrome.runtime.openOptionsPage(); return; }
  if (msg.from === 'content' && sender.tab) {
    const tabId = sender.tab.id;
    ensureOffscreen().then(() => chrome.runtime.sendMessage({ ...msg, target: 'offscreen', tabId }));
  }
});

chrome.tabs.onRemoved.addListener((tabId) => {
  chrome.runtime.sendMessage({ target: 'offscreen', type: 'cancel', tabId }).catch(() => {});
});

// toolbar icon opens the settings page
chrome.action.onClicked.addListener(() => chrome.runtime.openOptionsPage());
