# 進捗（2026-12-29 中断時点）

## ミューテーションの結果

- 2026-12-29 17:47 から、グループごとに順に実行中（`shared` → `editor` → `domain` → `map:*` → `game:root` → `game:systems:root` → 全体）。
- `shared`: 完了。全ファイル 90% 超。`ControllerGlyphs.ts` 13.3 → 91.5%、`BaseCameraController.ts` 97.4 → 99.5%（`--focus-file` で再測定）。
- `editor`: 完了。90% 以下だったファイルにテストを追加し、`--focus-file` で再測定した（下の 12 本。`main.ts` だけ再測定中）。
  `TutorialDetailPanel` 9.2 → 94.5、`ZoneRenderer` 16.3 → 100、`objectKindMeta` 25.0 → 100、`TutorialEditing` 32.0 → 96.0、`ZoneDetailPanel` 49.3 → 98.7、`EditorOpfsController` 81.8 → 100、`GraphPicking` 84.4 → 100、`ZoneEditing` 85.7 → 94.2、`LinterPanel` 86.2 → 100、`Editor2DRenderer` 86.7 → 98.9、`EditorPreviewCamera` 88.0 → 94.0、`main` 89.1 → 測定中。
- `domain`（レポート名は `domain-basics`）: 実行中。途中の判定で 90% 以下は `tutorialSchema.ts` と `largestRectangle.ts` だけで、テストは追加済み（再測定はまだ）。
- `terrainSurface.ts` のように多くのテストが通るファイルは、生き残り 1 件ごとに関連テストを全部流すので数分かかる。生き残りを減らすと全体の時間も縮む。
- 高負荷（load 15 前後）のときの Timeout は、色の文字列を空にするだけの変異でも出る。偽陽性が多いので、負荷の低いときに `--focus-file` と `--only` で確かめ直してから判断する。
- 実行中の判定は `.mutator/report/<name>/shard-*.log` に 1 件ずつ出るため、完了を待たずに弱い箇所を拾える。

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
