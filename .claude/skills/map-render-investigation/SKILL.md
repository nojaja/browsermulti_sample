---
name: map-render-investigation
description: >-
  マップ（v3 MapProject）のレンダリング・ジオメトリ破綻を、パターン集フィクスチャ・実装非依存の計測・実ゲームプレビュー（カメラ「標準」）撮影で可視化し、
  修正案の提示 → 仕様化 → TDD 実装 → before/after 比較 QA まで進める手順。
  道路・交差点・曲線に限らず、建物配置・地形の段差・デカール・沿道オブジェクト・高架など、マップ描画の破綻調査や修正前後の比較を依頼されたときに使用する。
---

# マップ描画の破綻調査・修正スキル

描画の破綻を「再現できる最小パターン集」に落とし、**数値（計測）と画像（実ゲームプレビュー）の両方**で修正前後を比べられる状態にしてから直す。
道路の曲線・交差点の改修（`docs/artifacts/road_patterns/`、仕様 `docs/spec/map/road_geometry_and_junction_spec.md`）で実施した手順を汎用化したもの。

参照実装（道路版。新しい調査ではこれを複製して対象に合わせる）:

| 役割 | ファイル |
|---|---|
| パターン集フィクスチャ | `tests/road_patterns/roadPatternFixture.ts` |
| 実装非依存の計測 | `tests/road_patterns/roadPatternMetrics.ts` |
| 計測＋上面 SVG＋summary.md 出力 | `tests/road_patterns/roadPatternReport.ts`（実行: `scripts/road_pattern_report.mjs`） |
| 実ゲームプレビュー撮影（汎用） | `scripts/road_pattern_capture.mjs <label> [--dir docs/<調査名>]` |
| before/after 比較 HTML（汎用） | `scripts/road_pattern_compare.mjs before after [--dir docs/<調査名>]` |
| 回帰テスト | `tests/road_patterns/road_patterns.test.ts` |

詳細は `references/` を読むこと。
- `references/capture.md`: 撮影の仕組み（IndexedDB 下書き・BroadcastChannel・カメラ）と運用上の注意
- `references/metrics.md`: 実装非依存の計測指標の作り方と、対象別の指標例
- `references/pitfalls.md`: この手順で実際に起きた失敗と回避策

## 進め方

ユーザーとの合意点は 2 回ある。**① 修正案の確認（手順 5 の後）** と **② 実装・QA の完了報告**。①の前にプロダクトコードを変更しない。

### 1. 現状の把握
- 破綻している描画の生成経路を読む。入口は `src/map/V3SceneBuilder.ts`（`populateV3SceneGroup`）→ `src/map/V3RuntimeBridge.ts`（`buildPreviewSceneDescriptor`）→ `domain/`（道路 `domain/road/`、配置 `domain/placement/`、地形 `domain/terrain/`）。
- 同じ計算（中心線・占有判定など）が複数箇所に重複していないか `Grep` で確認する。重複は見た目と当たり判定・配置のずれの原因になる。
- 参考実装（サンプルリポジトリ等）が指定された場合は、対応する関数単位で「何をしているか」と「当プロジェクトのどの欠陥に効くか」を対応表にする。

### 2. パターン集フィクスチャを作る
- `tests/<調査名>/<調査名>Fixture.ts` に **1 ケース = 1 チャンク（200m 四方）** で並べ、**注目点を必ずチャンク中心に置く**。プレビューは BroadcastChannel の `focusCx/focusCy` でチャンク中心へしかフォーカスできないため、本体コードを変えずに全ケースを撮影できる。
- 1 行 4 ケース、行数はケース数から自動計算する。地形は平坦、ゾーニング・オブジェクトは空を既定にし、調査対象だけを置く。
- ケースには `id`（ファイル名）・`title`・`focus`（何を確認するか）を持たせる。典型・境界値・組み合わせ（例: 直線/曲線 × 交差/単独 × 幅違い × 度数）を網羅する。
- エディタ操作時に正規化される性質のもの（例: ノード無し交差の自動ノード化）は、ケースに「エディタと同じ正規化を適用する」フラグを持たせて after に反映する。

