# マップ新アーキテクチャ移行課題・現状実装ギャップ分析書

* **対象仕様**: [map_architecture_and_editor_spec.md](../map/map_architecture_and_editor_spec.md)
* **方針**: **下位互換を切り捨てた破壊的刷新を前提**とし、旧 4m 均一タイルグリッド・`map_chunks.bin` / 単一 JSON バンドル方式から、新仕様の「ハイブリッド空間階層＋リージョン動的ストリーミング＋4レイヤープロシージャル道路＋正規化 3D モデル抽象化＋マップエディタ分離構成」へ移行する。

---

## 1. 現状実装からの主要ギャップと技術課題一覧

### 課題 1：空間モデル・データ構造の全面刷新（4m 均一配列 → ハイブリッド階層）
* **現状の実装**:
  * `src/map/MapTypes.ts` / `src/map/MapCompiler.ts` が 1 タイル $= 4.0\text{m}$ の均一 2D 配列（`Uint8Array`: `tiles`, `heights`, `baseElevations`, `slopeTiles`, `roadArrows` 等）を前提としている。
  * `src/map/MapData.ts` が `assets/map/*.json` をビルド時に静的インポートし、起動時にマップ全量を `compileCityMap()` で展開している。
* **課題と対応**:
  * 環七内側規模（$4,000\text{m} \times 6,000\text{m}$、$20 \times 30$ チャンク $= 600$ チャンク）を均一グリッド全展開＋静的 JSON バンドルすると、メモリ・初期ロード時間・バンドルサイズが破綻する。
  * 空間構造を **リージョン（$4 \times 4$ チャンク / $800\text{m}$）→ チャンク（$200\text{m}$）→ 地形グリッド（$25\text{m}$ / $8 \times 8$）→ 多角形ゾーニングエリア（`priority` 重ね塗り）→ 配置ブロック（$10\text{m}$ / $20 \times 20$）** へ全面移行する。
  * 常駐データ（`global-graph.bin`, `chunk-summaries.bin`, `world-meta.json`）と、リージョン単位のバイナリ分割・動的フェッチ（Active Ring $3 \times 3$ / Visual Ring $5 \times 5$ / Summary Only + LRU キャッシュ）を実装する。

### 課題 2：4 実行単位の分離と共通ドメインロジックの単一ソース化
* **現状の実装**:
  * `scripts/build_maps.mjs` が `esbuild` で `src/map/*` を一時バンドルして実行しているが、ランタイム用・ビルド用・トポロジー生成・リンターの境界が曖昧。
  * マップエディタおよび外部地図インポートツールは未実装。
* **課題と対応**:
  * **「共通ドメインロジック」「ゲーム本体 兼 実ゲームプレビュー」「マップエディタ」「TypeScript 変換 CLI 群」** の 4 実行単位を明確に分離する。
  * 道路スプライン展開、交差点自動トリム、$10\text{m}$ ブロック衝突判定、決定論的 PRNG（Mulberry32 ＋ Rendezvous Hashing）、データスキーマ型定義を DOM・Node.js `fs` 非依存の純粋 TypeScript モジュールとして単一ソース化し、プレビューと本番ビルドの差異をゼロにする。

### 課題 3：レンダリングパイプラインの刷新（`ChunkRenderer.ts`）
* **現状の実装**:
  * `src/engine/ChunkRenderer.ts` はマップ全体を一括走査し、4m 立方体ブロックの `InstancedMesh`（LID Shading・バイヤーディザ透過付き）を生成するモノリシック実装。
