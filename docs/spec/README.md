# トップダウン 2.5D アーバンアクション・ゲーム 仕様書一覧

本ディレクトリには、Webブラウザ完結型（TypeScript / Vite / Three.js / 完全クライアントサイド）のトップダウン 2.5D アーバンアクション・ゲームの設計仕様書一式を格納する。

---

## 1. ドキュメント構成と参照順序

| 優先度 | ファイル名 | 役割・内容 | 備考 |
| :--- | :--- | :--- | :--- |
| **1（必読）** | [master_game_spec.md](./core/master_game_spec.md) | **統合ゲーム仕様書**。1〜6人マルチプレイ専用のスコープ定義、Bot戦仕様、画面遷移、武器・車両・手配度のマスターデータ、環七全域・アリーナ構成。 | 本プロジェクトのゲームルール基準。 |
| **2（必読）** | [client_architecture_and_ui_spec.md](./core/client_architecture_and_ui_spec.md) | **クライアント完結・UI/UX仕様書**。4実行単位分離構成、サーバーレスWebRTC接続（Trystero）、PC・スマホ操作、モバイル最適化、`localStorage` 保存。 | `topdown_25d_engine_spec.md` のサーバー依存部分を上書き。 |
| **3（必読）** | [map_architecture_and_editor_spec.md](./map/map_architecture_and_editor_spec.md) | **マップ生成アーキテクチャ・エディタ技術仕様書**。200mチャンク＋4×4リージョンストリーミング、25m地形・多角形ゾーニング・10m配置ブロック、ベクター道路4レイヤー生成、`assetId` 抽象化、マップエディタ、TypeScript変換CLI群。 | **マップ・空間・パイプラインの最上位正仕様**。 |
| **3a** | [road_geometry_and_junction_spec.md](./map/road_geometry_and_junction_spec.md) | **道路ジオメトリ・交差点生成 詳細仕様書**。中心線の単一ソース（スプライン適応分割・折れ点の角丸め）、連続帯生成、交差点トリムと縁石曲線、度数別ノード種別（歩行者横断・経由点）、浅角度枝の L 字曲げ、横断歩道・停止線配置、ノード無し交差の自動ノード化。 | [3] §3.2〜§3.3・§5.1 グラフ層の詳細。 |
| **3b** | [terrain_elevation_and_road_draping_spec.md](./map/terrain_elevation_and_road_draping_spec.md) | **地形標高・道路の地形密着 詳細仕様書**。双線形補間を正とする地形表面（`TerrainSurface`）とサブ格子地形メッシュ、擁壁スカートの規則、地上道路が崖を横切る箇所のスロープ化、道路・交差点・路面標示の地形密着（地形三角形での切り分け）、標高参照の統一。 | [3] §2.1・§3.3 の詳細。高さは本書、平面形状は [3a]。 |
| **3c** | [procedural_architecture_and_env_spec.md](./visual/procedural_architecture_and_env_spec.md) | **プロシージャル構造物・4面図ビルアトラス・環境生成 仕様書**。`v3_glb` 廃止後の標準仕様。4面図 PNG からの建物モジュールアトラス生成、5層箱ビル＋屋根プリセット、戸建て住宅、公園・緑地（2Dスプライトスタック草）、崖・擁壁、ゾーニング出現制御、FPS計測・遷移グラフ。 | [3] §4・[7] を上書き・統合。 |
| **3d** | [env_water_grass_and_emergency_vfx_spec.md](./visual/env_water_grass_and_emergency_vfx_spec.md) | **環境描画・透かし窓・緊急灯火 VFX・車載ラジオ 改修仕様書**。草シェルの軽量化（6 層結合・チャンク上限）、航空写真カメラでの透かし窓の欠け対策、水域のマップ全体 Dual-Grid 化と符号付き距離による縁の接続、水面 VFX、日本の緊急車両準拠の回転灯 VFX、専用 BGM 車両のラジオ無効化。 | [3c] §4.2・§4.4、[5] 系の描画仕様の詳細。 |
| **3e** | [collision_dent_shadow_and_vehicle_tuning_spec.md](./gameplay/collision_dent_shadow_and_vehicle_tuning_spec.md) | **建物当たり判定・車両の凹み VFX・ワールド影・草の追加軽量化・車両パラメータ 改修仕様書**。斜め道路の旧タイル化による建物当たり判定の欠落対策、損傷象限ビットによる凹み・歪みシェーダ、建物・高架・草・配置物の投影シャドウ、草の生成数・層数削減、全車種の最高速・加速度・耐久値の見直し。 | [1] §4.3・[3c]・[5] 系の詳細。 |
| **3f** | [shadow_sfx_and_casual_controls_spec.md](./visual/shadow_sfx_and_casual_controls_spec.md) | **影の反映・効果音追加・操作方式改修仕様書**。車両の投影シャドウ、草の影の見直し、建物影の中の草・車両・人物の暗化（影の場）、ロケット飛行音・吹き飛び悲鳴・試合開始の拍手、Type1 の武器切替 1〜0、Type2 廃止、カジュアル（キーボード＋マウス）操作。 | [2]・[5]・[7] 系と操作仕様の詳細。 |
| **3g** | [actor_vehicle_architecture_spec.md](./v0.1.0/actor_vehicle_architecture_spec.md) | **アクター・車両基底クラス整理・リソースプール・RailVehicle統合 設計仕様**。`WorldActor` 共通基底クラス、`VehicleActor` 5分類（`StandardVehicle` / `TransitVehicle` / `EmergencyVehicle` / `ArmoredCombatVehicle` / `RailVehicle`）、`VehiclePool`、旧 `TrainState` 統合。 | v0.1.0 設計正仕様。 |
| **3h** | [visual_update_daytime_tokyo_spec.md](./visual/visual_update_daytime_tokyo_spec.md) | **ビジュアルアップデート（昼の都心・ヘリ視点）設計仕様書**。太陽方向と投影影の単一ソース化、高さ方向のかすみ、接地 AO、路面ディテール・東京の路面標示、屋上設備・航空障害灯、ポストエフェクト基盤（FXAA・LUT・Bloom）、雲の影・木漏れ日・照り返し、煙・煤・破片、夜の窓・ネオン、グラフィック機能フラグ（`?gfx=` A/B 切替）とフェーズ分割。 | [5]・[3c]〜[3f] 系の描画仕様を拡張。性能規則（§2）は全描画追加に適用。 |
| **4** | [map_architecture_migration_issues.md](./archive/map_architecture_migration_issues.md) | **マップ新アーキテクチャ移行課題・現状実装ギャップ分析書**。現状実装からの技術課題および下位互換切り捨てによる破壊的変更一覧。 | 実装フェーズの設計・移行指針。 |
| **5** | [topdown_25d_engine_spec.md](./core/topdown_25d_engine_spec.md) | **エンジン技術仕様書**。Three.js 3D地形・構造物＋Sprite Stacking インスタンシング、カメラ、Rapier2D 多層物理、Web Audio、WebRTC バイナリ同期。 | 4.2節のシグナリングサーバー記述は [2] で上書き。 |
| **6** | [yamanote_map_generation_spec_v2.md](./map/yamanote_map_generation_spec_v2.md) | **東京・環七エリア マップ生成適用仕様書（v2）**。OSM/PLATEAU/DEM データソース、道路プロファイル分類、東京8バイオーム・街区アーキタイプ定義。 | [3] の基盤上で東京固有パラメータを補完。 |
| **7** | [topdown_25d_asset_procurement_spec.md](./core/topdown_25d_asset_procurement_spec.md) | **アセット調達・制作パイプライン仕様書**。Sprite Stacking 車両・人物、外部3D構造物正規化（`build:assets` / `asset-manifest.json`）、SE/ラジオ音源、ライセンス台帳（`assets_manifest.csv`）。 | 段階的調達・正規化・権利管理基準。 |
| **参考** | [multiplayer_spec.md](./archive/multiplayer_spec.md) | **マルチプレイ基本ルール（原案）**。参考ゲーム PC版準拠の対戦ルール・HUD・スコアリング定義。 | [1] にて1人〜対応へ拡張済み。 |
| **参考** | [singleplayer_spec.md](./archive/singleplayer_spec.md) | **シングルプレイ基本ルール（参考）**。ミッション・勢力・残機等。本プロジェクトでは原則実装対象外（車両・武器・警察仕様のみ流用）。 | スコープ外項目の確認用。 |
| **旧版** | [yamanote_map_generation_spec.md](./archive/yamanote_map_generation_spec.md) | **山手線内マップ生成仕様書（v1・廃止）**。旧4m均一タイル・一律2車線案。 | [3]・[6] により上書き・廃止。 |

