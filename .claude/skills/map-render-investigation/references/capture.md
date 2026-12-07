# 実ゲームプレビュー撮影の仕組み

実装: `scripts/road_pattern_capture.mjs <label> [--dir docs/<調査名>] [--views classic,aerial,overview,overview-aerial] [--query "gfx=footprintAo:off"]`（道路以外の調査でもそのまま使える）

## 前提
- 入力: `<dir>/<label>/fixture.json`（MapProject）と `<dir>/<label>/metrics.json`（`cases[]` に `id`・`cx`・`cy`、任意で `x`・`y`）。計測スクリプトがこの 2 つを出力していれば撮影できる。`x`・`y`（ワールド座標）があるケースはチャンク中心ではなくその点へフォーカスする（標準カメラの視野は横 41m × 縦 23m しかないため、見たい標示の位置を直接指定する）。
- 出力:
  - `<dir>/<label>/preview_classic/<id>.png`: カメラ「標準」（ゲーム本体と同じ真上視点）。破綻の確認に**最優先で使う**
  - `<dir>/<label>/preview_overview/<id>.png`: 「自由俯瞰・標準角度」（同じ真上の角度で高度 160m）。ケース全体の見え方の確認用
  - `--views` に `aerial` を含めると `preview_aerial/`（カメラ「航空写真」、15° チルト）、`overview-aerial` を含めると `preview_overview_aerial/`（自由俯瞰・航空写真角度）も出力する。既定は `classic,overview`。**描画の見た目を変える修正は「標準」と「航空写真」の両方で確認する**
  - `--query` の文字列はプレビュー URL に追加される（例: `gfx=footprintAo:off` で機能を切った比較画像を撮る）
- ブラウザ: playwright-core はプロジェクト依存に無い。グローバル npm（`@playwright/mcp` 同梱等）から解決する。必要なら `PLAYWRIGHT_CORE=<index.js>` で指定する。同梱 Chromium のリビジョンが未インストールの場合があるため、既定ではインストール済みの Edge（`channel: 'msedge'`）を使う。`CAPTURE_BROWSER_CHANNEL=chrome` で切り替えられる。
- WebGL はヘッドレスで SwiftShader（`--use-angle=swiftshader --enable-unsafe-swiftshader`）を使う。

## 流れ（本体コードは変更しない）
1. Vite の dev サーバーを `createServer` で起動する（ポート 5199、使用中なら空きを使う）。
2. 同一オリジンの静的ファイル（`/assets/v3/asset-manifest.json`）を開き、IndexedDB `map-editor-drafts` / ストア `drafts` / キー `current_project` に fixture を書き込む。プレビューは起動時にこのエディタ下書きを読む。
3. `/?preview=1&cam=classic`（全景は `cam=free-classic`）を開く。HUD に「カメラ:」が出るまで待ち、`#app > :not(canvas)` を非表示にして HUD・カメラ選択 UI を消す。
4. ケースごとに、同じページで `new BroadcastChannel('map-preview-channel').postMessage({ type: 'MAP_PREVIEW_UPDATE', project, focusCx: cx, focusCy: cy })` を送る。これはエディタの「別タブプレビュー同期」と同じメッセージで、プレビューはシーンを再構築してチャンク中心 `((cx+0.5)*200, (cy+0.5)*200)` へフォーカスする。
5. 2.5 秒待つ（シーン再構築と、ゲーム準拠カメラの高度補間 32m→静止時 26m の収束）。その後スクリーンショットを撮る（1280×720）。

## 視野の目安
- 「標準」静止時は高度 26m・FOV 48° で、視野はおよそ横 41m × 縦 23m。注目点をチャンク中心に置き、見たい破綻がこの範囲に入るようにケースを設計する。
- 全景（高度 160m）はおよそ縦 142m。チャンク外周の自動配置ビルも写り、撮影に 1 枚 20〜40 秒かかる。

## 注意
- 撮影中に `domain/`・`src/map/`・`editor/MapEditorStore.ts` など**プレビューが import するファイルを変更すると、HMR の再読込で `Execution context was destroyed` になり撮影が止まる**。変更は撮影が終わってから行い、撮り直す。
- 撮影は 19 ケース × 2 視点で約 10 分かかる。`run_in_background` で実行し、完了を待つ間はドキュメントやプレビューが import しないファイルの作業を進める。
- 画像の確認は Read ツールで PNG を直接開く。SVG を確認するときは、ヘッドレスブラウザで `file://` の SVG を直接開いて PNG 化する（`about:blank` に埋め込むと file:// が読めない）。
