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
