# AGENTS.md — AI エージェント向け入口ガイド

本リポジトリ（`browsermulti01`）で作業する AI エージェントは、まず本ファイルでプロジェクト概要・必須手順・制約・編集境界・開発プロセスを把握してください。

---

## 1. プロジェクト概要

* **概要**: 完全クライアントサイド（サーバーレス）で動作する、Web ブラウザ完結型トップダウン 2.5D アーバンアクション・カーチェイスゲーム（1〜6人マルチプレイ / ソロ＋Bot 戦対応）。
* **技術スタック**: TypeScript 5.x / Vite 6 / Three.js（Sprite Stacking ＋ プロシージャル構造物・4レイヤー道路）/ Rapier2D（シングルスレッド WASM）/ Web Audio API / Trystero（WebRTC DataChannel）。

---

## 2. 作業開始前の必須手順（Documentation First）

実装・修正・調査に着手する前に、必ず以下の順序でドキュメントを確認してください。

1. **検索ハブの確認**: まず [docs/INDEX.md](./docs/INDEX.md) を開き、対象タスクに関係するドキュメントを特定する。
2. **全体像とルールの把握**: 必要に応じて [docs/overview.md](./docs/overview.md)（スコープ）、[docs/architecture.md](./docs/architecture.md)（構成・境界）、[docs/domain.md](./docs/domain.md)（ドメイン知識・正となる計算規則）を読む。
3. **過去の設計判断の確認**: `docs/adr/`（[0001-initial-tech-stack.md](./docs/adr/0001-initial-tech-stack.md) ほか）を確認し、廃止済み仕様や却下案を誤って再導入しないようにする。
4. **機能仕様の確認**: `docs/specs/` から対象機能の仕様書・受け入れ条件を確認する（推測で仕様を補完しない）。
5. **実装の影響調査**: [機能別索引](./docs/implementation/INDEX.md) から該当行を選び、入口の宣言と代表テストを先に読む。必要な影響先だけを追い、仕様の受け入れ条件と照合する。別環境での変更後や行番号が合わないときは `npm run docs -- --check-index` で確認し、古い場合は `npm run docs` で再生成する。 機能名・関数名・テスト名が分かる場合は `npm run docs -- --find 検索語` で該当行を絞り込めます。 一覧は `--outline ファイル名`、実装は `--symbol ファイル名.宣言名`、参照元は `--callers 宣言名` で絞り込みます。 フォルダから関連機能を探す場合は[ソース構成](docs/implementation/source-tree.md)を参照してください。
6. **不具合調査・視覚検証の運用**: 調査用スクリーンショットや原因分析メモは [docs/artifacts/README.md](./docs/artifacts/README.md) に従い `docs/artifacts/<issue-name>/` に置き、完了後にフォルダごと破棄する（永続化すべき知見は `docs/specs/`・`docs/domain.md`・`docs/adr/` へ反映する）。

---

## 3. 絶対に守るべき設計原則・禁止事項（Hard Constraints）

* **過去の却下案への書き戻し禁止**:
  * 旧 4m 均一タイル、Python CLI、外部 GLB 建物（`v3_glb`）、カギ線（`orthogonal`）コネクタ、自前シグナリングサーバー・TURN・Host Migration、`SharedArrayBuffer` 依存（COOP/COEP 必須のマルチスレッド WASM）、`pedDensity` / `*Ratio`、配置物レイヤーの信号機手動配置などを復活させない。
* **決定論性の維持**:
  * ゲームロジック・マップ生成で `Math.random()` を直接呼ばない。必ず `GameRandom`（`src/game-app/game/GameRandom.ts`）やシード付き PRNG（Mulberry32 / Rendezvous Hashing）を使用する。
* **品質ゲート回避の完全禁止**:
  * `eslint-disable`・`biome-ignore`・`@ts-ignore`・`@ts-expect-error` の追加を禁止する。
  * `eslint.config.js` / `biome.json` / `vitest.config.ts` / `.dependency-cruiser.js` の閾値緩和や除外パターン追加、テストの `.skip` による回避を禁止する。
* **外部通信・ビルド再現性の維持**:
  * ビルド・テスト時に外部サイトへ都度アクセスしない（事前配置されたアセットを前提とする）。
* **コード品質原則**:
  * ロジックの重複（`jscpd` / `vitest-dedup` 検知対象）を避け、共通ヘルパーへ抽出する。
  * 関数は小さく単一責務とし、早期リターンでネストを浅く保つ（`sonarjs/cognitive-complexity` 準拠）。
  * 新規・変更の function / method / class / interface には日本語 JSDoc を記載する。

---

## 4. モジュール責務と編集境界

本プロジェクトは **レイヤー分離** を採用しており、`dependency-cruiser`（`npm run depcruise`）で境界を強制しています。

