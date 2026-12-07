'use strict';

const ZOOM_STEPS = [0.25, 0.33, 0.5, 0.67, 0.75, 0.8, 0.9, 1, 1.1, 1.25, 1.5, 1.75, 2, 2.5, 3, 4, 5];
const DEFAULT_HINT = 'Chrome のメニューです。項目に合わせると、ここに説明が出ます。◂ は左に奥が続く印です。';

const statusEl = document.getElementById('status');
const menuEl = document.getElementById('menu');

const activeTab = async () => (await chrome.tabs.query({ active: true, currentWindow: true }))[0];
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
  setStatus('拡大率：' + pct(next));
}

async function zoomHint(text) {
  try {
    const tab = await activeTab();
    return text + '（今の拡大率：' + pct(await chrome.tabs.getZoom(tab.id)) + '）';
  } catch {
    return text;
  }
}

async function toggleFullscreen() {
  const w = await chrome.windows.getCurrent();
  await chrome.windows.update(w.id, { state: w.state === 'fullscreen' ? 'normal' : 'fullscreen' });
}

async function copyLink(withTitle) {
  const tab = await activeTab();
  await navigator.clipboard.writeText(withTitle ? tab.title + '\n' + tab.url : tab.url);
}

async function printPage() {
  const tab = await activeTab();
  await chrome.scripting.executeScript({ target: { tabId: tab.id }, func: () => window.print() });
}

async function bookmarkPage() {
  const tab = await activeTab();
  await chrome.bookmarks.create({ title: tab.title, url: tab.url });
}

async function translatePage() {
  const tab = await activeTab();
  await open('https://translate.google.com/translate?sl=auto&tl=ja&u=' + encodeURIComponent(tab.url));
}

async function quitAll() {
  if (!confirm('すべてのウィンドウを閉じて、Chrome を終了します。')) return false;
  for (const w of await chrome.windows.getAll()) await chrome.windows.remove(w.id);
}

const MENU = [
  { label: '新しいタブ', key: 'Ctrl+T', hint: '空のタブを開きます', run: () => chrome.tabs.create({}) },
  { label: '新しいウィンドウ', key: 'Ctrl+N', hint: '空のウィンドウを開きます', run: () => chrome.windows.create({}) },
  {
    label: 'シークレット ウィンドウ', key: 'Ctrl+Shift+N',
    hint: '履歴を残さないウィンドウを開きます（拡張機能の詳細で、シークレット モードでの実行を許可すると使えます）',
    run: () => chrome.windows.create({ incognito: true }),
  },
  '-',
  {
    label: 'ブックマーク', hint: 'ページを登録する、登録したものを開く',
    sub: [
      { label: 'このページを登録', key: 'Ctrl+D', hint: '今のページをブックマークに登録します', run: bookmarkPage },
      { label: 'ブックマークを開く', key: 'Ctrl+Shift+O', hint: 'ブックマークの一覧を新しいタブで開きます', run: () => open('chrome://bookmarks') },
    ],
  },
  {
    label: '履歴', hint: '見たページを開き直す、履歴を消す',
    sub: [
      { label: '履歴を開く', key: 'Ctrl+H', hint: '見たページの一覧を新しいタブで開きます', run: () => open('chrome://history') },
      { label: '閉じたタブを開き直す', key: 'Ctrl+Shift+T', hint: '最後に閉じたタブやウィンドウを元に戻します', run: () => chrome.sessions.restore() },
      '-',
      { label: '履歴を消す', key: 'Ctrl+Shift+Del', hint: '閲覧履歴やキャッシュを消す画面を開きます', run: () => open('chrome://settings/clearBrowserData') },
    ],
  },
  { label: 'ダウンロード', key: 'Ctrl+J', hint: 'ダウンロードした一覧を新しいタブで開きます', run: () => open('chrome://downloads') },
  '-',
  { label: '印刷', key: 'Ctrl+P', hint: '今のページの印刷画面を開きます', run: printPage },
  { label: '翻訳', hint: '今のページを Google 翻訳で日本語にして、新しいタブで開きます（ページのアドレスを Google に送ります）', run: translatePage },
  {
    label: '共有', hint: 'ページのリンクをコピーする',
    sub: [
      { label: 'リンクをコピー', hint: '今のページのアドレスをクリップボードに入れます', run: () => copyLink(false) },
      { label: 'タイトルとリンクをコピー', hint: '今のページの題名とアドレスを 2 行でクリップボードに入れます', run: () => copyLink(true) },
    ],
  },
  '-',
  {
    label: '表示', hint: () => zoomHint('拡大・縮小、全画面表示を切り替えます'),
    sub: [
      { label: '拡大', key: 'Ctrl++', keep: true, hint: '一段階大きくします（続けて押せます）', run: () => zoomBy(1) },
      { label: '縮小', key: 'Ctrl+-', keep: true, hint: '一段階小さくします（続けて押せます）', run: () => zoomBy(-1) },
      { label: '元の大きさ', key: 'Ctrl+0', keep: true, hint: '拡大率を 100% に戻します', run: () => zoomBy(0) },
      '-',
      { label: '全画面表示', key: 'F11', hint: '全画面にします。もう一度で元に戻します', run: toggleFullscreen },
    ],
  },
  {
    label: 'ツール', hint: '拡張機能の管理、AI への質問',
    sub: [
      { label: '拡張機能', hint: '拡張機能の一覧を新しいタブで開きます', run: () => open('chrome://extensions') },
      { label: 'AI に質問', hint: 'Gemini を新しいタブで開きます', run: () => open('https://gemini.google.com/app') },
    ],
  },
  '-',
  { label: '設定', key: 'Ctrl+,', hint: 'Chrome の設定を新しいタブで開きます', run: () => open('chrome://settings') },
  { label: 'ヘルプ', key: 'F1', hint: 'Chrome の使い方のページを新しいタブで開きます', run: () => open('https://support.google.com/chrome') },
  { label: '終了', hint: 'すべてのウィンドウを閉じて、Chrome を終了します', run: quitAll },
];