* **課題と対応**:
  * **動的チャンク生成／破棄**: Active Ring（$3 \times 3$）のフル描画と Visual Ring（$5 \times 5$）の静的結合メッシュ描画を動的に切り替え、範囲外は LRU キャッシュから破棄する。
  * **4 レイヤープロシージャル道路メッシュ**: 曲線（スプライン）・直角線・異幅交差点・坂道での UV 歪みを防ぐため、実距離 $s$ 基準の押し出し（路面本体／連続ライン／局所デカール／沿道プロップ）および交差点コア三角形分割を実装する。坂道上の道路・交差点は地形に密着させる（縦断カーブ補間は採用しない。課題 9）。
  * **3D 構造物モデルと 2D スプライトスタッキングの視覚統一**: 建物・橋梁・沿道プロップは `assetId` ＋ `asset-manifest.json` 経由で正規化済み 3D モデルをロードし、フラット／トゥーン調シェーダ＋`NEAREST` 低解像度テクスチャ＋控えめなスクリーン空間アウトラインを適用して 2D スプライトスタッキング（車両・人物・アイテム）と調和させる。
  * **トンネル上層カットアウト**: トンネル進入時に上層ジオメトリ（地上道路・建物）をディザ透過／カットアウトする仕組みを多層描画へ統合する。

### 課題 4：物理・コリジョン・高度判定のタイル依存脱却（`MapCollisionQuery.ts` / `VehiclePhysicsSystem.ts`）
* **現状の実装**:
  * `MapCollisionQuery.ts` は `Math.floor(wx / tileSize)` でタイル配列を引き、`TileType.BUILDING` / `slopeTiles` / `medianTiles === 3` を判定している。
  * 同一 $(x, y)$ における高架上・地上・トンネルの同時走行を厳密に分離する多層コリジョンフィルタが未整備。
* **課題と対応**:
  * 地形高度算出を **$25\text{m}$ 地形グリッドの四隅標高補間（スロープ）＋崖段差判定** へ置き換える。
  * 建物・プロップの当たり判定を、配置ブロック（$10\text{m}$）および `asset-manifest.json` の AABB/OBB・道路擁壁コリジョンに基づく空間クエリへ移行する。
  * 車両・アクターの現在走行サーフェス／高度バンドに基づく **動的コリジョンフィルタ**（Rapier2D コリジョンマスク／レイヤー分離）を導入する。

### 課題 5：AI ナビゲーション・経路探索のベクターグラフ移行（`RoadNavigation.ts` / `BotPathfinder.ts`）
* **現状の実装**:
  * `RoadNavigation.ts` は 4 方向ビットマスク（`ROAD_ARROW_UP/RIGHT/DOWN/LEFT`）タイル前提。
  * `BotPathfinder.ts` は $2\text{m}$ 均一グリッド上の A* 探索（`TileType` 参照）に依存。
* **課題と対応**:
  * 車両 AI（`RoadNavigation.ts`）を **ベクターグラフ（曲線スプライン・多叉路・左右車線レーン）上の進行度 $t \in [0, 1]$ 追従** へ刷新する。
  * 路線バス・山手線等の周回 NPC は、Summary Only チャンク内では実体を持たず **常駐グラフ上の（エッジ ID・進行度 $t$・速度）のみ更新** し、ロードリング進入時に実体化する抽象化運行を実装する。
  * `BotPathfinder.ts` は広域移動を常駐交通グラフ、局所回避を Active Ring 内の障害物 OBB・崖判定で行う 2 階層探索へ移行する。

### 課題 6：アセット正規化パイプラインとマニフェスト統合（`scripts/generate_assets.mjs` / `AssetManifest.ts`）
* **現状の実装**:
  * `src/app/AssetManifest.ts` はライセンス台帳 CSV パーサーのみ。`scripts/generate_assets.mjs` は車両等のスプライトスタックと簡易地形テクスチャ生成のみ担当。
* **課題と対応**:
  * 外部 3D モデル（GLTF/GLB 等）を取り込み、$1\text{ unit} = 1\text{m}$ スケール・底面中央ピボット・正面 $+Z$・基礎スカート（$3 \sim 5\text{m}$）自動付与・AABB/OBB 計測・軽量化・代表色抽出を行う TypeScript CLI（`npm run build:assets`）を新設する。
  * 出力される `asset-manifest.json` に描画方式（`mesh_3d` / `sprite_stack`）と物理境界・簡易プレビュー用寸法/色を保持し、将来の全面 2D スプライトスタッキング移行に備える。ライセンス台帳（`assets_manifest.csv`）とは責務を分離して連携させる。

