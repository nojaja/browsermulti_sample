# ドキュメント・インデックス（`docs/INDEX.md`）

本プロジェクト（`browsermulti01`）の設計資料の検索ハブです。調査・実装・レビュー時は、まずここから該当ドキュメントを特定し、必要なファイルのみを参照してください。

機能追加・修正の影響調査には [機能別の実装・テスト索引](./implementation/INDEX.md) を使えます。変更内容から、最初に読む関数、影響が及ぶ処理、関連テストを探せます。[検索例と更新手順](./implementation-guide.md) も参照してください。

---

## 1. 全体構成

```text
docs/
├── INDEX.md            # 本ファイル（docs 配下の目次）
├── overview.md         # 目的・目標・できること・やらないこと（1ファイル集約）
├── architecture.md     # システム構成・技術スタック・画面/処理の全体像
├── domain.md           # ドメイン知識・業務ルール（コードから推測しにくい情報）
├── adr/                # Architecture Decision Records（設計判断・却下案の記録）
├── specs/              # 機能仕様書・要件・受入条件（機能単位で分割）
├── implementation/     # 機能別の実装箇所・影響範囲・関連テスト（npm run docs で生成）
├── artifacts/          # Git非管理：不具合調査・修正時の作業用資料（README.md のみ管理）
└── tsdoc-md/           # Git非管理：tsdoc-markdown 自動生成 API リファレンス（npm run docs）
```

---

## 2. まず読むドキュメント（プロジェクト全体把握）

| ファイル | 役割 | 参照タイミング |
| :--- | :--- | :--- |
| [overview.md](./overview.md) | なぜ作るか・何を作るか・目的・目標・スコープ（できること/やらないこと） | 初回参加時、機能追加・スコープ判断時 |
| [architecture.md](./architecture.md) | 4実行単位分離、技術スタック、空間階層、実行ループ、アクター階層、P2P構成 | 設計変更、依存関係・モジュール配置判断時 |
| [domain.md](./domain.md) | ゲームルール、地形/道路の正、ゾーニング/決定論生成、Sprite Stacking 規則 | ビジネスロジックや生成アルゴリズム実装・調査時 |

---

## 3. 設計判断記録（ADR: `adr/`）

過去の却下案や旧仕様への誤った書き戻しを防ぐため、主要な設計判断の根拠を記録しています。

| ADR | タイトル | 主な内容 |
| :--- | :--- | :--- |
| [0001-initial-tech-stack.md](./adr/0001-initial-tech-stack.md) | 初期技術スタックとクライアント完結構成 | TypeScript/Vite/Three.js + Sprite Stacking、Rapier2D シングルスレッド、Trystero サーバーレス WebRTC、4実行単位分離 |
| [0002-v3-vector-map-and-chunk-architecture.md](./adr/0002-v3-vector-map-and-chunk-architecture.md) | v3 ベクターマップ・200mチャンク基盤への移行 | 旧4mタイル/Python CLI/カギ線/`pedDensity` の廃止と v3 スキーマ統合・信号機自動生成化 |
| [0003-procedural-buildings-and-visual-unification.md](./adr/0003-procedural-buildings-and-visual-unification.md) | 外部 GLB 建物の廃止と 4面図構造物への統一 | `v3_glb` 廃止、4面図 PNG アトラス＋プロシージャル箱ビル/戸建て、共通 `NEAREST` シェーダ |
| [0004-actor-vehicle-pool-and-dependency-boundaries.md](./adr/0004-actor-vehicle-pool-and-dependency-boundaries.md) | アクター階層整理・VehiclePool・依存境界・品質ゲート | `WorldActor` / `VehicleActor` 5分類 / `VehiclePool`、`depcruise` 境界、mutator 設定 |
| [0005-road-geometry-and-terrain-draping.md](./adr/0005-road-geometry-and-terrain-draping.md) | 道路ジオメトリ・交差点・地形密着の確定仕様 | 中心線単一ソース、縁石段差維持、度数2小交差点(`_wp_`除外)、浅角度L字曲げ、坂道交差点の地形密着 |
| [0006-rail-station-on-edge.md](./adr/0006-rail-station-on-edge.md) | 駅をグラフの線の種別 `station` で表す | 駅の正は線（全長が駅）、`station` 区画は駅ビルを広げる範囲、駅区分の一覧・島式ホームは却下 |
| [0007-composition-over-inheritance-chains.md](./adr/0007-composition-over-inheritance-chains.md) | 継承の連なりをやめて部品の合成にする | `GameApp` / `BotAiController` は部品を組み立てる役、依存は一方向、逆向きは `MatchFlow` などのインターフェース、試合の状態は `GameSession` |

---

