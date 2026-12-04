---
name: completion-mandatory-quality-gates
description: 作業完了時に必ず品質ゲートを全通過させるためのSkill。ビルド・依存関係チェック・テスト・Lintを例外なく実行し、設定変更や除外を禁止する。
---

# 作業完了時の強制品質ゲート Skill

本Skillは、コードや設定の変更を含む作業の完了タイミングで、必ず以下の品質ゲートを**設定変更・除外なし**で一括実行（`npm run qa`）し、全て成功させることをエージェントに強制します。

## 実行条件（コード変更がない場合のスキップルール）
- **ドキュメント（`.md` 等）やコメント・非コード資産のみの変更であり、ソースコード・テストコード・ビルド/Lint/テスト設定・`package.json` 等への変更が一切ない場合は、品質ゲート（`npm run qa` 等）の実施をスキップする**（不要な QA を実行しない）。
- `git status` / `git diff --name-only` 等で変更対象を確認し、コード変更が含まれない場合はスキップした旨を報告すること。
- **1行でもコード・テスト・設定・依存関係に変更がある場合**は、例外なく品質ゲートを実行すること。

## 必須実行コマンド（`npm run qa` / `npm run qa:ci` による一括実行）
個別のツールを都度バラバラに起動するのではなく、原則としてローカルでは **`npm run qa`**、CI では **`npm run qa:ci`** を実行し、品質ゲートをまとめて検証する。

```json
{
  "scripts": {
    "qa": "npm run type-check && npm run check:biome && npm run lint && npm run depcruise && npm run cpd && npm run test:ci && npm run audit:deps && npm run build && npm run docs",
    "qa:ci": "npm run type-check && npm run check:biome && npm run lint && npm run depcruise && npm run cpd && npm run test:ci && npm run build && npm run docs"
  }
}
```

`npm run qa` に含まれる検証項目：
- `npm run type-check`（型チェック）
- `npm run check:biome`（`@biomejs/biome` による高速フォーマット・Lint・import 整理チェック）
- `npm run lint`（ESLint）
- `npm run depcruise`（依存関係ルール）
- `npm run cpd`（jscpd 重複コード検出）
- `npm run test:ci`（単体テスト + カバレッジ）
- `npm run audit:deps`（`npm audit --audit-level=moderate` 等による脆弱性チェック ※ローカルのみ、`qa:ci` には含めない）
- `npm run build`（ビルド）
- `npm run docs`（TypeDoc Markdown 生成）

単独実行コマンド（ユーザー承認・指示時のみ）：
- `npm run test:mutation`（`@mizchi/mutator` による差分ミューテーションテスト。`mutator.config.ts` の標準閾値 `thresholds: { high: 80, low: 60, break: 60 }` によりスコア 60% 未満で失敗する。長時間かかるため `npm run qa` / `npm run qa:ci` には含めない。**ユーザーに実施を提案して了承された場合、またはユーザーが指示した場合のみ**単独で実行する）

※ ローカルでの依存パッケージ追加・更新やクリーンインストール確認時は **`npm install --ignore-scripts`** も実施し、`found X vulnerabilities` および `deprecated` 警告が解消されていることを確認する（CI 用の `npm run qa:ci` には `mutator` および `vulnerabilities` / `deprecated` チェックは含めない）。

## 運用ルール
- 各ゲートの設定を変更してはならない（閾値・対象・オプションの調整禁止）。
  - ※ `vitest.mutator.config.ts` の `testTimeout` 延長は初期値とし、変更禁止ルールの例外ではなくテンプレート既定とする。カバレッジ閾値・テスト対象の変更は引き続き禁止。
- コード変更がある作業において、いかなる理由でもゲート項目の個別除外・スキップを禁止する（ドキュメントのみ変更時の全体スキップを除く）。
- 期限付き・一時的・例外承認付きであっても品質ゲートの例外運用を禁止する。
- 実行結果は成功が確認できるまで対応を継続し、失敗時は設定を変えずに修正して再実行する。
- コード変更を伴う作業完了の宣言は、`npm run qa` が成功（および `vulnerabilities` / `deprecated` 問題が解消）した後のみ行うこと。

## ⛔ Lint 抑制・設定改変の完全禁止

ESLint エラーは**必ずソースコードを修正**して解消すること。以下の回避手段はいかなる理由でも禁止する。設定変更による回避は「作業完了」と見なさない。

