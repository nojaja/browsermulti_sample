# 仕様書インデックス (`docs/spec/INDEX.md`)

仕様を確認する際は、まず本インデックスで該当ドメインの仕様書を特定し、必要なファイルのみを参照してください。
- 視覚検証アーカイブ・スクリーンショット・計測 JSON は `docs/artifacts/` に分離されています。
- TypeDoc 自動生成物は `docs/typedoc-md/` に分離されています。
- 全体の詳細説明・整合性ルールは [README.md](./README.md) を参照してください。

## 現行仕様（ドメイン別）

| ドメイン | ファイル | 概要 |
|---|---|---|
| `core/` | [master_game_spec.md](./core/master_game_spec.md) | 統合ゲーム仕様・スコープ・ルール・マスターデータ |
| `core/` | [client_architecture_and_ui_spec.md](./core/client_architecture_and_ui_spec.md) | クライアント完結構成・WebRTC（Trystero）・操作・UI/UX |
| `core/` | [topdown_25d_engine_spec.md](./core/topdown_25d_engine_spec.md) | エンジン技術仕様（Three.js / Sprite Stacking / Rapier2D / Web Audio） |
| `core/` | [topdown_25d_asset_procurement_spec.md](./core/topdown_25d_asset_procurement_spec.md) | アセット調達・正規化パイプライン・ライセンス台帳 |
| `core/` | [topdown_25d_ui_score_spec.md](./core/topdown_25d_ui_score_spec.md) | UI・HUD・スコア仕様 |
| `core/` | [replay_and_free_camera_spec.md](./core/replay_and_free_camera_spec.md) | 隠しモード（`?hidden=1`）：ゲームリプレイ記録・再生・参照モードのフリーカメラ |
| `map/` | [map_architecture_and_editor_spec.md](./map/map_architecture_and_editor_spec.md) | マップ生成アーキテクチャ・チャンク・エディタ最上位正仕様 |
| `map/` | [road_geometry_and_junction_spec.md](./map/road_geometry_and_junction_spec.md) | 道路ジオメトリ・交差点・横断歩道・停止線詳細仕様 |
| `map/` | [terrain_elevation_and_road_draping_spec.md](./map/terrain_elevation_and_road_draping_spec.md) | 地形標高・擁壁・道路の地形密着詳細仕様 |
| `map/` | [yamanote_map_generation_spec_v2.md](./map/yamanote_map_generation_spec_v2.md) | 東京・環七エリア マップ生成適用仕様（v2） |
| `map/` | [map_e2e_test_and_edge_cases.md](./map/map_e2e_test_and_edge_cases.md) | マップ E2E テスト・エッジケース仕様 |
| `gameplay/` | [vehicle_physics_spec.md](./gameplay/vehicle_physics_spec.md) | 車両物理・挙動・衝突仕様 |
| `gameplay/` | [npc_vehicle_ai_spec.md](./gameplay/npc_vehicle_ai_spec.md) | NPC 車両 AI 仕様 |
| `gameplay/` | [police_wanted_ai_spec.md](./gameplay/police_wanted_ai_spec.md) | 警察・手配度 AI 仕様 |
| `gameplay/` | [player_controls_spec.md](./gameplay/player_controls_spec.md) | プレイヤー操作仕様 |
| `gameplay/` | [topdown_25d_combat_vfx_damage_spec.md](./gameplay/topdown_25d_combat_vfx_damage_spec.md) | 戦闘・ダメージ・VFX 仕様 |
| `gameplay/` | [collision_dent_shadow_and_vehicle_tuning_spec.md](./gameplay/collision_dent_shadow_and_vehicle_tuning_spec.md) | 建物当たり判定・凹み VFX・影・草軽量化・車両調整仕様 |
| `visual/` | [procedural_architecture_and_env_spec.md](./visual/procedural_architecture_and_env_spec.md) | プロシージャル構造物・4面図ビルアトラス・環境生成仕様 |
| `visual/` | [env_water_grass_and_emergency_vfx_spec.md](./visual/env_water_grass_and_emergency_vfx_spec.md) | 環境描画・水域・草・緊急灯火・車載ラジオ仕様 |
| `visual/` | [topdown_25d_graphics_shadow_occlusion_spec.md](./visual/topdown_25d_graphics_shadow_occlusion_spec.md) | グラフィックス・影・オクルージョン仕様 |
| `visual/` | [shadow_sfx_and_casual_controls_spec.md](./visual/shadow_sfx_and_casual_controls_spec.md) | 影反映・SE追加・カジュアル操作仕様 |
| `visual/` | [topdown_25d_tire_marks_spec.md](./visual/topdown_25d_tire_marks_spec.md) | タイヤ痕仕様 |
| `visual/` | [visual_update_daytime_tokyo_spec.md](./visual/visual_update_daytime_tokyo_spec.md) | ビジュアルアップデート（昼の都心・ヘリ視点）設計仕様 |
| `v0.1.0/` | [actor_vehicle_architecture_spec.md](./v0.1.0/actor_vehicle_architecture_spec.md) | アクター・車両基底クラス・リソースプール設計仕様 |
| `v0.1.0/` | [v3_spec_and_editor_update.md](./v0.1.0/v3_spec_and_editor_update.md) | v3 仕様・エディタ更新記録 |
| `v0.1.0/` | [quality_baseline_audit.md](./v0.1.0/quality_baseline_audit.md) | 品質ベースライン監査結果 |

## アーカイブ・旧版（`archive/` — 通常参照不要）

| ファイル | 備考 |
|---|---|
| [yamanote_map_generation_spec.md](./archive/yamanote_map_generation_spec.md) | 旧版 v1（廃止） |
| [map_architecture_migration_issues.md](./archive/map_architecture_migration_issues.md) | 移行課題・ギャップ分析メモ |
| [multiplayer_spec.md](./archive/multiplayer_spec.md) | 原案（`master_game_spec.md` へ統合済み） |
| [singleplayer_spec.md](./archive/singleplayer_spec.md) | 参考（原則スコープ外） |