## 4. 機能仕様書（`specs/`）

### コア・ゲームルール・通信・UI
| ファイル | 概要 |
| :--- | :--- |
| [game_rules_and_master_data.md](./specs/game_rules_and_master_data.md) | 1〜6人マルチ/ソロルール、ロビー設定、画面遷移、撃破・自滅のポイント（手配度倍率）、Bot の行動（スコア戦の目的スタック・轢き殺し・被弾時の反撃/逃走・個体差・配達済み車両）、タクシーの乗車・降車マーカー、目的地マーカーの枠と到着判定、プレイヤー/武器/車両/パワーアップのマスターデータ |
| [multiplayer_and_ui_controls.md](./specs/multiplayer_and_ui_controls.md) | 完全クライアントサイド要件、Trystero WebRTC 接続フロー、PC/スマホ操作、品質スケーリング、`localStorage` |
| [engine_rendering_and_sprite_stacking.md](./specs/engine_rendering_and_sprite_stacking.md) | 描画パイプライン、カメラ制御、Sprite Stacking アルゴリズム、Rapier2D 物理、オーディオ、WebRTC 同期詳細 |
| [ui_hud_and_score.md](./specs/ui_hud_and_score.md) | UI・HUD レイアウト・スコア表示仕様 |
| [tutorial_mode.md](./specs/tutorial_mode.md) | チュートリアルモード・コントローラグリフ表示・一本道コース・エディタ編集仕様 |
| [touch_control_plan_f_gamepad_throttle.md](./specs/touch_control_plan_f_gamepad_throttle.md) | スマホ操作方式 案F（`plan_f`）: ゲームパッド配色＋アナログスロットル型（VPad 設計書の読み替え・配置・受け入れ条件） |
| [replay_and_free_camera.md](./specs/replay_and_free_camera.md) | 隠しモード（`?hidden=1`）：リプレイ記録/再生・参照モードのフリーカメラ・Bot 目標表示（F4） |
| [asset_procurement_and_pipeline.md](./specs/asset_procurement_and_pipeline.md) | アセット調達・正規化パイプライン・ライセンス台帳（`assets_manifest.csv`） |

### マップ・空間・道路・地形
| ファイル | 概要 |
| :--- | :--- |
| [map_architecture_and_editor.md](./specs/map_architecture_and_editor.md) | マップ生成基盤（200mチャンク/25m地形/10mブロック/4レイヤー道路）、マップエディタ、TS 変換 CLI |
| [road_geometry_and_junction.md](./specs/road_geometry_and_junction.md) | 道路中心線・連続リボン・交差点トリム・縁石曲線・横断歩道/停止線・浅角度枝・高架交差詳細・取付道路の口元と横断歩道・鉄道高架の架線・高架の縦断・高速道路の標示と標識 |
| [terrain_elevation_and_road_draping.md](./specs/terrain_elevation_and_road_draping.md) | `TerrainSurface` 双線形補間、サブ格子メッシュ、擁壁・崖スロープ化、道路/交差点の高さ、道路脇の段差（斜面・擁壁のつなぎ・白いガードレール）、路面に置くもの（タイヤ痕・デカール等）の高さと傾き |
| [tokyo_yamanote_map_generation.md](./specs/tokyo_yamanote_map_generation.md) | 東京・環七エリア固有パラメータ、OSM/PLATEAU/DEM 適用、東京8バイオーム・街区定義 |
| [akihabara_plateau_map.md](./specs/akihabara_plateau_map.md) | 秋葉原・神田マップ（`akihabara`）と、OSM・PLATEAU からの取り込み（`import:area`） |
| [roppongi_plateau_map.md](./specs/roppongi_plateau_map.md) | 六本木・赤坂・虎ノ門マップ（`roppongi`。取り込み・首都高・目印の建物・区画編集・防音壁と照明柱・地下鉄の出入口・首都高の一般車・緑地の森・立入禁止の柵は実装済み） |
| [river_and_bridge.md](./specs/river_and_bridge.md) | グラフに配置する川（水面・護岸・当たり判定）と、川を渡る道路の橋 |
| [rail_station.md](./specs/rail_station.md) | 駅の線（`station`）と、ホーム・上屋・人工地盤・駅舎・駅ビルの生成、列車の停車位置、エディタでの編集 |
| [building_variety.md](./specs/building_variety.md) | 建物の型のクラス構成と、区域ごとの街並み（ペンシルビル・低層店舗・セットバック・低層部＋塔） |
| [map_e2e_and_edge_cases.md](./specs/map_e2e_and_edge_cases.md) | マップ E2E テストおよびエッジケース仕様 |