---

## 2. 仕様書間の整合性ルール（Conflict Resolution）

事前検討資料から本プロジェクトの要件（完全クライアントサイド・サーバーレス・1人〜マルチプレイ・PC/スマホ対応・新マップ基盤）へ統合するにあたり、下位互換を切り捨てて以下の通り仕様を上書き・確定している。

1. **マップ空間・生成アーキテクチャ**: 旧仕様の「1タイル $= 4\text{m}$ 均一グリッド・立方体ブロック群・`map_chunks.bin` 単一ファイル・Python CLI 併用・インゲーム簡易エディタ」はすべて廃止し、[map_architecture_and_editor_spec.md](./map/map_architecture_and_editor_spec.md) の **「$200\text{m}$ チャンク・$4 \times 4$ リージョン動的ストリーミング・$25\text{m}$ 地形グリッド・多角形ゾーニング・$10\text{m}$ 配置ブロック・ベクターグラフ 4 レイヤー道路・正規化 3D モデル（`assetId` 抽象化）・専用マップエディタ（別タブプレビュー連携）・TypeScript CLI 統一」** を正とする。
2. **シグナリング方式**: `topdown_25d_engine_spec.md`（4.2節）の「WebSocket シグナリングサーバ・TURN・Host Migration」は採用せず、`client_architecture_and_ui_spec.md`（第2章）の**サーバーレス手動シグナリング（Trystero ルームID方式）**を正とする。
3. **最小プレイ人数**: `multiplayer_spec.md`（2.1節）の「2〜6人」を拡張し、`master_game_spec.md`（第2章）の**「1〜6人（ソロ即開始・AI Bot 最大5体追加可能）」**を正とする。
4. **WASM スレッディング**: 静的ホスティング（GitHub Pages 等）での COOP/COEP ヘッダ制約を回避するため、Rapier2D は `SharedArrayBuffer` 非依存のシングルスレッド版（`@dimforge/rapier2d-compat`）を使用する。

