# 進捗（2026-12-29 中断時点）

## ミューテーションの結果

- 2026-12-29 16:47 に開始した `npm run test:mutation -- --max-workers 3` は、17:08 に `test:mutation:app` の途中（各シャード約 300 / 2900 件）で停止した。**完了したレポートはまだ無い**。スコア改善には未着手。
- 判定済みの分は `.mutator/scopes/*.resume.sqlite` にあり、同じコマンドで続きから再開できる（その後 `app` の対象ソースやテストが変わった分は再実行になる）。
- 開始直後は、止めきれていなかった 1 回目の実行（16:53 に停止）や別作業の監査と重なり、高負荷だった。`app` の Timeout は偽陽性の可能性があるため、対象 ID を再検証してから直す。
- 参考: `undetected.json`（2026-12-24 コミット）は前回の集計。当時 90% 以下だったのは `app/V3PreviewRunner.ts`（0%、NoCoverage 133）だけで（実行対象の変異が無いファイルを除く）、その後 `tests/v3_preview_runner.test.ts` が追加されている。`src/domain`・`src/editor`・`src/shared` と、その後に追加されたチュートリアル関連は載っていない。

## 分割（`test50` へ取り込み済み）

| ファイル | 状態 |
|---|---|
| `game/systems/VehicleMissionSystem.ts` | 済（2274 → 1427 行）。`MissionTypes` / `MissionRules` / `MissionDestinations` / `MissionBusStops` を分離 |
| `game/WorldState.ts` | 済（2148 → 約 1740 行）。`ActorCollisionResolver` / `TutorialWorldPort` を分離 |
| `engine/audio/AudioEngine.ts` | 済（2104 → 1758 行）。`CarRadio` / `LoopHandle` を分離（`test50-work` のみ、未取り込み） |
| `editor/EditorLayerController.ts` | 済（2047 → 1890 行）。`layers/ElevationBrush` を分離し、塗りの走査をブラシ範囲に限定（160×160 セルで 1 回 約 3.4 → 0.17ms。`test50-work` のみ、未取り込み） |

2000 行を超えるソースは無くなった。

上 2 件は取り込み後に `npm run qa` を実行して確認した。下 2 件は静的検査と関連テストだけ確認済み。**未実施: 分割したファイルのミューテーション再測定。**

## 次にやること

1. `test50-work` を `test50` に合わせ（`git merge --ff-only test50`）、mutation を再開して、完了したグループの弱いファイルから直す。
2. 分割・集約が不要なソースの性能改善（未着手）。

## 性能改善（`test50-work` のみ、未取り込み）

- `editor/MapEditorStore.ts`: 取り消し履歴でマップ全体を複製せず、`spec` 以外を共有する。六本木（7,744 セル）でドラッグ 1 回 約 320 → 0.2ms、履歴 1 件 約 10.9MB → 9KB。
- `WorldState.step()`（Bot 5 人・警察あり）: 計測込みで 1 ティック平均 4.4ms、割り当て約 260KB。最大の関数でも CPU の 4.7% で、突出した箇所が無いため変更していない。
