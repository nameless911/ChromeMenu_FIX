'use strict';

(() => {
  const ID = 'seiton-menu-host';
  const existing = document.getElementById(ID);
  if (existing) {
    if (existing._seitonClose) existing._seitonClose();
    else existing.remove();
    return;
  }

  (async () => {
    const { mode = 'popup' } = await chrome.storage.local.get('mode');
    const reply = await chrome.runtime.sendMessage({ type: 'css' });
    if (!reply || reply.error) throw new Error(reply && reply.error);

    if (!document.getElementById('seiton-menu-font')) {
      const font = document.createElement('style');
      font.id = 'seiton-menu-font';
      font.textContent = '@font-face{font-family:"Seiton JP";src:local("Yu Gothic UI"),local("Yu Gothic UI Regular"),local("YuGothicUI-Regular");unicode-range:U+3000-30FF,U+3400-9FFF,U+FF00-FFEF;}';
      document.documentElement.appendChild(font);
    }

    const host = document.createElement('div');
    host.id = ID;
    host.style.cssText = 'all:initial;position:fixed;top:8px;right:16px;z-index:2147483647;';
    const shadow = host.attachShadow({ mode: 'closed' });
    shadow.innerHTML = '<style></style><div class="root"><div id="menu" class="m seiton-menu" role="menu"></div><div class="status seiton-status" role="status"></div></div>';
    shadow.querySelector('style').textContent = reply.text;

    const onOutside = (e) => { if (!host.contains(e.target)) close(); };
    const onKey = (e) => { if (e.key === 'Escape') close(); };
    function close() {
      document.removeEventListener('mousedown', onOutside, true);
      document.removeEventListener('keydown', onKey, true);
      host.remove();
    }
    host._seitonClose = close;

    const send = async (msg) => {
      const r = await chrome.runtime.sendMessage(msg);
      if (r && r.error) throw new Error(r.error);
      return r;
    };

    document.documentElement.appendChild(host);
    const ui = globalThis.SeitonUI.mount(shadow, shadow.querySelector('.root'), {
      menu: globalThis.seitonMenuData(mode),
      defaultHint: globalThis.SEITON_DEFAULT_HINT,
      close,
      dynHint: async (dyn, base) => (await send({ type: 'zoomHint', base })).text,
      run: async (entry) => {
        if (entry.id === 'copyLink') {
          await navigator.clipboard.writeText(location.href);
          return;
        }
        if (entry.id === 'copyTitleLink') {
          await navigator.clipboard.writeText(document.title + '\n' + location.href);
          return;
        }
        return (await send({ type: 'run', id: entry.id })).result;
      },
    });
    document.addEventListener('mousedown', onOutside, true);
    document.addEventListener('keydown', onKey, true);
    ui.focusFirst();
  })().catch((e) => console.error('Seiton メニュー:', e));
})();
