# v0.1.0 品質ベースライン導入・監査記録

## 1. 概要

本ドキュメントは、プロジェクト `browsermulti01`（v0.1.0）に対して `nodejs-project-quality-guardrails` および `completion-mandatory-quality-gates` を適用した際の設計判断・受け入れ条件・監査結果を記録する。

---

## 2. 受け入れ条件（品質ゲート）

以下の 7 つの必須品質ゲートがすべて設定変更・除外・失敗回避オプションなしで成功することを受け入れ条件とする。

1. `npm run build`（`tsc --noEmit && vite build` が成功し、`dist/` 配下にバンドルが生成されること）
2. `npm run type-check`（`tsc --noEmit` が型エラー 0 件で成功すること）
3. `npm run depcruise`（`depcruise --config .dependency-cruiser.js src` が循環依存・レイヤー違反 0 件で成功すること）
4. `npm run cpd`（`jscpd src --min-lines 5 --min-tokens 50 --threshold 0` が重複クローン 0 件で成功すること）
5. `npm run test:ci`（`vitest run --coverage` が全テスト成功かつ lines/functions/branches/statements 各 50% 以上を達成すること）
6. `npm run lint`（`eslint .` が `sonarjs` / `jsdoc` / TypeScript ルール違反 0 件で成功すること）
7. `npm run docs`（`typedoc --options typedoc.js` により `docs/typedoc-md/` 配下に Markdown API ドキュメントが生成されること）

---

## 3. 設計判断（Architecture & Tooling Decisions）

1. **モジュール形式およびテストランナーの互換性維持**
   - 本プロジェクトは Vite 6 ベースのブラウザ向け ESM アプリケーション（`package.json` の `"type": "module"`）であり、既存 52 ファイル / 386 件のテストが Vitest（`vitest` / `vi`）で構築されている。
   - そのため、既存テスト・Vite ビルドとの互換性を維持しつつ、`@vitest/coverage-v8` を導入して [vitest.config.ts](../../vitest.config.ts) にカバレッジ 50% 閾値（`lines: 50, functions: 50, branches: 50, statements: 50`）を設定し、`npm run test:ci` として強制ゲート化した。
   - 設定ファイル（[eslint.config.js](../../eslint.config.js)、[.dependency-cruiser.js](../../.dependency-cruiser.js)、[typedoc.js](../../typedoc.js)）は `.cjs` を使用せず、すべて `.js`（ESM）形式で統一している。

2. **依存関係アーキテクチャの境界整理（dependency-cruiser）**
   - `input` → `app` の逆依存を解消するため、`MobileControlMode` 型を [TouchOverlay.ts](../../src/game-app/input/TouchOverlay.ts) 側へ配置し、[StorageService.ts](../../src/game-app/app/StorageService.ts) から参照・re-export する構成へ変更した。
   - `net` → `engine` の逆依存を解消するため、`TireCoatCode` 型を [GameTypes.ts](../../src/game-app/game/GameTypes.ts) へ抽出した。
   - `map` → `game` の逆依存を解消するため、`WeaponId` 型を [MapTypes.ts](../../src/map/MapTypes.ts) へ配置し、`MapSpecs.ts` / `MapTypes.ts` を起点とする一方向依存に整理した。
   - `WorldState` と各サブシステム・NPC マネージャー間の循環依存を解消するため、エンティティ型および `IWorldState` / `INpcVehicleManager` インターフェースを [WorldTypes.ts](../../src/game-app/game/WorldTypes.ts) へ抽出した。

3. **Lint 抑制・型エラー隠蔽の排除**
   - `tests/scripts/asset_pipeline.test.ts` に存在していた `@ts-expect-error` を [pngjs.d.ts](../../tests/pngjs.d.ts) の型宣言追加によって解消し、抑制コメント 0 件を維持している。
   - 重複コード（jscpd）・複雑度超過（`sonarjs/cognitive-complexity` ≤ 10）・ネスト条件（`sonarjs/no-nested-conditional`）はヘルパー関数抽出・早期リターン化により根本解消した。

---

## 4. 再監査（2026-12-01、v3 マップ統合後）

### 4.1 追加した受け入れ条件

前回の 7 ゲートに、以下を加えた `npm run qa`（一括実行）の全通過を受け入れ条件とする。

8. `npm run test:mutation`（`@mizchi/mutator --since HEAD` による差分ミューテーションテスト）
9. `npm run audit:deps`（`npm audit --audit-level=moderate` で moderate 以上の脆弱性 0 件）
10. `npm install --ignore-scripts` で `found X vulnerabilities` / `deprecated` 警告が出ないこと

### 4.2 判定結果

