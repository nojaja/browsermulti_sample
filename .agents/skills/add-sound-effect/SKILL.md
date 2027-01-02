---
name: add-sound-effect
description: 外部効果音（Pixabay 等）をプロジェクトへ追加し、アセットパイプライン・ゲーム内再生・テスト・GitHub Pages (gh-pages) 事前配置までを一貫して行う手順。新しい効果音（SE）を追加するときに使用する。
---

# 効果音（SE）追加ガイド

このプロジェクトでは、`public/assets/` および `assets_src/audio/` が `.gitignore` で除外されているため、外部から取得した効果音ファイルは GitHub Pages 用ブランチ（`gh-pages`）に事前配置し、CI（`.github/workflows/build-and-deploy.yml`）で復元・維持する方式を採用している。

## 1. 元音声ファイルの配置
1. 外部サイト（Pixabay 等）から効果音ファイルを取得する（自動取得が 403 やボット対策でブロックされる場合は、ユーザーにブラウザでダウンロードして `assets_src/audio/` へ配置してもらう）。
2. クレジット表記用に **タイトル・作者名・ソース URL・ライセンス種別** を控える。
3. ローカル環境では `assets_src/audio/` に元ファイルを配置する。
   - 22050Hz Mono WAV で `-12 LUFS` 正規化したい場合は、事前分割/変換した `.wav` を `assets_src/audio/` に置く（`mode: 'normalize_wav'`）。
   - `.mp3` をそのまま利用する場合は、`assets_src/audio/` に `.mp3` を置く（`mode: 'copy'`）。Web Audio API の `decodeAudioData` は MP3 に標準対応している。

## 2. アセットパイプラインへの登録 (`scripts/generate_audio_assets.mjs`)
1. `scripts/generate_audio_assets.mjs` 内の `EXTERNAL_SE_ASSETS` 配列に新しいエントリを 1 件追加する。
   ```js
   {
     relPath: 'assets/sfx/<出力ファイル名>',
     srcFile: '<assets_src/audio/内の元ファイル名>',
     mode: 'copy', // または 'normalize_wav'
     sourceName: 'Pixabay (<タイトル>)',
     sourceUrl: '<ソースURL>',
     author: '<作者名>',
     licenseType: 'Pixabay Content License',
     attributionRequired: 'false',
     modificationAllowed: 'true',
     notes: '<用途メモ>',
   }
   ```
2. `npm run assets:build` を実行し、以下が正常に生成・更新されることを確認する。
   - `public/assets/sfx/<出力ファイル名>`
   - `public/assets/credits.json`
   - `assets_manifest.csv`

> [!NOTE]
> `EXTERNAL_SE_ASSETS` の共通処理は、`assets_src/audio/` に元ファイルが無い場合でも `public/assets/sfx/`（CI で `gh-pages` から復元されたファイル）が存在すれば自動的にそれを利用し、`credits.json` と `assets_manifest.csv` に登録する。両方存在しない場合は警告を出してスキップする。

## 3. ゲーム内の再生処理実装
1. **`src/engine/AudioEngine.ts`**
   - `AUDIO_ASSET_PATHS` に `'sfx/<キー名>': 'assets/sfx/<出力ファイル名>'` を追加する。
   - 再生メソッド（例: `playXxx(...)`）を追加する。必要に応じて連打抑制クールダウン（例: `80ms`）、距離減衰、および未ロード/デコード前のためのプロシージャルフォールバック（`playBufferOrFallback`）を実装する。
2. **`src/game/WorldState.ts` / `src/game/npc/*.ts`**
   - イベント型（例: `XxxAudioEvent`）と `readonly recentXxx: XxxAudioEvent[] = [];` を `WorldState` に追加し、`step()` 冒頭で `length = 0` にクリアする。
   - 対象イベント発生箇所で `recentXxx.push(...)` する。
3. **`src/app/GameApp.ts`**
   - `this.world.step(fixedDt)` の後にある効果音再生ループで `this.world.recentXxx` を走査し、聴取範囲内であれば `this.audio.playXxx(...)` を呼び出す。

## 4. テストの追加（CI 互換ルール）
`tests/sfx_assets_and_run_over.test.ts` などにテストを追加する際、**外部音声ファイルの実在チェックを無条件で `expect(fs.existsSync(...)).toBe(true)` にしてはいけない**。
PR 時や `gh-pages` への事前配置前に GitHub Actions が実行されると、`public/assets/sfx/<ファイル名>` が存在せずテストが失敗するためである。

- **実ファイル・`credits.json` の検証**: 必ず `if (fs.existsSync(filePath))` でガードする。
  ```ts
  const sfxPath = path.join(process.cwd(), 'public', 'assets/sfx/<出力ファイル名>');
  if (fs.existsSync(sfxPath)) {
    expect(fs.statSync(sfxPath).size).toBeGreaterThan(0);
    // credits.json の検証など
  }
  ```
- **`AUDIO_ASSET_PATHS` 登録・`AudioEngine` モック再生・`WorldState` イベント記録のテスト**: ファイル有無に依存しないため無条件で実行する。

## 5. ローカル検証
以下をすべて実行してエラーがないことを確認する。
```powershell
npm run assets:build
npm test
npm run build
```

## 6. GitHub Pages (`gh-pages`) ブランチへの事前配置
`.github/workflows/build-and-deploy.yml` は `gh-pages` ブランチの `assets/` 配下を `public/assets/` へ復元してからビルド・テストを行うため、ワークフロー自体の修正は不要。
新しい効果音を本番（GitHub Pages）および CI で有効にするには、`gh-pages` ブランチの `assets/sfx/<出力ファイル名>` にファイルを事前配置しておく。

```bash
# 例: 一時 worktree を使って gh-pages ブランチへ効果音ファイルを配置する
git worktree add _gh_pages_tmp gh-pages
mkdir -p _gh_pages_tmp/assets/sfx
cp public/assets/sfx/<出力ファイル名> _gh_pages_tmp/assets/sfx/
cd _gh_pages_tmp
git add assets/sfx/<出力ファイル名>
git commit -m "chore: add sfx/<出力ファイル名> to gh-pages assets"
git push origin gh-pages
cd ..
git worktree remove _gh_pages_tmp
```
