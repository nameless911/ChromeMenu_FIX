'use strict';

globalThis.SEITON_ACTIONS = (() => {
  const ZOOM_STEPS = [0.25, 0.33, 0.5, 0.67, 0.75, 0.8, 0.9, 1, 1.1, 1.25, 1.5, 1.75, 2, 2.5, 3, 4, 5];
  const activeTab = async () => (await chrome.tabs.query({ active: true, lastFocusedWindow: true }))[0];
  const open = (url) => chrome.tabs.create({ url });
  const pct = (z) => Math.round(z * 100) + '%';

  async function zoomBy(dir) {
    const tab = await activeTab();
    const z = await chrome.tabs.getZoom(tab.id);
    const next = dir === 0
      ? 1
      : dir > 0
        ? ZOOM_STEPS.find((s) => s > z + 0.001) ?? z
        : [...ZOOM_STEPS].reverse().find((s) => s < z - 0.001) ?? z;
    await chrome.tabs.setZoom(tab.id, next);
    return { status: '拡大率：' + pct(next) };
  }

  return {
    newTab: () => chrome.tabs.create({}),
    newWindow: () => chrome.windows.create({}),
    incognito: () => chrome.windows.create({ incognito: true }),
    bookmarkPage: async () => {
      const tab = await activeTab();
      await chrome.bookmarks.create({ title: tab.title, url: tab.url });
    },
    openBookmarks: () => open('chrome://bookmarks'),
    openHistory: () => open('chrome://history'),
    restoreTab: () => chrome.sessions.restore(),
    clearData: () => open('chrome://settings/clearBrowserData'),
    openDownloads: () => open('chrome://downloads'),
    print: async () => {
      const tab = await activeTab();
      await chrome.scripting.executeScript({ target: { tabId: tab.id }, func: () => window.print() });
    },
    translate: async () => {
      const tab = await activeTab();
      await open('https://translate.google.com/translate?sl=auto&tl=ja&u=' + encodeURIComponent(tab.url));
    },
    copyLink: async () => {
      const tab = await activeTab();
      await navigator.clipboard.writeText(tab.url);
    },
    copyTitleLink: async () => {
      const tab = await activeTab();
      await navigator.clipboard.writeText(tab.title + '\n' + tab.url);
    },
    zoomIn: () => zoomBy(1),
    zoomOut: () => zoomBy(-1),
    zoomReset: () => zoomBy(0),
    fullscreen: async () => {
      const w = await chrome.windows.getLastFocused();
      await chrome.windows.update(w.id, { state: w.state === 'fullscreen' ? 'normal' : 'fullscreen' });
    },
    extensions: () => open('chrome://extensions'),
    gemini: () => open('https://gemini.google.com/app'),
    settings: () => open('chrome://settings'),
    help: () => open('https://support.google.com/chrome'),
    quit: async () => {
      for (const w of await chrome.windows.getAll()) await chrome.windows.remove(w.id);
    },
    toggleMode: async () => {
      const { mode = 'popup' } = await chrome.storage.local.get('mode');
      const next = mode === 'popup' ? 'overlay' : 'popup';
      await chrome.storage.local.set({ mode: next });
      await chrome.action.setPopup({ popup: next === 'popup' ? 'popup.html' : '' });
      return { status: next === 'overlay' ? '次から、ページの上に重ねて開きます' : '次から、ポップアップで開きます' };
    },
    hintZoom: async (base) => {
      try {
        const tab = await activeTab();
        return base + '（今の拡大率：' + pct(await chrome.tabs.getZoom(tab.id)) + '）';
      } catch {
        return base;
      }
    },
  };
})();
