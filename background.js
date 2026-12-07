'use strict';

importScripts('actions.js');
const ACTIONS = globalThis.SEITON_ACTIONS;

async function applyMode() {
  const { mode = 'popup' } = await chrome.storage.local.get('mode');
  await chrome.action.setPopup({ popup: mode === 'overlay' ? '' : 'popup.html' });
}

applyMode();
chrome.runtime.onInstalled.addListener(applyMode);
chrome.runtime.onStartup.addListener(applyMode);

async function popupOnce() {
  await chrome.action.setPopup({ popup: 'popup.html' });
  try {
    await chrome.action.openPopup();
  } finally {
    setTimeout(applyMode, 500);
  }
}

chrome.action.onClicked.addListener(async (tab) => {
  try {
    await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      files: ['menu.js', 'ui.js', 'overlay.js'],
    });
  } catch {
    await popupOnce();
  }
});

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  (async () => {
    try {
      if (msg.type === 'run') {
        sendResponse({ result: (await ACTIONS[msg.id]()) ?? null });
      } else if (msg.type === 'zoomHint') {
        sendResponse({ text: await ACTIONS.hintZoom(msg.base) });
      } else if (msg.type === 'css') {
        const parts = await Promise.all(['seiton-menu.css', 'menu.css'].map(async (f) => (await fetch(chrome.runtime.getURL(f))).text()));
        sendResponse({ text: parts.join('\n') });
      } else {
        sendResponse({ error: '不明な要求です' });
      }
    } catch (e) {
      sendResponse({ error: String((e && e.message) || e) });
    }
  })();
  return true;
});
