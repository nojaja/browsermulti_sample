<!-- npm run docs で自動生成。分類と代表テストは scripts/implementation_index.json で編集 -->
# 通常テストの逆引き

[機能別索引](INDEX.md) ｜ 全813件、未分類220件

| テスト | 機能と変更内容 |
| --- | --- |
| [actor_collision_and_avoidance.test.ts](../../tests/actor_collision_and_avoidance.test.ts) | 代表 [試合進行・得点・プレイヤー](rules.md) 徒歩の移動と接触 ／ 候補 [試合進行・得点・プレイヤー](rules.md) 乱数の再現性 |
| [actor_config.test.ts](../../tests/actor_config.test.ts) | 未分類 |
| [actor_light_shade.test.ts](../../tests/actor_light_shade.test.ts) | 候補 [描画・カメラ・ライティング](rendering.md) スプライトの積層 |
| [air_and_reverb_values.test.ts](../../tests/air_and_reverb_values.test.ts) | 未分類 |
| [ambulance_ai_safety.test.ts](../../tests/ambulance_ai_safety.test.ts) | 未分類 |
| [app_lookahead_and_threat_bounds.test.ts](../../tests/app_lookahead_and_threat_bounds.test.ts) | 未分類 |
| [area_expressway.test.ts](../../tests/area_expressway.test.ts) | 候補 [マップ生成・配信・ストリーミング](map-generation.md) マップのデータ定義 |
| [area_greenery.test.ts](../../tests/area_greenery.test.ts) | 未分類 |
| [area_import.test.ts](../../tests/area_import.test.ts) | 候補 [鉄道・駅](rail.md) 駅の範囲 |
| [area_landmarks.test.ts](../../tests/area_landmarks.test.ts) | 未分類 |
| [asset_fingerprint.test.ts](../../tests/asset_fingerprint.test.ts) | 未分類 |
| [asset_ledger.test.ts](../../tests/asset_ledger.test.ts) | 未分類 |
| [asset_manifest_and_slices.test.ts](../../tests/asset_manifest_and_slices.test.ts) | 未分類 |
| [asset_pipeline.test.ts](../../tests/asset_pipeline.test.ts) | 未分類 |
| [audio_and_tick_workers.test.ts](../../tests/audio_and_tick_workers.test.ts) | 未分類 |
| [audio_buffer_loader.test.ts](../../tests/audio_buffer_loader.test.ts) | 代表 [音声・効果音](audio.md) 音源の事前取得・デコード・キャッシュ |
| [audio_engine_dynamics.test.ts](../../tests/audio_engine_dynamics.test.ts) | 代表 [音声・効果音](audio.md) 音源の事前取得・デコード・キャッシュ ／ 代表 [音声・効果音](audio.md) 自車のエンジン音・変速・発進 |
| [audio_engine_effects.test.ts](../../tests/audio_engine_effects.test.ts) | 代表 [音声・効果音](audio.md) 発砲・爆発 ／ 代表 [音声・効果音](audio.md) 自車のエンジン音・変速・発進 |
| [audio_engine_lifecycle.test.ts](../../tests/audio_engine_lifecycle.test.ts) | 代表 [音声・効果音](audio.md) 再生環境と音量の初期化 ／ 代表 [音声・効果音](audio.md) 音源の事前取得・デコード・キャッシュ ／ 代表 [音声・効果音](audio.md) 素材と再生経路 ／ 候補 [音声・効果音](audio.md) 自車のエンジン音・変速・発進 |
| [audio_engine_playback.test.ts](../../tests/audio_engine_playback.test.ts) | 代表 [音声・効果音](audio.md) 再生環境と音量の初期化 ／ 代表 [音声・効果音](audio.md) 素材と再生経路 ／ 代表 [音声・効果音](audio.md) 目的地の成功音 ／ 代表 [音声・効果音](audio.md) ループハンドル停止・解放 |
| [audio_engine_radio_state.test.ts](../../tests/audio_engine_radio_state.test.ts) | 候補 [音声・効果音](audio.md) 自車のエンジン音・変速・発進 ／ 代表 [音声・効果音](audio.md) 車載ラジオ |
| [audio_engine_routing.test.ts](../../tests/audio_engine_routing.test.ts) | 候補 [音声・効果音](audio.md) 自車のエンジン音・変速・発進 |
| [audio_engine_synthesis.test.ts](../../tests/audio_engine_synthesis.test.ts) | 候補 [音声・効果音](audio.md) 自車のエンジン音・変速・発進 |
| [audio_gain_routing.test.ts](../../tests/audio_gain_routing.test.ts) | 候補 [音声・効果音](audio.md) 自車のエンジン音・変速・発進 |
| [audio_playback.test.ts](../../tests/audio_playback.test.ts) | 代表 [音声・効果音](audio.md) 再生環境と音量の初期化 |
| [audit_probe.test.ts](../../tests/audit_probe.test.ts) | 未分類 |
| [audit_report.test.ts](../../tests/audit_report.test.ts) | 未分類 |
| [background_frames.test.ts](../../tests/background_frames.test.ts) | 候補 [操作・HUD](input-hud.md) 入力の割り当て |
| [barrier_zones.test.ts](../../tests/barrier_zones.test.ts) | 候補 [マップ生成・配信・ストリーミング](map-generation.md) ゲーム用地図への変換 ／ 候補 [マップ生成・配信・ストリーミング](map-generation.md) マップのデータ定義 ／ 候補 [道路・地形・河川](road.md) 線形・交差点 |
| [base_camera_controller.test.ts](../../tests/base_camera_controller.test.ts) | 代表 [描画・カメラ・ライティング](rendering.md) カメラ・遮蔽 |
| [binary_protocol.test.ts](../../tests/binary_protocol.test.ts) | 代表 [操作・HUD](input-hud.md) ゲスト入力の項目追加 ／ 代表 [通信・状態同期](multiplayer.md) ゲストの入力 ／ 代表 [通信・状態同期](multiplayer.md) 頻繁に変わる位置・速度 |
| [biome_car_ratios.test.ts](../../tests/biome_car_ratios.test.ts) | 候補 [試合進行・得点・プレイヤー](rules.md) 乱数の再現性 ／ 代表 [NPC交通・歩行者](npc-traffic.md) 出現数・車種 |
| [biome_ped_counts.test.ts](../../tests/biome_ped_counts.test.ts) | 候補 [試合進行・得点・プレイヤー](rules.md) 乱数の再現性 ／ 代表 [NPC交通・歩行者](npc-traffic.md) 歩行者・群衆 ／ 代表 [マップ生成・配信・ストリーミング](map-generation.md) 出現地点・地域設定 |
| [biome_ped_override.test.ts](../../tests/biome_ped_override.test.ts) | 候補 [試合進行・得点・プレイヤー](rules.md) 乱数の再現性 ／ 候補 [マップ生成・配信・ストリーミング](map-generation.md) ゲーム用地図への変換 |
| [biome_population.test.ts](../../tests/biome_population.test.ts) | 代表 [NPC交通・歩行者](npc-traffic.md) 出現数・車種 ／ 候補 [マップ生成・配信・ストリーミング](map-generation.md) 出現地点・地域設定 |
| [bird_scare_sources.test.ts](../../tests/bird_scare_sources.test.ts) | 未分類 |
| [bird_schedule.test.ts](../../tests/bird_schedule.test.ts) | 候補 [建物・街並み・環境](buildings.md) カラス・ハトの群れ |
| [block_archetype_layout.test.ts](../../tests/block_archetype_layout.test.ts) | 代表 [建物・街並み・環境](buildings.md) 街区の建物の割り当て |
| [boarding_jump_values.test.ts](../../tests/boarding_jump_values.test.ts) | 未分類 |
| [border_and_river_tiles.test.ts](../../tests/border_and_river_tiles.test.ts) | 候補 [道路・地形・河川](road.md) 川・護岸・橋 |
| [bot_ai_behavior.test.ts](../../tests/bot_ai_behavior.test.ts) | 候補 [試合進行・得点・プレイヤー](rules.md) 乱数の再現性 |
| [bot_ai_controller_bounds_path.test.ts](../../tests/bot_ai_controller_bounds_path.test.ts) | 候補 [操作・HUD](input-hud.md) ゲスト入力の項目追加 ／ 代表 [対戦Bot](bot.md) 経路の追従・再計算 |
| [bot_ai_controller_combat.test.ts](../../tests/bot_ai_controller_combat.test.ts) | 候補 [操作・HUD](input-hud.md) ゲスト入力の項目追加 |
| [bot_ai_controller_driving.test.ts](../../tests/bot_ai_controller_driving.test.ts) | 未分類 |
| [bot_ai_controller_foot_decisions.test.ts](../../tests/bot_ai_controller_foot_decisions.test.ts) | 候補 [操作・HUD](input-hud.md) ゲスト入力の項目追加 ／ 代表 [対戦Bot](bot.md) 行動の優先順位 |
| [bot_ai_controller_lane_goal.test.ts](../../tests/bot_ai_controller_lane_goal.test.ts) | 候補 [操作・HUD](input-hud.md) ゲスト入力の項目追加 |
| [bot_ai_controller_on_foot.test.ts](../../tests/bot_ai_controller_on_foot.test.ts) | 未分類 |
| [bot_ai_controller_pickups_police.test.ts](../../tests/bot_ai_controller_pickups_police.test.ts) | 候補 [操作・HUD](input-hud.md) ゲスト入力の項目追加 ／ 代表 [対戦Bot](bot.md) 武器の評価と偏差射撃 ／ 代表 [対戦Bot](bot.md) 周囲の把握（射線・警察・アイテム） |
| [bot_ai_controller_steering.test.ts](../../tests/bot_ai_controller_steering.test.ts) | 候補 [操作・HUD](input-hud.md) ゲスト入力の項目追加 |
| [bot_ai_controller_stuck_phase.test.ts](../../tests/bot_ai_controller_stuck_phase.test.ts) | 候補 [操作・HUD](input-hud.md) ゲスト入力の項目追加 |
| [bot_ai_controller_vehicle_decisions.test.ts](../../tests/bot_ai_controller_vehicle_decisions.test.ts) | 候補 [操作・HUD](input-hud.md) ゲスト入力の項目追加 ／ 代表 [対戦Bot](bot.md) 行動の優先順位 ／ 候補 [対戦Bot](bot.md) 徒歩経路・障害物 |
| [bot_ai_lane_and_escape.test.ts](../../tests/bot_ai_lane_and_escape.test.ts) | 候補 [対戦Bot](bot.md) 行動の優先順位 |
| [bot_ai_mission_approach_and_lane.test.ts](../../tests/bot_ai_mission_approach_and_lane.test.ts) | 代表 [車両ミッション](vehicle-mission.md) 到着判定・マーカー ／ 候補 [対戦Bot](bot.md) 行動の優先順位 ／ 候補 [対戦Bot](bot.md) 車線・追跡 ／ 代表 [対戦Bot](bot.md) ミッション・乗り換え |
| [bot_ai_navigation_and_combat.test.ts](../../tests/bot_ai_navigation_and_combat.test.ts) | 候補 [対戦Bot](bot.md) 行動の優先順位 ／ 候補 [対戦Bot](bot.md) 徒歩経路・障害物 ／ 代表 [対戦Bot](bot.md) 経路の追従・再計算 |
| [bot_ai_police_and_proximity.test.ts](../../tests/bot_ai_police_and_proximity.test.ts) | 候補 [対戦Bot](bot.md) 行動の優先順位 ／ 代表 [対戦Bot](bot.md) 周囲の把握（射線・警察・アイテム） |
| [bot_ai_score_strategy_integration.test.ts](../../tests/bot_ai_score_strategy_integration.test.ts) | 候補 [対戦Bot](bot.md) 行動の優先順位 ／ 代表 [対戦Bot](bot.md) スコア戦・個体差 |
| [bot_ai_steering_and_aim_stability.test.ts](../../tests/bot_ai_steering_and_aim_stability.test.ts) | 候補 [対戦Bot](bot.md) 行動の優先順位 ／ 候補 [対戦Bot](bot.md) 徒歩経路・障害物 |
| [bot_ai_stuck_and_hazard_avoidance.test.ts](../../tests/bot_ai_stuck_and_hazard_avoidance.test.ts) | 候補 [対戦Bot](bot.md) 行動の優先順位 ／ 候補 [対戦Bot](bot.md) 徒歩経路・障害物 |
| [bot_attack_response.test.ts](../../tests/bot_attack_response.test.ts) | 候補 [対戦Bot](bot.md) 行動の優先順位 ／ 代表 [対戦Bot](bot.md) スコア戦・個体差 |
| [bot_decision_rules_boundary.test.ts](../../tests/bot_decision_rules_boundary.test.ts) | 候補 [対戦Bot](bot.md) スコア戦・個体差 |
| [bot_delivered_vehicle.test.ts](../../tests/bot_delivered_vehicle.test.ts) | 代表 [車両ミッション](vehicle-mission.md) 配送・広告車 ／ 代表 [対戦Bot](bot.md) ミッション・乗り換え |
| [bot_goal_debug_overlay.test.ts](../../tests/bot_goal_debug_overlay.test.ts) | 候補 [対戦Bot](bot.md) 行動の優先順位 ／ 代表 [リプレイ・観戦](replay.md) 自由視点・Bot表示 |
| [bot_goal_stack.test.ts](../../tests/bot_goal_stack.test.ts) | 未分類 |
| [bot_lane_router_optimal.test.ts](../../tests/bot_lane_router_optimal.test.ts) | 候補 [試合進行・得点・プレイヤー](rules.md) 乱数の再現性 ／ 代表 [対戦Bot](bot.md) 車線・追跡 |
| [bot_lane_router_search.test.ts](../../tests/bot_lane_router_search.test.ts) | 未分類 |
| [bot_obstacle_jump_and_kickboard_switch.test.ts](../../tests/bot_obstacle_jump_and_kickboard_switch.test.ts) | 候補 [操作・HUD](input-hud.md) ゲスト入力の項目追加 ／ 候補 [対戦Bot](bot.md) 行動の優先順位 |
| [bot_pathfinder.test.ts](../../tests/bot_pathfinder.test.ts) | 候補 [対戦Bot](bot.md) 徒歩経路・障害物 |
| [bot_pathfinder_contract.test.ts](../../tests/bot_pathfinder_contract.test.ts) | 候補 [対戦Bot](bot.md) 徒歩経路・障害物 |
| [bot_pathfinder_prune.test.ts](../../tests/bot_pathfinder_prune.test.ts) | 代表 [対戦Bot](bot.md) 徒歩経路・障害物 |
| [bot_pathfinder_search_contract.test.ts](../../tests/bot_pathfinder_search_contract.test.ts) | 代表 [対戦Bot](bot.md) 徒歩経路・障害物 |
| [bot_pursuit_steering.test.ts](../../tests/bot_pursuit_steering.test.ts) | 代表 [対戦Bot](bot.md) 車線・追跡 |
| [bot_ranged_combat.test.ts](../../tests/bot_ranged_combat.test.ts) | 未分類 |
| [bot_route_cost_and_fallback.test.ts](../../tests/bot_route_cost_and_fallback.test.ts) | 候補 [対戦Bot](bot.md) 徒歩経路・障害物 |
| [bot_score_strategist.test.ts](../../tests/bot_score_strategist.test.ts) | 未分類 |
| [bot_score_strategy.test.ts](../../tests/bot_score_strategy.test.ts) | 代表 [対戦Bot](bot.md) スコア戦・個体差 |
| [bot_target_selection_stability.test.ts](../../tests/bot_target_selection_stability.test.ts) | 候補 [操作・HUD](input-hud.md) ゲスト入力の項目追加 |
| [bot_vehicle_stuck_and_steering.test.ts](../../tests/bot_vehicle_stuck_and_steering.test.ts) | 未分類 |
| [building_atlas.test.ts](../../tests/building_atlas.test.ts) | 未分類 |
| [building_bucket_grid.test.ts](../../tests/building_bucket_grid.test.ts) | 未分類 |
| [building_corner_rounding.test.ts](../../tests/building_corner_rounding.test.ts) | 未分類 |
| [building_design_layers.test.ts](../../tests/building_design_layers.test.ts) | 代表 [建物・街並み・環境](buildings.md) 建物の種類・外形 |
| [building_height_cap.test.ts](../../tests/building_height_cap.test.ts) | 候補 [建物・街並み・環境](buildings.md) 区画・建物の配置 |
| [building_lot_split.test.ts](../../tests/building_lot_split.test.ts) | 候補 [建物・街並み・環境](buildings.md) 建物の種類・外形 |
| [building_outline_and_roof_materials.test.ts](../../tests/building_outline_and_roof_materials.test.ts) | 候補 [建物・街並み・環境](buildings.md) 外壁・屋根・看板 |
| [building_signage_rules.test.ts](../../tests/building_signage_rules.test.ts) | 代表 [建物・街並み・環境](buildings.md) 外壁・屋根・看板 |
| [building_variety.test.ts](../../tests/building_variety.test.ts) | 候補 [建物・街並み・環境](buildings.md) 区画・建物の配置 ／ 代表 [建物・街並み・環境](buildings.md) 建物の種類・外形 ／ 候補 [建物・街並み・環境](buildings.md) 外壁・屋根・看板 ／ 候補 [建物・街並み・環境](buildings.md) 建物の影の形 |
| [bus_mission.test.ts](../../tests/bus_mission.test.ts) | 候補 [試合進行・得点・プレイヤー](rules.md) 乱数の再現性 ／ 候補 [試合進行・得点・プレイヤー](rules.md) 人物の状態・所持武器 ／ 候補 [車両ミッション](vehicle-mission.md) 対象車種・開始と中断 |
| [bus_stop_rules.test.ts](../../tests/bus_stop_rules.test.ts) | 代表 [車両ミッション](vehicle-mission.md) バス停・乗客 ／ 候補 [マップ生成・配信・ストリーミング](map-generation.md) マップのデータ定義 |
| [bus_stops.test.ts](../../tests/bus_stops.test.ts) | 未分類 |
| [camera_elevation.test.ts](../../tests/camera_elevation.test.ts) | 候補 [試合進行・得点・プレイヤー](rules.md) 乱数の再現性 ／ 候補 [描画・カメラ・ライティング](rendering.md) スプライトの積層 ／ 候補 [マップ生成・配信・ストリーミング](map-generation.md) 描画用データの組み立て |
| [car_thief_escape_route.test.ts](../../tests/car_thief_escape_route.test.ts) | 候補 [試合進行・得点・プレイヤー](rules.md) 乱数の再現性 |
| [carjack_door_animation.test.ts](../../tests/carjack_door_animation.test.ts) | 候補 [試合進行・得点・プレイヤー](rules.md) 乱数の再現性 ／ 候補 [描画・カメラ・ライティング](rendering.md) スプライトの積層 |
| [casual_controls.test.ts](../../tests/casual_controls.test.ts) | 候補 [試合進行・得点・プレイヤー](rules.md) 乱数の再現性 ／ 候補 [操作・HUD](input-hud.md) 入力の割り当て ／ 代表 [操作・HUD](input-hud.md) マウス照準 |
| [ceiling_lookahead.test.ts](../../tests/ceiling_lookahead.test.ts) | 未分類 |
| [cell_grid.test.ts](../../tests/cell_grid.test.ts) | 未分類 |
| [character_actor.test.ts](../../tests/character_actor.test.ts) | 候補 [試合進行・得点・プレイヤー](rules.md) 乱数の再現性 ／ 代表 [試合進行・得点・プレイヤー](rules.md) 人物の状態・所持武器 |
| [character_actor_sliding_step.test.ts](../../tests/character_actor_sliding_step.test.ts) | 代表 [試合進行・得点・プレイヤー](rules.md) 人物の状態・所持武器 |
| [character_actor_state_contract.test.ts](../../tests/character_actor_state_contract.test.ts) | 代表 [試合進行・得点・プレイヤー](rules.md) 人物の状態・所持武器 |
| [character_actor_z_physics.test.ts](../../tests/character_actor_z_physics.test.ts) | 候補 [試合進行・得点・プレイヤー](rules.md) 人物の状態・所持武器 |
| [character_stack_visuals.test.ts](../../tests/character_stack_visuals.test.ts) | 候補 [試合進行・得点・プレイヤー](rules.md) 乱数の再現性 ／ 候補 [試合進行・得点・プレイヤー](rules.md) 人物の状態・所持武器 |
| [chase_vfx_domain.test.ts](../../tests/chase_vfx_domain.test.ts) | 未分類 |
| [chase_vfx_render.test.ts](../../tests/chase_vfx_render.test.ts) | 候補 [試合進行・得点・プレイヤー](rules.md) 乱数の再現性 ／ 候補 [描画・カメラ・ライティング](rendering.md) スプライトの積層 ／ 候補 [描画・カメラ・ライティング](rendering.md) 画質・後処理 ／ 代表 [戦闘VFX・車体損傷](combat-vfx.md) ドリフト・急制動のタイヤ白煙 ／ 候補 [戦闘VFX・車体損傷](combat-vfx.md) 車体損傷・タイヤ痕 |
| [chunk_block_placement.test.ts](../../tests/chunk_block_placement.test.ts) | 候補 [マップ生成・配信・ストリーミング](map-generation.md) マップのデータ定義 ／ 代表 [建物・街並み・環境](buildings.md) 区画・建物の配置 |
| [chunk_elevation_walls.test.ts](../../tests/chunk_elevation_walls.test.ts) | 代表 [描画・カメラ・ライティング](rendering.md) タイルの高低差と擁壁 |
| [chunk_generation_lookup.test.ts](../../tests/chunk_generation_lookup.test.ts) | 候補 [試合進行・得点・プレイヤー](rules.md) 乱数の再現性 |
| [chunk_renderer_layers_precision.test.ts](../../tests/chunk_renderer_layers_precision.test.ts) | 代表 [描画・カメラ・ライティング](rendering.md) タイルの高低差と擁壁 ／ 候補 [描画・カメラ・ライティング](rendering.md) 時間帯の配色・もや・影のずれ |
| [chunk_renderer_markings_precision.test.ts](../../tests/chunk_renderer_markings_precision.test.ts) | 未分類 |
| [chunk_renderer_props.test.ts](../../tests/chunk_renderer_props.test.ts) | 候補 [マップ生成・配信・ストリーミング](map-generation.md) 既定の道路網の生成 |
| [chunk_renderer_roads.test.ts](../../tests/chunk_renderer_roads.test.ts) | 候補 [マップ生成・配信・ストリーミング](map-generation.md) 既定の道路網の生成 |
| [chunk_road_blocks.test.ts](../../tests/chunk_road_blocks.test.ts) | 候補 [建物・街並み・環境](buildings.md) 区画・建物の配置 |
| [chunk_slopes.test.ts](../../tests/chunk_slopes.test.ts) | 代表 [描画・カメラ・ライティング](rendering.md) タイルの高低差と擁壁 ／ 候補 [道路・地形・河川](road.md) 地形と路面の高さ |
| [chunk_stream_radii.test.ts](../../tests/chunk_stream_radii.test.ts) | 未分類 |
| [chunk_wall_reuse.test.ts](../../tests/chunk_wall_reuse.test.ts) | 代表 [マップ生成・配信・ストリーミング](map-generation.md) 描画用データの組み立て |
| [ci_core_tests.test.ts](../../tests/ci_core_tests.test.ts) | 未分類 |
| [cloud_shadow.test.ts](../../tests/cloud_shadow.test.ts) | 未分類 |
| [coherent_sort.test.ts](../../tests/coherent_sort.test.ts) | 未分類 |
| [combat_damage_crime_resolver.test.ts](../../tests/combat_damage_crime_resolver.test.ts) | 候補 [試合進行・得点・プレイヤー](rules.md) 撃破・自滅の得点 ／ 候補 [試合進行・得点・プレイヤー](rules.md) 出現・復活 ／ 代表 [武器・戦闘・ダメージ](weapon.md) 被弾・死亡 ／ 候補 [警察・手配度](police.md) 犯罪の加点・手配段階 |
| [combat_damage_states.test.ts](../../tests/combat_damage_states.test.ts) | 候補 [試合進行・得点・プレイヤー](rules.md) 乱数の再現性 |
| [combat_deck_levels.test.ts](../../tests/combat_deck_levels.test.ts) | 代表 [武器・戦闘・ダメージ](weapon.md) 弾道・命中 |
| [combat_event_vfx.test.ts](../../tests/combat_event_vfx.test.ts) | 候補 [戦闘VFX・車体損傷](combat-vfx.md) 弾・炎・爆発 ／ 候補 [戦闘VFX・車体損傷](combat-vfx.md) イベントの寿命・同期 |
| [combat_event_vfx_sync.test.ts](../../tests/combat_event_vfx_sync.test.ts) | 候補 [試合進行・得点・プレイヤー](rules.md) 乱数の再現性 ／ 代表 [戦闘VFX・車体損傷](combat-vfx.md) 発砲・マズル ／ 候補 [戦闘VFX・車体損傷](combat-vfx.md) 弾・炎・爆発 ／ 候補 [戦闘VFX・車体損傷](combat-vfx.md) イベントの寿命・同期 |
| [combat_explosion.test.ts](../../tests/combat_explosion.test.ts) | 候補 [試合進行・得点・プレイヤー](rules.md) 乱数の再現性 ／ 代表 [武器・戦闘・ダメージ](weapon.md) 火炎・爆発 |
| [combat_fire_explosion_system.test.ts](../../tests/combat_fire_explosion_system.test.ts) | 代表 [武器・戦闘・ダメージ](weapon.md) 火炎・爆発 |
| [combat_fire_spread_and_pickup.test.ts](../../tests/combat_fire_spread_and_pickup.test.ts) | 未分類 |
| [combat_net_sync.test.ts](../../tests/combat_net_sync.test.ts) | 代表 [通信・状態同期](multiplayer.md) 戦闘通知 ／ 代表 [戦闘VFX・車体損傷](combat-vfx.md) イベントの寿命・同期 |
| [combat_projectile_simulator.test.ts](../../tests/combat_projectile_simulator.test.ts) | 候補 [試合進行・得点・プレイヤー](rules.md) 撃破・自滅の得点 ／ 代表 [武器・戦闘・ダメージ](weapon.md) 弾道・命中 |
| [combat_vfx_pool_buffer.test.ts](../../tests/combat_vfx_pool_buffer.test.ts) | 代表 [戦闘VFX・車体損傷](combat-vfx.md) 粒子の割り当て・寿命 ／ 代表 [戦闘VFX・車体損傷](combat-vfx.md) 粒子の合成・シェーダー ／ 候補 [戦闘VFX・車体損傷](combat-vfx.md) 粒子・路面の高さ |
| [combat_vfx_pool_spawn.test.ts](../../tests/combat_vfx_pool_spawn.test.ts) | 代表 [戦闘VFX・車体損傷](combat-vfx.md) 車両炎上と延焼エリアの炎・黒煙 ／ 代表 [戦闘VFX・車体損傷](combat-vfx.md) 粒子の割り当て・寿命 ／ 代表 [戦闘VFX・車体損傷](combat-vfx.md) 粒子・路面の高さ ／ 候補 [戦闘VFX・車体損傷](combat-vfx.md) 車体損傷・タイヤ痕 |
| [combat_vfx_renderer.test.ts](../../tests/combat_vfx_renderer.test.ts) | 候補 [描画・カメラ・ライティング](rendering.md) スプライトの積層 |
| [combat_weapon_fire.test.ts](../../tests/combat_weapon_fire.test.ts) | 候補 [試合進行・得点・プレイヤー](rules.md) 撃破・自滅の得点 ／ 候補 [試合進行・得点・プレイヤー](rules.md) 人物の状態・所持武器 ／ 代表 [武器・戦闘・ダメージ](weapon.md) 武器切替・発射 |
| [combat_weapon_support.test.ts](../../tests/combat_weapon_support.test.ts) | 未分類 |
| [combat_weapons.test.ts](../../tests/combat_weapons.test.ts) | 候補 [試合進行・得点・プレイヤー](rules.md) 乱数の再現性 ／ 代表 [武器・戦闘・ダメージ](weapon.md) 武器ID・性能 |
| [compact_geometry.test.ts](../../tests/compact_geometry.test.ts) | 未分類 |
| [connection_diagnostics.test.ts](../../tests/connection_diagnostics.test.ts) | 未分類 |
| [connection_diagnostics_outcomes.test.ts](../../tests/connection_diagnostics_outcomes.test.ts) | 未分類 |
| [connection_status_panel.test.ts](../../tests/connection_status_panel.test.ts) | 未分類 |
| [constants.test.ts](../../tests/constants.test.ts) | 未分類 |
| [construction_site_rules.test.ts](../../tests/construction_site_rules.test.ts) | 未分類 |
| [construction_sites.test.ts](../../tests/construction_sites.test.ts) | 候補 [マップ生成・配信・ストリーミング](map-generation.md) 初回描画・追加読み込み ／ 候補 [マップ生成・配信・ストリーミング](map-generation.md) マップのデータ定義 |
| [contact_ao.test.ts](../../tests/contact_ao.test.ts) | 候補 [操作・HUD](input-hud.md) 得点・頭上表示・地図 ／ 候補 [描画・カメラ・ライティング](rendering.md) スプライトの積層 |
| [controllerGlyphs.test.ts](../../tests/controllerGlyphs.test.ts) | 候補 [チュートリアル・グリフ](tutorial.md) 目標・ステップ追加 ／ 代表 [チュートリアル・グリフ](tutorial.md) 操作制限と機器検出 ／ 代表 [チュートリアル・グリフ](tutorial.md) 説明と成功演出 |
| [controls_behavior.test.ts](../../tests/controls_behavior.test.ts) | 未分類 |
| [covered_walls_and_steps.test.ts](../../tests/covered_walls_and_steps.test.ts) | 未分類 |
| [crow_actor_source.test.ts](../../tests/crow_actor_source.test.ts) | 未分類 |
| [crow_flock_renderer_detail.test.ts](../../tests/crow_flock_renderer_detail.test.ts) | 未分類 |
| [crow_motion_rules.test.ts](../../tests/crow_motion_rules.test.ts) | 代表 [建物・街並み・環境](buildings.md) カラス・ハトの群れ |
| [crows.test.ts](../../tests/crows.test.ts) | 候補 [マップ生成・配信・ストリーミング](map-generation.md) マップのデータ定義 ／ 候補 [建物・街並み・環境](buildings.md) 区画・建物の配置 ／ 候補 [建物・街並み・環境](buildings.md) カラス・ハトの群れ |
| [day_cycle.test.ts](../../tests/day_cycle.test.ts) | 未分類 |
| [day_cycle_render.test.ts](../../tests/day_cycle_render.test.ts) | 代表 [描画・カメラ・ライティング](rendering.md) 昼夜・影 ／ 候補 [描画・カメラ・ライティング](rendering.md) 時間帯の配色・もや・影のずれ |
| [day_look_values.test.ts](../../tests/day_look_values.test.ts) | 候補 [描画・カメラ・ライティング](rendering.md) 時間帯の配色・もや・影のずれ ／ 代表 [建物・街並み・環境](buildings.md) 大型ビジョン |
| [day_time_slider.test.ts](../../tests/day_time_slider.test.ts) | 未分類 |
| [daylight_scene.test.ts](../../tests/daylight_scene.test.ts) | 候補 [描画・カメラ・ライティング](rendering.md) 昼夜・影 ／ 候補 [描画・カメラ・ライティング](rendering.md) 時間帯の配色・もや・影のずれ |
| [debug_seed.test.ts](../../tests/debug_seed.test.ts) | 未分類 |
| [decal_particle_pool_precision.test.ts](../../tests/decal_particle_pool_precision.test.ts) | 未分類 |
| [deck_fitting_plan.test.ts](../../tests/deck_fitting_plan.test.ts) | 候補 [マップ生成・配信・ストリーミング](map-generation.md) マップのデータ定義 |
| [deck_fittings.test.ts](../../tests/deck_fittings.test.ts) | 候補 [マップ生成・配信・ストリーミング](map-generation.md) 初回描画・追加読み込み ／ 候補 [マップ生成・配信・ストリーミング](map-generation.md) マップのデータ定義 ／ 代表 [道路・地形・河川](road.md) 高架の床版・側壁・橋脚 |
| [deck_profile.test.ts](../../tests/deck_profile.test.ts) | 候補 [マップ生成・配信・ストリーミング](map-generation.md) マップのデータ定義 ／ 候補 [道路・地形・河川](road.md) 線形・交差点 ／ 候補 [道路・地形・河川](road.md) 地形と路面の高さ ／ 候補 [道路・地形・河川](road.md) 高架・首都高 |
| [delivery_mission_flow.test.ts](../../tests/delivery_mission_flow.test.ts) | 代表 [車両ミッション](vehicle-mission.md) 対象車種・開始と中断 |
| [dense_cell_index.test.ts](../../tests/dense_cell_index.test.ts) | 未分類 |
| [departure_mml.test.ts](../../tests/departure_mml.test.ts) | 未分類 |
| [destination_marker_vfx.test.ts](../../tests/destination_marker_vfx.test.ts) | 代表 [車両ミッション](vehicle-mission.md) 到着判定・マーカー ／ 代表 [車両ミッション](vehicle-mission.md) 目的地マーカーの描画 |
| [dist_audit.test.ts](../../tests/dist_audit.test.ts) | 未分類 |
| [domain_vfx_values.test.ts](../../tests/domain_vfx_values.test.ts) | 候補 [戦闘VFX・車体損傷](combat-vfx.md) 車体損傷・タイヤ痕 |
| [doppler_and_building_echo.test.ts](../../tests/doppler_and_building_echo.test.ts) | 候補 [音声・効果音](audio.md) 他車のエンジン音・路面 ／ 代表 [音声・効果音](audio.md) 空間音響 |
| [downtown_design_rules.test.ts](../../tests/downtown_design_rules.test.ts) | 候補 [建物・街並み・環境](buildings.md) 建物の種類・外形 |
| [drive_letter.test.ts](../../tests/drive_letter.test.ts) | 未分類 |
| [edge_cut_and_merge.test.ts](../../tests/edge_cut_and_merge.test.ts) | 候補 [マップ生成・配信・ストリーミング](map-generation.md) マップのデータ定義 ／ 候補 [道路・地形・河川](road.md) 線形・交差点 |
| [editorTutorialLayer.test.ts](../../tests/editorTutorialLayer.test.ts) | 代表 [チュートリアル・グリフ](tutorial.md) 目標・ステップ追加 |
| [editor_2d_input.test.ts](../../tests/editor_2d_input.test.ts) | 代表 [マップエディタ・プレビュー](editor.md) 画面・入力 ／ 代表 [マップエディタ・プレビュー](editor.md) 地形ブラシ |
| [editor_2d_performance.test.ts](../../tests/editor_2d_performance.test.ts) | 未分類 |
| [editor_2d_renderer.test.ts](../../tests/editor_2d_renderer.test.ts) | 候補 [チュートリアル・グリフ](tutorial.md) 目標・ステップ追加 ／ 候補 [マップ生成・配信・ストリーミング](map-generation.md) マップのデータ定義 ／ 代表 [マップエディタ・プレビュー](editor.md) 画面・入力 |
| [editor_button_groups.test.ts](../../tests/editor_button_groups.test.ts) | 未分類 |
| [editor_detail_panels.test.ts](../../tests/editor_detail_panels.test.ts) | 代表 [マップエディタ・プレビュー](editor.md) 区画・配置物 |
| [editor_entry.test.ts](../../tests/editor_entry.test.ts) | 候補 [描画・カメラ・ライティング](rendering.md) 画質・後処理 ／ 代表 [マップエディタ・プレビュー](editor.md) 起動・編集ツール・3D表示 ／ 代表 [マップエディタ・プレビュー](editor.md) 画面・入力 ／ 候補 [マップエディタ・プレビュー](editor.md) 保存・読み込み |
| [editor_expressway.test.ts](../../tests/editor_expressway.test.ts) | 候補 [マップ生成・配信・ストリーミング](map-generation.md) マップのデータ定義 |
| [editor_graph_picking.test.ts](../../tests/editor_graph_picking.test.ts) | 候補 [マップ生成・配信・ストリーミング](map-generation.md) マップのデータ定義 |
| [editor_grid_editing.test.ts](../../tests/editor_grid_editing.test.ts) | 代表 [マップエディタ・プレビュー](editor.md) タイル・チャンクの塗りと選択 |
| [editor_layer_edits.test.ts](../../tests/editor_layer_edits.test.ts) | 代表 [マップエディタ・プレビュー](editor.md) 区画・配置物 |
| [editor_map_files.test.ts](../../tests/editor_map_files.test.ts) | 代表 [マップエディタ・プレビュー](editor.md) 保存・読み込み |
| [editor_object_layer_background.test.ts](../../tests/editor_object_layer_background.test.ts) | 未分類 |
| [editor_preview_scene_lifecycle.test.ts](../../tests/editor_preview_scene_lifecycle.test.ts) | 候補 [マップ生成・配信・ストリーミング](map-generation.md) 初回描画・追加読み込み ／ 代表 [マップ生成・配信・ストリーミング](map-generation.md) 解放・再利用 ／ 候補 [マップエディタ・プレビュー](editor.md) 3Dと実ゲームの比較 |
| [editor_preview_scene_streaming.test.ts](../../tests/editor_preview_scene_streaming.test.ts) | 代表 [マップエディタ・プレビュー](editor.md) 3Dと実ゲームの比較 |
| [editor_small_ops.test.ts](../../tests/editor_small_ops.test.ts) | 候補 [マップエディタ・プレビュー](editor.md) 操作履歴 ／ 候補 [マップエディタ・プレビュー](editor.md) 保存・読み込み |
| [editor_tutorial_panel.test.ts](../../tests/editor_tutorial_panel.test.ts) | 候補 [チュートリアル・グリフ](tutorial.md) 目標・ステップ追加 |
| [editor_url_and_screenshot.test.ts](../../tests/editor_url_and_screenshot.test.ts) | 代表 [マップエディタ・プレビュー](editor.md) 3Dプレビューのカメラ |
| [editor_zone_editing.test.ts](../../tests/editor_zone_editing.test.ts) | 候補 [建物・街並み・環境](buildings.md) 区画・建物の配置 ／ 代表 [マップエディタ・プレビュー](editor.md) 区画・配置物 |
| [elevation_brush.test.ts](../../tests/elevation_brush.test.ts) | 代表 [マップエディタ・プレビュー](editor.md) 地形ブラシ |
| [engine_gear_sound.test.ts](../../tests/engine_gear_sound.test.ts) | 未分類 |
| [engine_module_boundaries.test.ts](../../tests/engine_module_boundaries.test.ts) | 未分類 |
| [engine_sound_dynamics.test.ts](../../tests/engine_sound_dynamics.test.ts) | 代表 [音声・効果音](audio.md) 自車のエンジン音・変速・発進 |
| [entrance_spawn.test.ts](../../tests/entrance_spawn.test.ts) | 候補 [試合進行・得点・プレイヤー](rules.md) 乱数の再現性 ／ 候補 [建物・街並み・環境](buildings.md) 街路・樹木 |
| [explosion_vfx.test.ts](../../tests/explosion_vfx.test.ts) | 候補 [試合進行・得点・プレイヤー](rules.md) 乱数の再現性 ／ 候補 [描画・カメラ・ライティング](rendering.md) スプライトの積層 ／ 代表 [戦闘VFX・車体損傷](combat-vfx.md) 弾・炎・爆発 |
| [explosion_vfx_precision.test.ts](../../tests/explosion_vfx_precision.test.ts) | 未分類 |
| [expressway_driving_rules.test.ts](../../tests/expressway_driving_rules.test.ts) | 代表 [NPC交通・歩行者](npc-traffic.md) 高速道路 |
| [expressway_fork_markings.test.ts](../../tests/expressway_fork_markings.test.ts) | 候補 [マップ生成・配信・ストリーミング](map-generation.md) マップのデータ定義 |
| [expressway_lanes.test.ts](../../tests/expressway_lanes.test.ts) | 候補 [マップ生成・配信・ストリーミング](map-generation.md) マップのデータ定義 |
| [expressway_marking_shapes.test.ts](../../tests/expressway_marking_shapes.test.ts) | 候補 [マップ生成・配信・ストリーミング](map-generation.md) マップのデータ定義 ／ 代表 [道路・地形・河川](road.md) 高速道路の標示・標識 |
| [expressway_merge.test.ts](../../tests/expressway_merge.test.ts) | 候補 [マップ生成・配信・ストリーミング](map-generation.md) マップのデータ定義 ／ 候補 [道路・地形・河川](road.md) 線形・交差点 ／ 代表 [道路・地形・河川](road.md) 高架・首都高 ／ 候補 [道路・地形・河川](road.md) 高速道路の標示・標識 |
| [expressway_sign_mesh.test.ts](../../tests/expressway_sign_mesh.test.ts) | 代表 [道路・地形・河川](road.md) 高速道路の標示・標識 |
| [expressway_signs.test.ts](../../tests/expressway_signs.test.ts) | 候補 [マップ生成・配信・ストリーミング](map-generation.md) 初回描画・追加読み込み ／ 候補 [道路・地形・河川](road.md) 高速道路の標示・標識 |
| [expressway_spawner_rules.test.ts](../../tests/expressway_spawner_rules.test.ts) | 代表 [NPC交通・歩行者](npc-traffic.md) 高速道路 |
| [expressway_traffic.test.ts](../../tests/expressway_traffic.test.ts) | 候補 [試合進行・得点・プレイヤー](rules.md) 乱数の再現性 ／ 候補 [NPC交通・歩行者](npc-traffic.md) 高速道路 ／ 候補 [マップ生成・配信・ストリーミング](map-generation.md) マップのデータ定義 |
| [external_config.test.ts](../../tests/external_config.test.ts) | 候補 [音声・効果音](audio.md) 素材と再生経路 |
| [facade_ring_shapes.test.ts](../../tests/facade_ring_shapes.test.ts) | 代表 [建物・街並み・環境](buildings.md) 壁面の模様と配色 |
| [facility_and_spawn_placer.test.ts](../../tests/facility_and_spawn_placer.test.ts) | 代表 [マップ生成・配信・ストリーミング](map-generation.md) 施設・出現地点・駅の配置 ／ 候補 [鉄道・駅](rail.md) 停車・再発車 |
| [fan_glare.test.ts](../../tests/fan_glare.test.ts) | 未分類 |
| [flamethrower_vfx.test.ts](../../tests/flamethrower_vfx.test.ts) | 候補 [描画・カメラ・ライティング](rendering.md) スプライトの積層 ／ 代表 [戦闘VFX・車体損傷](combat-vfx.md) 火炎放射器の炎 |
| [flamethrower_vfx_precision.test.ts](../../tests/flamethrower_vfx_precision.test.ts) | 代表 [戦闘VFX・車体損傷](combat-vfx.md) 火炎放射器の炎 |
| [footprint_ao.test.ts](../../tests/footprint_ao.test.ts) | 候補 [マップ生成・配信・ストリーミング](map-generation.md) 初回描画・追加読み込み |
| [forest_canopy.test.ts](../../tests/forest_canopy.test.ts) | 候補 [建物・街並み・環境](buildings.md) 区画・建物の配置 |
| [four_view_sheet.test.ts](../../tests/four_view_sheet.test.ts) | 未分類 |
| [fps_monitor.test.ts](../../tests/fps_monitor.test.ts) | 未分類 |
| [free_camera_control.test.ts](../../tests/free_camera_control.test.ts) | 未分類 |
| [front_wheel_steering.test.ts](../../tests/front_wheel_steering.test.ts) | 未分類 |
| [fullscreen.test.ts](../../tests/fullscreen.test.ts) | 未分類 |
| [game_data.test.ts](../../tests/game_data.test.ts) | 代表 [武器・戦闘・ダメージ](weapon.md) 武器ID・性能 ／ 代表 [車両・乗降・物理](vehicle.md) 車種・パラメータ追加 |
| [game_debug.test.ts](../../tests/game_debug.test.ts) | 代表 [試合進行・得点・プレイヤー](rules.md) コンソールでの試合再現・自機移動 |
| [game_entry.test.ts](../../tests/game_entry.test.ts) | 候補 [描画・カメラ・ライティング](rendering.md) 画質・後処理 ／ 候補 [マップエディタ・プレビュー](editor.md) 3Dプレビューのカメラ |
| [game_random.test.ts](../../tests/game_random.test.ts) | 候補 [試合進行・得点・プレイヤー](rules.md) 乱数の再現性 |
| [game_rules.test.ts](../../tests/game_rules.test.ts) | 代表 [試合進行・得点・プレイヤー](rules.md) 時間切れ・勝敗 ／ 候補 [試合進行・得点・プレイヤー](rules.md) 撃破・自滅の得点 |
| [game_rules_boundaries.test.ts](../../tests/game_rules_boundaries.test.ts) | 代表 [試合進行・得点・プレイヤー](rules.md) 時間切れ・勝敗 ／ 候補 [試合進行・得点・プレイヤー](rules.md) 撃破・自滅の得点 |
| [game_rules_wanted_bounty.test.ts](../../tests/game_rules_wanted_bounty.test.ts) | 代表 [試合進行・得点・プレイヤー](rules.md) 撃破・自滅の得点 |
| [gameapp_frame_update.test.ts](../../tests/gameapp_frame_update.test.ts) | 候補 [試合進行・得点・プレイヤー](rules.md) ゲーム本体の組み立て・試合の状態 ／ 候補 [試合進行・得点・プレイヤー](rules.md) 乱数の再現性 ／ 候補 [操作・HUD](input-hud.md) 入力の割り当て ／ 代表 [操作・HUD](input-hud.md) ゲスト入力の項目追加 ／ 候補 [操作・HUD](input-hud.md) HUDの項目追加 ／ 候補 [車両ミッション](vehicle-mission.md) 目的地マーカーの描画 ／ 代表 [描画・カメラ・ライティング](rendering.md) 初期チャンク・読み込み範囲・解放 ／ 代表 [描画・カメラ・ライティング](rendering.md) 描画順・リソース ／ 候補 [描画・カメラ・ライティング](rendering.md) 時間帯の配色・もや・影のずれ ／ 代表 [戦闘VFX・車体損傷](combat-vfx.md) イベントの寿命・同期 |
| [gameapp_input_and_shortcuts.test.ts](../../tests/gameapp_input_and_shortcuts.test.ts) | 候補 [試合進行・得点・プレイヤー](rules.md) ゲーム本体の組み立て・試合の状態 ／ 候補 [操作・HUD](input-hud.md) HUDの項目追加 |
| [gameapp_lobby_and_result.test.ts](../../tests/gameapp_lobby_and_result.test.ts) | 候補 [試合進行・得点・プレイヤー](rules.md) ゲーム本体の組み立て・試合の状態 ／ 代表 [通信・状態同期](multiplayer.md) 部屋の開設・参加・切断 |
| [gameapp_loop_replay_debug.test.ts](../../tests/gameapp_loop_replay_debug.test.ts) | 代表 [試合進行・得点・プレイヤー](rules.md) コンソールでの試合再現・自機移動 ／ 候補 [試合進行・得点・プレイヤー](rules.md) ゲーム本体の組み立て・試合の状態 ／ 候補 [操作・HUD](input-hud.md) 入力の割り当て ／ 候補 [操作・HUD](input-hud.md) HUDの項目追加 ／ 候補 [リプレイ・観戦](replay.md) 記録対象 ／ 候補 [リプレイ・観戦](replay.md) ファイル形式 ／ 候補 [リプレイ・観戦](replay.md) 通常再生 ／ 代表 [リプレイ・観戦](replay.md) シーク・途中参加 |
| [gameapp_match_start.test.ts](../../tests/gameapp_match_start.test.ts) | 代表 [試合進行・得点・プレイヤー](rules.md) ゲーム本体の組み立て・試合の状態 |
| [gameapp_match_start_flow.test.ts](../../tests/gameapp_match_start_flow.test.ts) | 候補 [試合進行・得点・プレイヤー](rules.md) ゲーム本体の組み立て・試合の状態 ／ 代表 [試合進行・得点・プレイヤー](rules.md) 試合の初期化 ／ 候補 [操作・HUD](input-hud.md) HUDの項目追加 ／ 代表 [通信・状態同期](multiplayer.md) タイトル・ロビーとゲスト参加 ／ 候補 [通信・状態同期](multiplayer.md) 未所持マップの要求・受信 ／ 代表 [描画・カメラ・ライティング](rendering.md) 初期チャンク・読み込み範囲・解放 |
| [gameapp_rendering_and_lighting.test.ts](../../tests/gameapp_rendering_and_lighting.test.ts) | 候補 [試合進行・得点・プレイヤー](rules.md) ゲーム本体の組み立て・試合の状態 |
| [gameapp_replay_seek.test.ts](../../tests/gameapp_replay_seek.test.ts) | 候補 [試合進行・得点・プレイヤー](rules.md) ゲーム本体の組み立て・試合の状態 ／ 候補 [リプレイ・観戦](replay.md) 記録対象 ／ 代表 [リプレイ・観戦](replay.md) 通常再生 |
| [gameapp_resume_and_touch_return.test.ts](../../tests/gameapp_resume_and_touch_return.test.ts) | 候補 [試合進行・得点・プレイヤー](rules.md) ゲーム本体の組み立て・試合の状態 |
| [gameapp_screens_and_hud.test.ts](../../tests/gameapp_screens_and_hud.test.ts) | 候補 [試合進行・得点・プレイヤー](rules.md) ゲーム本体の組み立て・試合の状態 ／ 候補 [操作・HUD](input-hud.md) HUDの項目追加 ／ 代表 [操作・HUD](input-hud.md) 武器欄のタップ・スワイプ |
| [gameapp_three_scene.test.ts](../../tests/gameapp_three_scene.test.ts) | 候補 [試合進行・得点・プレイヤー](rules.md) ゲーム本体の組み立て・試合の状態 ／ 候補 [試合進行・得点・プレイヤー](rules.md) 乱数の再現性 ／ 代表 [描画・カメラ・ライティング](rendering.md) 描画開始の失敗・コンテキスト喪失からの復旧 ／ 代表 [描画・カメラ・ライティング](rendering.md) 描画順・リソース ／ 候補 [描画・カメラ・ライティング](rendering.md) 画質・後処理 |
| [gameapp_ui_wiring.test.ts](../../tests/gameapp_ui_wiring.test.ts) | 代表 [試合進行・得点・プレイヤー](rules.md) ゲーム本体の組み立て・試合の状態 ／ 候補 [操作・HUD](input-hud.md) HUDの項目追加 ／ 代表 [操作・HUD](input-hud.md) 武器欄のタップ・スワイプ |
| [gameapp_viewport_lifecycle.test.ts](../../tests/gameapp_viewport_lifecycle.test.ts) | 候補 [試合進行・得点・プレイヤー](rules.md) ゲーム本体の組み立て・試合の状態 ／ 候補 [操作・HUD](input-hud.md) タッチ配置・操作方式 ／ 候補 [操作・HUD](input-hud.md) HUDの項目追加 ／ 代表 [描画・カメラ・ライティング](rendering.md) 画面の向き・大きさ・重ね表示 |
| [gameapp_warmup_and_aim.test.ts](../../tests/gameapp_warmup_and_aim.test.ts) | 候補 [試合進行・得点・プレイヤー](rules.md) ゲーム本体の組み立て・試合の状態 ／ 代表 [描画・カメラ・ライティング](rendering.md) 試合終了時のGPUリソース解放 ／ 代表 [描画・カメラ・ライティング](rendering.md) 試合開始前のシェーダの準備 ／ 候補 [描画・カメラ・ライティング](rendering.md) 画質・後処理 |
| [gamepad_controls.test.ts](../../tests/gamepad_controls.test.ts) | 代表 [操作・HUD](input-hud.md) 入力の割り当て |
| [gated_link.test.ts](../../tests/gated_link.test.ts) | 未分類 |
| [geometry_buffer_builder.test.ts](../../tests/geometry_buffer_builder.test.ts) | 代表 [建物・街並み・環境](buildings.md) 建物・地面の頂点属性と三角形の分割 |
| [giant_vision.test.ts](../../tests/giant_vision.test.ts) | 候補 [建物・街並み・環境](buildings.md) 大型ビジョン |
| [giant_vision_programs.test.ts](../../tests/giant_vision_programs.test.ts) | 候補 [建物・街並み・環境](buildings.md) 大型ビジョン |
| [glass_glare.test.ts](../../tests/glass_glare.test.ts) | 未分類 |
| [glsl_float.test.ts](../../tests/glsl_float.test.ts) | 未分類 |
| [gpu_fence.test.ts](../../tests/gpu_fence.test.ts) | 代表 [描画・カメラ・ライティング](rendering.md) 試合開始前のシェーダの準備 |
| [graphics_features.test.ts](../../tests/graphics_features.test.ts) | 代表 [描画・カメラ・ライティング](rendering.md) 画質・後処理 |
| [graphics_shadow.test.ts](../../tests/graphics_shadow.test.ts) | 候補 [描画・カメラ・ライティング](rendering.md) スプライトの積層 ／ 代表 [描画・カメラ・ライティング](rendering.md) 時間帯の配色・もや・影のずれ |
| [grass_shadow_fit.test.ts](../../tests/grass_shadow_fit.test.ts) | 代表 [建物・街並み・環境](buildings.md) 草の描画・間引き |
| [grid_clusters.test.ts](../../tests/grid_clusters.test.ts) | 未分類 |
| [ground_edge_and_roadside_meshes.test.ts](../../tests/ground_edge_and_roadside_meshes.test.ts) | 代表 [マップ生成・配信・ストリーミング](map-generation.md) 信号・標識・建物の灯りの配置 ／ 候補 [建物・街並み・環境](buildings.md) 区画・建物の配置 ／ 代表 [建物・街並み・環境](buildings.md) 歩道・緑地の縁取り |
| [ground_edges.test.ts](../../tests/ground_edges.test.ts) | 候補 [建物・街並み・環境](buildings.md) 区画・建物の配置 ／ 代表 [建物・街並み・環境](buildings.md) 歩道・緑地の縁取り |
| [ground_height.test.ts](../../tests/ground_height.test.ts) | 未分類 |
| [ground_slope_vfx.test.ts](../../tests/ground_slope_vfx.test.ts) | 代表 [車両ミッション](vehicle-mission.md) 目的地マーカーの描画 ／ 代表 [戦闘VFX・車体損傷](combat-vfx.md) 粒子・路面の高さ |
| [guardrail_curve.test.ts](../../tests/guardrail_curve.test.ts) | 未分類 |
| [guardrail_posts_and_tree_pits.test.ts](../../tests/guardrail_posts_and_tree_pits.test.ts) | 候補 [建物・街並み・環境](buildings.md) 街路・樹木 |
| [guardrail_slope.test.ts](../../tests/guardrail_slope.test.ts) | 未分類 |
| [guardrail_thinning.test.ts](../../tests/guardrail_thinning.test.ts) | 未分類 |
| [guest_leave_match.test.ts](../../tests/guest_leave_match.test.ts) | 候補 [試合進行・得点・プレイヤー](rules.md) ゲーム本体の組み立て・試合の状態 ／ 代表 [通信・状態同期](multiplayer.md) 部屋作成・参加・退出 |
| [hansya_summon.test.ts](../../tests/hansya_summon.test.ts) | 未分類 |
| [hud_overlap.test.ts](../../tests/hud_overlap.test.ts) | 未分類 |
| [implementation_index.test.ts](../../tests/implementation_index.test.ts) | 未分類 |
| [input.test.ts](../../tests/input.test.ts) | 代表 [操作・HUD](input-hud.md) 入力の割り当て |
| [input_device_contract.test.ts](../../tests/input_device_contract.test.ts) | 候補 [操作・HUD](input-hud.md) 入力の割り当て |
| [input_state_rules.test.ts](../../tests/input_state_rules.test.ts) | 候補 [操作・HUD](input-hud.md) 入力の割り当て |
| [japanese_signals.test.ts](../../tests/japanese_signals.test.ts) | 候補 [マップ生成・配信・ストリーミング](map-generation.md) 初回描画・追加読み込み ／ 候補 [道路・地形・河川](road.md) 白線・停止線・信号 |
| [junction_poles_and_decals.test.ts](../../tests/junction_poles_and_decals.test.ts) | 候補 [マップ生成・配信・ストリーミング](map-generation.md) マップのデータ定義 ／ 候補 [道路・地形・河川](road.md) 高架・首都高 |
| [kickboard.test.ts](../../tests/kickboard.test.ts) | 候補 [車両・乗降・物理](vehicle.md) 乗降・座席 ／ 候補 [描画・カメラ・ライティング](rendering.md) スプライトの積層 |
| [kickboard_parking.test.ts](../../tests/kickboard_parking.test.ts) | 候補 [試合進行・得点・プレイヤー](rules.md) 乱数の再現性 ／ 候補 [建物・街並み・環境](buildings.md) 街路・樹木 |
| [kickboard_wall_layout.test.ts](../../tests/kickboard_wall_layout.test.ts) | 候補 [建物・街並み・環境](buildings.md) 街路・樹木 |
| [kill_message_wording.test.ts](../../tests/kill_message_wording.test.ts) | 未分類 |
| [kill_messages.test.ts](../../tests/kill_messages.test.ts) | 候補 [試合進行・得点・プレイヤー](rules.md) 撃破・自滅の得点 ／ 候補 [試合進行・得点・プレイヤー](rules.md) 乱数の再現性 |
| [knockable_geometry.test.ts](../../tests/knockable_geometry.test.ts) | 未分類 |
| [knockable_instance_matrices.test.ts](../../tests/knockable_instance_matrices.test.ts) | 候補 [建物・街並み・環境](buildings.md) 街路・樹木 |
| [knockable_lookup.test.ts](../../tests/knockable_lookup.test.ts) | 未分類 |
| [knockable_physics.test.ts](../../tests/knockable_physics.test.ts) | 未分類 |
| [knockable_props.test.ts](../../tests/knockable_props.test.ts) | 未分類 |
| [knockable_system.test.ts](../../tests/knockable_system.test.ts) | 候補 [試合進行・得点・プレイヤー](rules.md) 乱数の再現性 ／ 候補 [通信・状態同期](multiplayer.md) 装備・車両・ミッションの状態 |
| [lag_compensation_history.test.ts](../../tests/lag_compensation_history.test.ts) | 未分類 |
| [lag_history_lookup.test.ts](../../tests/lag_history_lookup.test.ts) | 候補 [試合進行・得点・プレイヤー](rules.md) 乱数の再現性 |
| [landmark_designs.test.ts](../../tests/landmark_designs.test.ts) | 未分類 |
| [landmark_plan.test.ts](../../tests/landmark_plan.test.ts) | 候補 [マップ生成・配信・ストリーミング](map-generation.md) マップのデータ定義 ／ 候補 [建物・街並み・環境](buildings.md) 区画・建物の配置 |
| [landmark_rendering.test.ts](../../tests/landmark_rendering.test.ts) | 候補 [建物・街並み・環境](buildings.md) 区画・建物の配置 ／ 代表 [建物・街並み・環境](buildings.md) 電波塔の骨組み |
| [landmark_sites.test.ts](../../tests/landmark_sites.test.ts) | 候補 [マップ生成・配信・ストリーミング](map-generation.md) マップのデータ定義 ／ 代表 [建物・街並み・環境](buildings.md) 区画・建物の配置 |
| [lane_assist.test.ts](../../tests/lane_assist.test.ts) | 候補 [車両・乗降・物理](vehicle.md) 加速・旋回・変速 ／ 候補 [マップ生成・配信・ストリーミング](map-generation.md) マップのデータ定義 |
| [lane_assist_values.test.ts](../../tests/lane_assist_values.test.ts) | 未分類 |
| [lane_driver_boundaries.test.ts](../../tests/lane_driver_boundaries.test.ts) | 未分類 |
| [lane_driver_routing.test.ts](../../tests/lane_driver_routing.test.ts) | 代表 [NPC交通・歩行者](npc-traffic.md) 通常走行・車線 |
| [lane_driver_rules.test.ts](../../tests/lane_driver_rules.test.ts) | 未分類 |
| [lane_network.test.ts](../../tests/lane_network.test.ts) | 候補 [マップ生成・配信・ストリーミング](map-generation.md) マップのデータ定義 ／ 候補 [道路・地形・河川](road.md) 線形・交差点 |
| [lane_network_crosswalks.test.ts](../../tests/lane_network_crosswalks.test.ts) | 候補 [マップ生成・配信・ストリーミング](map-generation.md) マップのデータ定義 |
| [lane_network_rules.test.ts](../../tests/lane_network_rules.test.ts) | 候補 [マップ生成・配信・ストリーミング](map-generation.md) マップのデータ定義 |
| [lane_traffic.test.ts](../../tests/lane_traffic.test.ts) | 候補 [試合進行・得点・プレイヤー](rules.md) 乱数の再現性 |
| [largest_rectangle.test.ts](../../tests/largest_rectangle.test.ts) | 未分類 |
| [lattice_tower_shape.test.ts](../../tests/lattice_tower_shape.test.ts) | 代表 [建物・街並み・環境](buildings.md) 電波塔の骨組み |
| [left_hand_traffic.test.ts](../../tests/left_hand_traffic.test.ts) | 候補 [試合進行・得点・プレイヤー](rules.md) 乱数の再現性 ／ 候補 [マップ生成・配信・ストリーミング](map-generation.md) 既定の道路網の生成 |
| [light_shader_injection.test.ts](../../tests/light_shader_injection.test.ts) | 未分類 |
| [lighting_shadow_values.test.ts](../../tests/lighting_shadow_values.test.ts) | 代表 [描画・カメラ・ライティング](rendering.md) 時間帯の配色・もや・影のずれ |
| [lightning_bolt_precision.test.ts](../../tests/lightning_bolt_precision.test.ts) | 未分類 |
| [loading_player_protection.test.ts](../../tests/loading_player_protection.test.ts) | 候補 [通信・状態同期](multiplayer.md) 頻繁に変わる位置・速度 |
| [lobby_room_panel.test.ts](../../tests/lobby_room_panel.test.ts) | 未分類 |
| [lobby_screens.test.ts](../../tests/lobby_screens.test.ts) | 代表 [試合進行・得点・プレイヤー](rules.md) ソロ・ホスト共通の設定欄 ／ 候補 [試合進行・得点・プレイヤー](rules.md) ロビーの設定項目 ／ 代表 [通信・状態同期](multiplayer.md) 部屋の開設・参加・切断 ／ 候補 [通信・状態同期](multiplayer.md) 部屋作成・参加・退出 |
| [lobby_state.test.ts](../../tests/lobby_state.test.ts) | 未分類 |
| [lobby_state_rules.test.ts](../../tests/lobby_state_rules.test.ts) | 未分類 |
| [map.test.ts](../../tests/map.test.ts) | 候補 [マップ生成・配信・ストリーミング](map-generation.md) ゲーム用地図への変換 |
| [map_catalog.test.ts](../../tests/map_catalog.test.ts) | 代表 [マップ生成・配信・ストリーミング](map-generation.md) 原本・配布形式 |
| [map_collision_clearance.test.ts](../../tests/map_collision_clearance.test.ts) | 代表 [試合進行・得点・プレイヤー](rules.md) 建物の角・擁壁と車両の接触 |
| [map_collision_geometry.test.ts](../../tests/map_collision_geometry.test.ts) | 代表 [試合進行・得点・プレイヤー](rules.md) 建物の角・擁壁と車両の接触 |
| [map_collision_ground_steps.test.ts](../../tests/map_collision_ground_steps.test.ts) | 代表 [マップ生成・配信・ストリーミング](map-generation.md) 接地高度と建物の上面 |
| [map_collision_query.test.ts](../../tests/map_collision_query.test.ts) | 未分類 |
| [map_collision_spawn_visibility.test.ts](../../tests/map_collision_spawn_visibility.test.ts) | 候補 [試合進行・得点・プレイヤー](rules.md) 人物の状態・所持武器 |
| [map_collision_terrain.test.ts](../../tests/map_collision_terrain.test.ts) | 代表 [試合進行・得点・プレイヤー](rules.md) 建物の角・擁壁と車両の接触 ／ 代表 [マップ生成・配信・ストリーミング](map-generation.md) 接地高度と建物の上面 ／ 代表 [道路・地形・河川](road.md) 地形と路面の高さ |
| [map_compiler_output.test.ts](../../tests/map_compiler_output.test.ts) | 未分類 |
| [map_lighting_mesh_contract.test.ts](../../tests/map_lighting_mesh_contract.test.ts) | 未分類 |
| [map_linter.test.ts](../../tests/map_linter.test.ts) | 未分類 |
| [map_linter_boundaries.test.ts](../../tests/map_linter_boundaries.test.ts) | 候補 [試合進行・得点・プレイヤー](rules.md) 乱数の再現性 |
| [map_surface_query.test.ts](../../tests/map_surface_query.test.ts) | 代表 [マップ生成・配信・ストリーミング](map-generation.md) 接地高度と建物の上面 |
| [map_topology_layout.test.ts](../../tests/map_topology_layout.test.ts) | 代表 [マップ生成・配信・ストリーミング](map-generation.md) 既定の道路網の生成 |
| [map_topology_rules.test.ts](../../tests/map_topology_rules.test.ts) | 代表 [マップ生成・配信・ストリーミング](map-generation.md) マップのデータ定義 ／ 代表 [マップ生成・配信・ストリーミング](map-generation.md) 既定の道路網の生成 |
| [map_v2.test.ts](../../tests/map_v2.test.ts) | 未分類 |
| [match_audio_director.test.ts](../../tests/match_audio_director.test.ts) | 代表 [音声・効果音](audio.md) 発砲・爆発 |
| [match_audio_nearest_train.test.ts](../../tests/match_audio_nearest_train.test.ts) | 代表 [音声・効果音](audio.md) 列車・駅 ／ 候補 [音声・効果音](audio.md) 空間音響 |
| [match_audio_road_trains.test.ts](../../tests/match_audio_road_trains.test.ts) | 候補 [音声・効果音](audio.md) 空間音響 |
| [match_audio_vehicles_and_signals.test.ts](../../tests/match_audio_vehicles_and_signals.test.ts) | 候補 [操作・HUD](input-hud.md) ゲスト入力の項目追加 ／ 候補 [音声・効果音](audio.md) 発砲・爆発 |
| [match_hud_layer.test.ts](../../tests/match_hud_layer.test.ts) | 代表 [操作・HUD](input-hud.md) HUDの項目追加 ／ 代表 [操作・HUD](input-hud.md) 武器欄のタップ・スワイプ |
| [match_hud_updater.test.ts](../../tests/match_hud_updater.test.ts) | 代表 [操作・HUD](input-hud.md) HUDの項目追加 |
| [match_net_bridge.test.ts](../../tests/match_net_bridge.test.ts) | 代表 [車両ミッション](vehicle-mission.md) 報酬・成功音 ／ 代表 [通信・状態同期](multiplayer.md) ゲストの入力 ／ 代表 [通信・状態同期](multiplayer.md) 単発の演出・効果音 ／ 代表 [通信・状態同期](multiplayer.md) 戦闘通知 ／ 代表 [通信・状態同期](multiplayer.md) 未所持マップの要求・受信 ／ 代表 [通信・状態同期](multiplayer.md) ホストのマップ配布・待機通知 ／ 代表 [音声・効果音](audio.md) 目的地の成功音 |
| [match_result_sync.test.ts](../../tests/match_result_sync.test.ts) | 代表 [試合進行・得点・プレイヤー](rules.md) 時間切れ・勝敗 ／ 代表 [通信・状態同期](multiplayer.md) 戦績・試合終了 |
| [match_stats_rules.test.ts](../../tests/match_stats_rules.test.ts) | 候補 [試合進行・得点・プレイヤー](rules.md) 時間切れ・勝敗 ／ 候補 [試合進行・得点・プレイヤー](rules.md) 撃破・自滅の得点 |
| [mesh_cut.test.ts](../../tests/mesh_cut.test.ts) | 未分類 |
| [mesh_material_sharing_and_disposal.test.ts](../../tests/mesh_material_sharing_and_disposal.test.ts) | 候補 [描画・カメラ・ライティング](rendering.md) スプライトの積層 ／ 候補 [建物・街並み・環境](buildings.md) 区画・建物の配置 ／ 候補 [建物・街並み・環境](buildings.md) 外壁・屋根・看板 ／ 候補 [建物・街並み・環境](buildings.md) 草の描画・間引き |
| [mesh_parts_and_shader_slots.test.ts](../../tests/mesh_parts_and_shader_slots.test.ts) | 候補 [建物・街並み・環境](buildings.md) 電波塔の骨組み ／ 候補 [建物・街並み・環境](buildings.md) 歩道・緑地の縁取り |
| [minimap.test.ts](../../tests/minimap.test.ts) | 候補 [マップ生成・配信・ストリーミング](map-generation.md) マップのデータ定義 |
| [minimap_drawing.test.ts](../../tests/minimap_drawing.test.ts) | 代表 [操作・HUD](input-hud.md) 得点・頭上表示・地図 ／ 候補 [マップ生成・配信・ストリーミング](map-generation.md) マップのデータ定義 |
| [mission_marker_frame.test.ts](../../tests/mission_marker_frame.test.ts) | 代表 [車両ミッション](vehicle-mission.md) 乗客の待機位置と目的地枠 ／ 代表 [車両ミッション](vehicle-mission.md) 到着判定・マーカー |
| [mission_passengers.test.ts](../../tests/mission_passengers.test.ts) | 代表 [車両ミッション](vehicle-mission.md) 乗客・配送運転手の乗降 |
| [mission_waiting_spot.test.ts](../../tests/mission_waiting_spot.test.ts) | 代表 [車両ミッション](vehicle-mission.md) 乗客の待機位置と目的地枠 ／ 候補 [車両ミッション](vehicle-mission.md) 対象車種・開始と中断 ／ 代表 [車両ミッション](vehicle-mission.md) タクシーの乗降 |
| [molotov_vfx.test.ts](../../tests/molotov_vfx.test.ts) | 候補 [試合進行・得点・プレイヤー](rules.md) 乱数の再現性 ／ 候補 [描画・カメラ・ライティング](rendering.md) スプライトの積層 ／ 代表 [戦闘VFX・車体損傷](combat-vfx.md) 弾・炎・爆発 |
| [molotov_vfx_precision.test.ts](../../tests/molotov_vfx_precision.test.ts) | 未分類 |
| [mouse_aim.test.ts](../../tests/mouse_aim.test.ts) | 代表 [操作・HUD](input-hud.md) マウス照準 |
| [mouse_aim_and_help_rows.test.ts](../../tests/mouse_aim_and_help_rows.test.ts) | 未分類 |
| [mutation_group.test.ts](../../tests/mutation_group.test.ts) | 未分類 |
| [mutation_report_merge.test.ts](../../tests/mutation_report_merge.test.ts) | 未分類 |
| [mutator_test_scope.test.ts](../../tests/mutator_test_scope.test.ts) | 未分類 |
| [muzzle_vfx.test.ts](../../tests/muzzle_vfx.test.ts) | 候補 [試合進行・得点・プレイヤー](rules.md) 乱数の再現性 ／ 候補 [描画・カメラ・ライティング](rendering.md) スプライトの積層 ／ 代表 [戦闘VFX・車体損傷](combat-vfx.md) 発砲・マズル |
| [muzzle_vfx_precision.test.ts](../../tests/muzzle_vfx_precision.test.ts) | 未分類 |
| [network.test.ts](../../tests/network.test.ts) | 候補 [通信・状態同期](multiplayer.md) 部屋作成・参加・退出 ／ 候補 [通信・状態同期](multiplayer.md) ゲストの入力 |
| [new_sfx.test.ts](../../tests/new_sfx.test.ts) | 候補 [音声・効果音](audio.md) 素材と再生経路 |
| [new_vehicle_designs.test.ts](../../tests/new_vehicle_designs.test.ts) | 候補 [試合進行・得点・プレイヤー](rules.md) 乱数の再現性 ／ 候補 [操作・HUD](input-hud.md) 入力の割り当て ／ 候補 [マップ生成・配信・ストリーミング](map-generation.md) ゲーム用地図への変換 |
| [new_vehicles.test.ts](../../tests/new_vehicles.test.ts) | 代表 [車両・乗降・物理](vehicle.md) 車種・パラメータ追加 ／ 候補 [通信・状態同期](multiplayer.md) 頻繁に変わる位置・速度 |
| [night_glow_collection.test.ts](../../tests/night_glow_collection.test.ts) | 候補 [試合進行・得点・プレイヤー](rules.md) 乱数の再現性 |
| [night_glow_mesh.test.ts](../../tests/night_glow_mesh.test.ts) | 代表 [描画・カメラ・ライティング](rendering.md) 昼夜・影 ／ 候補 [建物・街並み・環境](buildings.md) 区画・建物の配置 |
| [night_glow_patches.test.ts](../../tests/night_glow_patches.test.ts) | 未分類 |
| [night_light_shapes.test.ts](../../tests/night_light_shapes.test.ts) | 代表 [描画・カメラ・ライティング](rendering.md) 夜間の灯り（窓・街灯・車両） |
| [night_lights.test.ts](../../tests/night_lights.test.ts) | 代表 [描画・カメラ・ライティング](rendering.md) 夜間の灯り（窓・街灯・車両） |
| [night_tuning.test.ts](../../tests/night_tuning.test.ts) | 未分類 |
| [night_tuning_settings.test.ts](../../tests/night_tuning_settings.test.ts) | 未分類 |
| [npc_door_and_world_bounds.test.ts](../../tests/npc_door_and_world_bounds.test.ts) | 候補 [試合進行・得点・プレイヤー](rules.md) 乱数の再現性 ／ 候補 [描画・カメラ・ライティング](rendering.md) スプライトの積層 |
| [npc_head_on_yield.test.ts](../../tests/npc_head_on_yield.test.ts) | 未分類 |
| [npc_interactions_and_commands.test.ts](../../tests/npc_interactions_and_commands.test.ts) | 未分類 |
| [npc_map_zones.test.ts](../../tests/npc_map_zones.test.ts) | 候補 [試合進行・得点・プレイヤー](rules.md) 乱数の再現性 |
| [npc_pedestrian_lifecycle.test.ts](../../tests/npc_pedestrian_lifecycle.test.ts) | 候補 [試合進行・得点・プレイヤー](rules.md) 人物の状態・所持武器 |
| [npc_pedestrian_reactions.test.ts](../../tests/npc_pedestrian_reactions.test.ts) | 未分類 |
| [npc_pedestrian_vehicle_crew.test.ts](../../tests/npc_pedestrian_vehicle_crew.test.ts) | 未分類 |
| [npc_road_navigation.test.ts](../../tests/npc_road_navigation.test.ts) | 代表 [NPC交通・歩行者](npc-traffic.md) 交差点・回避 |
| [npc_road_rules.test.ts](../../tests/npc_road_rules.test.ts) | 候補 [NPC交通・歩行者](npc-traffic.md) 交差点・回避 |
| [npc_service_managers.test.ts](../../tests/npc_service_managers.test.ts) | 候補 [NPC交通・歩行者](npc-traffic.md) 通常走行・車線 ／ 代表 [NPC交通・歩行者](npc-traffic.md) 救急車・消防車 |
| [npc_spawn_and_stuck_recovery.test.ts](../../tests/npc_spawn_and_stuck_recovery.test.ts) | 代表 [NPC交通・歩行者](npc-traffic.md) 歩行者の静止と往復による停滞 |
| [npc_spawn_points.test.ts](../../tests/npc_spawn_points.test.ts) | 候補 [建物・街並み・環境](buildings.md) 街路・樹木 |
| [npc_special_vehicles.test.ts](../../tests/npc_special_vehicles.test.ts) | 候補 [試合進行・得点・プレイヤー](rules.md) 乱数の再現性 |
| [npc_traffic_avoidance.test.ts](../../tests/npc_traffic_avoidance.test.ts) | 未分類 |
| [npc_traffic_behavior.test.ts](../../tests/npc_traffic_behavior.test.ts) | 候補 [試合進行・得点・プレイヤー](rules.md) 乱数の再現性 |
| [npc_traffic_driving_states.test.ts](../../tests/npc_traffic_driving_states.test.ts) | 代表 [NPC交通・歩行者](npc-traffic.md) 一般バス・タクシーの停車と乗降 ／ 代表 [NPC交通・歩行者](npc-traffic.md) 通常走行・車線 |
| [npc_traffic_lane_rules.test.ts](../../tests/npc_traffic_lane_rules.test.ts) | 候補 [試合進行・得点・プレイヤー](rules.md) 乱数の再現性 |
| [npc_traffic_steering.test.ts](../../tests/npc_traffic_steering.test.ts) | 未分類 |
| [npc_vehicle_manager_facade.test.ts](../../tests/npc_vehicle_manager_facade.test.ts) | 代表 [NPC交通・歩行者](npc-traffic.md) NPC管理の窓口 |
| [npc_walk_and_ambience.test.ts](../../tests/npc_walk_and_ambience.test.ts) | 候補 [試合進行・得点・プレイヤー](rules.md) 乱数の再現性 |
| [object_shadows.test.ts](../../tests/object_shadows.test.ts) | 候補 [描画・カメラ・ライティング](rendering.md) スプライトの積層 ／ 候補 [マップ生成・配信・ストリーミング](map-generation.md) 初回描画・追加読み込み ／ 候補 [建物・街並み・環境](buildings.md) 草の描画・間引き |
| [occupant_exit.test.ts](../../tests/occupant_exit.test.ts) | 候補 [試合進行・得点・プレイヤー](rules.md) 人物の状態・所持武器 |
| [opponent_indicators.test.ts](../../tests/opponent_indicators.test.ts) | 未分類 |
| [park_tree_rendering.test.ts](../../tests/park_tree_rendering.test.ts) | 代表 [建物・街並み・環境](buildings.md) 草・樹木・のぼりの風揺れ ／ 代表 [建物・街並み・環境](buildings.md) 街路・樹木 |
| [park_trees.test.ts](../../tests/park_trees.test.ts) | 候補 [マップ生成・配信・ストリーミング](map-generation.md) 初回描画・追加読み込み ／ 候補 [建物・街並み・環境](buildings.md) 区画・建物の配置 |
| [parkingLots.test.ts](../../tests/parkingLots.test.ts) | 候補 [建物・街並み・環境](buildings.md) 区画・建物の配置 ／ 代表 [建物・街並み・環境](buildings.md) 駐車場の区画と描画 |
| [parking_lot_layout.test.ts](../../tests/parking_lot_layout.test.ts) | 代表 [建物・街並み・環境](buildings.md) 駐車場の区画と描画 |
| [particle_material.test.ts](../../tests/particle_material.test.ts) | 代表 [戦闘VFX・車体損傷](combat-vfx.md) 粒子の合成・シェーダー |
| [pedestrian_combat_ai.test.ts](../../tests/pedestrian_combat_ai.test.ts) | 代表 [武器・戦闘・ダメージ](weapon.md) 武器切替・発射 ／ 候補 [NPC交通・歩行者](npc-traffic.md) 歩行者の回避・車両への接近 |
| [pedestrian_exit_and_push_out.test.ts](../../tests/pedestrian_exit_and_push_out.test.ts) | 代表 [NPC交通・歩行者](npc-traffic.md) 歩行者の壁抜け・視界外の退場 ／ 候補 [NPC交通・歩行者](npc-traffic.md) 歩行者・群衆 |
| [pedestrian_progress.test.ts](../../tests/pedestrian_progress.test.ts) | 代表 [NPC交通・歩行者](npc-traffic.md) 歩行者の静止と往復による停滞 |
| [pedestrian_road_escape.test.ts](../../tests/pedestrian_road_escape.test.ts) | 代表 [NPC交通・歩行者](npc-traffic.md) 歩行者・群衆 |
| [pedestrian_road_escape_rules.test.ts](../../tests/pedestrian_road_escape_rules.test.ts) | 未分類 |
| [pedestrian_rules.test.ts](../../tests/pedestrian_rules.test.ts) | 未分類 |
| [pedestrian_signal_audio.test.ts](../../tests/pedestrian_signal_audio.test.ts) | 代表 [音声・効果音](audio.md) 歩行者信号の誘導音 |
| [pedestrian_signal_synth.test.ts](../../tests/pedestrian_signal_synth.test.ts) | 代表 [音声・効果音](audio.md) 歩行者信号の誘導音 |
| [pedestrian_spatial_dodge.test.ts](../../tests/pedestrian_spatial_dodge.test.ts) | 代表 [NPC交通・歩行者](npc-traffic.md) 歩行者の回避・車両への接近 |
| [pedestrian_walk_and_car_theft.test.ts](../../tests/pedestrian_walk_and_car_theft.test.ts) | 候補 [試合進行・得点・プレイヤー](rules.md) 人物の状態・所持武器 ／ 候補 [NPC交通・歩行者](npc-traffic.md) 歩行者の回避・車両への接近 ／ 代表 [NPC交通・歩行者](npc-traffic.md) 歩行者の巡回・横断・車両窃盗 |
| [peer_snapshot_lifecycle.test.ts](../../tests/peer_snapshot_lifecycle.test.ts) | 候補 [試合進行・得点・プレイヤー](rules.md) 人物の状態・所持武器 ／ 代表 [通信・状態同期](multiplayer.md) 頻繁に変わる位置・速度 |
| [peer_sync.test.ts](../../tests/peer_sync.test.ts) | 代表 [通信・状態同期](multiplayer.md) 頻繁に変わる位置・速度 ／ 代表 [通信・状態同期](multiplayer.md) 描画位置・角度の補間 ／ 代表 [通信・状態同期](multiplayer.md) 装備・車両・ミッションの状態 |
| [peer_world_sync_contract.test.ts](../../tests/peer_world_sync_contract.test.ts) | 代表 [武器・戦闘・ダメージ](weapon.md) 車載武器 ／ 代表 [通信・状態同期](multiplayer.md) 装備・車両・ミッションの状態 ／ 代表 [通信・状態同期](multiplayer.md) 車載武器・損傷・NPC運転者の同期 ／ 代表 [通信・状態同期](multiplayer.md) 戦績・試合終了 |
| [pigeon_flock_renderer.test.ts](../../tests/pigeon_flock_renderer.test.ts) | 未分類 |
| [pigeon_motion_rules.test.ts](../../tests/pigeon_motion_rules.test.ts) | 代表 [建物・街並み・環境](buildings.md) カラス・ハトの群れ |
| [pigeon_sidewalk_height.test.ts](../../tests/pigeon_sidewalk_height.test.ts) | 候補 [建物・街並み・環境](buildings.md) カラス・ハトの群れ |
| [pigeons.test.ts](../../tests/pigeons.test.ts) | 候補 [建物・街並み・環境](buildings.md) カラス・ハトの群れ |
| [pillar_box_grid.test.ts](../../tests/pillar_box_grid.test.ts) | 代表 [道路・地形・河川](road.md) 高架・首都高 |
| [placement_road_query.test.ts](../../tests/placement_road_query.test.ts) | 候補 [マップ生成・配信・ストリーミング](map-generation.md) マップのデータ定義 |
| [plateau_zoning.test.ts](../../tests/plateau_zoning.test.ts) | 代表 [建物・街並み・環境](buildings.md) PLATEAUの用途・高さの反映 |
| [plateau_zoning_reference.test.ts](../../tests/plateau_zoning_reference.test.ts) | 候補 [試合進行・得点・プレイヤー](rules.md) 乱数の再現性 ／ 代表 [建物・街並み・環境](buildings.md) PLATEAUの用途・高さの反映 |
| [player_foot_input.test.ts](../../tests/player_foot_input.test.ts) | 代表 [操作・HUD](input-hud.md) 徒歩・後退・ジャンプ |
| [player_weapon_input.test.ts](../../tests/player_weapon_input.test.ts) | 候補 [試合進行・得点・プレイヤー](rules.md) 人物の状態・所持武器 ／ 代表 [武器・戦闘・ダメージ](weapon.md) 武器切替・発射 |
| [points_bounds.test.ts](../../tests/points_bounds.test.ts) | 未分類 |
| [police_chase_spawn.test.ts](../../tests/police_chase_spawn.test.ts) | 未分類 |
| [police_dispatch_roadblock_rules.test.ts](../../tests/police_dispatch_roadblock_rules.test.ts) | 代表 [警察・手配度](police.md) 検問の位置・車線幅 ／ 代表 [警察・手配度](police.md) 検問の配備・追跡 |
| [police_dispatch_spawn_rules.test.ts](../../tests/police_dispatch_spawn_rules.test.ts) | 代表 [警察・手配度](police.md) 警察の視線・通行制限と増援車種 ／ 代表 [警察・手配度](police.md) 派遣と増援 |
| [police_dispatch_steering_rules.test.ts](../../tests/police_dispatch_steering_rules.test.ts) | 代表 [警察・手配度](police.md) 警察車両の操舵・現場捜索 ／ 代表 [警察・手配度](police.md) 警察の視線・通行制限と増援車種 |
| [police_dispatch_system.test.ts](../../tests/police_dispatch_system.test.ts) | 代表 [警察・手配度](police.md) 警察の視線・通行制限と増援車種 ／ 代表 [警察・手配度](police.md) 派遣と増援 |
| [police_pursuit_tactics.test.ts](../../tests/police_pursuit_tactics.test.ts) | 代表 [警察・手配度](police.md) 検問の配備・追跡 |
| [police_pursuit_tactics_steps.test.ts](../../tests/police_pursuit_tactics_steps.test.ts) | 未分類 |
| [police_side_ramming.test.ts](../../tests/police_side_ramming.test.ts) | 未分類 |
| [police_wanted_ai.test.ts](../../tests/police_wanted_ai.test.ts) | 候補 [試合進行・得点・プレイヤー](rules.md) 乱数の再現性 ／ 代表 [警察・手配度](police.md) 犯罪の加点・手配段階 ／ 代表 [警察・手配度](police.md) 逮捕・解除 |
| [police_wanted_arrest.test.ts](../../tests/police_wanted_arrest.test.ts) | 候補 [試合進行・得点・プレイヤー](rules.md) 乱数の再現性 ／ 候補 [車両・乗降・物理](vehicle.md) 車体の矩形と接触の幾何 ／ 代表 [警察・手配度](police.md) 逮捕・解除 |
| [police_wanted_profile_fsm.test.ts](../../tests/police_wanted_profile_fsm.test.ts) | 代表 [警察・手配度](police.md) 犯罪の加点・手配段階 |
| [population_anchors.test.ts](../../tests/population_anchors.test.ts) | 未分類 |
| [portal_legs.test.ts](../../tests/portal_legs.test.ts) | 候補 [道路・地形・河川](road.md) 線形・交差点 |
| [post_fx_grade.test.ts](../../tests/post_fx_grade.test.ts) | 未分類 |
| [post_fx_pipeline.test.ts](../../tests/post_fx_pipeline.test.ts) | 代表 [描画・カメラ・ライティング](rendering.md) 画質・後処理 |
| [post_fx_wiring.test.ts](../../tests/post_fx_wiring.test.ts) | 代表 [描画・カメラ・ライティング](rendering.md) 試合終了時のGPUリソース解放 ／ 代表 [描画・カメラ・ライティング](rendering.md) 画質・後処理 |
| [precompute_map_project.test.ts](../../tests/precompute_map_project.test.ts) | 候補 [建物・街並み・環境](buildings.md) 区画・建物の配置 |
| [preview_and_vegetation_rendering.test.ts](../../tests/preview_and_vegetation_rendering.test.ts) | 未分類 |
| [preview_audio.test.ts](../../tests/preview_audio.test.ts) | 未分類 |
| [preview_camera_mode.test.ts](../../tests/preview_camera_mode.test.ts) | 代表 [マップエディタ・プレビュー](editor.md) 3Dプレビューのカメラ |
| [preview_camera_pose.test.ts](../../tests/preview_camera_pose.test.ts) | 候補 [マップエディタ・プレビュー](editor.md) 3Dプレビューのカメラ |
| [preview_camera_rig_values.test.ts](../../tests/preview_camera_rig_values.test.ts) | 候補 [マップエディタ・プレビュー](editor.md) 3Dプレビューのカメラ |
| [preview_lights.test.ts](../../tests/preview_lights.test.ts) | 未分類 |
| [preview_mobs.test.ts](../../tests/preview_mobs.test.ts) | 候補 [試合進行・得点・プレイヤー](rules.md) 乱数の再現性 ／ 候補 [マップエディタ・プレビュー](editor.md) 3Dプレビューのカメラ |
| [preview_mobs_wiring.test.ts](../../tests/preview_mobs_wiring.test.ts) | 候補 [描画・カメラ・ライティング](rendering.md) スプライトの積層 |
| [preview_road_cache.test.ts](../../tests/preview_road_cache.test.ts) | 候補 [マップ生成・配信・ストリーミング](map-generation.md) 初回描画・追加読み込み ／ 候補 [マップ生成・配信・ストリーミング](map-generation.md) 描画用データの組み立て |
| [prng_reference.test.ts](../../tests/prng_reference.test.ts) | 未分類 |
| [procedural_textures_rooftop_layer.test.ts](../../tests/procedural_textures_rooftop_layer.test.ts) | 未分類 |
| [procedural_traffic_signals.test.ts](../../tests/procedural_traffic_signals.test.ts) | 候補 [マップ生成・配信・ストリーミング](map-generation.md) ゲーム用地図への変換 ／ 候補 [マップ生成・配信・ストリーミング](map-generation.md) マップのデータ定義 ／ 代表 [道路・地形・河川](road.md) 白線・停止線・信号 |
| [projected_shadow_shapes.test.ts](../../tests/projected_shadow_shapes.test.ts) | 代表 [建物・街並み・環境](buildings.md) 建物の影の形 |
| [proto_bike.test.ts](../../tests/proto_bike.test.ts) | 候補 [描画・カメラ・ライティング](rendering.md) スプライトの積層 |
| [qa_failure_summary.test.ts](../../tests/qa_failure_summary.test.ts) | 未分類 |
| [qa_step_groups.test.ts](../../tests/qa_step_groups.test.ts) | 未分類 |
| [radio_loading_noise.test.ts](../../tests/radio_loading_noise.test.ts) | 候補 [音声・効果音](audio.md) 自車のエンジン音・変速・発進 |
| [radio_memory_and_assets.test.ts](../../tests/radio_memory_and_assets.test.ts) | 候補 [音声・効果音](audio.md) 素材と再生経路 ／ 候補 [音声・効果音](audio.md) 自車のエンジン音・変速・発進 |
| [radio_stations.test.ts](../../tests/radio_stations.test.ts) | 候補 [音声・効果音](audio.md) 素材と再生経路 ／ 代表 [音声・効果音](audio.md) 車載ラジオ |
| [rail_branch_barriers.test.ts](../../tests/rail_branch_barriers.test.ts) | 候補 [マップ生成・配信・ストリーミング](map-generation.md) マップのデータ定義 |
| [rail_elevation_and_angle_lint.test.ts](../../tests/rail_elevation_and_angle_lint.test.ts) | 候補 [マップ生成・配信・ストリーミング](map-generation.md) マップのデータ定義 ／ 候補 [道路・地形・河川](road.md) 線形・交差点 ／ 候補 [鉄道・駅](rail.md) 線路と運行経路 |
| [rail_finish_values.test.ts](../../tests/rail_finish_values.test.ts) | 未分類 |
| [rail_graph_geometry.test.ts](../../tests/rail_graph_geometry.test.ts) | 候補 [マップ生成・配信・ストリーミング](map-generation.md) マップのデータ定義 ／ 候補 [鉄道・駅](rail.md) 線路と運行経路 ／ 候補 [鉄道・駅](rail.md) 停車・再発車 |
| [rail_joint_geometry.test.ts](../../tests/rail_joint_geometry.test.ts) | 候補 [マップ生成・配信・ストリーミング](map-generation.md) マップのデータ定義 |
| [rail_lines.test.ts](../../tests/rail_lines.test.ts) | 代表 [鉄道・駅](rail.md) 線路と運行経路 |
| [rail_station.test.ts](../../tests/rail_station.test.ts) | 候補 [マップ生成・配信・ストリーミング](map-generation.md) マップのデータ定義 ／ 候補 [建物・街並み・環境](buildings.md) 区画・建物の配置 ／ 代表 [鉄道・駅](rail.md) 駅の範囲 ／ 候補 [鉄道・駅](rail.md) ホーム・駅舎 ／ 候補 [鉄道・駅](rail.md) 線路と運行経路 ／ 候補 [鉄道・駅](rail.md) 停車・再発車 |
| [recent_kills_record.test.ts](../../tests/recent_kills_record.test.ts) | 未分類 |
| [render_failure.test.ts](../../tests/render_failure.test.ts) | 候補 [試合進行・得点・プレイヤー](rules.md) ゲーム本体の組み立て・試合の状態 ／ 候補 [操作・HUD](input-hud.md) HUDの項目追加 ／ 代表 [描画・カメラ・ライティング](rendering.md) 描画開始の失敗・コンテキスト喪失からの復旧 |
| [renderer_character_stack.test.ts](../../tests/renderer_character_stack.test.ts) | 候補 [試合進行・得点・プレイヤー](rules.md) 人物の状態・所持武器 ／ 候補 [車両・乗降・物理](vehicle.md) 乗降・座席 ／ 代表 [描画・カメラ・ライティング](rendering.md) スプライトの積層 |
| [renderer_vehicle_stack.test.ts](../../tests/renderer_vehicle_stack.test.ts) | 代表 [描画・カメラ・ライティング](rendering.md) スプライトの積層 ／ 代表 [戦闘VFX・車体損傷](combat-vfx.md) 車体・砲塔の損傷描画 ／ 代表 [戦闘VFX・車体損傷](combat-vfx.md) 車両炎上と延焼エリアの炎・黒煙 ／ 代表 [戦闘VFX・車体損傷](combat-vfx.md) ドリフト・急制動のタイヤ白煙 ／ 候補 [戦闘VFX・車体損傷](combat-vfx.md) 車体損傷・タイヤ痕 |
| [renderer_vehicle_stack_sync.test.ts](../../tests/renderer_vehicle_stack_sync.test.ts) | 候補 [描画・カメラ・ライティング](rendering.md) 車両灯火 ／ 代表 [戦闘VFX・車体損傷](combat-vfx.md) 車体・砲塔の損傷描画 ／ 代表 [戦闘VFX・車体損傷](combat-vfx.md) 車両炎上と延焼エリアの炎・黒煙 ／ 代表 [戦闘VFX・車体損傷](combat-vfx.md) ドリフト・急制動のタイヤ白煙 ／ 候補 [戦闘VFX・車体損傷](combat-vfx.md) 車体損傷・タイヤ痕 |
| [replay_file_contents.test.ts](../../tests/replay_file_contents.test.ts) | 候補 [リプレイ・観戦](replay.md) 記録対象 ／ 代表 [リプレイ・観戦](replay.md) ファイル形式 |
| [replay_format_and_player.test.ts](../../tests/replay_format_and_player.test.ts) | 候補 [リプレイ・観戦](replay.md) 記録対象 ／ 代表 [リプレイ・観戦](replay.md) ファイル形式 ／ 代表 [リプレイ・観戦](replay.md) シーク・途中参加 |
| [replay_record_and_playback.test.ts](../../tests/replay_record_and_playback.test.ts) | 候補 [試合進行・得点・プレイヤー](rules.md) 時間切れ・勝敗 ／ 候補 [通信・状態同期](multiplayer.md) 戦闘通知 ／ 代表 [リプレイ・観戦](replay.md) 記録対象 ／ 候補 [リプレイ・観戦](replay.md) ファイル形式 ／ 代表 [リプレイ・観戦](replay.md) 通常再生 ／ 候補 [戦闘VFX・車体損傷](combat-vfx.md) イベントの寿命・同期 |
| [replay_ui_and_free_camera.test.ts](../../tests/replay_ui_and_free_camera.test.ts) | 代表 [試合進行・得点・プレイヤー](rules.md) ソロ・ホスト共通の設定欄 ／ 候補 [試合進行・得点・プレイヤー](rules.md) ロビーの設定項目 ／ 候補 [試合進行・得点・プレイヤー](rules.md) 設定画面・結果画面 ／ 代表 [リプレイ・観戦](replay.md) 自由視点・Bot表示 |
| [resource_audit.test.ts](../../tests/resource_audit.test.ts) | 未分類 |
| [respawn_building_exclusion.test.ts](../../tests/respawn_building_exclusion.test.ts) | 未分類 |
| [retaining_wall_blocks.test.ts](../../tests/retaining_wall_blocks.test.ts) | 未分類 |
| [retaining_wall_shader.test.ts](../../tests/retaining_wall_shader.test.ts) | 未分類 |
| [retaining_walls.test.ts](../../tests/retaining_walls.test.ts) | 候補 [道路・地形・河川](road.md) 地形と路面の高さ |
| [right_turn_and_yellow_markings.test.ts](../../tests/right_turn_and_yellow_markings.test.ts) | 候補 [マップ生成・配信・ストリーミング](map-generation.md) マップのデータ定義 ／ 候補 [道路・地形・河川](road.md) 線形・交差点 ／ 候補 [道路・地形・河川](road.md) 白線・停止線・信号 ／ 候補 [道路・地形・河川](road.md) 車線の標示・右折の標示 |
| [right_turn_guide_geometry.test.ts](../../tests/right_turn_guide_geometry.test.ts) | 候補 [マップ生成・配信・ストリーミング](map-generation.md) マップのデータ定義 ／ 候補 [道路・地形・河川](road.md) 線形・交差点 ／ 代表 [道路・地形・河川](road.md) 車線の標示・右折の標示 |
| [right_turn_yield.test.ts](../../tests/right_turn_yield.test.ts) | 未分類 |
| [right_turn_yield_rules.test.ts](../../tests/right_turn_yield_rules.test.ts) | 代表 [NPC交通・歩行者](npc-traffic.md) 交差点・回避 |
| [river_and_bridge.test.ts](../../tests/river_and_bridge.test.ts) | 候補 [マップ生成・配信・ストリーミング](map-generation.md) ゲーム用地図への変換 ／ 候補 [マップ生成・配信・ストリーミング](map-generation.md) マップのデータ定義 ／ 候補 [道路・地形・河川](road.md) 川・護岸・橋 ／ 代表 [道路・地形・河川](road.md) 水面の描画 ／ 候補 [建物・街並み・環境](buildings.md) 区画・建物の配置 |
| [river_bridges_and_banks.test.ts](../../tests/river_bridges_and_banks.test.ts) | 候補 [マップ生成・配信・ストリーミング](map-generation.md) マップのデータ定義 ／ 候補 [道路・地形・河川](road.md) 地形と路面の高さ ／ 代表 [道路・地形・河川](road.md) 川・護岸・橋 |
| [river_cutout.test.ts](../../tests/river_cutout.test.ts) | 候補 [マップ生成・配信・ストリーミング](map-generation.md) マップのデータ定義 ／ 代表 [道路・地形・河川](road.md) 川・護岸・橋 |
| [river_network_rules.test.ts](../../tests/river_network_rules.test.ts) | 候補 [マップ生成・配信・ストリーミング](map-generation.md) マップのデータ定義 ／ 代表 [道路・地形・河川](road.md) 川・護岸・橋 |
| [road_centerline_geometry.test.ts](../../tests/road_centerline_geometry.test.ts) | 代表 [道路・地形・河川](road.md) 線形・交差点 |
| [road_centerline_profile.test.ts](../../tests/road_centerline_profile.test.ts) | 候補 [マップ生成・配信・ストリーミング](map-generation.md) マップのデータ定義 ／ 候補 [道路・地形・河川](road.md) 地形と路面の高さ ／ 代表 [道路・地形・河川](road.md) 道路の中心線の高さ・道路脇の斜面 |
| [road_decals_scramble.test.ts](../../tests/road_decals_scramble.test.ts) | 未分類 |
| [road_detail.test.ts](../../tests/road_detail.test.ts) | 代表 [道路・地形・河川](road.md) 路面の質感・濡れ |
| [road_detail_shader_chunks.test.ts](../../tests/road_detail_shader_chunks.test.ts) | 候補 [道路・地形・河川](road.md) 路面の質感・濡れ |
| [road_edge_elevation.test.ts](../../tests/road_edge_elevation.test.ts) | 候補 [マップ生成・配信・ストリーミング](map-generation.md) マップのデータ定義 ／ 候補 [道路・地形・河川](road.md) 線形・交差点 ／ 候補 [道路・地形・河川](road.md) 地形と路面の高さ |
| [road_graph_crossings.test.ts](../../tests/road_graph_crossings.test.ts) | 候補 [マップ生成・配信・ストリーミング](map-generation.md) マップのデータ定義 ／ 候補 [道路・地形・河川](road.md) 線形・交差点 |
| [road_lane_and_junction_marks.test.ts](../../tests/road_lane_and_junction_marks.test.ts) | 候補 [マップ生成・配信・ストリーミング](map-generation.md) マップのデータ定義 ／ 代表 [道路・地形・河川](road.md) 車線の標示・右折の標示 |
| [road_layers.test.ts](../../tests/road_layers.test.ts) | 候補 [マップ生成・配信・ストリーミング](map-generation.md) 初回描画・追加読み込み ／ 代表 [マップ生成・配信・ストリーミング](map-generation.md) チャンクごとのメッシュ分割・道路の層 |
| [road_layout_rules.test.ts](../../tests/road_layout_rules.test.ts) | 候補 [マップ生成・配信・ストリーミング](map-generation.md) マップのデータ定義 ／ 代表 [道路・地形・河川](road.md) 線形・交差点 |
| [road_marking_material.test.ts](../../tests/road_marking_material.test.ts) | 未分類 |
| [road_markings.test.ts](../../tests/road_markings.test.ts) | 代表 [道路・地形・河川](road.md) 止まれ文字・矢印・ひし形の形状 ／ 代表 [道路・地形・河川](road.md) 白線・停止線・信号 |
| [road_network_primitives.test.ts](../../tests/road_network_primitives.test.ts) | 候補 [道路・地形・河川](road.md) 地形と路面の高さ |
| [road_noise.test.ts](../../tests/road_noise.test.ts) | 代表 [音声・効果音](audio.md) 他車のエンジン音・路面 ／ 候補 [音声・効果音](audio.md) 空間音響 |
| [road_patterns/road_patterns.test.ts](../../tests/road_patterns/road_patterns.test.ts) | 未分類 |
| [road_rail_ribbons.test.ts](../../tests/road_rail_ribbons.test.ts) | 候補 [マップ生成・配信・ストリーミング](map-generation.md) マップのデータ定義 ／ 候補 [道路・地形・河川](road.md) 地形と路面の高さ ／ 代表 [鉄道・駅](rail.md) 線路の帯と高架の接続 |
| [road_rasterizer.test.ts](../../tests/road_rasterizer.test.ts) | 代表 [マップ生成・配信・ストリーミング](map-generation.md) 道路のタイル化 |
| [road_ribbons_and_junction_surfaces.test.ts](../../tests/road_ribbons_and_junction_surfaces.test.ts) | 候補 [マップ生成・配信・ストリーミング](map-generation.md) マップのデータ定義 ／ 候補 [道路・地形・河川](road.md) 地形と路面の高さ |
| [road_slope_clearance.test.ts](../../tests/road_slope_clearance.test.ts) | 未分類 |
| [road_small_rules.test.ts](../../tests/road_small_rules.test.ts) | 候補 [マップ生成・配信・ストリーミング](map-generation.md) マップのデータ定義 ／ 候補 [鉄道・駅](rail.md) 駅の範囲 |
| [road_surface_layers_contract.test.ts](../../tests/road_surface_layers_contract.test.ts) | 未分類 |
| [road_terrain_lift.test.ts](../../tests/road_terrain_lift.test.ts) | 候補 [道路・地形・河川](road.md) 地形と路面の高さ |
| [roadblock_candidates.test.ts](../../tests/roadblock_candidates.test.ts) | 代表 [警察・手配度](police.md) 検問の位置・車線幅 |
| [roadblock_placement.test.ts](../../tests/roadblock_placement.test.ts) | 候補 [試合進行・得点・プレイヤー](rules.md) 乱数の再現性 ／ 代表 [警察・手配度](police.md) 検問の位置・車線幅 |
| [roadside_object_template.test.ts](../../tests/roadside_object_template.test.ts) | 未分類 |
| [roadside_scene.test.ts](../../tests/roadside_scene.test.ts) | 候補 [マップエディタ・プレビュー](editor.md) 3Dと実ゲームの比較 |
| [roadside_shape.test.ts](../../tests/roadside_shape.test.ts) | 候補 [道路・地形・河川](road.md) 地形と路面の高さ ／ 代表 [道路・地形・河川](road.md) 道路の中心線の高さ・道路脇の斜面 |
| [roadside_slopes.test.ts](../../tests/roadside_slopes.test.ts) | 候補 [道路・地形・河川](road.md) 地形と路面の高さ ／ 代表 [道路・地形・河川](road.md) 道路の中心線の高さ・道路脇の斜面 |
| [rocket_trail_vfx.test.ts](../../tests/rocket_trail_vfx.test.ts) | 候補 [描画・カメラ・ライティング](rendering.md) スプライトの積層 ／ 代表 [戦闘VFX・車体損傷](combat-vfx.md) 弾・炎・爆発 |
| [rocket_trail_vfx_precision.test.ts](../../tests/rocket_trail_vfx_precision.test.ts) | 未分類 |
| [roof_detail_shader.test.ts](../../tests/roof_detail_shader.test.ts) | 代表 [建物・街並み・環境](buildings.md) 屋上面の質感 |
| [roof_pipe_routes.test.ts](../../tests/roof_pipe_routes.test.ts) | 未分類 |
| [roof_rings_and_marks.test.ts](../../tests/roof_rings_and_marks.test.ts) | 未分類 |
| [rooftop_layer.test.ts](../../tests/rooftop_layer.test.ts) | 候補 [描画・カメラ・ライティング](rendering.md) 時間帯の配色・もや・影のずれ ／ 候補 [マップ生成・配信・ストリーミング](map-generation.md) 初回描画・追加読み込み ／ 候補 [マップ生成・配信・ストリーミング](map-generation.md) 描画用データの組み立て ／ 候補 [建物・街並み・環境](buildings.md) 屋上の影・設備のはみ出し防止 ／ 候補 [建物・街並み・環境](buildings.md) 外壁・屋根・看板 |
| [rooftop_mesh.test.ts](../../tests/rooftop_mesh.test.ts) | 代表 [建物・街並み・環境](buildings.md) 屋上設備の形状と三角形数 ／ 代表 [建物・街並み・環境](buildings.md) 屋上の影・設備のはみ出し防止 |
| [rooftop_mesh_values.test.ts](../../tests/rooftop_mesh_values.test.ts) | 代表 [建物・街並み・環境](buildings.md) 屋上設備の形状と三角形数 ／ 代表 [建物・街並み・環境](buildings.md) 屋上の影・設備のはみ出し防止 |
| [rooftop_plan.test.ts](../../tests/rooftop_plan.test.ts) | 候補 [建物・街並み・環境](buildings.md) 区画・建物の配置 ／ 代表 [建物・街並み・環境](buildings.md) 外壁・屋根・看板 |
| [rooftop_rotation.test.ts](../../tests/rooftop_rotation.test.ts) | 未分類 |
| [room_signaling_diagnostics.test.ts](../../tests/room_signaling_diagnostics.test.ts) | 候補 [通信・状態同期](multiplayer.md) 部屋作成・参加・退出 |
| [room_signaling_lifecycle.test.ts](../../tests/room_signaling_lifecycle.test.ts) | 代表 [通信・状態同期](multiplayer.md) 部屋作成・参加・退出 |
| [scene_markers_and_tree_surfaces.test.ts](../../tests/scene_markers_and_tree_surfaces.test.ts) | 候補 [マップ生成・配信・ストリーミング](map-generation.md) 初回描画・追加読み込み |
| [scene_route.test.ts](../../tests/scene_route.test.ts) | 未分類 |
| [scramble_crowd.test.ts](../../tests/scramble_crowd.test.ts) | 候補 [試合進行・得点・プレイヤー](rules.md) 乱数の再現性 |
| [scramble_crowd_rules.test.ts](../../tests/scramble_crowd_rules.test.ts) | 未分類 |
| [scramble_crowd_system.test.ts](../../tests/scramble_crowd_system.test.ts) | 代表 [NPC交通・歩行者](npc-traffic.md) 歩行者・群衆 |
| [screen_pointer.test.ts](../../tests/screen_pointer.test.ts) | 未分類 |
| [searchlight.test.ts](../../tests/searchlight.test.ts) | 未分類 |
| [searchlight_drawing.test.ts](../../tests/searchlight_drawing.test.ts) | 未分類 |
| [see_through.test.ts](../../tests/see_through.test.ts) | 代表 [描画・カメラ・ライティング](rendering.md) カメラ・遮蔽 |
| [see_through_actors.test.ts](../../tests/see_through_actors.test.ts) | 代表 [描画・カメラ・ライティング](rendering.md) カメラ・遮蔽 |
| [see_through_aerial.test.ts](../../tests/see_through_aerial.test.ts) | 未分類 |
| [see_through_double_cone.test.ts](../../tests/see_through_double_cone.test.ts) | 未分類 |
| [see_through_fade_values.test.ts](../../tests/see_through_fade_values.test.ts) | 未分類 |
| [see_through_near_cut.test.ts](../../tests/see_through_near_cut.test.ts) | 未分類 |
| [seed_sync.test.ts](../../tests/seed_sync.test.ts) | 代表 [試合進行・得点・プレイヤー](rules.md) 乱数の再現性 |
| [settings_and_result_screens.test.ts](../../tests/settings_and_result_screens.test.ts) | 代表 [試合進行・得点・プレイヤー](rules.md) 設定画面・結果画面 |
| [settings_zoom_and_map_links.test.ts](../../tests/settings_zoom_and_map_links.test.ts) | 代表 [試合進行・得点・プレイヤー](rules.md) 設定画面・結果画面 |
| [sfx_assets_and_run_over.test.ts](../../tests/sfx_assets_and_run_over.test.ts) | 候補 [試合進行・得点・プレイヤー](rules.md) 乱数の再現性 ／ 候補 [音声・効果音](audio.md) 素材と再生経路 |
| [shader_programs.test.ts](../../tests/shader_programs.test.ts) | 代表 [描画・カメラ・ライティング](rendering.md) 試合開始前のシェーダの準備 |
| [shared_module_boundaries.test.ts](../../tests/shared_module_boundaries.test.ts) | 候補 [マップエディタ・プレビュー](editor.md) 3Dプレビューのカメラ |
| [shell_wind_shader.test.ts](../../tests/shell_wind_shader.test.ts) | 代表 [建物・街並み・環境](buildings.md) 草・樹木・のぼりの風揺れ |
| [shibuya_city_finish.test.ts](../../tests/shibuya_city_finish.test.ts) | 候補 [建物・街並み・環境](buildings.md) 壁面の模様と配色 |
| [shibuya_extra.test.ts](../../tests/shibuya_extra.test.ts) | 候補 [建物・街並み・環境](buildings.md) 区画・建物の配置 |
| [shibuya_facade.test.ts](../../tests/shibuya_facade.test.ts) | 候補 [建物・街並み・環境](buildings.md) 区画・建物の配置 ／ 候補 [建物・街並み・環境](buildings.md) 外壁・屋根・看板 ／ 候補 [建物・街並み・環境](buildings.md) 壁面の模様と配色 |
| [shibuya_roof_street.test.ts](../../tests/shibuya_roof_street.test.ts) | 未分類 |
| [shibuya_visual_upgrades.test.ts](../../tests/shibuya_visual_upgrades.test.ts) | 候補 [建物・街並み・環境](buildings.md) 屋上設備の形状と三角形数 ／ 候補 [建物・街並み・環境](buildings.md) 外壁・屋根・看板 |
| [sidewalk_facilities.test.ts](../../tests/sidewalk_facilities.test.ts) | 候補 [マップ生成・配信・ストリーミング](map-generation.md) マップのデータ定義 |
| [sidewalk_frontage.test.ts](../../tests/sidewalk_frontage.test.ts) | 未分類 |
| [sign_and_parking_meshes.test.ts](../../tests/sign_and_parking_meshes.test.ts) | 候補 [建物・街並み・環境](buildings.md) 駐車場の区画と描画 |
| [signage_orientation.test.ts](../../tests/signage_orientation.test.ts) | 代表 [建物・街並み・環境](buildings.md) 大型ビジョン |
| [signal_timing.test.ts](../../tests/signal_timing.test.ts) | 未分類 |
| [signal_timing_schedule.test.ts](../../tests/signal_timing_schedule.test.ts) | 代表 [道路・地形・河川](road.md) 白線・停止線・信号 |
| [single_pass_materials.test.ts](../../tests/single_pass_materials.test.ts) | 候補 [戦闘VFX・車体損傷](combat-vfx.md) 粒子の合成・シェーダー |
| [siren_vfx.test.ts](../../tests/siren_vfx.test.ts) | 代表 [描画・カメラ・ライティング](rendering.md) 車両灯火 |
| [siren_vfx_precision.test.ts](../../tests/siren_vfx_precision.test.ts) | 候補 [描画・カメラ・ライティング](rendering.md) 車両灯火 |
| [skid_mark_system_precision.test.ts](../../tests/skid_mark_system_precision.test.ts) | 未分類 |
| [slope_actor_motion.test.ts](../../tests/slope_actor_motion.test.ts) | 候補 [試合進行・得点・プレイヤー](rules.md) 乱数の再現性 ／ 候補 [描画・カメラ・ライティング](rendering.md) スプライトの積層 |
| [slope_combinations.test.ts](../../tests/slope_combinations.test.ts) | 候補 [試合進行・得点・プレイヤー](rules.md) 乱数の再現性 |
| [slope_patterns/slope_patterns.test.ts](../../tests/slope_patterns/slope_patterns.test.ts) | 未分類 |
| [slope_visuals.test.ts](../../tests/slope_visuals.test.ts) | 候補 [マップ生成・配信・ストリーミング](map-generation.md) 初回描画・追加読み込み |
| [snapshot_interpolator.test.ts](../../tests/snapshot_interpolator.test.ts) | 代表 [通信・状態同期](multiplayer.md) 描画位置・角度の補間 |
| [sound_model_values.test.ts](../../tests/sound_model_values.test.ts) | 未分類 |
| [sound_wall_mesh.test.ts](../../tests/sound_wall_mesh.test.ts) | 未分類 |
| [spawn_barrier_exclusion.test.ts](../../tests/spawn_barrier_exclusion.test.ts) | 候補 [マップ生成・配信・ストリーミング](map-generation.md) 出現地点・地域設定 |
| [spawn_visibility.test.ts](../../tests/spawn_visibility.test.ts) | 代表 [試合進行・得点・プレイヤー](rules.md) 出現・復活 ／ 候補 [試合進行・得点・プレイヤー](rules.md) 乱数の再現性 |
| [spec_references.test.ts](../../tests/spec_references.test.ts) | 未分類 |
| [split_death_laugh.test.ts](../../tests/split_death_laugh.test.ts) | 未分類 |
| [sprite_asset_version.test.ts](../../tests/sprite_asset_version.test.ts) | 未分類 |
| [sprite_cook_slicer.test.ts](../../tests/sprite_cook_slicer.test.ts) | 未分類 |
| [sprite_palette.test.ts](../../tests/sprite_palette.test.ts) | 候補 [試合進行・得点・プレイヤー](rules.md) 人物の状態・所持武器 |
| [sprite_source.test.ts](../../tests/sprite_source.test.ts) | 未分類 |
| [sprite_stack_assets.test.ts](../../tests/sprite_stack_assets.test.ts) | 代表 [描画・カメラ・ライティング](rendering.md) スプライトの積層 |
| [sprite_stack_geometry.test.ts](../../tests/sprite_stack_geometry.test.ts) | 代表 [描画・カメラ・ライティング](rendering.md) スプライトの積層 |
| [sprite_stack_renderer.test.ts](../../tests/sprite_stack_renderer.test.ts) | 候補 [試合進行・得点・プレイヤー](rules.md) 乱数の再現性 ／ 候補 [描画・カメラ・ライティング](rendering.md) スプライトの積層 |
| [sprite_stack_renderer_items.test.ts](../../tests/sprite_stack_renderer_items.test.ts) | 候補 [描画・カメラ・ライティング](rendering.md) スプライトの積層 |
| [sprite_stack_shape_and_lights.test.ts](../../tests/sprite_stack_shape_and_lights.test.ts) | 未分類 |
| [station_building_collision.test.ts](../../tests/station_building_collision.test.ts) | 候補 [マップ生成・配信・ストリーミング](map-generation.md) ゲーム用地図への変換 ／ 候補 [建物・街並み・環境](buildings.md) 区画・建物の配置 |
| [station_mesh.test.ts](../../tests/station_mesh.test.ts) | 代表 [鉄道・駅](rail.md) ホーム・駅舎 |
| [station_pieces.test.ts](../../tests/station_pieces.test.ts) | 未分類 |
| [station_precinct_plan.test.ts](../../tests/station_precinct_plan.test.ts) | 候補 [マップ生成・配信・ストリーミング](map-generation.md) マップのデータ定義 ／ 候補 [道路・地形・河川](road.md) 地形と路面の高さ ／ 候補 [鉄道・駅](rail.md) 駅の範囲 ／ 候補 [鉄道・駅](rail.md) ホーム・駅舎 |
| [station_rail_directions.test.ts](../../tests/station_rail_directions.test.ts) | 候補 [マップ生成・配信・ストリーミング](map-generation.md) マップのデータ定義 |
| [station_sites.test.ts](../../tests/station_sites.test.ts) | 候補 [マップ生成・配信・ストリーミング](map-generation.md) マップのデータ定義 ／ 代表 [鉄道・駅](rail.md) 駅の範囲 |
| [station_structure_layout.test.ts](../../tests/station_structure_layout.test.ts) | 代表 [鉄道・駅](rail.md) ホーム・駅舎 |
| [station_supports.test.ts](../../tests/station_supports.test.ts) | 候補 [マップ生成・配信・ストリーミング](map-generation.md) マップのデータ定義 ／ 候補 [道路・地形・河川](road.md) 地形と路面の高さ ／ 代表 [鉄道・駅](rail.md) ホーム・駅舎 |
| [steep_road_grounding.test.ts](../../tests/steep_road_grounding.test.ts) | 候補 [マップ生成・配信・ストリーミング](map-generation.md) マップのデータ定義 |
| [storage.test.ts](../../tests/storage.test.ts) | 代表 [試合進行・得点・プレイヤー](rules.md) ロビーの設定項目 |
| [stored_settings_loading.test.ts](../../tests/stored_settings_loading.test.ts) | 未分類 |
| [street_dressing.test.ts](../../tests/street_dressing.test.ts) | 候補 [マップ生成・配信・ストリーミング](map-generation.md) 初回描画・追加読み込み ／ 候補 [建物・街並み・環境](buildings.md) 区画・建物の配置 ／ 代表 [建物・街並み・環境](buildings.md) 草・樹木・のぼりの風揺れ ／ 候補 [建物・街並み・環境](buildings.md) 街路・樹木 |
| [street_dressing_mesh_geometry.test.ts](../../tests/street_dressing_mesh_geometry.test.ts) | 未分類 |
| [street_dressing_rules.test.ts](../../tests/street_dressing_rules.test.ts) | 代表 [建物・街並み・環境](buildings.md) 街路・樹木 |
| [street_front.test.ts](../../tests/street_front.test.ts) | 候補 [建物・街並み・環境](buildings.md) 区画・建物の配置 ／ 候補 [建物・街並み・環境](buildings.md) 街路・樹木 |
| [street_furniture_shapes.test.ts](../../tests/street_furniture_shapes.test.ts) | 候補 [建物・街並み・環境](buildings.md) 街路・樹木 |
| [street_light_layout.test.ts](../../tests/street_light_layout.test.ts) | 候補 [マップ生成・配信・ストリーミング](map-generation.md) マップのデータ定義 |
| [street_lights.test.ts](../../tests/street_lights.test.ts) | 候補 [マップ生成・配信・ストリーミング](map-generation.md) 初回描画・追加読み込み ／ 候補 [マップ生成・配信・ストリーミング](map-generation.md) マップのデータ定義 |
| [street_trees.test.ts](../../tests/street_trees.test.ts) | 候補 [マップ生成・配信・ストリーミング](map-generation.md) 初回描画・追加読み込み ／ 候補 [マップ生成・配信・ストリーミング](map-generation.md) マップのデータ定義 ／ 候補 [建物・街並み・環境](buildings.md) 区画・建物の配置 ／ 代表 [建物・街並み・環境](buildings.md) 街路・樹木 |
| [structure_block_placement.test.ts](../../tests/structure_block_placement.test.ts) | 候補 [道路・地形・河川](road.md) 地形と路面の高さ ／ 候補 [建物・街並み・環境](buildings.md) 区画・建物の配置 |
| [structure_building_footprint.test.ts](../../tests/structure_building_footprint.test.ts) | 候補 [道路・地形・河川](road.md) 地形と路面の高さ |
| [structure_catalog.test.ts](../../tests/structure_catalog.test.ts) | 未分類 |
| [structure_ground_tiles.test.ts](../../tests/structure_ground_tiles.test.ts) | 候補 [マップ生成・配信・ストリーミング](map-generation.md) マップのデータ定義 ／ 候補 [道路・地形・河川](road.md) 地形と路面の高さ |
| [structure_polygon_ops.test.ts](../../tests/structure_polygon_ops.test.ts) | 未分類 |
| [structure_projecting_signs.test.ts](../../tests/structure_projecting_signs.test.ts) | 未分類 |
| [structure_road_clearance.test.ts](../../tests/structure_road_clearance.test.ts) | 候補 [マップ生成・配信・ストリーミング](map-generation.md) マップのデータ定義 ／ 代表 [建物・街並み・環境](buildings.md) 区画・建物の配置 |
| [structure_station_complex.test.ts](../../tests/structure_station_complex.test.ts) | 候補 [マップ生成・配信・ストリーミング](map-generation.md) マップのデータ定義 ／ 候補 [道路・地形・河川](road.md) 地形と路面の高さ |
| [subway_entrance_mesh.test.ts](../../tests/subway_entrance_mesh.test.ts) | 未分類 |
| [subway_entrances.test.ts](../../tests/subway_entrances.test.ts) | 候補 [マップ生成・配信・ストリーミング](map-generation.md) 初回描画・追加読み込み ／ 候補 [建物・街並み・環境](buildings.md) 区画・建物の配置 ／ 候補 [マップエディタ・プレビュー](editor.md) 区画・配置物 |
| [sun_path.test.ts](../../tests/sun_path.test.ts) | 未分類 |
| [sun_shadow.test.ts](../../tests/sun_shadow.test.ts) | 未分類 |
| [sun_shadow_field.test.ts](../../tests/sun_shadow_field.test.ts) | 代表 [描画・カメラ・ライティング](rendering.md) 昼夜・影 |
| [tactile_paving.test.ts](../../tests/tactile_paving.test.ts) | 未分類 |
| [taxi_ad_mission_flow.test.ts](../../tests/taxi_ad_mission_flow.test.ts) | 代表 [車両ミッション](vehicle-mission.md) 対象車種・開始と中断 |
| [terrain_assets.test.ts](../../tests/terrain_assets.test.ts) | 未分類 |
| [terrain_mesh_shapes.test.ts](../../tests/terrain_mesh_shapes.test.ts) | 候補 [道路・地形・河川](road.md) 地形と路面の高さ |
| [terrain_surface_heights.test.ts](../../tests/terrain_surface_heights.test.ts) | 候補 [道路・地形・河川](road.md) 地形と路面の高さ |
| [tire_marks.test.ts](../../tests/tire_marks.test.ts) | 候補 [試合進行・得点・プレイヤー](rules.md) 乱数の再現性 ／ 候補 [通信・状態同期](multiplayer.md) 頻繁に変わる位置・速度 ／ 候補 [描画・カメラ・ライティング](rendering.md) スプライトの積層 ／ 代表 [戦闘VFX・車体損傷](combat-vfx.md) 車体損傷・タイヤ痕 |
| [tire_marks_white_line.test.ts](../../tests/tire_marks_white_line.test.ts) | 未分類 |
| [tire_smoke_pool.test.ts](../../tests/tire_smoke_pool.test.ts) | 代表 [戦闘VFX・車体損傷](combat-vfx.md) ドリフト・急制動のタイヤ白煙 |
| [topology_zone_intersection.test.ts](../../tests/topology_zone_intersection.test.ts) | 未分類 |
| [touch_buttons_and_ios_audio.test.ts](../../tests/touch_buttons_and_ios_audio.test.ts) | 候補 [操作・HUD](input-hud.md) 入力の割り当て ／ 候補 [操作・HUD](input-hud.md) タッチ配置・操作方式 ／ 代表 [音声・効果音](audio.md) 素材と再生経路 |
| [touch_control_modes.test.ts](../../tests/touch_control_modes.test.ts) | 候補 [試合進行・得点・プレイヤー](rules.md) ゲーム本体の組み立て・試合の状態 ／ 代表 [操作・HUD](input-hud.md) タッチ操作方式の復元とボタン表示 ／ 候補 [操作・HUD](input-hud.md) 入力の割り当て ／ 候補 [操作・HUD](input-hud.md) タッチ配置・操作方式 ／ 候補 [操作・HUD](input-hud.md) 武器欄のタップ・スワイプ ／ 候補 [操作・HUD](input-hud.md) 得点・頭上表示・地図 |
| [touch_control_plan_f.test.ts](../../tests/touch_control_plan_f.test.ts) | 候補 [試合進行・得点・プレイヤー](rules.md) ゲーム本体の組み立て・試合の状態 ／ 代表 [操作・HUD](input-hud.md) タッチ操作方式の復元とボタン表示 ／ 候補 [操作・HUD](input-hud.md) 入力の割り当て ／ 代表 [操作・HUD](input-hud.md) タッチ配置・操作方式 |
| [touch_overlay.test.ts](../../tests/touch_overlay.test.ts) | 代表 [操作・HUD](input-hud.md) タッチ操作方式の復元とボタン表示 ／ 候補 [操作・HUD](input-hud.md) タッチ配置・操作方式 |
| [touch_overlay_vehicle_buttons.test.ts](../../tests/touch_overlay_vehicle_buttons.test.ts) | 候補 [操作・HUD](input-hud.md) タッチ配置・操作方式 |
| [traffic_avoidance.test.ts](../../tests/traffic_avoidance.test.ts) | 代表 [NPC交通・歩行者](npc-traffic.md) 車両前方の歩行者・連結車両の除外 ／ 代表 [NPC交通・歩行者](npc-traffic.md) 交差点・回避 |
| [traffic_driving_emergency.test.ts](../../tests/traffic_driving_emergency.test.ts) | 代表 [NPC交通・歩行者](npc-traffic.md) 緊急車両の現場到着・撤収 ／ 代表 [NPC交通・歩行者](npc-traffic.md) 救急車・消防車 |
| [traffic_driving_guards.test.ts](../../tests/traffic_driving_guards.test.ts) | 未分類 |
| [traffic_driving_navigation.test.ts](../../tests/traffic_driving_navigation.test.ts) | 未分類 |
| [traffic_driving_transit.test.ts](../../tests/traffic_driving_transit.test.ts) | 代表 [NPC交通・歩行者](npc-traffic.md) 一般バス・タクシーの停車と乗降 |
| [traffic_obstacles.test.ts](../../tests/traffic_obstacles.test.ts) | 代表 [NPC交通・歩行者](npc-traffic.md) 車両前方の歩行者・連結車両の除外 |
| [traffic_signal_shapes.test.ts](../../tests/traffic_signal_shapes.test.ts) | 未分類 |
| [traffic_spawner_population.test.ts](../../tests/traffic_spawner_population.test.ts) | 代表 [NPC交通・歩行者](npc-traffic.md) 出現数・車種 |
| [traffic_spawner_vehicles.test.ts](../../tests/traffic_spawner_vehicles.test.ts) | 代表 [NPC交通・歩行者](npc-traffic.md) 出現数・車種 |
| [trailer_articulation.test.ts](../../tests/trailer_articulation.test.ts) | 代表 [車両・乗降・物理](vehicle.md) 牽引・切り離し |
| [trailer_articulation_geometry.test.ts](../../tests/trailer_articulation_geometry.test.ts) | 候補 [車両・乗降・物理](vehicle.md) 牽引・切り離し |
| [trailer_avoidance_and_spawn_clearance.test.ts](../../tests/trailer_avoidance_and_spawn_clearance.test.ts) | 代表 [車両・乗降・物理](vehicle.md) 牽引・切り離し |
| [train_chime_synth.test.ts](../../tests/train_chime_synth.test.ts) | 代表 [音声・効果音](audio.md) 列車・駅 ／ 代表 [鉄道・駅](rail.md) 停車・再発車 |
| [train_rail_controller.test.ts](../../tests/train_rail_controller.test.ts) | 代表 [鉄道・駅](rail.md) 停車・再発車 |
| [train_run_audio.test.ts](../../tests/train_run_audio.test.ts) | 代表 [音声・効果音](audio.md) 列車・駅 ／ 代表 [音声・効果音](audio.md) 列車の走行音の計算 ／ 候補 [マップ生成・配信・ストリーミング](map-generation.md) マップのデータ定義 ／ 候補 [鉄道・駅](rail.md) 線路と運行経路 |
| [train_run_model_values.test.ts](../../tests/train_run_model_values.test.ts) | 代表 [音声・効果音](audio.md) 列車の走行音の計算 |
| [train_run_synth_rules.test.ts](../../tests/train_run_synth_rules.test.ts) | 候補 [音声・効果音](audio.md) 列車の走行音の計算 |
| [train_stations.test.ts](../../tests/train_stations.test.ts) | 候補 [マップ生成・配信・ストリーミング](map-generation.md) ゲーム用地図への変換 ／ 代表 [鉄道・駅](rail.md) 停車・再発車 |
| [train_tracks_and_chime.test.ts](../../tests/train_tracks_and_chime.test.ts) | 代表 [鉄道・駅](rail.md) 線路と運行経路 |
| [triangle_block_raycast.test.ts](../../tests/triangle_block_raycast.test.ts) | 未分類 |
| [tunnel_edge_roads.test.ts](../../tests/tunnel_edge_roads.test.ts) | 未分類 |
| [tutorialHud.test.ts](../../tests/tutorialHud.test.ts) | 候補 [チュートリアル・グリフ](tutorial.md) 目標・ステップ追加 ／ 代表 [チュートリアル・グリフ](tutorial.md) 説明と成功演出 |
| [tutorialInput.test.ts](../../tests/tutorialInput.test.ts) | 候補 [操作・HUD](input-hud.md) 入力の割り当て ／ 代表 [チュートリアル・グリフ](tutorial.md) 操作制限と機器検出 |
| [tutorialSchema.test.ts](../../tests/tutorialSchema.test.ts) | 代表 [チュートリアル・グリフ](tutorial.md) 目標・ステップ追加 |
| [tutorialSystem.test.ts](../../tests/tutorialSystem.test.ts) | 候補 [試合進行・得点・プレイヤー](rules.md) 乱数の再現性 ／ 候補 [試合進行・得点・プレイヤー](rules.md) 人物の状態・所持武器 ／ 代表 [チュートリアル・グリフ](tutorial.md) 目標・ステップ追加 ／ 代表 [チュートリアル・グリフ](tutorial.md) 開始・再挑戦・次ステージ |
| [ui_debug_panels.test.ts](../../tests/ui_debug_panels.test.ts) | 未分類 |
| [ui_fullscreen_switch.test.ts](../../tests/ui_fullscreen_switch.test.ts) | 未分類 |
| [ui_host_lobby.test.ts](../../tests/ui_host_lobby.test.ts) | 代表 [試合進行・得点・プレイヤー](rules.md) ソロ・ホスト共通の設定欄 ／ 代表 [試合進行・得点・プレイヤー](rules.md) ロビーの設定項目 ／ 代表 [通信・状態同期](multiplayer.md) 部屋の開設・参加・切断 ／ 代表 [通信・状態同期](multiplayer.md) タイトル・ロビーとゲスト参加 |
| [ui_lobby_members_and_chat.test.ts](../../tests/ui_lobby_members_and_chat.test.ts) | 未分類 |
| [ui_lobby_scroll.test.ts](../../tests/ui_lobby_scroll.test.ts) | 未分類 |
| [ui_orientation.test.ts](../../tests/ui_orientation.test.ts) | 未分類 |
| [ui_overlay_reuse.test.ts](../../tests/ui_overlay_reuse.test.ts) | 候補 [操作・HUD](input-hud.md) 得点・頭上表示・地図 |
| [ui_pointer_and_world_hud.test.ts](../../tests/ui_pointer_and_world_hud.test.ts) | 候補 [操作・HUD](input-hud.md) 得点・頭上表示・地図 |
| [ui_popup_and_hotbar_contract.test.ts](../../tests/ui_popup_and_hotbar_contract.test.ts) | 代表 [操作・HUD](input-hud.md) 武器欄のタップ・スワイプ |
| [ui_portrait_rotation.test.ts](../../tests/ui_portrait_rotation.test.ts) | 候補 [試合進行・得点・プレイヤー](rules.md) ゲーム本体の組み立て・試合の状態 ／ 候補 [操作・HUD](input-hud.md) 入力の割り当て ／ 代表 [操作・HUD](input-hud.md) タッチ配置・操作方式 |
| [ui_radar_indicator.test.ts](../../tests/ui_radar_indicator.test.ts) | 未分類 |
| [ui_result_table.test.ts](../../tests/ui_result_table.test.ts) | 未分類 |
| [ui_score_and_notices.test.ts](../../tests/ui_score_and_notices.test.ts) | 候補 [操作・HUD](input-hud.md) 武器欄のタップ・スワイプ |
| [ui_score_hud.test.ts](../../tests/ui_score_hud.test.ts) | 候補 [試合進行・得点・プレイヤー](rules.md) 撃破・自滅の得点 ／ 候補 [操作・HUD](input-hud.md) 武器欄のタップ・スワイプ ／ 代表 [操作・HUD](input-hud.md) 得点・頭上表示・地図 |
| [ui_world_hud.test.ts](../../tests/ui_world_hud.test.ts) | 候補 [試合進行・得点・プレイヤー](rules.md) 乱数の再現性 ／ 候補 [操作・HUD](input-hud.md) 得点・頭上表示・地図 |
| [ui_world_hud_renderer.test.ts](../../tests/ui_world_hud_renderer.test.ts) | 代表 [操作・HUD](input-hud.md) 得点・頭上表示・地図 |
| [v3/building_collision_exact.test.ts](../../tests/v3/building_collision_exact.test.ts) | 候補 [試合進行・得点・プレイヤー](rules.md) 乱数の再現性 ／ 候補 [マップ生成・配信・ストリーミング](map-generation.md) ゲーム用地図への変換 ／ 候補 [建物・街並み・環境](buildings.md) 区画・建物の配置 ／ 代表 [建物・街並み・環境](buildings.md) 建物の種類・外形 |
| [v3/building_collision_tiles.test.ts](../../tests/v3/building_collision_tiles.test.ts) | 候補 [マップ生成・配信・ストリーミング](map-generation.md) ゲーム用地図への変換 ／ 候補 [建物・街並み・環境](buildings.md) 区画・建物の配置 |
| [v3/building_side_signs.test.ts](../../tests/v3/building_side_signs.test.ts) | 候補 [建物・街並み・環境](buildings.md) 区画・建物の配置 |
| [v3/cli_tools.test.ts](../../tests/v3/cli_tools.test.ts) | 候補 [道路・地形・河川](road.md) 線形・交差点 |
| [v3/domain_architecture.test.ts](../../tests/v3/domain_architecture.test.ts) | 候補 [マップ生成・配信・ストリーミング](map-generation.md) マップのデータ定義 ／ 候補 [建物・街並み・環境](buildings.md) 区画・建物の配置 |
| [v3/dual_grid_water.test.ts](../../tests/v3/dual_grid_water.test.ts) | 候補 [道路・地形・河川](road.md) 水面の描画 ／ 候補 [建物・街並み・環境](buildings.md) 区画・建物の配置 |
| [v3/editor_draft_storage.test.ts](../../tests/v3/editor_draft_storage.test.ts) | 代表 [マップエディタ・プレビュー](editor.md) 保存・読み込み |
| [v3/editor_elevation_object_layers.test.ts](../../tests/v3/editor_elevation_object_layers.test.ts) | 代表 [マップエディタ・プレビュー](editor.md) ドラッグ中の接続・選択の確定 ／ 代表 [マップエディタ・プレビュー](editor.md) クリック位置の選択判定 ／ 候補 [マップエディタ・プレビュー](editor.md) 区画・配置物 |
| [v3/editor_graph_connectors.test.ts](../../tests/v3/editor_graph_connectors.test.ts) | 候補 [マップ生成・配信・ストリーミング](map-generation.md) マップのデータ定義 ／ 代表 [マップエディタ・プレビュー](editor.md) ドラッグ中の接続・選択の確定 ／ 代表 [マップエディタ・プレビュー](editor.md) グラフ編集 |
| [v3/editor_graph_layer.test.ts](../../tests/v3/editor_graph_layer.test.ts) | 代表 [マップエディタ・プレビュー](editor.md) ドラッグ中の接続・選択の確定 ／ 代表 [マップエディタ・プレビュー](editor.md) クリック位置の選択判定 ／ 代表 [マップエディタ・プレビュー](editor.md) 操作履歴 |
| [v3/editor_layer_controller_settings.test.ts](../../tests/v3/editor_layer_controller_settings.test.ts) | 代表 [マップエディタ・プレビュー](editor.md) 操作履歴 |
| [v3/editor_layers_and_tools.test.ts](../../tests/v3/editor_layers_and_tools.test.ts) | 候補 [建物・街並み・環境](buildings.md) 区画・建物の配置 ／ 候補 [マップエディタ・プレビュー](editor.md) 区画・配置物 ／ 代表 [マップエディタ・プレビュー](editor.md) タイル・チャンクの塗りと選択 |
| [v3/editor_preview_scene.test.ts](../../tests/v3/editor_preview_scene.test.ts) | 候補 [マップ生成・配信・ストリーミング](map-generation.md) 描画用データの組み立て ／ 候補 [マップエディタ・プレビュー](editor.md) 3Dと実ゲームの比較 |
| [v3/editor_selection_hit.test.ts](../../tests/v3/editor_selection_hit.test.ts) | 代表 [マップエディタ・プレビュー](editor.md) クリック位置の選択判定 |
| [v3/editor_tile_chunk_layers.test.ts](../../tests/v3/editor_tile_chunk_layers.test.ts) | 代表 [マップエディタ・プレビュー](editor.md) タイル・チャンクの塗りと選択 |
| [v3/elevated_network_restore.test.ts](../../tests/v3/elevated_network_restore.test.ts) | 候補 [マップ生成・配信・ストリーミング](map-generation.md) マップのデータ定義 ／ 候補 [鉄道・駅](rail.md) 線路と運行経路 |
| [v3/external_assets_and_v3_runtime.test.ts](../../tests/v3/external_assets_and_v3_runtime.test.ts) | 候補 [試合進行・得点・プレイヤー](rules.md) 乱数の再現性 ／ 候補 [マップ生成・配信・ストリーミング](map-generation.md) ゲーム用地図への変換 |
| [v3/game_runtime_v3.test.ts](../../tests/v3/game_runtime_v3.test.ts) | 候補 [マップ生成・配信・ストリーミング](map-generation.md) ゲーム用地図への変換 ／ 候補 [マップ生成・配信・ストリーミング](map-generation.md) マップのデータ定義 ／ 候補 [マップ生成・配信・ストリーミング](map-generation.md) 描画用データの組み立て |
| [v3/grass_shell_budget.test.ts](../../tests/v3/grass_shell_budget.test.ts) | 代表 [建物・街並み・環境](buildings.md) 草の描画・間引き ／ 代表 [建物・街並み・環境](buildings.md) 草・樹木・のぼりの風揺れ |
| [v3/junction_ramp_and_viaduct.test.ts](../../tests/v3/junction_ramp_and_viaduct.test.ts) | 候補 [道路・地形・河川](road.md) 線形・交差点 ／ 候補 [道路・地形・河川](road.md) 地形と路面の高さ ／ 候補 [建物・街並み・環境](buildings.md) 区画・建物の配置 ／ 候補 [建物・街並み・環境](buildings.md) 外壁・屋根・看板 |
| [v3/junction_variants_and_stations.test.ts](../../tests/v3/junction_variants_and_stations.test.ts) | 候補 [試合進行・得点・プレイヤー](rules.md) 乱数の再現性 ／ 候補 [マップ生成・配信・ストリーミング](map-generation.md) ゲーム用地図への変換 ／ 候補 [マップ生成・配信・ストリーミング](map-generation.md) マップのデータ定義 ／ 候補 [道路・地形・河川](road.md) 地形と路面の高さ ／ 候補 [建物・街並み・環境](buildings.md) 区画・建物の配置 |
| [v3/map_editor.test.ts](../../tests/v3/map_editor.test.ts) | 代表 [マップエディタ・プレビュー](editor.md) 操作履歴 |
| [v3/one_way_lane_markings.test.ts](../../tests/v3/one_way_lane_markings.test.ts) | 未分類 |
| [v3/police_normal_patrol.test.ts](../../tests/v3/police_normal_patrol.test.ts) | 未分類 |
| [v3/procedural_mesh_attributes.test.ts](../../tests/v3/procedural_mesh_attributes.test.ts) | 代表 [マップ生成・配信・ストリーミング](map-generation.md) 公園・広場・水面と道路脇の斜面 ／ 代表 [建物・街並み・環境](buildings.md) 建物・地面の頂点属性と三角形の分割 ／ 候補 [建物・街並み・環境](buildings.md) 外壁・屋根・看板 ／ 候補 [建物・街並み・環境](buildings.md) 草の描画・間引き |
| [v3/procedural_mesh_builder.test.ts](../../tests/v3/procedural_mesh_builder.test.ts) | 候補 [建物・街並み・環境](buildings.md) 区画・建物の配置 ／ 代表 [建物・街並み・環境](buildings.md) 外壁・屋根・看板 ／ 候補 [建物・街並み・環境](buildings.md) 草の描画・間引き |
| [v3/procedural_mesh_snapshot.test.ts](../../tests/v3/procedural_mesh_snapshot.test.ts) | 代表 [マップ生成・配信・ストリーミング](map-generation.md) 公園・広場・水面と道路脇の斜面 ／ 代表 [建物・街並み・環境](buildings.md) 建物・地面の頂点属性と三角形の分割 ／ 候補 [建物・街並み・環境](buildings.md) 外壁・屋根・看板 ／ 候補 [建物・街並み・環境](buildings.md) 草の描画・間引き |
| [v3/procedural_structures.test.ts](../../tests/v3/procedural_structures.test.ts) | 候補 [建物・街並み・環境](buildings.md) 区画・建物の配置 |
| [v3/rail_ramp_viaduct_structure.test.ts](../../tests/v3/rail_ramp_viaduct_structure.test.ts) | 候補 [マップ生成・配信・ストリーミング](map-generation.md) 初回描画・追加読み込み ／ 候補 [マップ生成・配信・ストリーミング](map-generation.md) 描画用データの組み立て ／ 候補 [建物・街並み・環境](buildings.md) 区画・建物の配置 |
| [v3/ramp_junction_continuity.test.ts](../../tests/v3/ramp_junction_continuity.test.ts) | 未分類 |
| [v3/retaining_wall_and_outlines.test.ts](../../tests/v3/retaining_wall_and_outlines.test.ts) | 候補 [マップ生成・配信・ストリーミング](map-generation.md) マップのデータ定義 ／ 候補 [道路・地形・河川](road.md) 地形と路面の高さ ／ 候補 [建物・街並み・環境](buildings.md) 区画・建物の配置 |
| [v3/road_centerline_and_manual_objects.test.ts](../../tests/v3/road_centerline_and_manual_objects.test.ts) | 候補 [マップ生成・配信・ストリーミング](map-generation.md) ゲーム用地図への変換 ／ 候補 [マップ生成・配信・ストリーミング](map-generation.md) マップのデータ定義 ／ 候補 [道路・地形・河川](road.md) 線形・交差点 |
| [v3/road_geometry_junction.test.ts](../../tests/v3/road_geometry_junction.test.ts) | 候補 [マップ生成・配信・ストリーミング](map-generation.md) マップのデータ定義 ／ 代表 [道路・地形・河川](road.md) 線形・交差点 |
| [v3/road_graph_normalize.test.ts](../../tests/v3/road_graph_normalize.test.ts) | 候補 [マップ生成・配信・ストリーミング](map-generation.md) マップのデータ定義 ／ 候補 [道路・地形・河川](road.md) 線形・交差点 ／ 代表 [マップエディタ・プレビュー](editor.md) グラフ編集 |
| [v3/road_terrain_draping.test.ts](../../tests/v3/road_terrain_draping.test.ts) | 候補 [マップ生成・配信・ストリーミング](map-generation.md) マップのデータ定義 ／ 代表 [道路・地形・河川](road.md) 地形と路面の高さ |
| [v3/road_zone_and_run_edge_cases.test.ts](../../tests/v3/road_zone_and_run_edge_cases.test.ts) | 候補 [マップ生成・配信・ストリーミング](map-generation.md) マップのデータ定義 ／ 候補 [建物・街並み・環境](buildings.md) 区画・建物の配置 |
| [v3/runtime_bridge_contract.test.ts](../../tests/v3/runtime_bridge_contract.test.ts) | 代表 [マップ生成・配信・ストリーミング](map-generation.md) ゲーム用地図への変換 ／ 候補 [マップ生成・配信・ストリーミング](map-generation.md) マップのデータ定義 ／ 候補 [マップ生成・配信・ストリーミング](map-generation.md) 描画用データの組み立て |
| [v3/runtime_bridge_spawn_points.test.ts](../../tests/v3/runtime_bridge_spawn_points.test.ts) | 代表 [マップ生成・配信・ストリーミング](map-generation.md) 出現地点・地域設定 |
| [v3/runtime_bridge_tile_raster.test.ts](../../tests/v3/runtime_bridge_tile_raster.test.ts) | 代表 [マップ生成・配信・ストリーミング](map-generation.md) ゲーム用地図への変換 ／ 候補 [マップ生成・配信・ストリーミング](map-generation.md) マップのデータ定義 |
| [v3/runtime_bridge_topology.test.ts](../../tests/v3/runtime_bridge_topology.test.ts) | 候補 [マップ生成・配信・ストリーミング](map-generation.md) ゲーム用地図への変換 ／ 候補 [マップ生成・配信・ストリーミング](map-generation.md) マップのデータ定義 ／ 代表 [マップ生成・配信・ストリーミング](map-generation.md) 描画用データの組み立て ／ 候補 [道路・地形・河川](road.md) 線形・交差点 ／ 候補 [道路・地形・河川](road.md) 高架・首都高 ／ 候補 [鉄道・駅](rail.md) 線路と運行経路 |
| [v3/station_building_structure.test.ts](../../tests/v3/station_building_structure.test.ts) | 候補 [建物・街並み・環境](buildings.md) 区画・建物の配置 |
| [v3/terrain_surface.test.ts](../../tests/v3/terrain_surface.test.ts) | 未分類 |
| [v3/terrain_surface_consumers.test.ts](../../tests/v3/terrain_surface_consumers.test.ts) | 候補 [マップ生成・配信・ストリーミング](map-generation.md) ゲーム用地図への変換 ／ 候補 [マップ生成・配信・ストリーミング](map-generation.md) 初回描画・追加読み込み ／ 候補 [マップ生成・配信・ストリーミング](map-generation.md) 描画用データの組み立て |
| [v3/tire_and_engine_sound.test.ts](../../tests/v3/tire_and_engine_sound.test.ts) | 候補 [音声・効果音](audio.md) 自車のエンジン音・変速・発進 |
| [v3/unified_preview_and_domain.test.ts](../../tests/v3/unified_preview_and_domain.test.ts) | 候補 [マップ生成・配信・ストリーミング](map-generation.md) ゲーム用地図への変換 ／ 候補 [マップ生成・配信・ストリーミング](map-generation.md) 描画用データの組み立て ／ 代表 [マップエディタ・プレビュー](editor.md) 3Dと実ゲームの比較 |
| [v3/vehicle_drift_slip.test.ts](../../tests/v3/vehicle_drift_slip.test.ts) | 候補 [試合進行・得点・プレイヤー](rules.md) 乱数の再現性 |
| [v3/water_surface_builder_contract.test.ts](../../tests/v3/water_surface_builder_contract.test.ts) | 代表 [道路・地形・河川](road.md) 水面の描画 |
| [v3_preview_runner.test.ts](../../tests/v3_preview_runner.test.ts) | 代表 [マップエディタ・プレビュー](editor.md) 3Dと実ゲームの比較 |
| [v3_scene_builder_assets.test.ts](../../tests/v3_scene_builder_assets.test.ts) | 候補 [マップ生成・配信・ストリーミング](map-generation.md) 初回描画・追加読み込み |
| [v3_scene_builder_helpers.test.ts](../../tests/v3_scene_builder_helpers.test.ts) | 候補 [マップ生成・配信・ストリーミング](map-generation.md) 解放・再利用 ／ 候補 [マップ生成・配信・ストリーミング](map-generation.md) 描画用データの組み立て ／ 代表 [マップ生成・配信・ストリーミング](map-generation.md) チャンクごとのメッシュ分割・道路の層 ／ 候補 [建物・街並み・環境](buildings.md) 街路・樹木 |
| [v3_scene_builder_populate.test.ts](../../tests/v3_scene_builder_populate.test.ts) | 候補 [マップ生成・配信・ストリーミング](map-generation.md) 初回描画・追加読み込み ／ 候補 [マップ生成・配信・ストリーミング](map-generation.md) 描画用データの組み立て ／ 候補 [マップ生成・配信・ストリーミング](map-generation.md) チャンクごとのメッシュ分割・道路の層 ／ 候補 [建物・街並み・環境](buildings.md) 外壁・屋根・看板 ／ 候補 [建物・街並み・環境](buildings.md) 街路・樹木 ／ 代表 [建物・街並み・環境](buildings.md) チャンク表示 |
| [v3_scene_builder_work_limits.test.ts](../../tests/v3_scene_builder_work_limits.test.ts) | 候補 [マップ生成・配信・ストリーミング](map-generation.md) 初回描画・追加読み込み |
| [v4/editor_opfs.test.ts](../../tests/v4/editor_opfs.test.ts) | 代表 [マップエディタ・プレビュー](editor.md) 保存・読み込み |
| [v4/map_transfer_integration.test.ts](../../tests/v4/map_transfer_integration.test.ts) | 代表 [通信・状態同期](multiplayer.md) 未所持マップの要求・受信 ／ 代表 [通信・状態同期](multiplayer.md) ホストのマップ配布・待機通知 ／ 候補 [マップ生成・配信・ストリーミング](map-generation.md) 読み込み・キャッシュ |
| [v4/map_transfer_protocol.test.ts](../../tests/v4/map_transfer_protocol.test.ts) | 代表 [通信・状態同期](multiplayer.md) 未所持マップの要求・受信 |
| [v4/match_map_transfer.test.ts](../../tests/v4/match_map_transfer.test.ts) | 代表 [通信・状態同期](multiplayer.md) 未所持マップの要求・受信 |
| [v4/opfs_map_storage_rules.test.ts](../../tests/v4/opfs_map_storage_rules.test.ts) | 代表 [マップ生成・配信・ストリーミング](map-generation.md) 読み込み・キャッシュ |
| [v4/opfs_storage_and_streaming.test.ts](../../tests/v4/opfs_storage_and_streaming.test.ts) | 未分類 |
| [v4/tar_format.test.ts](../../tests/v4/tar_format.test.ts) | 未分類 |
| [v4/v4_archive_and_tar.test.ts](../../tests/v4/v4_archive_and_tar.test.ts) | 未分類 |
| [v4/v4_archive_format.test.ts](../../tests/v4/v4_archive_format.test.ts) | 代表 [マップ生成・配信・ストリーミング](map-generation.md) 原本・配布形式 |
| [v4/v4_chunk_split_and_assembly.test.ts](../../tests/v4/v4_chunk_split_and_assembly.test.ts) | 未分類 |
| [v4/v4_chunk_stream_order.test.ts](../../tests/v4/v4_chunk_stream_order.test.ts) | 代表 [マップ生成・配信・ストリーミング](map-generation.md) 解放・再利用 |
| [v4/v4_chunk_stream_parity.test.ts](../../tests/v4/v4_chunk_stream_parity.test.ts) | 代表 [マップ生成・配信・ストリーミング](map-generation.md) 初回描画・追加読み込み ／ 代表 [建物・街並み・環境](buildings.md) チャンク表示 |
| [v4/v4_chunk_streamer.test.ts](../../tests/v4/v4_chunk_streamer.test.ts) | 未分類 |
| [v4/v4_chunk_streamer_dressing.test.ts](../../tests/v4/v4_chunk_streamer_dressing.test.ts) | 代表 [マップ生成・配信・ストリーミング](map-generation.md) 初回描画・追加読み込み ／ 候補 [建物・街並み・環境](buildings.md) 区画・建物の配置 ／ 候補 [建物・街並み・環境](buildings.md) 街路・樹木 |
| [v4/v4_chunk_streamer_slope.test.ts](../../tests/v4/v4_chunk_streamer_slope.test.ts) | 代表 [マップ生成・配信・ストリーミング](map-generation.md) 初回描画・追加読み込み |
| [v4/v4_map_loader_flow.test.ts](../../tests/v4/v4_map_loader_flow.test.ts) | 代表 [マップ生成・配信・ストリーミング](map-generation.md) 読み込み・キャッシュ |
| [vector_length.test.ts](../../tests/vector_length.test.ts) | 未分類 |
| [vehicle_actor_reset.test.ts](../../tests/vehicle_actor_reset.test.ts) | 代表 [車両・乗降・物理](vehicle.md) 車種・パラメータ追加 |
| [vehicle_actor_rules.test.ts](../../tests/vehicle_actor_rules.test.ts) | 未分類 |
| [vehicle_actor_timers.test.ts](../../tests/vehicle_actor_timers.test.ts) | 未分類 |
| [vehicle_bgm_and_shock_strength.test.ts](../../tests/vehicle_bgm_and_shock_strength.test.ts) | 未分類 |
| [vehicle_boarding.test.ts](../../tests/vehicle_boarding.test.ts) | 候補 [試合進行・得点・プレイヤー](rules.md) 人物の状態・所持武器 ／ 候補 [車両・乗降・物理](vehicle.md) 乗降・座席 |
| [vehicle_boarding_motion.test.ts](../../tests/vehicle_boarding_motion.test.ts) | 代表 [車両・乗降・物理](vehicle.md) 乗降の姿勢・ドアの動き |
| [vehicle_boarding_motion_values.test.ts](../../tests/vehicle_boarding_motion_values.test.ts) | 代表 [車両・乗降・物理](vehicle.md) 乗降の姿勢・ドアの動き |
| [vehicle_boarding_route.test.ts](../../tests/vehicle_boarding_route.test.ts) | 候補 [試合進行・得点・プレイヤー](rules.md) 人物の状態・所持武器 ／ 候補 [車両・乗降・物理](vehicle.md) 乗降・座席 ／ 候補 [車両・乗降・物理](vehicle.md) 牽引・切り離し ／ 代表 [車両・乗降・物理](vehicle.md) 車体の矩形と接触の幾何 |
| [vehicle_boarding_route_rules.test.ts](../../tests/vehicle_boarding_route_rules.test.ts) | 候補 [試合進行・得点・プレイヤー](rules.md) 人物の状態・所持武器 |
| [vehicle_boarding_rules.test.ts](../../tests/vehicle_boarding_rules.test.ts) | 候補 [試合進行・得点・プレイヤー](rules.md) 人物の状態・所持武器 ／ 候補 [車両・乗降・物理](vehicle.md) 乗降・座席 |
| [vehicle_boarding_scenarios.test.ts](../../tests/vehicle_boarding_scenarios.test.ts) | 候補 [試合進行・得点・プレイヤー](rules.md) 乱数の再現性 ／ 代表 [車両・乗降・物理](vehicle.md) 乗降・座席 ／ 候補 [通信・状態同期](multiplayer.md) 頻繁に変わる位置・速度 |
| [vehicle_building_collision.test.ts](../../tests/vehicle_building_collision.test.ts) | 代表 [車両・乗降・物理](vehicle.md) 衝突・破壊 ／ 候補 [車両・乗降・物理](vehicle.md) 車体の矩形と接触の幾何 |
| [vehicle_collision_and_jump.test.ts](../../tests/vehicle_collision_and_jump.test.ts) | 候補 [試合進行・得点・プレイヤー](rules.md) 乱数の再現性 ／ 候補 [車両・乗降・物理](vehicle.md) 車体の矩形と接触の幾何 |
| [vehicle_damage_rules.test.ts](../../tests/vehicle_damage_rules.test.ts) | 候補 [試合進行・得点・プレイヤー](rules.md) 乱数の再現性 ／ 候補 [戦闘VFX・車体損傷](combat-vfx.md) 車体損傷・タイヤ痕 |
| [vehicle_damage_vfx_render.test.ts](../../tests/vehicle_damage_vfx_render.test.ts) | 候補 [描画・カメラ・ライティング](rendering.md) スプライトの積層 ／ 候補 [戦闘VFX・車体損傷](combat-vfx.md) 粒子の割り当て・寿命 ／ 候補 [戦闘VFX・車体損傷](combat-vfx.md) 粒子・路面の高さ ／ 候補 [戦闘VFX・車体損傷](combat-vfx.md) 車体損傷・タイヤ痕 |
| [vehicle_dent_vfx.test.ts](../../tests/vehicle_dent_vfx.test.ts) | 候補 [描画・カメラ・ライティング](rendering.md) スプライトの積層 ／ 代表 [戦闘VFX・車体損傷](combat-vfx.md) 車体損傷・タイヤ痕 |
| [vehicle_dent_vfx_precision.test.ts](../../tests/vehicle_dent_vfx_precision.test.ts) | 候補 [戦闘VFX・車体損傷](combat-vfx.md) 車体損傷・タイヤ痕 |
| [vehicle_doors.test.ts](../../tests/vehicle_doors.test.ts) | 候補 [試合進行・得点・プレイヤー](rules.md) 人物の状態・所持武器 ／ 候補 [車両・乗降・物理](vehicle.md) 車種・パラメータ追加 |
| [vehicle_drift_and_engine_sound.test.ts](../../tests/vehicle_drift_and_engine_sound.test.ts) | 候補 [試合進行・得点・プレイヤー](rules.md) 乱数の再現性 ／ 候補 [音声・効果音](audio.md) 自車のエンジン音・変速・発進 |
| [vehicle_drive_controller_drive.test.ts](../../tests/vehicle_drive_controller_drive.test.ts) | 候補 [操作・HUD](input-hud.md) ゲスト入力の項目追加 ／ 代表 [車両・乗降・物理](vehicle.md) 加速・旋回・変速 |
| [vehicle_drive_controller_entry.test.ts](../../tests/vehicle_drive_controller_entry.test.ts) | 代表 [車両・乗降・物理](vehicle.md) 車体の矩形と接触の幾何 |
| [vehicle_drivetrain_and_audio.test.ts](../../tests/vehicle_drivetrain_and_audio.test.ts) | 候補 [音声・効果音](audio.md) 素材と再生経路 ／ 候補 [音声・効果音](audio.md) 自車のエンジン音・変速・発進 |
| [vehicle_drivetrain_steps.test.ts](../../tests/vehicle_drivetrain_steps.test.ts) | 候補 [車両・乗降・物理](vehicle.md) 車種・パラメータ追加 ／ 代表 [車両・乗降・物理](vehicle.md) 加速・旋回・変速 |
| [vehicle_engine_mix.test.ts](../../tests/vehicle_engine_mix.test.ts) | 代表 [音声・効果音](audio.md) 他車のエンジン音・路面 |
| [vehicle_gadgets_and_crusher.test.ts](../../tests/vehicle_gadgets_and_crusher.test.ts) | 未分類 |
| [vehicle_ground_pose.test.ts](../../tests/vehicle_ground_pose.test.ts) | 代表 [車両・乗降・物理](vehicle.md) 滑り・接地 ／ 候補 [描画・カメラ・ライティング](rendering.md) スプライトの積層 |
| [vehicle_headlights.test.ts](../../tests/vehicle_headlights.test.ts) | 代表 [描画・カメラ・ライティング](rendering.md) 車両灯火 |
| [vehicle_lamps_and_ground_pose.test.ts](../../tests/vehicle_lamps_and_ground_pose.test.ts) | 候補 [試合進行・得点・プレイヤー](rules.md) 乱数の再現性 ／ 候補 [描画・カメラ・ライティング](rendering.md) 車両灯火 |
| [vehicle_lean_and_levels.test.ts](../../tests/vehicle_lean_and_levels.test.ts) | 未分類 |
| [vehicle_light_pool_curve.test.ts](../../tests/vehicle_light_pool_curve.test.ts) | 未分類 |
| [vehicle_light_pools.test.ts](../../tests/vehicle_light_pools.test.ts) | 代表 [描画・カメラ・ライティング](rendering.md) 車両灯火 |
| [vehicle_lights.test.ts](../../tests/vehicle_lights.test.ts) | 候補 [描画・カメラ・ライティング](rendering.md) スプライトの積層 ／ 候補 [描画・カメラ・ライティング](rendering.md) 車両灯火 |
| [vehicle_mission.test.ts](../../tests/vehicle_mission.test.ts) | 候補 [試合進行・得点・プレイヤー](rules.md) 乱数の再現性 ／ 候補 [試合進行・得点・プレイヤー](rules.md) 人物の状態・所持武器 ／ 候補 [車両ミッション](vehicle-mission.md) 対象車種・開始と中断 ／ 代表 [車両ミッション](vehicle-mission.md) タクシーの乗降 ／ 代表 [車両ミッション](vehicle-mission.md) 配送・広告車 ／ 候補 [車両ミッション](vehicle-mission.md) 報酬・成功音 ／ 候補 [対戦Bot](bot.md) 行動の優先順位 |
| [vehicle_mission_bus_and_waiting.test.ts](../../tests/vehicle_mission_bus_and_waiting.test.ts) | 代表 [車両ミッション](vehicle-mission.md) 乗客の待機位置と目的地枠 ／ 候補 [車両ミッション](vehicle-mission.md) 対象車種・開始と中断 ／ 代表 [車両ミッション](vehicle-mission.md) 乗客・配送運転手の乗降 |
| [vehicle_mission_bus_flow.test.ts](../../tests/vehicle_mission_bus_flow.test.ts) | 代表 [車両ミッション](vehicle-mission.md) 乗客・配送運転手の乗降 ／ 代表 [車両ミッション](vehicle-mission.md) バス停・乗客 ／ 代表 [通信・状態同期](multiplayer.md) 車両ミッションの目的地・乗車マーカー同期 |
| [vehicle_mission_rules.test.ts](../../tests/vehicle_mission_rules.test.ts) | 代表 [車両ミッション](vehicle-mission.md) 対象車種・開始と中断 ／ 代表 [車両ミッション](vehicle-mission.md) 報酬・成功音 |
| [vehicle_mission_sync.test.ts](../../tests/vehicle_mission_sync.test.ts) | 代表 [車両ミッション](vehicle-mission.md) 報酬・成功音 ／ 候補 [通信・状態同期](multiplayer.md) 装備・車両・ミッションの状態 ／ 代表 [通信・状態同期](multiplayer.md) 車両ミッションの目的地・乗車マーカー同期 |
| [vehicle_music.test.ts](../../tests/vehicle_music.test.ts) | 候補 [車両・乗降・物理](vehicle.md) 車種・パラメータ追加 ／ 候補 [音声・効果音](audio.md) 素材と再生経路 ／ 候補 [音声・効果音](audio.md) 自車のエンジン音・変速・発進 |
| [vehicle_occupancy_damage.test.ts](../../tests/vehicle_occupancy_damage.test.ts) | 代表 [武器・戦闘・ダメージ](weapon.md) 被弾・死亡 |
| [vehicle_occupants.test.ts](../../tests/vehicle_occupants.test.ts) | 候補 [試合進行・得点・プレイヤー](rules.md) 人物の状態・所持武器 ／ 候補 [通信・状態同期](multiplayer.md) 装備・車両・ミッションの状態 ／ 代表 [通信・状態同期](multiplayer.md) 車載武器・損傷・NPC運転者の同期 ／ 候補 [描画・カメラ・ライティング](rendering.md) スプライトの積層 |
| [vehicle_occupants_rules.test.ts](../../tests/vehicle_occupants_rules.test.ts) | 候補 [試合進行・得点・プレイヤー](rules.md) 人物の状態・所持武器 ／ 代表 [車両・乗降・物理](vehicle.md) 乗降・座席 |
| [vehicle_pair_contact.test.ts](../../tests/vehicle_pair_contact.test.ts) | 候補 [試合進行・得点・プレイヤー](rules.md) 乱数の再現性 ／ 代表 [車両・乗降・物理](vehicle.md) 衝突・破壊 ／ 候補 [車両・乗降・物理](vehicle.md) 牽引・切り離し ／ 候補 [車両・乗降・物理](vehicle.md) 車体の矩形と接触の幾何 |
| [vehicle_pair_damage.test.ts](../../tests/vehicle_pair_damage.test.ts) | 候補 [試合進行・得点・プレイヤー](rules.md) 時間切れ・勝敗 ／ 代表 [車両・乗降・物理](vehicle.md) 衝突・破壊 |
| [vehicle_physics.test.ts](../../tests/vehicle_physics.test.ts) | 候補 [試合進行・得点・プレイヤー](rules.md) 乱数の再現性 ／ 候補 [描画・カメラ・ライティング](rendering.md) スプライトの積層 |
| [vehicle_physics_update.test.ts](../../tests/vehicle_physics_update.test.ts) | 候補 [車両・乗降・物理](vehicle.md) 牽引・切り離し |
| [vehicle_radio_music.test.ts](../../tests/vehicle_radio_music.test.ts) | 候補 [音声・効果音](audio.md) 自車のエンジン音・変速・発進 |
| [vehicle_skid_and_damping.test.ts](../../tests/vehicle_skid_and_damping.test.ts) | 代表 [車両・乗降・物理](vehicle.md) 滑り・接地 |
| [vehicle_spawn_clearance_rules.test.ts](../../tests/vehicle_spawn_clearance_rules.test.ts) | 未分類 |
| [vehicle_speed_durability.test.ts](../../tests/vehicle_speed_durability.test.ts) | 候補 [試合進行・得点・プレイヤー](rules.md) 乱数の再現性 |
| [vehicle_state_sync.test.ts](../../tests/vehicle_state_sync.test.ts) | 代表 [通信・状態同期](multiplayer.md) 車載武器・損傷・NPC運転者の同期 |
| [vehicle_straight_and_sideways.test.ts](../../tests/vehicle_straight_and_sideways.test.ts) | 未分類 |
| [vehicle_tank_and_controls.test.ts](../../tests/vehicle_tank_and_controls.test.ts) | 代表 [武器・戦闘・ダメージ](weapon.md) 車載武器 |
| [vehicle_viaduct_barriers.test.ts](../../tests/vehicle_viaduct_barriers.test.ts) | 未分類 |
| [vehicle_wreck.test.ts](../../tests/vehicle_wreck.test.ts) | 候補 [試合進行・得点・プレイヤー](rules.md) 乱数の再現性 ／ 候補 [描画・カメラ・ライティング](rendering.md) スプライトの積層 |
| [vfx_event_sync.test.ts](../../tests/vfx_event_sync.test.ts) | 代表 [通信・状態同期](multiplayer.md) 単発の演出・効果音 ／ 代表 [戦闘VFX・車体損傷](combat-vfx.md) イベントの寿命・同期 |
| [viaduct_catenary.test.ts](../../tests/viaduct_catenary.test.ts) | 未分類 |
| [viaduct_height_and_crossing.test.ts](../../tests/viaduct_height_and_crossing.test.ts) | 候補 [マップ生成・配信・ストリーミング](map-generation.md) マップのデータ定義 ／ 代表 [道路・地形・河川](road.md) 高架・首都高 |
| [viaduct_pillar_junctions.test.ts](../../tests/viaduct_pillar_junctions.test.ts) | 候補 [マップ生成・配信・ストリーミング](map-generation.md) マップのデータ定義 ／ 候補 [道路・地形・河川](road.md) 線形・交差点 |
| [viaduct_ramp_and_pillars.test.ts](../../tests/viaduct_ramp_and_pillars.test.ts) | 代表 [道路・地形・河川](road.md) 高架の床版・側壁・橋脚 |
| [viaduct_shade.test.ts](../../tests/viaduct_shade.test.ts) | 候補 [マップ生成・配信・ストリーミング](map-generation.md) マップのデータ定義 ／ 候補 [建物・街並み・環境](buildings.md) 建物の影の形 |
| [visual_brushup_shibuya.test.ts](../../tests/visual_brushup_shibuya.test.ts) | 候補 [描画・カメラ・ライティング](rendering.md) 時間帯の配色・もや・影のずれ ／ 候補 [道路・地形・河川](road.md) 路面の質感・濡れ |
| [visual_update_lighting.test.ts](../../tests/visual_update_lighting.test.ts) | 候補 [描画・カメラ・ライティング](rendering.md) 時間帯の配色・もや・影のずれ ／ 代表 [マップエディタ・プレビュー](editor.md) 起動・編集ツール・3D表示 |
| [vpad_layout.test.ts](../../tests/vpad_layout.test.ts) | 候補 [操作・HUD](input-hud.md) タッチ配置・操作方式 |
| [vpad_placement_rules.test.ts](../../tests/vpad_placement_rules.test.ts) | 代表 [操作・HUD](input-hud.md) タッチ配置・操作方式 |
| [vvvf_pwm_waveform.test.ts](../../tests/vvvf_pwm_waveform.test.ts) | 未分類 |
| [walk_surface.test.ts](../../tests/walk_surface.test.ts) | 候補 [描画・カメラ・ライティング](rendering.md) スプライトの積層 ／ 候補 [道路・地形・河川](road.md) 地形と路面の高さ |
| [walk_surface_collision.test.ts](../../tests/walk_surface_collision.test.ts) | 代表 [道路・地形・河川](road.md) 地形と路面の高さ |
| [wall_guardrail_shape.test.ts](../../tests/wall_guardrail_shape.test.ts) | 未分類 |
| [wall_patterns.test.ts](../../tests/wall_patterns.test.ts) | 候補 [建物・街並み・環境](buildings.md) 区画・建物の配置 ／ 候補 [建物・街並み・環境](buildings.md) 建物の種類・外形 ／ 候補 [建物・街並み・環境](buildings.md) 外壁・屋根・看板 ／ 候補 [建物・街並み・環境](buildings.md) 壁面の模様と配色 |
| [wall_relief.test.ts](../../tests/wall_relief.test.ts) | 候補 [建物・街並み・環境](buildings.md) 建物の種類・外形 ／ 候補 [建物・街並み・環境](buildings.md) 外壁・屋根・看板 ／ 候補 [建物・街並み・環境](buildings.md) 壁面の模様と配色 |
| [wall_relief_shapes.test.ts](../../tests/wall_relief_shapes.test.ts) | 未分類 |
| [wall_slide.test.ts](../../tests/wall_slide.test.ts) | 候補 [試合進行・得点・プレイヤー](rules.md) 乱数の再現性 ／ 候補 [試合進行・得点・プレイヤー](rules.md) 人物の状態・所持武器 ／ 候補 [マップ生成・配信・ストリーミング](map-generation.md) マップのデータ定義 |
| [wanted_police_vehicle_attack.test.ts](../../tests/wanted_police_vehicle_attack.test.ts) | 未分類 |
| [window_glow.test.ts](../../tests/window_glow.test.ts) | 候補 [建物・街並み・環境](buildings.md) 外壁・屋根・看板 |
| [world_and_vehicle_actor.test.ts](../../tests/world_and_vehicle_actor.test.ts) | 候補 [試合進行・得点・プレイヤー](rules.md) 人物の状態・所持武器 |
| [world_determinism.test.ts](../../tests/world_determinism.test.ts) | 代表 [試合進行・得点・プレイヤー](rules.md) 初期車両と配置枠の再出現 ／ 代表 [試合進行・得点・プレイヤー](rules.md) 乱数の再現性 |
| [world_imports.test.ts](../../tests/world_imports.test.ts) | 代表 [試合進行・得点・プレイヤー](rules.md) ワールドの生成設定・依存関係 |
| [world_light.test.ts](../../tests/world_light.test.ts) | 候補 [マップ生成・配信・ストリーミング](map-generation.md) 初回描画・追加読み込み |
| [world_shadow.test.ts](../../tests/world_shadow.test.ts) | 候補 [マップ生成・配信・ストリーミング](map-generation.md) 初回描画・追加読み込み ／ 候補 [建物・街並み・環境](buildings.md) 建物の影の形 |
| [world_shadow_geometry.test.ts](../../tests/world_shadow_geometry.test.ts) | 代表 [建物・街並み・環境](buildings.md) 建物の影の形 |
| [world_state.test.ts](../../tests/world_state.test.ts) | 未分類 |
| [world_state_actor_collision.test.ts](../../tests/world_state_actor_collision.test.ts) | 代表 [試合進行・得点・プレイヤー](rules.md) 徒歩の移動と接触 |
| [world_state_foot_and_boarding.test.ts](../../tests/world_state_foot_and_boarding.test.ts) | 候補 [試合進行・得点・プレイヤー](rules.md) 乱数の再現性 ／ 代表 [操作・HUD](input-hud.md) 徒歩・後退・ジャンプ ／ 候補 [警察・手配度](police.md) 逮捕・解除 |
| [world_state_lifecycle.test.ts](../../tests/world_state_lifecycle.test.ts) | 代表 [試合進行・得点・プレイヤー](rules.md) 初期車両と配置枠の再出現 ／ 代表 [試合進行・得点・プレイヤー](rules.md) 出現・復活 ／ 候補 [試合進行・得点・プレイヤー](rules.md) 乱数の再現性 |
| [world_state_player_rules.test.ts](../../tests/world_state_player_rules.test.ts) | 代表 [試合進行・得点・プレイヤー](rules.md) 撃破・自滅の得点 ／ 候補 [試合進行・得点・プレイヤー](rules.md) 乱数の再現性 |
| [world_state_player_update.test.ts](../../tests/world_state_player_update.test.ts) | 代表 [操作・HUD](input-hud.md) 徒歩・後退・ジャンプ |
| [world_state_wiring.test.ts](../../tests/world_state_wiring.test.ts) | 代表 [試合進行・得点・プレイヤー](rules.md) 初期車両と配置枠の再出現 ／ 代表 [試合進行・得点・プレイヤー](rules.md) ワールドの生成設定・依存関係 ／ 候補 [試合進行・得点・プレイヤー](rules.md) 乱数の再現性 |
| [world_v2.test.ts](../../tests/world_v2.test.ts) | 候補 [試合進行・得点・プレイヤー](rules.md) 乱数の再現性 ／ 候補 [マップ生成・配信・ストリーミング](map-generation.md) 既定の道路網の生成 |
| [xray_player_height_cap.test.ts](../../tests/xray_player_height_cap.test.ts) | 候補 [建物・街並み・環境](buildings.md) 区画・建物の配置 |