### 課題 7：マップエディタ・プレビュー連携・外部地図インポートの新規構築
* **現状の実装**:
  * エディタ UI および OSM/DEM からの TypeScript インポートツール（`npm run import:map`）が存在しない。
* **課題と対応**:
  * ローカル完結の静的 Web アプリとしてマップエディタ（2D ベクター編集 60fps ＋ 3D 簡易カラーボックスプレビュー $3 \times 3$ チャンク ＋ Linter パネル）を新規実装する。
  * File System Access API ＋ ZIP/JSON フォールバック ＋ Undo/Redo ＋ IndexedDB 自動ドラフト保存を実装する。
  * ゲームクライアント側にプレビューモードを追加し、エディタから **IndexedDB / BroadcastChannel** 経由でプロジェクトデータと注目チャンク座標を受け取って実機試走できる連携を実装する。

### 課題 8：曲線道路・交差点ジオメトリの破綻（`domain/road/`）
* **従来の実装**:
  * 区間ごとに独立した矩形を敷いていたため、曲線外側に隙間、内側に重なりが出ていた。
  * 各エッジがノード中心まで伸びたまま交差点コア（全枝最大半幅の星形多角形）と重ねて描いていたため、区画線・歩道が交差点を貫通し、歩道が他道路の車道上に載っていた。
  * 横断歩道を固定距離に置いていたため、異幅・鋭角交差点で交差点内へ入り込み、度数 2・行き止まりにも出ていた。
  * 中心線の評価が `roadNetwork` / `placement` / `objects` / `V3RuntimeBridge` に重複していた。
* **対応**（[road_geometry_and_junction_spec.md](../map/road_geometry_and_junction_spec.md)）:
  * 中心線を単一ソース化した（`centerline.ts`）。
  * 連続帯、口元トリム、縁石曲線による交差点舗装と隅の歩道を実装した（`roadLayout.ts`）。
  * 度数 2 ノードを歩行者横断（経由点 `_wp_` は除外）として扱うようにした。
  * 浅角度の枝は L 字に曲げて接続するようにした。
  * エディタでのノード無し交差を自動でノード化し（`graphNormalize.ts`）、`lint:map` で `UNNODED_CROSSING` を報告するようにした。
  * 修正前後の計測・撮影は `docs/artifacts/road_patterns/` にある。
* **残課題**:
  * 行き止まりの転回スペース
  * 中央分離帯の交差点手前セットバックと先端キャップ
  * 平たい角度で多枝が集中する交差点の、ターン帯による舗装（交通島）
  * `V3RuntimeBridge` の旧タイルトポロジー変換は、スプライン評価のみ共通化した（折れ点の角丸めはタイル解像度では反映しない）
  * 坂道交差点の縦断カーブ補間は採用しないことにした。交差点も地形に密着させる（課題 9）。

### 課題 9：標高（スロープ・崖）上の道路・交差点・地形の破綻（`domain/terrain/` / `domain/road/roadNetwork.ts` / `V3SceneBuilder.ts`）
* **従来の実装**（計測と撮影は `docs/artifacts/slope_patterns/before/`、原因の分析は `docs/artifacts/slope_patterns/fix_proposal.md`）:
  * 車道は幅方向を左右の縁の 2 頂点で張る。交差点舗装は外周の頂点だけで三角形分割する。そのため尾根・突起・丘の上では、地形が路面を突き抜けたり、交差点全体を覆ったりする（22 ケース合計 3,693 m²、最大 1.93m）。
  * 地形メッシュは 1 セル 2 三角形なのに、道路・車両・建物は双線形補間の標高を使う。非平面セルでは最大 0.75m 食い違う。
  * 横断歩道・停止線は、水平な箱を中心 1 点の高さに置く。坂では片側が路面に沈む（30 / 106 個）。
  * 地上道路は崖を考慮せず、崖に刺さる、または宙に浮く。