- `// eslint-disable-next-line`、`/* eslint-disable */`、ファイル先頭 `eslint-disable` コメントの追加・流用禁止
- `// biome-ignore` コメントの追加・流用禁止
- `eslint.config.js` / `biome.json` のルール削除・閾値引き上げ・severity を `error` → `warn` / `off` へ変更禁止
- `eslint.config.js` / `biome.json` の `ignores` / `includes` 除外パターンや `.eslintignore` へのファイル・ディレクトリ追加禁止
- `@ts-ignore` / `@ts-expect-error` による TypeScript エラー隠蔽禁止

| エラー種別 | 根本対処 |
|---|---|
| Cognitive Complexity 超過 | 関数・メソッドを分割しロジックを単純化する |
| JSDoc 未記載 | 全 public API に JSDoc を追記する |
| 未使用変数 | 変数を削除するか設計を見直す |
| 型エラー | 正しい型定義を追加・修正する |

---

## ルール概要 — Checklist

* Unit テストカバレッジ ≥ 50%
* `@mizchi/mutator` によるミューテーションテスト（`npm run qa` に含めず単独実行・ユーザーに実施を提案して了承された場合またはユーザー指示時のみ実施）
* TypeScript 型エラーなし（`tsc --noEmit`）
* `@biomejs/biome`（`npm run check:biome`）エラーなし
* ESLint エラーなし（complexity ルール含む）
* jscpd による重複コード検出なし（min-lines 5 / min-tokens 50 / threshold 0）
* typedoc で Markdown ドキュメント生成
* `npm run qa` で全ての品質ゲートを一括通過（コード変更がない場合はスキップ）
* `npm install --ignore-scripts` 実行時の `found X vulnerabilities` / `deprecated` 警告ゼロ
* 依存関係ルール違反なし
* TypeScript のみ利用
* 外部I/O はラッパー経由
* `docs/spec/vx.y.z/` に仕様または監査結果があり、受け入れ条件と設計判断が含まれる

---

## 活用例

### 新機能生成時
* このスキルを読み込ませ、コード生成に従わせる
* テスト・lint・coverage を常に同一基準で生成

### 既存コード修正時
* ESLint / type errors を修正
* テストが不足している場合は追加する

### PR 修正提案時
* ガイドライン違反を検知し改善案を提示する

## 1. 品質担保のための必須ツール

### 1.1 単体テスト
- Jest + ts-jest を採用する。
- テスト対象は unit テストが主、E2E は補助。
- カバレッジ 50%以上を必須。`npm run test:ci` で `jest --coverage` と coverageThreshold を用いて 50% 未満は失敗させる。
- Jest 設定は用途別に分割してよい。

### 1.2 ドキュメント生成
- typedoc + typedoc-plugin-markdown を使用。
- 出力形式: Markdown、出力先: `docs/typedoc-md/`。
- 対象: `src/` 配下の public API のみ。

### 1.3 静的解析
- `@biomejs/biome`（`biome.json` による高速フォーマット・Lint・import 整理、`npm run check:biome`）。
- ESLint（flat-config、TypeScript/jsdoc/sonarjs の最小構成）。
- dependency-cruiser（レイヤー間の不正依存を検知し CI で失敗）。
- フレームワーク利用時は parser / plugin の override を追加する（例: Vue なら `vue-eslint-parser` と `eslint-plugin-vue`）。

## 2. 実装ルール（品質担保ポリシー）

### 2.1 DI（Dependency Injection）
- DI コンテナやフレームワークは使用しない。
- 依存の差し替えは Jest のモック機能で行う。
- 例外: ファイル I/O、外部サービスは明示的なラッパー層を作成する。

### 2.2 外部依存の扱い
- 外部アクセスは必ずラッパー経由。
- ラッパー要件: 単一責務、シングルトン、テスト時にモック可能。
- DI は避けるが、ラッパーの差し替えは許容（DI コンテナ不使用の意味での DI 回避）。

### 2.3 クラス設計とインスタンス管理
- SRP（単一責務）を最優先。
- 共通基底クラスの乱用禁止。
- 明確な共有状態が必要な場合のみ Singleton を使用可。Singleton は状態が限定的でテストで差し替え可能であること。

### 2.4 設計原則
- SRP と DIP を常に満たす構成にする。
- フォルダ構成で責務境界を明確にする。

