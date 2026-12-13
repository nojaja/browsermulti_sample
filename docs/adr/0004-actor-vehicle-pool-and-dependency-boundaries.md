# ADR 0004: アクター階層整理・VehiclePool・依存境界および品質ゲート設定

* **ステータス**: 承認済み（Accepted）
* **日付**: 2026-12-01

## コンテキスト（背景）

`VehicleEntity` プレーンオブジェクトや独立した `TrainState` の存在により車両・列車処理に分岐（`category === 'train'` 等）が散在し、また `WorldState` と各システム・UI・マップ間の循環依存や GC スパイクが保守性・品質ゲートの妨げになっていた。

## 決定事項

1. **`WorldActor` / `VehicleActor`（5分類）/ `VehiclePool` への統一**:
   * `WorldActor` を共通基底とし、`VehicleActor` を `StandardVehicle`, `TransitVehicle`, `EmergencyVehicle`, `ArmoredCombatVehicle`, `RailVehicle`（旧 `TrainState` 統合）の 5 サブクラスへ整理。
   * `VehiclePool` によりサブクラス別バケットでインスタンスを再利用する。
2. **一方向依存の強制（`depcruise`）**:
   * `WorldActor.ts` → `CharacterActor.ts` / `VehicleActor.ts` → `VehiclePool.ts` → `WorldTypes.ts` の一方向依存を維持。
   * `src/map/` から `src/engine/` への依存を禁止し、`V3PreviewRunner` へは `main.ts` からカメラリグ等を注入する。
3. **テスト・ミューテーションテスト設定（品質ゲート例外承認）**:
   * カバレッジ閾値は `lines/functions/branches/statements` 各 50% 以上（`vitest.config.ts`）。
   * `@mizchi/mutator` 実行時のみ `vitest.mutator.config.ts` で `testTimeout` を `120000ms` に延長する（通常の `test:ci` は変更しない）。

## 却下した代替案とその理由

* **`VehicleEntity` 互換レイヤーや `TrainState` の併存**:
  * 却下理由: 条件分岐の重複と型の不整合を残すため、互換レイヤーなしで一括移行した。
* **`.cjs` 設定ファイルの混在**:
  * 却下理由: `"type": "module"` の ESM プロジェクトとして `eslint.config.js`・`.dependency-cruiser.js`・`typedoc.js` をすべて ESM `.js` で統一するため。

## 影響

* 新しい車両種別や機能を追加する際は `VehicleActor` の適切なサブクラスと `VehiclePool` を経由すること。
* `npm run qa` の設定・閾値・除外パターンを回避目的で変更してはならない。