### ゲームプレイ・物理・AI・戦闘
| ファイル | 概要 |
| :--- | :--- |
| [vehicle_physics.md](./specs/vehicle_physics.md) | 車両物理・ドリフト・衝突挙動仕様 |
| [npc_vehicle_ai.md](./specs/npc_vehicle_ai.md) | NPC 車両・交通 AI 仕様 |
| [police_wanted_ai.md](./specs/police_wanted_ai.md) | 警察追跡・手配度 AI 仕様 |
| [player_controls.md](./specs/player_controls.md) | プレイヤー操作仕様 |
| [combat_vfx_and_damage.md](./specs/combat_vfx_and_damage.md) | 戦闘・武器・ダメージ・VFX 仕様 |
| [collision_dent_shadow_and_vehicle_tuning.md](./specs/collision_dent_shadow_and_vehicle_tuning.md) | 建物当たり判定・車両凹み VFX・ワールド影・草軽量化・全車種パラメータ調整 |

### ビジュアル・シェーダー・サウンド
| ファイル | 概要 |
| :--- | :--- |
| [procedural_architecture_and_env.md](./specs/procedural_architecture_and_env.md) | プロシージャル構造物・4面図ビルアトラス・箱ビル/戸建て・公園/緑地生成仕様 |
| [env_water_grass_and_emergency_vfx.md](./specs/env_water_grass_and_emergency_vfx.md) | 草シェル軽量化・透かし窓・水域 Dual-Grid・水面/緊急灯火 VFX・車載ラジオ制御 |
| [graphics_shadow_and_occlusion.md](./specs/graphics_shadow_and_occlusion.md) | グラフィックス詳細・影・オクルージョン・車両灯火 VFX |
| [shadow_sfx_and_casual_controls.md](./specs/shadow_sfx_and_casual_controls.md) | 車両/草/建物影の反映・効果音追加（電車の走行音・空気ブレーキの排気音・ドップラー効果・ビルの反響を含む）・カジュアル操作方式 |
| [tire_marks.md](./specs/tire_marks.md) | タイヤ痕（スキッドマーク）描画・リングバッファ仕様 |
| [visual_update_daytime_tokyo.md](./specs/visual_update_daytime_tokyo.md) | ビジュアルアップデート（昼の都心・ヘリ視点・ポストエフェクト・昼夜変化・巨大ビジョン・`?gfx=`） |
| [shibuya_rendering_phases.md](./specs/shibuya_rendering_phases.md) | 渋谷交差点の描画改善。Phase 0〜6 の実装・性能比較・目視評価と残課題 |

### バージョン設計記録・品質・デプロイ
| ファイル | 概要 |
| :--- | :--- |
| [actor_and_vehicle_architecture.md](./specs/actor_and_vehicle_architecture.md) | `WorldActor` / `VehicleActor` 5分類 / `VehiclePool` / `RailVehicle` 統合仕様 |
| [v3_editor_and_gameplay_updates.md](./specs/v3_editor_and_gameplay_updates.md) | v3 マップ仕様変更・エディタ拡充・壁ずり・See-Through・Bot AI 改善記録 |
| [quality_baseline_and_gates.md](./specs/quality_baseline_and_gates.md) | `npm run qa` 品質ゲート基準・監査結果・例外設定記録 |
| [performance_audit.md](./specs/performance_audit.md) | ビルド成果物・起動・連戦の資源を確かめる監査の項目と基準値 |
| [github_pages_deployment.md](./specs/github_pages_deployment.md) | GitHub Actions による GitHub Pages 自動ビルド・デプロイ・事前アセット復元手順 |

### アーカイブ（`specs/archive/` — 通常参照不要）
| ファイル | 備考 |
| :--- | :--- |
| [map_architecture_migration_issues.md](./specs/archive/map_architecture_migration_issues.md) | 旧仕様からの移行課題・ギャップ分析メモ |
| [multiplayer_spec.md](./specs/archive/multiplayer_spec.md) | マルチプレイ原案（[game_rules_and_master_data.md](./specs/game_rules_and_master_data.md) へ統合済み） |
| [singleplayer_spec.md](./specs/archive/singleplayer_spec.md) | シングルプレイ参考（原則スコープ外） |
| [yamanote_map_generation_spec.md](./specs/archive/yamanote_map_generation_spec.md) | 旧版 v1（廃止） |

---

## 5. 作業用資料・自動生成物

* **[artifacts/README.md](./artifacts/README.md)**: 不具合調査・修正時の一時資料（`<issue-name>/before|after|fix_proposal.md`）の運用ルール。`README.md` のみ Git 管理。
* **`docs/tsdoc-md/`**: `npm run docs` で自動生成される TypeScript API ドキュメント（Git 非管理）。