### 2.5 コードライフサイクル方針
- フェールバック・後方互換・マイグレーションは考慮しない。
- 不要コードはコメントアウトせず完全削除。

### 2.6 言語・ビルド制約
- TypeScript のみ使用。
- package.jsonでは`"type": "commonjs"`を明示的に指定する。
- 設定ファイルは`.js`形式のみ使用（`.cjs`形式は禁止）。
- `npm run test` と `npm run build` を必ず成功させる。

## 3. 成果物として必須なもの
- 単体テスト（Jest + ts-jest、カバレッジ ≥ 50%）。
- 静的解析（ESLint、dependency-cruiser）。
- API ドキュメント（typedoc → Markdown 出力）。
- バージョン付き仕様書または監査記録（`docs/spec/vx.y.z/`）。

## 4. プロジェクト構成（期待形）

```
プロジェクト/
├─ docs/
│  └─ typedoc-md/
│  └─ spec/vx.y.z/
├─ src/
├─ test/
│  ├─ unit/
│  └─ e2e/
├─ .dependency-cruiser.js
├─ biome.json
├─ eslint.config.js
├─ mutator.config.ts
├─ vitest.mutator.config.ts
├─ jest.unit.config.js
├─ jest.spec.config.js
├─ jest.coverage.config.js
├─ jest.e2e.config.js
└─ typedoc.js
```

## 5. テストカバレッジ & CI ゲート
- `npm run qa`（ローカル用一括実行。いずれか 1 つでも失敗したら失敗とする）。
- `npm run qa:ci`（CI 用一括実行。`test:mutation` および `vulnerabilities` / `deprecated` チェックは含めない）。
- `npm run test:ci`（`jest --coverage` または `vitest run --coverage`、50% 未満で失敗）。
- `npm run test:mutation`（単独実行のみ: `@mizchi/mutator` による差分ミューテーションテスト。長時間かかるため `npm run qa` / `npm run qa:ci` には含めず、**ユーザーに実施を提案して了承された場合、またはユーザーが指示した場合のみ**実行する）。
- `npm run audit:deps`（ローカル用: `npm audit --audit-level=moderate` による脆弱性チェック。CI では実施しない）。
- `npm run type-check`（`tsc --noEmit`、型エラーで失敗）。
- `npm run check:biome`（`@biomejs/biome` によるフォーマット・Lint・import 整理チェック、違反で失敗）。
- `npm run lint`（ESLint エラーで失敗）。
- `npm run depcruise`（dependency-cruiser 依存違反で失敗）。
- `npm run cpd`（jscpd 重複検出で失敗、min-lines 5 / min-tokens 50 / threshold 0）。
- `npm run docs`（typedoc Markdown 生成失敗で失敗）。
- `npm run depcruise` に `|| exit 0` などの失敗回避を含めない。
- `npm run cpd` に失敗回避オプションを含めない。
- 依存関係健全性: ローカルの `npm install --ignore-scripts` で `found X vulnerabilities` や `deprecated` 警告が発生した場合は、`npm audit` / `npm ls` で原因を特定し、親パッケージ更新・代替移行・`overrides` 等で解消する（`npm run qa:ci` には含めない）。

## 6. ESLint ルール（必須要件）

### 方針
- 可読性・保守性を重視。
- 複雑度を機械的に制限。
- ドキュメント未記載をエラー扱い。
- 文字列・関数の重複をエラー扱い。

### 必須ルール
- Cognitive Complexity ≤ 10。
- 重複文字列リテラル: `sonarjs/no-duplicate-string`（threshold: 3）。
- 同一実装関数: `sonarjs/no-identical-functions`。
- JSDoc 必須（param / returns 必須）。
- フレームワーク利用時は parser / plugin の override を追加する。

```js
// eslint.config.js
module.exports = {
  extends: [
    'eslint:recommended',
    'plugin:sonarjs/recommended',
    'plugin:jsdoc/recommended'
  ],
  plugins: ['sonarjs', 'jsdoc'],
  rules: {
    'sonarjs/cognitive-complexity': ['error', 10],
    'sonarjs/no-duplicate-string': ['error', { threshold: 3 }],
    'sonarjs/no-identical-functions': 'error',
    'no-unused-vars': ['warn'],

    'jsdoc/require-jsdoc': [
      'error',
      {
        require: {
          FunctionDeclaration: true,
          MethodDefinition: true,
          ClassDeclaration: true,
          ArrowFunctionExpression: true,
          FunctionExpression: true
        }
      }
    ],
    'jsdoc/require-param': 'error',
    'jsdoc/require-returns': 'error'
  }
};
```