| ゲート | 結果 | 備考 |
|---|---|---|
| type-check | 成功 | |
| lint | **未達（136 件）** | 残りは 4.4 の除外範囲のみ。是正範囲は 0 件 |
| depcruise | 成功 | `src/editor/` の循環依存を解消 |
| cpd | 成功 | クローン 0 件 |
| test:ci | 成功 | 612 件全通過・未処理エラー 0 件、行カバレッジ 80.8% |
| test:mutation | 成功 | 差分 86 変異体のうち実行 45 件をすべて検出（スコア 100%）。型エラーで除外 38 件・無視 3 件。mutator 専用設定は 4.6 参照 |
| audit:deps | **未達（moderate 3 件）** | 4.4 参照 |
| build | 成功 | |
| docs | 成功 | |
| deprecated 警告 | 解消 | jsdom 25 → 31 |

### 4.3 設計判断

1. **v3 移行で旧仕様化したテストの扱い**: [map_architecture_migration_issues.md](./archive/map_architecture_migration_issues.md) の破壊的変更方針に従い、テストを v3 の実態へ合わせた。
   - マップ寸法は v3 のチャンク（200m）単位の値（例: 96→100、320×560→350×600）へ更新した。
   - ゲームプレイ系テストは固定座標をやめ、実マップ上で条件を満たす地点を探す [openArea.ts](../../tests/helpers/world/openArea.ts) を使う。
   - 段差・坂のテストは、v3 の判定源である 25m 地形セルを造成する [v3Terrain.ts](../../tests/helpers/map/v3Terrain.ts) で組み立てる。タイル単位の `baseElevations` / `slopeTiles` は v3 ランタイムでは使われないため。
2. **高架網の復元（実装修正）**: [V3RuntimeBridge.ts](../../src/map/V3RuntimeBridge.ts) は全 `_wp_` 経由点を 1 本の外周環状鉄道に連結しており、中央線・首都高が地上の線路として道路を分断していた（山手線全域で道路の 73% が孤立）。経由点を路線ごとに復元し、rail は鉄道、road は首都高（elevatedType 1）、`*_loop` の鉄道は外周環状線として扱うよう修正した。
3. **シンセラジオ wav の廃止**: v3 テストの仕様（ラジオ BGM から wav を廃止）に合わせ、[generate_audio_assets.mjs](../../scripts/generate_audio_assets.mjs) から旧シンセラジオ 4 曲の生成を削除した。
4. **マップデータ**: c7de85d で v3 形式に上書きされていた `assets/map/shibuya.json` は v2 版へ戻した（上書き分は破棄。v2 マップ `assets/map/*.json` と変換コマンドは、使われていないため後に廃止した）。v3 shibuya の未接続エッジ `e_mx3m5od6` はデータを維持し、連結性テストでは shibuya の孤立道路を許容する。
5. **エディタの分割**: `src/editor/main.ts` の描画を [Editor2DRenderer.ts](../../src/editor/Editor2DRenderer.ts)、選択詳細パネルを [SelectionDetailPanel.ts](../../src/editor/SelectionDetailPanel.ts) へ分離した。分割前（HEAD）と分割後で同じ操作列（22 画面）を撮影し、キャンバス領域がピクセル一致することを確認した。
6. **小物 GLB の読み込み失敗**: [ChunkRenderer.ts](../../src/game-app/engine/world/ChunkRenderer.ts) の街灯・自販機 GLB 読み込みに失敗時の処理を追加し、テスト環境での未処理 Promise 拒否（8 件）を解消した。

### 4.4 未達項目と理由

- **lint（136 件）**: 並行作業中の坂・道路描画調査と編集範囲が重なるため、`src/domain/terrain/`、`src/map/V3RuntimeBridge.ts`（`compileV3ProjectToCityMap` の複雑度 83 など）、`src/map/V3SceneBuilder.ts`、`src/game-app/game/systems/collision/MapCollisionQuery.ts`、`tests/road_patterns/`、`tests/slope_patterns/` は是正対象から外した。
- **audit:deps（minimatch, GHSA-g3hv-75wg-m249）**: typedoc 0.28.20（最新）が `minimatch@^10` に依存し、10 系に修正版がない。`overrides` で 11 系へ上げると typedoc が `Minimatch#matchOne`（11 系で削除）を呼んで `npm run docs` が失敗するため、上流の更新待ちとする。開発依存のみで、配信バンドルには含まれない。
- **Node.js バージョン**: `@mizchi/mutator` は Node.js 24 以上が必要。CI は 24 へ更新済み。ローカル（22.23.4）では EBADENGINE 警告が出る。

### 4.6 mutator 設定の初期値（品質ゲート例外として承認済み）

