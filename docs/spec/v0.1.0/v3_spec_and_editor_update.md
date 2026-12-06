# v3 マップ仕様変更・エディタ機能拡充 設計記録 (v0.1.0)

## 1. 変更概要と設計判断

1. **v3 マップスキーマ統合 (`domain/schema/mapSchema.ts`)**
   - `spec.width` / `spec.height` を廃止し、`spec.chunksX` / `spec.chunksY` へ統合。
   - ルートの `seed` と `spec.seed` を `spec.seed` のみへ統合。
   - バイオーム定義をランタイムハードコードから `spec.biomes`（複数種類のバイオーム定義配列）へ移行。
   - チャンク単位のバイオーム割り当てを `chunkBiomes` (`Record<string, string>`) で管理。
   - `EdgeGeometryKind` から `'orthogonal'`（カギ線）を廃止し、`'line' | 'spline'` のみとする（フェールバック・データ移行なし、`assets/map/v3/*.json` も同時に修正）。
2. **標高変化量 (`ELEVATION_STEP_METERS`)**
   - `src/map/MapTypes.ts` の `ELEVATION_STEP_METERS` を `1.5` から `0.5` へ変更し、より滑らかな地形表現を可能にする。
3. **自動生成オブジェクトの廃止 (`domain/placement/objects.ts`)**
   - 街灯・信号機・自販機・武器アイテムの自動生成ロジックおよび `suppressedObjectIds` を完全廃止し、すべて `objects`（エディタの Object レイヤー手動配置）へ一本化。
4. **エディタ機能の拡充 (`editor/`)**
   - ミニ表示対応ナビゲーションドロワーによる「メタ情報編集」「2D編集」「3D簡易プレビュー」の切り替え。
   - メタ情報編集ビュー（`spec`・`biomes`・`style` の編集）とヘッダのサイズ入力廃止。
   - `chunk` レイヤー追加（`tile` と同等の操作性でチャンク別バイオーム設定）。
   - 左ペインを `object` レイヤー専用化し、建物スタンプを配置オブジェクト種別「その他アセット (`other_asset`)」へ統合。
   - 配置オブジェクトの向き (`rotationRad`) 設定と 2D 向き表示、高さモード (`terrain` / `manual`) 設定、武器アイテムの武器種別 (`weaponId`) 設定。
   - 2D 編集での `Delete` キー削除とプロパティパネルの削除ボタン新設。
   - グラフ層の直線・曲線における半透明中間操作点表示・ドラッグ実体化による複数操作点変形。

## 2. 受け入れ条件

- `assets/map/v3/*.json` 全 6 ファイルが新スキーマ（`spec.chunksX/Y/seed/biomes`、`orthogonal` なし、`suppressedObjectIds` なし）に準拠していること。
- `scripts/cli_pipeline.ts` および `scripts/build_v3_maps.mjs` が新スキーマで正常動作すること。
- 共通ドメイン・ランタイム・エディタ・CLI の単体テストが新規要件を含めてすべてパスすること。
- `npm run qa` の全品質ゲートが設定変更・除外なしで通過すること。

## 3. 2026-12-05 追加改修（7 項目）

1. **壁ずり移動**
   - 徒歩（プレイヤー・NPC）は建物ポリゴン・段差・高架バリア等で `isPointBlocked` に当たった場合、X/Y 軸個別判定に加え角度探索（±15°〜±75°）で壁沿いへ滑らかにスライド移動する（直角衝突のみ停止）。
   - 車両は建物・壁面 SAT 衝突解決時に横方向減衰や車体向きが壁方向のまま張り付かないよう、接線方向へ車体向きと速度を誘導して壁ずり走行を行う。
2. **エディタ 3D 簡易プレビューのカメラ回転・角度変更と座標表示**
   - `PreviewCameraRig` の `free` モード（斜め 33°）に方位角 `yaw`・俯角 `pitch` を持たせ、エディタ 3D 簡易プレビューで右クリック＋マウス移動により角度変更とマップ回転を可能にする。
   - 3D 簡易プレビュー上でマウス位置から地形表面との交点 $(x, y)$ を求め、画面左下 `#status-coords` をリアルタイム更新する。
3. **バイオーム定義 (`spec.biomes`) の NPC 人数指定**
   - `pedDensity` / `pedMultiplier` および 1000 分率の `*Ratio` を廃止し、`civilianCount` を含む 6 種別（`civilianCount`, `policePedCount`, `carthiefCount`, `muggerCount`, `elvisCount`, `gangCharCount`）の**目標人数**で指定する方式へ統一。
4. **信号機のプロシージャル生成化と配置物レイヤー廃止**
   - 配置物レイヤーの `traffic_light` を廃止し、`domain/road/trafficSignals.ts` による交差点プロシージャル生成（`layer4PropPlacements` および `trafficLightZones` / `LaneNetwork`）へ一本化。
5. **高架橋の標高 10m 区切り変更と異種高架の立体交差 (+10m)**
   - `MapEdge.viaductHeightMeters`（最小 10m・10m 区切り）を追加し、`SelectionDetailPanel` から変更可能とする。
   - 異なる `kind` の高架橋同士が同高度で交差する際、片方を交差点付近で更に `+10m` 嵩上げして立体交差させる（`domain/road/viaductHeight.ts`）。