---

## 3. 推奨実装ロードマップ（新アーキテクチャ準拠）

1. **Milestone 1（共通ドメイン基盤・アセット正規化パイプライン）**:
   * 「共通ドメインロジック」「ゲーム本体 兼 実ゲームプレビュー」「マップエディタ」「TypeScript 変換 CLI 群」の 4 実行単位を分離。
   * `npm run build:assets` による外部 3D モデル正規化・基礎スカート付与・`asset-manifest.json` 出力と、Sprite Stacking パイプラインを統合。
2. **Milestone 2（3D チャンク・4 レイヤー道路・3 段階ストリーミング基盤）**:
   * $200\text{m}$ チャンク（Active $3 \times 3$ / Visual $5 \times 5$ / Summary Only）、$25\text{m}$ スロープ・崖地形、4 レイヤープロシージャル道路、多層物理コリジョン、ベクターグラフ AI 運行の実装。
3. **Milestone 3（マップエディタ・地図インポート・プレビュー連携）**:
   * 2D ベクター編集・3D 簡易プレビュー・Linter・File System Access API / ZIP / IndexedDB ドラフト保存・別タブ実ゲームプレビュー（IndexedDB / BroadcastChannel）と `import:map` / `lint:map` / `build:map` の完成。
4. **Milestone 4（環七全域・アリーナ本番化・マルチプレイ最終調整）**:
   * 環七通り内側全域（$20 \times 30$ チャンク）および切り出しアリーナのリージョンバイナリ生成、ライセンス台帳検証、モバイル最適化。
