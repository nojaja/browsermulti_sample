# 進捗（2026-12-29 中断時点）

## ミューテーションの結果

- 2026-12-29 16:47 に `npm run test:mutation -- --max-workers 3` を開始した。中断時は最初のグループ `test:mutation:app` を処理中で、**完了したレポートはまだ無い**。スコア改善には未着手。
- 開始直後は、止めきれていなかった 1 回目の実行（16:53 に停止）や別作業の監査と重なり、高負荷だった。`app` の Timeout は偽陽性の可能性があるため、対象 ID を再検証してから直す。
- 参考: `undetected.json`（2026-12-24 コミット）は前回の集計。当時 90% 以下だったのは `app/V3PreviewRunner.ts`（0%、NoCoverage 133）だけで（実行対象の変異が無いファイルを除く）、その後 `tests/v3_preview_runner.test.ts` が追加されている。`src/domain`・`src/editor`・`src/shared` と、その後に追加されたチュートリアル関連は載っていない。

## 分割（ローカルブランチ `test50-work`。`test50` へは未取り込み・未 push）

| ファイル | 状態 |
|---|---|
| `game/systems/VehicleMissionSystem.ts` | 済（2274 → 1427 行）。`MissionTypes` / `MissionRules` / `MissionDestinations` / `MissionBusStops` を分離 |
| `game/WorldState.ts` | 済（2148 → 約 1740 行）。`ActorCollisionResolver` / `TutorialWorldPort` を分離 |
| `engine/audio/AudioEngine.ts` | 未着手（2104 行）。候補: カーラジオ、BGM バッファの読み込みと解放 |
| `editor/EditorLayerController.ts` | 未着手（2047 行）。候補: 標高ブラシ、グリッド塗り |

確認済み: 型チェック、関連テスト（ミッション系 396 件、ワールド系 130 件）。`WorldState` の分割後は lint と depcruise も確認した。
**未実施: 全テスト、`npm run qa`、分割したファイルのミューテーション再測定。**

## 次にやること

1. 実行中の mutation とレポートを確認し、完了したグループの弱いファイルから直す。
2. 残り 2 ファイルを分割する。
3. `test50-work` を `test50` へ取り込み、`cpd`・`test:dedup` を含む `npm run qa` を通す。
4. 分割・集約が不要なソースの性能改善（未着手）。