let statusSeq = 0;
function setStatus(text) { statusEl.textContent = text; }

async function showHint(hint) {
  const seq = ++statusSeq;
  const text = typeof hint === 'function' ? await hint() : hint;
  if (seq === statusSeq) setStatus(text);
}
function resetHint() { statusSeq++; setStatus(DEFAULT_HINT); }

async function invoke(entry) {
  try {
    const result = await entry.run();
    if (result === false) return;
    if (!entry.keep) window.close();
  } catch (e) {
    setStatus('できませんでした：' + (e && e.message ? e.message : e));
  }
}

function build(entries, container, depth) {
  for (const entry of entries) {
    if (entry === '-') {
      const sp = document.createElement('div');
      sp.className = 'sp';
      container.appendChild(sp);
      continue;
    }
    const item = document.createElement('div');
    item.className = 'item';
    const btn = document.createElement('button');
    btn.className = 'r';
    btn.type = 'button';
    btn.setAttribute('role', 'menuitem');
    const name = document.createElement('span');
    name.textContent = entry.label;
    const tail = document.createElement('span');
    if (entry.sub) { tail.className = 'a'; tail.textContent = '◂'; }
    else { tail.className = 'k'; tail.textContent = entry.key || ''; }
    btn.append(name, tail);
    item.appendChild(btn);
    item._entry = entry;
    item._depth = depth;
    if (entry.sub) {
      const sub = document.createElement('div');
      sub.className = 'm sub';
      sub.setAttribute('role', 'menu');
      build(entry.sub, sub, depth + 1);
      item.appendChild(sub);
    } else {
      btn.addEventListener('click', () => invoke(entry));
    }
    btn.addEventListener('focus', () => showHint(entry.hint));
    container.appendChild(item);
  }
}

build(MENU, menuEl, 0);
resetHint();

let openItem = null;
let openTimer = null;
let closeTimer = null;
let prevPos = null;
let lastPos = null;