### ⛔ Lint 抑制・設定改変の完全禁止

ESLint エラーは**必ずソースコードを修正**して解消すること。以下の回避手段はいかなる理由でも禁止する。設定変更による回避は「作業完了」と見なさない。

- `// eslint-disable-next-line`、`/* eslint-disable */`、ファイル先頭 `eslint-disable` コメントの追加・流用禁止
- `// biome-ignore` コメントの追加・流用禁止
- `eslint.config.js` / `biome.json` のルール削除・閾値引き上げ・severity を `error` → `warn` / `off` へ変更禁止
- `eslint.config.js` / `biome.json` の `ignores` / `includes` 除外パターンや `.eslintignore` へのファイル・ディレクトリ追加禁止
- `@ts-ignore` / `@ts-expect-error` による TypeScript エラー隠蔽禁止

| エラー種別 | 根本対処 |
|---|---|
| Cognitive Complexity 超過 | 関数・メソッドを分割しロジックを単純化する |
| JSDoc 未記載 | 全 public API に JSDoc を追記する |
| 未使用変数 | 変数を削除するか設計を見直す |
| 型エラー | 正しい型定義を追加・修正する |

## 7. typedoc / JSDoc ルール

### 基本方針
- すべて日本語で記載。
- public / internal を問わず全 function / method / class / interface に必須。

### 必須記載項目
1. 処理名（短いタイトル）
2. 処理概要（何をするか）
3. 実装理由（なぜ必要か・設計判断）

```ts
/**
 * 処理名: タスク保存
 *
 * 処理概要:
 * WebView から受け取ったタスク差分を永続化する
 *
 * 実装理由:
 * ユーザーの編集内容をワークスペースに保存し、
 * 再起動後に状態を復元する必要があるため
 */
function saveTasks(...) {}
```

## 8. dependency-cruiser ルール

### 目的
- レイヤー間の不適切依存を防止する。

### 例
- 依存は interface / contract 経由のみ許可。
- 設定ファイル: `.dependency-cruiser.js`。
- 違反時は CI 失敗。
- 失敗回避のための `|| exit 0` や対象除外の追加は禁止。

## 9. テスト & 受け入れ基準

### テスト要件

* Unit Test
  * Jest
  * 外部通信・I/O はすべてモック
* E2E Test
  * docker-compose で起動
  * Playwright を使用

### 機能受け入れ条件（例）

* 入力受入: 100 行の断片データをインポートし、UI で編集可能。
* 重複検出: サンプルデータで 80%以上の論理的重複を検出。
* 分解提案: 10 件中 7 件以上で適切な分割候補を提示。
* 状態抽出: 「ユーザー登録」マトリクスから主要状態遷移を自動生成。
* コラボレーション: 複数ユーザーの同時編集を競合なくマージ可能。

### 最終ゲート（コード変更がある場合はローカルで `npm run qa`、CI で `npm run qa:ci` を一括実行）

* ローカル: `npm run qa` 成功（下記を統合実行）
  * `npm run type-check` 型エラーなし
  * `npm run check:biome` 違反なし
  * `npm run lint` エラーなし
  * `npm run depcruise` 違反なし
  * `npm run cpd` 重複検出なし
  * `npm run test:ci` 成功
  * `npm run audit:deps` 脆弱性なし（※ローカルのみ、`qa:ci` には含めない）
  * `npm run build` 成功
  * `npm run docs` 成功
* 単独実行（ユーザーに実施を提案して了承された場合、またはユーザーが指示した場合のみ）: `npm run test:mutation`（`@mizchi/mutator`）成功（※長時間のため `qa` / `qa:ci` には含めない）
* CI: `npm run qa:ci` 成功（`test:mutation` および `vulnerabilities` / `deprecated` チェックを除外した一括ゲート）
* ローカルの `npm install --ignore-scripts` 実行時の `found X vulnerabilities` / `deprecated` 警告が解消されていること
* `docs/spec/vx.y.z/` に仕様または監査記録があり、受け入れ条件と設計判断が記載されていること

> ※ ドキュメント（`.md` 等）のみでコード・設定・依存関係への変更がない場合は、上記ゲートの実行をスキップする。
