# 進捗（2026-12-29 中断時点）

## ミューテーションの結果

- 2026-12-29 23:19 に中断（実行中の処理はすべて停止済み。判定済みの分は `.mutator/scopes/` に残る）。
- `shared`: 完了。全ファイル 90% 超。`ControllerGlyphs.ts` 13.3 → 91.5%、`BaseCameraController.ts` 97.4 → 99.5%（`--focus-file` で再測定）。
- `editor`: 完了。90% 以下だったファイルにテストを追加し、`--focus-file` で再測定した（下の 12 本。すべて 90% 超）。
  `TutorialDetailPanel` 9.2 → 94.5、`ZoneRenderer` 16.3 → 100、`objectKindMeta` 25.0 → 100、`TutorialEditing` 32.0 → 96.0、`ZoneDetailPanel` 49.3 → 98.7、`EditorOpfsController` 81.8 → 100、`GraphPicking` 84.4 → 100、`ZoneEditing` 85.7 → 94.2、`LinterPanel` 86.2 → 100、`Editor2DRenderer` 86.7 → 98.9、`EditorPreviewCamera` 88.0 → 94.0、`main` 89.1 → 91.2。
- `domain` は小グループの集まり（`basics` → `rail` → `road` → `road-network` → `placement` → `structures` → `vfx`）。
  - `domain-basics`: 完了。90% 以下は `tutorialSchema.ts`（62.5%）と `largestRectangle.ts`（83.9%）だけ。テストは追加済みで、**再測定はまだ**。
  - `domain-rail` 以降: 未測定（`rail` は開始直後に停止）。
- `map:scene-parts`: 完了、全体 95.9%。全ファイル 90% 超（最低は `ChunkEnvironment.ts` 90.4%。森の木の振り分けのテストをその後に追加）。
- `map:storage-and-geometry`: 完了、全体 93.4%。90% 以下は `v4ChunkStreamer.ts`（89.6%）だけで、**未着手**。
- `map:runtime`: 719 件中 7 件ほどで停止。生き残りが多くのテストを流すため、低速（見積もり約 12 時間。開始直後の値なので目安）。
- `map:buildings`・`map:roadside`・`game:root`・`game:systems:root`・全体: 未測定。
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

1. `test50-work`（`test50` = `1eb8b45` より先のコミットは未取り込み・未 push）を `test50` へ取り込み、`npm run qa` を全通過させる。全単体テストは `ac45da0` の時点で通過済み。qa は未実行。
2. mutation を再開し、`domain-rail` 以降と未測定のグループを測る。済んだグループも含めて順に流してよい（キャッシュを再利用する）。
3. `v4ChunkStreamer.ts` のテストを追加し、`tutorialSchema.ts`・`largestRectangle.ts`・`terrainSurface.ts`・`ChunkEnvironment.ts` を `--focus-file` で再測定する。
4. 分割したファイル（`CarRadio`・`AudioEngine`・`Mission*`・`ActorCollisionResolver` など）の測定。

集計は、リポジトリの直下で `python3 -I .claude/skills/mutation-campaign/scripts/report.py <レポート名> [ファイル名の一部]`（完了分）、`live.py`（実行中の分）。

## 性能改善（`test50-work` のみ、未取り込み）

- `editor/MapEditorStore.ts`: 取り消し履歴でマップ全体を複製せず、`spec` 以外を共有する。六本木（7,744 セル）でドラッグ 1 回 約 320 → 0.2ms、履歴 1 件 約 10.9MB → 9KB。
- `WorldState.step()`（Bot 5 人・警察あり）: 計測込みで 1 ティック平均 4.4ms、割り当て約 260KB。最大の関数でも CPU の 4.7% で、突出した箇所が無いため変更していない。
