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
   - そのため、既存テスト・Vite ビルドとの互換性を維持しつつ、`@vitest/coverage-v8` を導入して [vitest.config.ts](../../../vitest.config.ts) にカバレッジ 50% 閾値（`lines: 50, functions: 50, branches: 50, statements: 50`）を設定し、`npm run test:ci` として強制ゲート化した。
   - 設定ファイル（[eslint.config.js](../../../eslint.config.js)、[.dependency-cruiser.js](../../../.dependency-cruiser.js)、[typedoc.js](../../../typedoc.js)）は `.cjs` を使用せず、すべて `.js`（ESM）形式で統一している。

2. **依存関係アーキテクチャの境界整理（dependency-cruiser）**
   - `input` → `app` の逆依存を解消するため、`MobileControlMode` 型を [TouchOverlay.ts](../../../src/input/TouchOverlay.ts) 側へ配置し、[StorageService.ts](../../../src/app/StorageService.ts) から参照・re-export する構成へ変更した。
   - `net` → `engine` の逆依存を解消するため、`TireCoatCode` 型を [GameTypes.ts](../../../src/game/GameTypes.ts) へ抽出した。
   - `map` → `game` の逆依存を解消するため、`WeaponId` 型を [MapTypes.ts](../../../src/map/MapTypes.ts) へ配置し、`MapSpecs.ts` / `MapTypes.ts` を起点とする一方向依存に整理した。
   - `WorldState` と各サブシステム・NPC マネージャー間の循環依存を解消するため、エンティティ型および `IWorldState` / `INpcVehicleManager` インターフェースを [WorldTypes.ts](../../../src/game/WorldTypes.ts) へ抽出した。

3. **Lint 抑制・型エラー隠蔽の排除**
   - `tests/asset_pipeline.test.ts` に存在していた `@ts-expect-error` を [pngjs.d.ts](../../../tests/pngjs.d.ts) の型宣言追加によって解消し、抑制コメント 0 件を維持している。
   - 重複コード（jscpd）・複雑度超過（`sonarjs/cognitive-complexity` ≤ 10）・ネスト条件（`sonarjs/no-nested-conditional`）はヘルパー関数抽出・早期リターン化により根本解消した。