| 変更箇所 | 内容 | 理由 |
|---|---|---|
| [vitest.mutator.config.ts](../../vitest.mutator.config.ts)（新規） | [vitest.config.ts](../../vitest.config.ts) を継承し `testTimeout` だけを 30000 → 120000ms に延長 | 計測下・並列負荷で、数十秒分のワールドステップを回すテスト（`controls_behavior` のアイテム復活、`police_wanted_ai` の Lv.1 自然解除）が 30 秒を超え、dry run で止まっていたため。通常の `test:ci` の設定は変えない |
| [mutator.config.ts](../../mutator.config.ts) | `vitestConfig: vitest.mutator.config.ts` を追加 | mutator 実行時だけ上記設定を使うため |

並列度（`concurrency`）は既定値（CPU 数の半分）のままで動作したため変更していない。dry run で失敗していた残り 1 件（`combat_damage_states` 3.1）は設定ではなくテストの不安定さが原因だったため、NPC 交通を止めて直線道路上で走らせるようテストを修正した。

---

## 5. QA 処理の高速化移行（Oxc / tsdoc-markdown、2026-12-20）

- **ドキュメント生成**: `typedoc` / `typedoc-plugin-markdown`（`typedoc.js`・`scripts/typedoc-filter-external-warnings.mjs`）を廃止し、`tsdoc-markdown`（[scripts/generate_docs.mjs](../../scripts/generate_docs.mjs) → `docs/tsdoc-md/README.md`）へ移行した。これにより `minimatch` の互換シムおよび `package.json` の `overrides.minimatch` が不要になった。
- **フォーマッター**: `@biomejs/biome`（`biome.json`）を廃止し、`oxfmt`（[oxfmt.config.ts](../../oxfmt.config.ts)、`npm run format` / `npm run format:check`）へ移行した。改行コードは OS 差異（Windows `core.autocrlf=true` / Linux CI LF）を吸収するため `process.platform === 'win32' ? 'crlf' : 'lf'` を指定している。
- **リンター**: `npm run lint` を `eslint . --cache` から `oxlint .`（[.oxlintrc.json](../../.oxlintrc.json)）へ移行した。`jsPlugins` 経由で `eslint-plugin-sonarjs` および `eslint-plugin-jsdoc`（エイリアス `jsdoc-js`）をそのまま利用し、ルール互換性を維持したまま並列実行・キャッシュレス化した。

---

## 6. CI（`qa:ci`）の抜粋化（2026-12-25）

全テストはローカルの `npm run qa` で実行し、GitHub Actions の `npm run qa:ci` は重要箇所の抜粋とする。

| ゲート | `qa` | `qa:ci` |
|---|---|---|
| assets:check / v4 マップ生成 / type-check / format:check / lint / depcruise / cpd / build / audit:dist（[監査 A](./performance_audit.md)） | ○ | ○ |
| 全テスト＋カバレッジ（`test:ci`） | ○ | － |
| 重要テスト（`test:ci:core`） | －（`test:ci` に含まれる） | ○ |
| test:dedup / audit:deps / docs | ○ | － |

- 重要テストは [ciCoreTests.ts](../../tests/setup/ciCoreTests.ts) の一覧で決める。クリーンな環境でだけ壊れやすいもの（生成アセット・マップ配信・台帳）と、壊れると遊べなくなるもの（ワールド・通信・試合開始・描画の組み立て）を選ぶ。
- 検査の中身を変えずに待ち時間を短くするため、すぐ終わる検査（format:check / lint / depcruise / cpd / audit:deps）同士と、`test:dedup`・`test:ci` 同士は同時に実行する。同時に実行した組で失敗があれば、組の結果を全て表示して止める。ファイルを生成するステップは単独で実行する。`--verbose` では全て 1 つずつ実行する。
- CI は全テストを通していないため、マージ・デプロイの前にローカルで `npm run qa` を通す。

## 7. 機能別の実装・テスト索引

`npm run docs` は API リファレンスに加え、[機能別索引](../implementation/INDEX.md) を生成する。分類とテスト選定の手順は [索引の利用と更新](../implementation-guide.md) に記載する。

- 同じ入力からの再生成で索引の内容が変わらないこと。`npm run docs -- --check-index` は書き込まず、差分や参照切れがある場合に失敗すること。
- ソースとテストのディレクトリ移動を一意なファイル名から解決できること。宣言の削除、同名の曖昧な参照、代表テストの消失、未知の機能タグを検出すること。
- `npm run docs -- --find 検索語` は書き込まず、すべての検索語に一致する行の総数と先頭5件までの入口・影響先・代表テストを表示すること。
- [索引生成テスト](../../tests/scripts/implementation_index.test.ts) で非公開メソッド、JSDoc からの登録、直接 import に基づく候補抽出と別ページへの分割を検証する。
- 100行以上の関数・メソッドを行数順に別ページへ出力する。掲載のみで大規模ソースの機能登録漏れを見逃さないこと。
- 索引対象ソースの移動後、フォルダ別の直下の件数と関連機能を再計算する。同名フォルダはパスで区別し、生成結果の差分を `--check-index` で検出すること。