* **対応**（[terrain_elevation_and_road_draping_spec.md](../map/terrain_elevation_and_road_draping_spec.md)、2026-12-01 実装済み）:
  * 地形表面の正を双線形とし、地形メッシュを 6.25m のサブ格子で一致させた（`terrainSurface.ts`。平面のセルは 2 三角形にまとめる）。`TerrainSurface` を、描画・道路・車両・建物配置・エディタ・`lint:map` で共通に使う。
  * 道路・交差点・路面標示を地形メッシュの三角形で切り分け、地形に密着させた（`terrainDrape.ts`、路面標示は `roadDecals.ts` の `layer3DecalVertices`）。横断方向も地形に沿って傾く。
  * 地上道路が崖を横切る箇所は、道路帯の範囲だけ坂にし、両脇を擁壁で閉じた（`roadCorridor.ts`、`CLIFF_RAMP` / `STEEP_CLIFF_RAMP`）。
  * セル標高の意味（北西角の標高）は変えていない。
  * 26 ケースの計測で、地形の突き抜け・路面標示の埋没・路面の浮き・段差はすべて 0 になった（`docs/artifacts/slope_patterns/after/`）。
* **影響**: 車両の接地（`MapCollisionQuery`）、建物配置（`domain/placement/`）、ランタイム物理マップの標高同期（`V3RuntimeBridge`）が参照する標高関数は `TerrainSurface` に変わった。生成順は「道路レイアウト → 地形表面 → 各メッシュ・配置」である。
* **残課題**:
  * 地形の三角形数（yamanote_full で 1.1 万 → 11 万）。ねじれに応じてセルごとの分割数を変えると減らせる。
  * `STEEP_CLIFF_RAMP` の閾値 15% は暫定値で、車両物理の登坂能力に合わせて調整する。
  * エディタの 3D 簡易プレビューの道路リボン（`MapEditorStore.buildRoadRibbons`）は、中心線の点の高さで描く簡易表示のまま（地形密着の対象外）。

---

## 2. 破壊的変更（下位互換切り捨て）の対象一覧

| 対象 | 旧仕様・旧実装 | 新仕様での扱い（切り捨て・置換） |
| :--- | :--- | :--- |
| **マップ座標・スケール** | 1 タイル $= 4.0\text{m}$、$320 \times 560$ タイル | メートル基準（$200\text{m}$ チャンク、$25\text{m}$ 地形、$10\text{m}$ 配置ブロック、環七 $4,000\text{m} \times 6,000\text{m}$）へ置換 |
| **マップ配信形式** | `assets/map/*.json` 全量バンドル / `map_chunks.bin` 単一ファイル | 常駐データ（`global-graph.bin`, `chunk-summaries.bin`, `world-meta.json`）＋リージョン単位（$4 \times 4$ チャンク）分割バイナリへ置換（v2 マップは `convert:v2` で v3 へ変換） |
| **ソース内埋め込みアセット** | `MapData.ts` での JSON 静的 import、`GameApp.ts` の CSV `?raw` import、`ChunkRenderer.ts` 内の街灯・自販機・建物ハードコード 3D 形状 | すべて `public/assets/v3/models/*.glb` + `asset-manifest.json` および `public/maps/v3/` の外部ファイルへ移行し、ソース内埋め込みをゼロ化 |
| **道路表現** | `TileType.ROAD` + `ROAD_ARROW_*` ビットマスク + $4\text{m}$ 矩形 | ベクターグラフ（直線/スプライン/直角）＋ 4 レイヤープロシージャルメッシュ ＋ 交差点自動トリムへ置換 |
| **建物・構造物表現** | プロシージャル立方体ブロック（`heights[]`） | 正規化済み外部 3D モデル（`assetId` + `asset-manifest.json` 抽象化）＋ 多角形ゾーニング決定論的配置へ置換 |
| **地図インポート言語** | Python CLI（OSMnx 等）併用案 | TypeScript CLI（`npm run import:map` / `lint:map` / `build:map` / `build:assets`）へ完全統一 |
| **エディタ形態** | インゲーム Live Reload（旧 v2 7.2 節） | 独立マップエディタ（2D 編集 / 3D 簡易）＋ 別タブ実ゲームプレビュー（IndexedDB / BroadcastChannel）へ置換 |
