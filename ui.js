'use strict';

globalThis.SeitonUI = {
  mount(root, host, opts) {
    const menuEl = host.querySelector('#menu');
    const statusEl = host.querySelector('.status');
    const setStatus = (t) => { statusEl.textContent = t; };
    let statusSeq = 0;

    // 迷っているときだけ、説明を出す（待ち時間は tokens の menu_hint が CSS の変数で届く）
    const cssNum = (name, fallback) => {
      const v = parseInt(getComputedStyle(statusEl).getPropertyValue(name), 10);
      return Number.isFinite(v) ? v : fallback;
    };
    const DWELL_MS = cssNum('--seiton-hint-dwell-ms', 600);
    const HIDE_MS = cssNum('--seiton-hint-hide-ms', 700);
    let armed = false;
    let dwellTimer = null;
    let hideTimer = null;
    const reveal = () => statusEl.classList.add('shown');
    function hideStatus() {
      armed = false;
      clearTimeout(dwellTimer);
      statusSeq++;
      statusEl.classList.remove('shown');
      setStatus('');
    }
    function hintFor(entry) {
      clearTimeout(hideTimer);
      if (armed) { showHint(entry); return; }
      clearTimeout(dwellTimer);
      dwellTimer = setTimeout(() => { armed = true; reveal(); showHint(entry); }, DWELL_MS);
    }

    async function showHint(entry) {
      const seq = ++statusSeq;
      let text = entry.hint;
      if (entry.dyn) {
        try { text = await opts.dynHint(entry.dyn, entry.hint); } catch { /* 既定の説明を使う */ }
      }
      if (seq === statusSeq) setStatus(text);
    }

    async function invoke(entry) {
      if (entry.confirm && !confirm(entry.confirm)) return;
      try {
        const res = await opts.run(entry);
        if (res === false) return;
        if (res && res.status) { statusSeq++; reveal(); setStatus(res.status); }
        if (!entry.keep) opts.close();
      } catch (e) {
        statusSeq++;
        reveal();
        setStatus('できませんでした：' + (e && e.message ? e.message : e));
      }
    }

    function build(entries, container, depth) {
      for (const entry of entries) {
        if (entry === '-') {
          const sp = document.createElement('div');
          sp.className = 'seiton-sep sp';
          container.appendChild(sp);
          continue;
        }
        const item = document.createElement('div');
        item.className = 'item';
        const btn = document.createElement('button');
        btn.className = 'seiton-item r';
        btn.type = 'button';
        btn.setAttribute('role', 'menuitem');
        const name = document.createElement('span');
        name.textContent = entry.label;
        const tail = document.createElement('span');
        if (entry.sub) { tail.className = 'a'; tail.textContent = '▸'; }
        else { tail.className = 'k'; tail.textContent = entry.key || ''; }
        btn.append(name, tail);
        item.appendChild(btn);
        item._entry = entry;
        item._depth = depth;
        if (entry.sub) {
          const sub = document.createElement('div');
          sub.className = 'm sub seiton-menu';
          sub.setAttribute('role', 'menu');
          build(entry.sub, sub, depth + 1);
          item.appendChild(sub);
        } else {
          btn.addEventListener('click', () => invoke(entry));
        }
        btn.addEventListener('focus', () => hintFor(entry));
        container.appendChild(item);
      }
    }

    build(opts.menu, menuEl, 0);
    hideStatus();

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
      const over = sub.getBoundingClientRect().bottom - menuEl.getBoundingClientRect().bottom;
      if (over > 0) sub.style.top = (-4 - over - 1) + 'px';
    }

    function inTriangle(p, a, b, c) {
      const s = (p1, p2, p3) => (p1.x - p3.x) * (p2.y - p3.y) - (p2.x - p3.x) * (p1.y - p3.y);
      const d1 = s(p, a, b), d2 = s(p, b, c), d3 = s(p, c, a);
      return !((d1 < 0 || d2 < 0 || d3 < 0) && (d1 > 0 || d2 > 0 || d3 > 0));
    }

    function headingForSub() {
      if (!openItem || !prevPos || !lastPos) return false;
      const r = openItem.querySelector(':scope > .sub').getBoundingClientRect();
      return inTriangle(lastPos, prevPos, { x: r.left, y: r.top }, { x: r.left, y: r.bottom });
    }

    host.addEventListener('mousemove', (e) => {
      prevPos = lastPos;
      lastPos = { x: e.clientX, y: e.clientY };
      if (!armed) {
        const it = e.target.closest && e.target.closest('.item');
        clearTimeout(dwellTimer);
        if (it) hintFor(it._entry);
      }
    });

    menuEl.addEventListener('mouseover', (e) => {
      const target = e.target;
      const sub = target.closest && target.closest('.sub');
      if (sub) {
        const inner = target.closest('.item');
        if (inner) hintFor(inner._entry);
        return;
      }
      const item = target.closest && target.closest('.item');
      if (!item || item.parentElement !== menuEl) return;
      clearTimeout(closeTimer);
      clearTimeout(openTimer);
      hintFor(item._entry);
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
      clearTimeout(dwellTimer);
      closeTimer = setTimeout(() => { closeSub(); hideStatus(); }, HIDE_MS);
    });

    const levelButtons = (container) => [...container.querySelectorAll(':scope > .item > .r')];

    root.addEventListener('keydown', (e) => {
      const active = root.activeElement;
      const cur = active && active.closest ? active.closest('.item') : null;
      const container = cur ? cur.parentElement : menuEl;
      const list = levelButtons(container);
      const idx = cur ? list.indexOf(cur.querySelector(':scope > .r')) : -1;
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        const step = e.key === 'ArrowDown' ? 1 : -1;
        const next = list[(idx + step + list.length) % list.length] || list[0];
        next.focus();
        if (container === menuEl) closeSub();
      } else if (e.key === 'ArrowRight' || (e.key === 'Enter' && cur && cur._entry.sub)) {
        if (cur && cur._entry.sub) {
          e.preventDefault();
          openSub(cur);
          cur.querySelector(':scope > .sub .r').focus();
        }
      } else if (e.key === 'ArrowLeft') {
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
          opts.close();
        }
      }
    });

    return {
      setStatus,
      // 開いた直後は、メニュー全体に焦点を置く（どの項目も光らせない）。矢印キーで、最初の項目に入る
      focusFirst: () => { menuEl.tabIndex = -1; menuEl.style.outline = 'none'; menuEl.focus(); },
    };
  },
};
