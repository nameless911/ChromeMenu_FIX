'use strict';

(async () => {
  const { mode = 'popup' } = await chrome.storage.local.get('mode');
  const actions = globalThis.SEITON_ACTIONS;
  globalThis.SeitonUI.mount(document, document.querySelector('.root'), {
    menu: globalThis.seitonMenuData(mode),
    defaultHint: globalThis.SEITON_DEFAULT_HINT,
    close: () => window.close(),
    dynHint: (dyn, base) => actions.hintZoom(base),
    run: (entry) => actions[entry.id](),
  });
})();
