# Seiton メニュー（Chrome 拡張）

Chrome のメニューを、Seiton UI の決まりに沿って作り直した、もう一つのメニュー。ポップアップと、ページに重ねて描く方式を切り替えられる。

- 見た目の数値は `seiton-menu.css`。`seiton-ui` の `dist/seiton-menu.browser-extension.css` の複製なので、直接は直さない。
- 数値を直すときは、`seiton-ui` の `tokens/seiton.tokens.json` を直し、`python tools/gen_tokens.py --write` で作り直してから、複製し直す。
- この拡張機能だけの配置は `menu.css` に書く。

```powershell
Copy-Item ..\seiton-ui\dist\seiton-menu.browser-extension.css .\seiton-menu.css
```

読み込み：`chrome://extensions` →「デベロッパー モード」→「パッケージ化されていない拡張機能を読み込む」。