### 3. 実装非依存の計測を作る
- 生成実装を呼ばずに、**入力データから独立に「理想形状」を求め**、出力メッシュ（三角形配列）を 0.25m グリッドにラスタライズして差分を面積（m²）や個数で数える。詳細と指標例は `references/metrics.md`。
- 出力: `<dir>/<label>/fixture.json`（撮影用 MapProject）、`metrics.json`（cases[].id/cx/cy と指標）、`summary.md`（表）、`svg/<id>.svg`（素の上面図）、`svg/<id>_diag.svg`（破綻箇所を色分けしたオーバーレイ）。
- 計測の妥当性は、**明らかに正常なケースで 0 近くになるか**で検証する（例: 単独の直線道路の端に偽の欠けが出ないか）。

### 4. before を取得する（旧コードのまま）
```sh
node scripts/<調査名>_report.mjs before          # 計測・SVG・fixture.json
node scripts/road_pattern_capture.mjs before --dir docs/<調査名>   # 撮影（全景を含め 10 分前後）
```
- 撮影はバックグラウンド実行（`run_in_background`）にし、**撮影中はプレビューが import するファイル（`domain/`・`src/map/`・`editor/MapEditorStore.ts` 等）を変更しない**（Vite の HMR でページが再読込され撮影が壊れる、または混ざる）。
- ケースを追加・計測を変えたら、**プロダクトコードを変更する前に** before を取り直す。修正後に before を作り直すと旧挙動を再現できない。

### 5. 修正案を提示して止まる
- `docs/<調査名>/fix_proposal.md` に: 計測結果の要約 → 原因（症状・画像・コード根拠の対応表）→ 参考実装との対応表 → 段階的な修正案 → **ユーザーに決めてもらう点（選択肢と推奨）** → 再取得手順。
- チャットでは要点と判断事項だけを返し、ユーザーの決定を待つ。

### 6. 仕様化 → TDD で実装
- 決定を反映した詳細仕様を `docs/spec/` に新規作成し、上位仕様・E2E/エッジケース仕様・移行課題・`docs/spec/README.md` の該当箇所を更新する。
- RED: 新 API はスタブ（`throw new Error('not implemented')`）を置き、単体テストと**フィクスチャ計測の回帰テスト（目標値つき）**を先に書いて失敗を確認する。
- GREEN: 実装。目標値の例外（意図した形状変化など）は理由とともに仕様の表に書き、テストと一致させる。
- 既存テストの期待値が新仕様と矛盾する場合のみ、理由をコメントで残して直す。

### 7. QA（実装完了後にまとめて）
1. 全テストを実行し、**着手前に記録したベースラインの失敗一覧と差分比較**して「新規失敗 0」を確認する（既存の失敗は別問題として報告）。
2. `npx tsc --noEmit -p .`、変更ファイルの `npx eslint`（HEAD 版と件数比較: `git show HEAD:<f> | npx eslint --stdin --stdin-filename <f>`）、depcruise、jscpd、`vite build`（出力先は作業用ディレクトリ）。
3. 既存マップ（`assets/map/v3/*.json`）全件で生成し、NaN・処理時間・警告内訳を確認する。
4. after を計測・撮影し、`compare.html` を生成して画像を目視確認する（標準カメラの画像を最優先で確認）。
```sh
node scripts/<調査名>_report.mjs after
node scripts/road_pattern_capture.mjs after --dir docs/<調査名>
node scripts/road_pattern_compare.mjs before after --dir docs/<調査名>
```

### 8. 報告
- before → after の指標合計表、方針ごとの実装内容、仕様書の変更、QA 結果（新規失敗 0・lint の増減・既存の問題）、残課題、注意点（インデックスの状態など）を簡潔に返す。