| ディレクトリ | 責務 | 編集境界・依存制約 |
| :--- | :--- | :--- |
| **`src/domain/`** | 共通ドメインロジック（`schema/`, `math/`, `road/`, `terrain/`, `placement/`, `props/`, `rail/`, `vfx/`） | **DOM API・Node.js API・Three.js・他 `src/*` への依存完全禁止**。プレビューと本番の差異をなくす単一ソース。 |
| **`src/map/`** | マップ構築・描画基盤（Three.js プロシージャルメッシュ・ライティング・コンパイラ） | `src/domain/` のみ参照可能。`shared/`, `editor/`, `game-app/` への依存禁止。 |
| **`src/shared/`** | 共通描画・プレビュー基盤（`DaylightScene`, `DayLook`, `PostFxPipeline`, `PreviewCameraRig`, `GraphicsFeatures` 等） | `domain/`, `map/` のみ参照可能。`editor/`, `game-app/` への依存禁止。 |
| **`src/editor/`** | ローカル完結マップエディタ（`editor.html`） | `domain/`, `map/`, `shared/` を参照して編集・プレビューを行う。`game-app/` への依存禁止。 |
| **`src/game-app/`** | ゲーム本体 兼 実ゲームプレビュー（`index.html`, `?preview=1`） | `app/`, `engine/`, `game/`, `input/`, `net/`, `ui/` で構成。`editor/` への依存禁止。`app` への逆依存禁止、`net` → (`ui`, `engine`) 禁止。`WorldActor` → `CharacterActor`/`VehicleActor` → `VehiclePool` → `WorldTypes` の一方向依存を維持し循環依存を禁止。 |
| **`scripts/`** | アセット・マップ変換 CLI および QA 実行スクリプト | ビルド・検証自動化のみを担う。 |

### 直接編集禁止の自動生成物
* `src/game-app/game/data/*.json`（`npm run assets:data` で `assets_src/` から生成）
* `public/assets/`・`public/maps/v3/`（`npm run assets:generate` / `npm run build` で生成）
* `docs/tsdoc-md/` と `docs/implementation/`（`npm run docs` で生成。後者は Git 管理）

これらは直接編集せず、原本（`assets_src/`、`assets/map/v3/`、ソースコード内の JSDoc、機能定義）を更新して再生成すること。

---

## 5. 開発プロセス（TDD）と変更時の確認チェックリスト

### 機能別索引の更新
新しい入口・代表テストや責務の移動は [更新手順](./docs/implementation-guide.md) に従い、宣言の JSDoc（`@feature`・`@test`）または [機能定義](./scripts/implementation_index.json) の該当行に反映する。生成した索引の差分も変更に含める。

### TDD 開発サイクル
1. **Red（テスト先行）**: `docs/specs/` の仕様と受け入れ条件に基づき、まず `tests/` 配下に失敗するテストを書く（高負荷・プロファイリング系は `tests/stretch/`）。
2. **Green（最小実装）**: テストを通過する最小限の実装を行う。
3. **Refactor（整理）**: 重複排除、複雑度低減、型定義整理、日本語 JSDoc 追記を行う。

### 主要コマンド
| コマンド | 用途 |
| :--- | :--- |
| `npm run dev` | 開発サーバー起動（事前 `assets:data` 実行） |
| `npm run build` | v3 マップビルド ＋ 型チェック ＋ Vite 本番ビルド（`dist/`） |
| `npm test` / `npm run test:fast` | Vitest 全単体テスト / 変更関連の高速テスト |
| `npm run type-check` / `npm run format:check` / `npm run lint` | 型チェック / Oxfmt / Oxlint |
| `npm run depcruise` / `npm run cpd` / `npm run test:dedup` | 依存関係境界 / コード重複 / 重複テスト検査 |
| `npm run audit:dist` | ビルド成果物の大きさ・画像寸法・未参照ファイルの検査（事前に `build` が必要。[仕様](./docs/specs/performance_audit.md)） |
| `npm run audit:startup` | スマホの縦横の画面で試合を始め、エラー・転送量・操作の重なりを検査（事前に `build`、Chrome などのブラウザが必要。[仕様](./docs/specs/performance_audit.md)） |
| `npm run audit:resources` | 試合を 3 回続け、GPU 資源・DOM・リスナー・メモリ・再転送が増え続けないかを検査（前提は `audit:startup` と同じ） |
| `npm run docs` | API リファレンスと機能別の実装・テスト索引を生成 |
| **`npm run qa`** | **作業完了時の必須一括品質ゲート**（上記＋`test:ci`・`audit:deps`・`build`・`audit:dist`・`docs` を一括実行） |
| `npm run qa:ci` | GitHub Actions 用の抜粋版（静的検査＋重要テスト `test:ci:core`＋`build`＋`audit:dist`）。全テストは実行しないため、完了判定には `npm run qa` を使う |

> [!NOTE]
> ミューテーションテスト（`npm run test:mutation` ほか分割コマンド）の詳細は [README.md](./README.md) を参照してください。

### 変更時の確認チェックリスト
* [ ] 着手前に [docs/INDEX.md](./docs/INDEX.md)・`docs/adr/`・該当 `docs/specs/` を確認し、仕様変更があればドキュメントも更新したか
* [ ] `src/domain/` へ DOM / Node.js API、`src/map/`・`src/shared/` へ上位レイヤー依存、`editor` ⇔ `game-app` の相互依存を持ち込んでいないか
* [ ] ゲームロジック・マップ生成で `Math.random()` を直接使っていないか
* [ ] 新規・変更コードに日本語 JSDoc を記載し、Lint 抑制コメントを追加していないか
* [ ] 自動生成物（`src/game-app/game/data/*.json`, `public/assets/`, `docs/tsdoc-md/`, `docs/implementation/`）を直接手で編集していないか
* [ ] 機能の入口・影響先・代表テストの変更を機能別索引に反映し、再生成後の差分を確認したか
* [ ] コード・テスト・設定を変更した場合、設定変更・除外なしで **`npm run qa`** を全通過させたか（ドキュメント・非コード資産のみの変更時はスキップ可）
