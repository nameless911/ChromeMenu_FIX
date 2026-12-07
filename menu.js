'use strict';

globalThis.SEITON_DEFAULT_HINT = '項目に合わせると、ここに説明が出ます。▸ は奥に続く印です。';

globalThis.seitonMenuData = function (mode) {
  const toggle = mode === 'overlay'
    ? { id: 'toggleMode', label: 'ポップアップ方式に戻す', keep: true, hint: 'ポップアップ方式に戻します（次回から）' }
    : { id: 'toggleMode', label: '重ねて描く方式にする', keep: true, hint: 'ページの上に直接描きます。外枠が無くなります' };

  return [
    { id: 'newTab', label: '新しいタブ', key: 'Ctrl+T', hint: '空のタブを開きます' },
    { id: 'newWindow', label: '新しいウィンドウ', key: 'Ctrl+N', hint: '空のウィンドウを開きます' },
    { id: 'incognito', label: 'シークレット ウィンドウ', key: 'Ctrl+Shift+N', hint: '履歴を残さない窓を開きます（初回は許可が要ります）' },
    '-',
    {
      label: 'ブックマーク', hint: 'ページを登録する、登録したものを開く',
      sub: [
        { id: 'bookmarkPage', label: 'このページを登録', key: 'Ctrl+D', hint: '今のページをブックマークに登録します' },
        { id: 'openBookmarks', label: '一覧を開く', key: 'Ctrl+Shift+O', hint: 'ブックマークの一覧を新しいタブで開きます' },
      ],
    },
    {
      label: '履歴', hint: '見たページを開き直す、履歴を消す',
      sub: [
        { id: 'openHistory', label: '一覧を開く', key: 'Ctrl+H', hint: '見たページの一覧を新しいタブで開きます' },
        { id: 'restoreTab', label: 'タブを戻す', key: 'Ctrl+Shift+T', hint: '最後に閉じたタブや窓を元に戻します' },
        '-',
        { id: 'clearData', label: '消す', key: 'Ctrl+Shift+Del', hint: '閲覧履歴やキャッシュを消す画面を開きます' },
      ],
    },
    { id: 'openDownloads', label: 'ダウンロード', key: 'Ctrl+J', hint: 'ダウンロードの一覧を新しいタブで開きます' },
    '-',
    { id: 'print', label: '印刷', key: 'Ctrl+P', hint: '今のページの印刷画面を開きます' },
    { id: 'translate', label: '翻訳', hint: '日本語にして Google 翻訳で開きます（アドレスを送ります）' },
    {
      label: '共有', hint: 'ページのリンクをコピーする',
      sub: [
        { id: 'copyLink', label: 'リンクをコピー', hint: '今のページのアドレスをコピーします' },
        { id: 'copyTitleLink', label: 'タイトルとリンクをコピー', hint: '題名とアドレスを 2 行でコピーします' },
      ],
    },
    '-',
    {
      label: '表示', dyn: 'zoom', hint: '拡大・縮小、全画面表示',
      sub: [
        { id: 'zoomIn', label: '拡大', key: 'Ctrl++', keep: true, hint: '一段階大きくします（続けて押せます）' },
        { id: 'zoomOut', label: '縮小', key: 'Ctrl+-', keep: true, hint: '一段階小さくします（続けて押せます）' },
        { id: 'zoomReset', label: '元の大きさ', key: 'Ctrl+0', keep: true, hint: '拡大率を 100% に戻します' },
        '-',
        { id: 'fullscreen', label: '全画面表示', key: 'F11', hint: '全画面にします。もう一度で元に戻します' },
      ],
    },
    {
      label: 'ツール', hint: '拡張機能の管理、AI への質問、表示方式',
      sub: [
        { id: 'extensions', label: '拡張機能', hint: '拡張機能の一覧を新しいタブで開きます' },
        { id: 'gemini', label: 'AI に質問', hint: 'Gemini を新しいタブで開きます' },
        toggle,
      ],
    },
    '-',
    { id: 'settings', label: '設定', key: 'Ctrl+,', hint: 'Chrome の設定を新しいタブで開きます' },
    { id: 'help', label: 'ヘルプ', key: 'F1', hint: 'Chrome の使い方のページを新しいタブで開きます' },
    { id: 'quit', label: '終了', confirm: 'すべてのウィンドウを閉じて、Chrome を終了します。', hint: 'すべてのウィンドウを閉じて、Chrome を終了します' },
  ];
};