function closeSub() {
  if (openItem) openItem.classList.remove('on');
  openItem = null;
}

function openSub(item) {
  if (openItem === item) return;
  closeSub();
  item.classList.add('on');
  openItem = item;
  const sub = item.querySelector(':scope > .sub');
  sub.style.top = '';
  const menuBottom = menuEl.getBoundingClientRect().bottom;
  const over = sub.getBoundingClientRect().bottom - menuBottom;
  if (over > 0) sub.style.top = (-3 - over) + 'px';
}

function inTriangle(p, a, b, c) {
  const s = (p1, p2, p3) => (p1.x - p3.x) * (p2.y - p3.y) - (p2.x - p3.x) * (p1.y - p3.y);
  const d1 = s(p, a, b), d2 = s(p, b, c), d3 = s(p, c, a);
  return !((d1 < 0 || d2 < 0 || d3 < 0) && (d1 > 0 || d2 > 0 || d3 > 0));
}

function headingForSub() {
  if (!openItem || !prevPos || !lastPos) return false;
  const r = openItem.querySelector(':scope > .sub').getBoundingClientRect();
  return inTriangle(lastPos, prevPos, { x: r.right, y: r.top }, { x: r.right, y: r.bottom });
}

document.addEventListener('mousemove', (e) => {
  prevPos = lastPos;
  lastPos = { x: e.clientX, y: e.clientY };
});

menuEl.addEventListener('mouseover', (e) => {
  const item = e.target.closest('.item');
  if (!item || item.parentElement !== menuEl) return;
  clearTimeout(closeTimer);
  clearTimeout(openTimer);
  showHint(item._entry.hint);
  const hasSub = !!item._entry.sub;
  const switchNow = () => {
    if (!item.matches(':hover')) return;
    if (hasSub) openSub(item); else closeSub();
  };
  if (openItem && openItem !== item && headingForSub()) {
    openTimer = setTimeout(switchNow, 150);
  } else if (hasSub) {
    openTimer = setTimeout(switchNow, 150);
  } else {
    closeSub();
  }
});

menuEl.addEventListener('mouseleave', () => {
  clearTimeout(openTimer);
  clearTimeout(closeTimer);
  closeTimer = setTimeout(() => { closeSub(); resetHint(); }, 700);
});

menuEl.addEventListener('mouseover', (e) => {
  const sub = e.target.closest('.sub');
  if (sub) {
    const item = e.target.closest('.item');
    if (item && !item._entry.sub) showHint(item._entry.hint);
  }
});

function levelButtons(container) {
  return [...container.querySelectorAll(':scope > .item > .r')];
}

document.addEventListener('keydown', (e) => {
  const cur = document.activeElement && document.activeElement.closest('.item');
  const container = cur ? cur.parentElement : menuEl;
  const list = levelButtons(container);
  const idx = cur ? list.indexOf(cur.querySelector(':scope > .r')) : -1;
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    e.preventDefault();
    const step = e.key === 'ArrowDown' ? 1 : -1;
    const next = list[(idx + step + list.length) % list.length] || list[0];
    next.focus();
    const item = next.parentElement;
    if (container === menuEl) closeSub();
    if (item._entry.sub && container === menuEl) { /* 開くのは → か Enter */ }
  } else if (e.key === 'ArrowLeft' || (e.key === 'Enter' && cur && cur._entry.sub)) {
    if (cur && cur._entry.sub) {
      e.preventDefault();
      openSub(cur);
      cur.querySelector(':scope > .sub .r').focus();
    }
  } else if (e.key === 'ArrowRight') {
    if (cur && cur._depth === 1) {
      e.preventDefault();
      const parent = cur.parentElement.parentElement;
      closeSub();
      parent.querySelector(':scope > .r').focus();
    }
  } else if (e.key === 'Escape') {
    if (cur && cur._depth === 1) {
      e.preventDefault();
      const parent = cur.parentElement.parentElement;
      closeSub();
      parent.querySelector(':scope > .r').focus();
    } else {
      window.close();
    }
  }
});
