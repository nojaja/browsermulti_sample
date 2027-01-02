<!-- npm run docs で自動生成。分類と代表テストは scripts/implementation_index.json で編集 -->

# 追加テスト候補

[機能別索引](INDEX.md)

## tests-rules-gameapp

ゲーム本体の組み立て・試合の状態

- [gameapp_frame_update](../../tests/gameapp_frame_update.test.ts)
- [gameapp_input_and_shortcuts](../../tests/gameapp_input_and_shortcuts.test.ts)
- [gameapp_lobby_and_result](../../tests/gameapp_lobby_and_result.test.ts)
- [gameapp_loop_replay_debug](../../tests/gameapp_loop_replay_debug.test.ts)
- [gameapp_match_start_flow](../../tests/gameapp_match_start_flow.test.ts)
- [gameapp_rendering_and_lighting](../../tests/gameapp_rendering_and_lighting.test.ts)
- [gameapp_replay_seek](../../tests/gameapp_replay_seek.test.ts)
- [gameapp_resume_and_touch_return](../../tests/gameapp_resume_and_touch_return.test.ts)
- [gameapp_screens_and_hud](../../tests/gameapp_screens_and_hud.test.ts)
- [gameapp_three_scene](../../tests/gameapp_three_scene.test.ts)
- [gameapp_viewport_lifecycle](../../tests/gameapp_viewport_lifecycle.test.ts)
- [gameapp_warmup_and_aim](../../tests/gameapp_warmup_and_aim.test.ts)
- [guest_leave_match](../../tests/guest_leave_match.test.ts)
- [render_failure](../../tests/render_failure.test.ts)
- [touch_control_modes](../../tests/touch_control_modes.test.ts)
- [touch_control_plan_f](../../tests/touch_control_plan_f.test.ts)
- [ui_portrait_rotation](../../tests/ui_portrait_rotation.test.ts)

## tests-rules-gamerules-recordkill

撃破・自滅の得点

- [combat_damage_crime_resolver](../../tests/combat_damage_crime_resolver.test.ts)
- [combat_projectile_simulator](../../tests/combat_projectile_simulator.test.ts)
- [combat_weapon_fire](../../tests/combat_weapon_fire.test.ts)
- [game_rules](../../tests/game_rules.test.ts)
- [game_rules_boundaries](../../tests/game_rules_boundaries.test.ts)
- [kill_messages](../../tests/kill_messages.test.ts)
- [match_stats_rules](../../tests/match_stats_rules.test.ts)
- [ui_score_hud](../../tests/ui_score_hud.test.ts)

## tests-rules-gamerandom

乱数の再現性

- [actor_collision_and_avoidance](../../tests/actor_collision_and_avoidance.test.ts)
- [biome_car_ratios](../../tests/biome_car_ratios.test.ts)
- [biome_ped_counts](../../tests/biome_ped_counts.test.ts)
- [biome_ped_override](../../tests/biome_ped_override.test.ts)
- [bot_ai_behavior](../../tests/bot_ai_behavior.test.ts)
- [bot_lane_router_optimal](../../tests/bot_lane_router_optimal.test.ts)
- [bus_mission](../../tests/bus_mission.test.ts)
- [camera_elevation](../../tests/camera_elevation.test.ts)
- [car_thief_escape_route](../../tests/car_thief_escape_route.test.ts)
- [carjack_door_animation](../../tests/carjack_door_animation.test.ts)
- [casual_controls](../../tests/casual_controls.test.ts)
- [character_actor](../../tests/character_actor.test.ts)
- [character_stack_visuals](../../tests/character_stack_visuals.test.ts)
- [chase_vfx_render](../../tests/chase_vfx_render.test.ts)
- [chunk_generation_lookup](../../tests/chunk_generation_lookup.test.ts)
- [combat_damage_states](../../tests/combat_damage_states.test.ts)
- [combat_event_vfx_sync](../../tests/combat_event_vfx_sync.test.ts)
- [combat_explosion](../../tests/combat_explosion.test.ts)
- [combat_weapons](../../tests/combat_weapons.test.ts)
- [entrance_spawn](../../tests/entrance_spawn.test.ts)
- [explosion_vfx](../../tests/explosion_vfx.test.ts)
- [expressway_traffic](../../tests/expressway_traffic.test.ts)
- [game_random](../../tests/game_random.test.ts)
- [gameapp_frame_update](../../tests/gameapp_frame_update.test.ts)
- [gameapp_three_scene](../../tests/gameapp_three_scene.test.ts)
- [kickboard_parking](../../tests/kickboard_parking.test.ts)
- [kill_messages](../../tests/kill_messages.test.ts)
- [knockable_system](../../tests/knockable_system.test.ts)
- [lag_history_lookup](../../tests/lag_history_lookup.test.ts)
- [lane_traffic](../../tests/lane_traffic.test.ts)
- [left_hand_traffic](../../tests/left_hand_traffic.test.ts)
- [map_linter_boundaries](../../tests/map_linter_boundaries.test.ts)
- [molotov_vfx](../../tests/molotov_vfx.test.ts)
- [muzzle_vfx](../../tests/muzzle_vfx.test.ts)
- [new_vehicle_designs](../../tests/new_vehicle_designs.test.ts)
- [night_glow_collection](../../tests/night_glow_collection.test.ts)
- [npc_door_and_world_bounds](../../tests/npc_door_and_world_bounds.test.ts)
- [npc_map_zones](../../tests/npc_map_zones.test.ts)
- [npc_special_vehicles](../../tests/npc_special_vehicles.test.ts)
- [npc_traffic_behavior](../../tests/npc_traffic_behavior.test.ts)
- [npc_traffic_lane_rules](../../tests/npc_traffic_lane_rules.test.ts)
- [npc_walk_and_ambience](../../tests/npc_walk_and_ambience.test.ts)
- [plateau_zoning_reference](../../tests/plateau_zoning_reference.test.ts)
- [police_wanted_ai](../../tests/police_wanted_ai.test.ts)
- [police_wanted_arrest](../../tests/police_wanted_arrest.test.ts)
- [preview_mobs](../../tests/preview_mobs.test.ts)
- [roadblock_placement](../../tests/roadblock_placement.test.ts)
- [scramble_crowd](../../tests/scramble_crowd.test.ts)
- [sfx_assets_and_run_over](../../tests/sfx_assets_and_run_over.test.ts)
- [slope_actor_motion](../../tests/slope_actor_motion.test.ts)
- [slope_combinations](../../tests/slope_combinations.test.ts)
- [spawn_visibility](../../tests/spawn_visibility.test.ts)
- [sprite_stack_renderer](../../tests/sprite_stack_renderer.test.ts)
- [tire_marks](../../tests/tire_marks.test.ts)
- [tutorialSystem](../../tests/tutorialSystem.test.ts)
- [ui_world_hud](../../tests/ui_world_hud.test.ts)
- [v3/building_collision_exact](../../tests/v3/building_collision_exact.test.ts)
- [v3/external_assets_and_v3_runtime](../../tests/v3/external_assets_and_v3_runtime.test.ts)
- [v3/junction_variants_and_stations](../../tests/v3/junction_variants_and_stations.test.ts)
- [v3/vehicle_drift_slip](../../tests/v3/vehicle_drift_slip.test.ts)
- [vehicle_boarding_scenarios](../../tests/vehicle_boarding_scenarios.test.ts)
- [vehicle_collision_and_jump](../../tests/vehicle_collision_and_jump.test.ts)
- [vehicle_damage_rules](../../tests/vehicle_damage_rules.test.ts)
- [vehicle_drift_and_engine_sound](../../tests/vehicle_drift_and_engine_sound.test.ts)
- [vehicle_lamps_and_ground_pose](../../tests/vehicle_lamps_and_ground_pose.test.ts)
- [vehicle_mission](../../tests/vehicle_mission.test.ts)
- [vehicle_pair_contact](../../tests/vehicle_pair_contact.test.ts)
- [vehicle_physics](../../tests/vehicle_physics.test.ts)
- [vehicle_speed_durability](../../tests/vehicle_speed_durability.test.ts)
- [vehicle_wreck](../../tests/vehicle_wreck.test.ts)
- [wall_slide](../../tests/wall_slide.test.ts)
- [world_state_foot_and_boarding](../../tests/world_state_foot_and_boarding.test.ts)
- [world_state_lifecycle](../../tests/world_state_lifecycle.test.ts)
- [world_state_player_rules](../../tests/world_state_player_rules.test.ts)
- [world_state_wiring](../../tests/world_state_wiring.test.ts)
- [world_v2](../../tests/world_v2.test.ts)

## tests-rules-characteractor-playeractor

人物の状態・所持武器

- [bus_mission](../../tests/bus_mission.test.ts)
- [character_actor_z_physics](../../tests/character_actor_z_physics.test.ts)
- [character_stack_visuals](../../tests/character_stack_visuals.test.ts)
- [combat_weapon_fire](../../tests/combat_weapon_fire.test.ts)
- [map_collision_spawn_visibility](../../tests/map_collision_spawn_visibility.test.ts)
- [npc_pedestrian_lifecycle](../../tests/npc_pedestrian_lifecycle.test.ts)
- [occupant_exit](../../tests/occupant_exit.test.ts)
- [pedestrian_walk_and_car_theft](../../tests/pedestrian_walk_and_car_theft.test.ts)
- [peer_snapshot_lifecycle](../../tests/peer_snapshot_lifecycle.test.ts)
- [player_weapon_input](../../tests/player_weapon_input.test.ts)
- [renderer_character_stack](../../tests/renderer_character_stack.test.ts)
- [sprite_palette](../../tests/sprite_palette.test.ts)
- [tutorialSystem](../../tests/tutorialSystem.test.ts)
- [vehicle_boarding](../../tests/vehicle_boarding.test.ts)
- [vehicle_boarding_route](../../tests/vehicle_boarding_route.test.ts)
- [vehicle_boarding_route_rules](../../tests/vehicle_boarding_route_rules.test.ts)
- [vehicle_boarding_rules](../../tests/vehicle_boarding_rules.test.ts)
- [vehicle_doors](../../tests/vehicle_doors.test.ts)
- [vehicle_mission](../../tests/vehicle_mission.test.ts)
- [vehicle_occupants](../../tests/vehicle_occupants.test.ts)
- [vehicle_occupants_rules](../../tests/vehicle_occupants_rules.test.ts)
- [wall_slide](../../tests/wall_slide.test.ts)
- [world_and_vehicle_actor](../../tests/world_and_vehicle_actor.test.ts)

## tests-input-hud-inputmanager-samplestate

入力の割り当て

- [background_frames](../../tests/background_frames.test.ts)
- [casual_controls](../../tests/casual_controls.test.ts)
- [gameapp_frame_update](../../tests/gameapp_frame_update.test.ts)
- [gameapp_loop_replay_debug](../../tests/gameapp_loop_replay_debug.test.ts)
- [input_device_contract](../../tests/input_device_contract.test.ts)
- [input_state_rules](../../tests/input_state_rules.test.ts)
- [new_vehicle_designs](../../tests/new_vehicle_designs.test.ts)
- [touch_buttons_and_ios_audio](../../tests/touch_buttons_and_ios_audio.test.ts)
- [touch_control_modes](../../tests/touch_control_modes.test.ts)
- [touch_control_plan_f](../../tests/touch_control_plan_f.test.ts)
- [tutorialInput](../../tests/tutorialInput.test.ts)
- [ui_portrait_rotation](../../tests/ui_portrait_rotation.test.ts)

## tests-input-hud-touchoverlay

タッチ配置・操作方式

- [gameapp_viewport_lifecycle](../../tests/gameapp_viewport_lifecycle.test.ts)
- [touch_buttons_and_ios_audio](../../tests/touch_buttons_and_ios_audio.test.ts)
- [touch_control_modes](../../tests/touch_control_modes.test.ts)
- [touch_overlay](../../tests/touch_overlay.test.ts)
- [touch_overlay_vehicle_buttons](../../tests/touch_overlay_vehicle_buttons.test.ts)
- [vpad_layout](../../tests/vpad_layout.test.ts)

## tests-input-hud-inputmanager-playerinputstate

ゲスト入力の項目追加

- [bot_ai_controller_bounds_path](../../tests/bot_ai_controller_bounds_path.test.ts)
- [bot_ai_controller_combat](../../tests/bot_ai_controller_combat.test.ts)
- [bot_ai_controller_foot_decisions](../../tests/bot_ai_controller_foot_decisions.test.ts)
- [bot_ai_controller_lane_goal](../../tests/bot_ai_controller_lane_goal.test.ts)
- [bot_ai_controller_pickups_police](../../tests/bot_ai_controller_pickups_police.test.ts)
- [bot_ai_controller_steering](../../tests/bot_ai_controller_steering.test.ts)
- [bot_ai_controller_stuck_phase](../../tests/bot_ai_controller_stuck_phase.test.ts)
- [bot_ai_controller_vehicle_decisions](../../tests/bot_ai_controller_vehicle_decisions.test.ts)
- [bot_obstacle_jump_and_kickboard_switch](../../tests/bot_obstacle_jump_and_kickboard_switch.test.ts)
- [bot_target_selection_stability](../../tests/bot_target_selection_stability.test.ts)
- [match_audio_vehicles_and_signals](../../tests/match_audio_vehicles_and_signals.test.ts)
- [vehicle_drive_controller_drive](../../tests/vehicle_drive_controller_drive.test.ts)

## tests-input-hud-matchhudlayer-creatematchhudlayer

HUDの項目追加

- [gameapp_frame_update](../../tests/gameapp_frame_update.test.ts)
- [gameapp_input_and_shortcuts](../../tests/gameapp_input_and_shortcuts.test.ts)
- [gameapp_loop_replay_debug](../../tests/gameapp_loop_replay_debug.test.ts)
- [gameapp_match_start_flow](../../tests/gameapp_match_start_flow.test.ts)
- [gameapp_screens_and_hud](../../tests/gameapp_screens_and_hud.test.ts)
- [gameapp_ui_wiring](../../tests/gameapp_ui_wiring.test.ts)
- [gameapp_viewport_lifecycle](../../tests/gameapp_viewport_lifecycle.test.ts)
- [render_failure](../../tests/render_failure.test.ts)

## tests-input-hud-scorehudcontroller-settargetscore

得点・頭上表示・地図

- [contact_ao](../../tests/contact_ao.test.ts)
- [touch_control_modes](../../tests/touch_control_modes.test.ts)
- [ui_overlay_reuse](../../tests/ui_overlay_reuse.test.ts)
- [ui_pointer_and_world_hud](../../tests/ui_pointer_and_world_hud.test.ts)
- [ui_world_hud](../../tests/ui_world_hud.test.ts)

## tests-vehicle-vehicledriveandweapons-beginenterorexit

乗降・座席

- [kickboard](../../tests/kickboard.test.ts)
- [renderer_character_stack](../../tests/renderer_character_stack.test.ts)
- [vehicle_boarding](../../tests/vehicle_boarding.test.ts)
- [vehicle_boarding_route](../../tests/vehicle_boarding_route.test.ts)
- [vehicle_boarding_rules](../../tests/vehicle_boarding_rules.test.ts)

## tests-vehicle-trailerarticulation

牽引・切り離し

- [trailer_articulation_geometry](../../tests/trailer_articulation_geometry.test.ts)
- [vehicle_boarding_route](../../tests/vehicle_boarding_route.test.ts)
- [vehicle_pair_contact](../../tests/vehicle_pair_contact.test.ts)
- [vehicle_physics_update](../../tests/vehicle_physics_update.test.ts)

## tests-vehicle-vehicleobbgeometry-computevehicleobbcontact

車体の矩形と接触の幾何

- [police_wanted_arrest](../../tests/police_wanted_arrest.test.ts)
- [vehicle_building_collision](../../tests/vehicle_building_collision.test.ts)
- [vehicle_collision_and_jump](../../tests/vehicle_collision_and_jump.test.ts)
- [vehicle_pair_contact](../../tests/vehicle_pair_contact.test.ts)

## tests-vehicle-mission-missionrules-resolvemissionmodeforvehicle

対象車種・開始と中断

- [bus_mission](../../tests/bus_mission.test.ts)
- [mission_waiting_spot](../../tests/mission_waiting_spot.test.ts)
- [vehicle_mission](../../tests/vehicle_mission.test.ts)
- [vehicle_mission_bus_and_waiting](../../tests/vehicle_mission_bus_and_waiting.test.ts)

## tests-tutorial-tutorialschema

目標・ステップ追加

- [controllerGlyphs](../../tests/controllerGlyphs.test.ts)
- [editor_2d_renderer](../../tests/editor_2d_renderer.test.ts)
- [editor_tutorial_panel](../../tests/editor_tutorial_panel.test.ts)
- [tutorialHud](../../tests/tutorialHud.test.ts)

## tests-bot-botaicontroller-computebotinput

行動の優先順位

- [bot_ai_lane_and_escape](../../tests/bot_ai_lane_and_escape.test.ts)
- [bot_ai_mission_approach_and_lane](../../tests/bot_ai_mission_approach_and_lane.test.ts)
- [bot_ai_navigation_and_combat](../../tests/bot_ai_navigation_and_combat.test.ts)
- [bot_ai_police_and_proximity](../../tests/bot_ai_police_and_proximity.test.ts)
- [bot_ai_score_strategy_integration](../../tests/bot_ai_score_strategy_integration.test.ts)
- [bot_ai_steering_and_aim_stability](../../tests/bot_ai_steering_and_aim_stability.test.ts)
- [bot_ai_stuck_and_hazard_avoidance](../../tests/bot_ai_stuck_and_hazard_avoidance.test.ts)
- [bot_attack_response](../../tests/bot_attack_response.test.ts)
- [bot_goal_debug_overlay](../../tests/bot_goal_debug_overlay.test.ts)
- [bot_obstacle_jump_and_kickboard_switch](../../tests/bot_obstacle_jump_and_kickboard_switch.test.ts)
- [vehicle_mission](../../tests/vehicle_mission.test.ts)

## tests-bot-botpathfinder-findpath

徒歩経路・障害物

- [bot_ai_controller_vehicle_decisions](../../tests/bot_ai_controller_vehicle_decisions.test.ts)
- [bot_ai_navigation_and_combat](../../tests/bot_ai_navigation_and_combat.test.ts)
- [bot_ai_steering_and_aim_stability](../../tests/bot_ai_steering_and_aim_stability.test.ts)
- [bot_ai_stuck_and_hazard_avoidance](../../tests/bot_ai_stuck_and_hazard_avoidance.test.ts)
- [bot_pathfinder](../../tests/bot_pathfinder.test.ts)
- [bot_pathfinder_contract](../../tests/bot_pathfinder_contract.test.ts)
- [bot_route_cost_and_fallback](../../tests/bot_route_cost_and_fallback.test.ts)

## tests-multiplayer-hostsnapshot-buildhostsnapshotentities

頻繁に変わる位置・速度

- [loading_player_protection](../../tests/loading_player_protection.test.ts)
- [new_vehicles](../../tests/new_vehicles.test.ts)
- [tire_marks](../../tests/tire_marks.test.ts)
- [vehicle_boarding_scenarios](../../tests/vehicle_boarding_scenarios.test.ts)

## tests-replay-replayrecorder-recordevent

記録対象

- [gameapp_loop_replay_debug](../../tests/gameapp_loop_replay_debug.test.ts)
- [gameapp_replay_seek](../../tests/gameapp_replay_seek.test.ts)
- [replay_file_contents](../../tests/replay_file_contents.test.ts)
- [replay_format_and_player](../../tests/replay_format_and_player.test.ts)

## tests-rendering-spritestackrenderer-sync

スプライトの積層

- [actor_light_shade](../../tests/actor_light_shade.test.ts)
- [camera_elevation](../../tests/camera_elevation.test.ts)
- [carjack_door_animation](../../tests/carjack_door_animation.test.ts)
- [chase_vfx_render](../../tests/chase_vfx_render.test.ts)
- [combat_vfx_renderer](../../tests/combat_vfx_renderer.test.ts)
- [contact_ao](../../tests/contact_ao.test.ts)
- [explosion_vfx](../../tests/explosion_vfx.test.ts)
- [flamethrower_vfx](../../tests/flamethrower_vfx.test.ts)
- [graphics_shadow](../../tests/graphics_shadow.test.ts)
- [kickboard](../../tests/kickboard.test.ts)
- [mesh_material_sharing_and_disposal](../../tests/mesh_material_sharing_and_disposal.test.ts)
- [molotov_vfx](../../tests/molotov_vfx.test.ts)
- [muzzle_vfx](../../tests/muzzle_vfx.test.ts)
- [npc_door_and_world_bounds](../../tests/npc_door_and_world_bounds.test.ts)
- [object_shadows](../../tests/object_shadows.test.ts)
- [preview_mobs_wiring](../../tests/preview_mobs_wiring.test.ts)
- [proto_bike](../../tests/proto_bike.test.ts)
- [rocket_trail_vfx](../../tests/rocket_trail_vfx.test.ts)
- [slope_actor_motion](../../tests/slope_actor_motion.test.ts)
- [sprite_stack_renderer](../../tests/sprite_stack_renderer.test.ts)
- [sprite_stack_renderer_items](../../tests/sprite_stack_renderer_items.test.ts)
- [tire_marks](../../tests/tire_marks.test.ts)
- [vehicle_damage_vfx_render](../../tests/vehicle_damage_vfx_render.test.ts)
- [vehicle_dent_vfx](../../tests/vehicle_dent_vfx.test.ts)
- [vehicle_ground_pose](../../tests/vehicle_ground_pose.test.ts)
- [vehicle_lights](../../tests/vehicle_lights.test.ts)
- [vehicle_occupants](../../tests/vehicle_occupants.test.ts)
- [vehicle_physics](../../tests/vehicle_physics.test.ts)
- [vehicle_wreck](../../tests/vehicle_wreck.test.ts)
- [walk_surface](../../tests/walk_surface.test.ts)

## tests-rendering-vehiclestackvisuals-placevehiclelights

車両灯火

- [renderer_vehicle_stack_sync](../../tests/renderer_vehicle_stack_sync.test.ts)
- [siren_vfx_precision](../../tests/siren_vfx_precision.test.ts)
- [vehicle_lamps_and_ground_pose](../../tests/vehicle_lamps_and_ground_pose.test.ts)
- [vehicle_lights](../../tests/vehicle_lights.test.ts)

## tests-rendering-graphicsfeatures-resolvegraphicsfeatures

画質・後処理

- [chase_vfx_render](../../tests/chase_vfx_render.test.ts)
- [editor_entry](../../tests/editor_entry.test.ts)
- [game_entry](../../tests/game_entry.test.ts)
- [gameapp_three_scene](../../tests/gameapp_three_scene.test.ts)
- [gameapp_warmup_and_aim](../../tests/gameapp_warmup_and_aim.test.ts)

## tests-rendering-lightingshadowsystem-gettimeofdaypalette

時間帯の配色・もや・影のずれ

- [chunk_renderer_layers_precision](../../tests/chunk_renderer_layers_precision.test.ts)
- [day_cycle_render](../../tests/day_cycle_render.test.ts)
- [day_look_values](../../tests/day_look_values.test.ts)
- [daylight_scene](../../tests/daylight_scene.test.ts)
- [gameapp_frame_update](../../tests/gameapp_frame_update.test.ts)
- [rooftop_layer](../../tests/rooftop_layer.test.ts)
- [visual_brushup_shibuya](../../tests/visual_brushup_shibuya.test.ts)
- [visual_update_lighting](../../tests/visual_update_lighting.test.ts)

## tests-combat-vfx-vehicledamagevfx

車体損傷・タイヤ痕

- [chase_vfx_render](../../tests/chase_vfx_render.test.ts)
- [combat_vfx_pool_spawn](../../tests/combat_vfx_pool_spawn.test.ts)
- [domain_vfx_values](../../tests/domain_vfx_values.test.ts)
- [renderer_vehicle_stack](../../tests/renderer_vehicle_stack.test.ts)
- [renderer_vehicle_stack_sync](../../tests/renderer_vehicle_stack_sync.test.ts)
- [vehicle_damage_rules](../../tests/vehicle_damage_rules.test.ts)
- [vehicle_damage_vfx_render](../../tests/vehicle_damage_vfx_render.test.ts)
- [vehicle_dent_vfx_precision](../../tests/vehicle_dent_vfx_precision.test.ts)

## tests-audio-audioconfig-audio_asset_paths

素材と再生経路

- [external_config](../../tests/external_config.test.ts)
- [new_sfx](../../tests/new_sfx.test.ts)
- [radio_memory_and_assets](../../tests/radio_memory_and_assets.test.ts)
- [radio_stations](../../tests/radio_stations.test.ts)
- [sfx_assets_and_run_over](../../tests/sfx_assets_and_run_over.test.ts)
- [vehicle_drivetrain_and_audio](../../tests/vehicle_drivetrain_and_audio.test.ts)
- [vehicle_music](../../tests/vehicle_music.test.ts)

## tests-audio-enginesounddynamics-step

自車のエンジン音・変速・発進

- [audio_engine_lifecycle](../../tests/audio_engine_lifecycle.test.ts)
- [audio_engine_radio_state](../../tests/audio_engine_radio_state.test.ts)
- [audio_engine_routing](../../tests/audio_engine_routing.test.ts)
- [audio_engine_synthesis](../../tests/audio_engine_synthesis.test.ts)
- [audio_gain_routing](../../tests/audio_gain_routing.test.ts)
- [radio_loading_noise](../../tests/radio_loading_noise.test.ts)
- [radio_memory_and_assets](../../tests/radio_memory_and_assets.test.ts)
- [v3/tire_and_engine_sound](../../tests/v3/tire_and_engine_sound.test.ts)
- [vehicle_drift_and_engine_sound](../../tests/vehicle_drift_and_engine_sound.test.ts)
- [vehicle_drivetrain_and_audio](../../tests/vehicle_drivetrain_and_audio.test.ts)
- [vehicle_music](../../tests/vehicle_music.test.ts)
- [vehicle_radio_music](../../tests/vehicle_radio_music.test.ts)

## tests-map-generation-v3runtimebridge-compilev3projecttocitymap

ゲーム用地図への変換

- [barrier_zones](../../tests/barrier_zones.test.ts)
- [biome_ped_override](../../tests/biome_ped_override.test.ts)
- [map](../../tests/map.test.ts)
- [new_vehicle_designs](../../tests/new_vehicle_designs.test.ts)
- [procedural_traffic_signals](../../tests/procedural_traffic_signals.test.ts)
- [river_and_bridge](../../tests/river_and_bridge.test.ts)
- [station_building_collision](../../tests/station_building_collision.test.ts)
- [train_stations](../../tests/train_stations.test.ts)
- [v3/building_collision_exact](../../tests/v3/building_collision_exact.test.ts)
- [v3/building_collision_tiles](../../tests/v3/building_collision_tiles.test.ts)
- [v3/external_assets_and_v3_runtime](../../tests/v3/external_assets_and_v3_runtime.test.ts)
- [v3/game_runtime_v3](../../tests/v3/game_runtime_v3.test.ts)
- [v3/junction_variants_and_stations](../../tests/v3/junction_variants_and_stations.test.ts)
- [v3/road_centerline_and_manual_objects](../../tests/v3/road_centerline_and_manual_objects.test.ts)
- [v3/runtime_bridge_topology](../../tests/v3/runtime_bridge_topology.test.ts)
- [v3/terrain_surface_consumers](../../tests/v3/terrain_surface_consumers.test.ts)
- [v3/unified_preview_and_domain](../../tests/v3/unified_preview_and_domain.test.ts)

## tests-map-generation-v3scenebuilder-populatev3scenegroup

初回描画・追加読み込み

- [construction_sites](../../tests/construction_sites.test.ts)
- [deck_fittings](../../tests/deck_fittings.test.ts)
- [editor_preview_scene_lifecycle](../../tests/editor_preview_scene_lifecycle.test.ts)
- [expressway_signs](../../tests/expressway_signs.test.ts)
- [footprint_ao](../../tests/footprint_ao.test.ts)
- [japanese_signals](../../tests/japanese_signals.test.ts)
- [object_shadows](../../tests/object_shadows.test.ts)
- [park_trees](../../tests/park_trees.test.ts)
- [preview_road_cache](../../tests/preview_road_cache.test.ts)
- [road_layers](../../tests/road_layers.test.ts)
- [rooftop_layer](../../tests/rooftop_layer.test.ts)
- [scene_markers_and_tree_surfaces](../../tests/scene_markers_and_tree_surfaces.test.ts)
- [slope_visuals](../../tests/slope_visuals.test.ts)
- [street_dressing](../../tests/street_dressing.test.ts)
- [street_lights](../../tests/street_lights.test.ts)
- [street_trees](../../tests/street_trees.test.ts)
- [subway_entrances](../../tests/subway_entrances.test.ts)
- [v3/rail_ramp_viaduct_structure](../../tests/v3/rail_ramp_viaduct_structure.test.ts)
- [v3/terrain_surface_consumers](../../tests/v3/terrain_surface_consumers.test.ts)
- [v3_scene_builder_assets](../../tests/v3_scene_builder_assets.test.ts)
- [v3_scene_builder_populate](../../tests/v3_scene_builder_populate.test.ts)
- [v3_scene_builder_work_limits](../../tests/v3_scene_builder_work_limits.test.ts)
- [world_light](../../tests/world_light.test.ts)
- [world_shadow](../../tests/world_shadow.test.ts)

## tests-map-generation-mapschema-mapedge

マップのデータ定義

- [area_expressway](../../tests/area_expressway.test.ts)
- [barrier_zones](../../tests/barrier_zones.test.ts)
- [bus_stop_rules](../../tests/bus_stop_rules.test.ts)
- [chunk_block_placement](../../tests/chunk_block_placement.test.ts)
- [construction_sites](../../tests/construction_sites.test.ts)
- [crows](../../tests/crows.test.ts)
- [deck_fitting_plan](../../tests/deck_fitting_plan.test.ts)
- [deck_fittings](../../tests/deck_fittings.test.ts)
- [deck_profile](../../tests/deck_profile.test.ts)
- [edge_cut_and_merge](../../tests/edge_cut_and_merge.test.ts)
- [editor_2d_renderer](../../tests/editor_2d_renderer.test.ts)
- [editor_expressway](../../tests/editor_expressway.test.ts)
- [editor_graph_picking](../../tests/editor_graph_picking.test.ts)
- [expressway_fork_markings](../../tests/expressway_fork_markings.test.ts)
- [expressway_lanes](../../tests/expressway_lanes.test.ts)
- [expressway_marking_shapes](../../tests/expressway_marking_shapes.test.ts)
- [expressway_merge](../../tests/expressway_merge.test.ts)
- [expressway_traffic](../../tests/expressway_traffic.test.ts)
- [junction_poles_and_decals](../../tests/junction_poles_and_decals.test.ts)
- [landmark_plan](../../tests/landmark_plan.test.ts)
- [landmark_sites](../../tests/landmark_sites.test.ts)
- [lane_assist](../../tests/lane_assist.test.ts)
- [lane_network](../../tests/lane_network.test.ts)
- [lane_network_crosswalks](../../tests/lane_network_crosswalks.test.ts)
- [lane_network_rules](../../tests/lane_network_rules.test.ts)
- [minimap](../../tests/minimap.test.ts)
- [minimap_drawing](../../tests/minimap_drawing.test.ts)
- [placement_road_query](../../tests/placement_road_query.test.ts)
- [procedural_traffic_signals](../../tests/procedural_traffic_signals.test.ts)
- [rail_branch_barriers](../../tests/rail_branch_barriers.test.ts)
- [rail_elevation_and_angle_lint](../../tests/rail_elevation_and_angle_lint.test.ts)
- [rail_graph_geometry](../../tests/rail_graph_geometry.test.ts)
- [rail_joint_geometry](../../tests/rail_joint_geometry.test.ts)
- [rail_station](../../tests/rail_station.test.ts)
- [right_turn_and_yellow_markings](../../tests/right_turn_and_yellow_markings.test.ts)
- [right_turn_guide_geometry](../../tests/right_turn_guide_geometry.test.ts)
- [river_and_bridge](../../tests/river_and_bridge.test.ts)
- [river_bridges_and_banks](../../tests/river_bridges_and_banks.test.ts)
- [river_cutout](../../tests/river_cutout.test.ts)
- [river_network_rules](../../tests/river_network_rules.test.ts)
- [road_centerline_profile](../../tests/road_centerline_profile.test.ts)
- [road_edge_elevation](../../tests/road_edge_elevation.test.ts)
- [road_graph_crossings](../../tests/road_graph_crossings.test.ts)
- [road_lane_and_junction_marks](../../tests/road_lane_and_junction_marks.test.ts)
- [road_layout_rules](../../tests/road_layout_rules.test.ts)
- [road_rail_ribbons](../../tests/road_rail_ribbons.test.ts)
- [road_ribbons_and_junction_surfaces](../../tests/road_ribbons_and_junction_surfaces.test.ts)
- [road_small_rules](../../tests/road_small_rules.test.ts)
- [sidewalk_facilities](../../tests/sidewalk_facilities.test.ts)
- [station_precinct_plan](../../tests/station_precinct_plan.test.ts)
- [station_rail_directions](../../tests/station_rail_directions.test.ts)
- [station_sites](../../tests/station_sites.test.ts)
- [station_supports](../../tests/station_supports.test.ts)
- [steep_road_grounding](../../tests/steep_road_grounding.test.ts)
- [street_light_layout](../../tests/street_light_layout.test.ts)
- [street_lights](../../tests/street_lights.test.ts)
- [street_trees](../../tests/street_trees.test.ts)
- [structure_ground_tiles](../../tests/structure_ground_tiles.test.ts)
- [structure_road_clearance](../../tests/structure_road_clearance.test.ts)
- [structure_station_complex](../../tests/structure_station_complex.test.ts)
- [train_run_audio](../../tests/train_run_audio.test.ts)
- [v3/domain_architecture](../../tests/v3/domain_architecture.test.ts)
- [v3/editor_graph_connectors](../../tests/v3/editor_graph_connectors.test.ts)
- [v3/elevated_network_restore](../../tests/v3/elevated_network_restore.test.ts)
- [v3/game_runtime_v3](../../tests/v3/game_runtime_v3.test.ts)
- [v3/junction_variants_and_stations](../../tests/v3/junction_variants_and_stations.test.ts)
- [v3/retaining_wall_and_outlines](../../tests/v3/retaining_wall_and_outlines.test.ts)
- [v3/road_centerline_and_manual_objects](../../tests/v3/road_centerline_and_manual_objects.test.ts)
- [v3/road_geometry_junction](../../tests/v3/road_geometry_junction.test.ts)
- [v3/road_graph_normalize](../../tests/v3/road_graph_normalize.test.ts)
- [v3/road_terrain_draping](../../tests/v3/road_terrain_draping.test.ts)
- [v3/road_zone_and_run_edge_cases](../../tests/v3/road_zone_and_run_edge_cases.test.ts)
- [v3/runtime_bridge_contract](../../tests/v3/runtime_bridge_contract.test.ts)
- [v3/runtime_bridge_tile_raster](../../tests/v3/runtime_bridge_tile_raster.test.ts)
- [v3/runtime_bridge_topology](../../tests/v3/runtime_bridge_topology.test.ts)
- [viaduct_height_and_crossing](../../tests/viaduct_height_and_crossing.test.ts)
- [viaduct_pillar_junctions](../../tests/viaduct_pillar_junctions.test.ts)
- [viaduct_shade](../../tests/viaduct_shade.test.ts)
- [wall_slide](../../tests/wall_slide.test.ts)

## tests-map-generation-maptopology-generatedefaulttopology

既定の道路網の生成

- [chunk_renderer_props](../../tests/chunk_renderer_props.test.ts)
- [chunk_renderer_roads](../../tests/chunk_renderer_roads.test.ts)
- [left_hand_traffic](../../tests/left_hand_traffic.test.ts)
- [world_v2](../../tests/world_v2.test.ts)

## tests-map-generation-previewscenedescriptor-buildpreviewscenedescriptor

描画用データの組み立て

- [camera_elevation](../../tests/camera_elevation.test.ts)
- [preview_road_cache](../../tests/preview_road_cache.test.ts)
- [rooftop_layer](../../tests/rooftop_layer.test.ts)
- [v3/editor_preview_scene](../../tests/v3/editor_preview_scene.test.ts)
- [v3/game_runtime_v3](../../tests/v3/game_runtime_v3.test.ts)
- [v3/rail_ramp_viaduct_structure](../../tests/v3/rail_ramp_viaduct_structure.test.ts)
- [v3/runtime_bridge_contract](../../tests/v3/runtime_bridge_contract.test.ts)
- [v3/terrain_surface_consumers](../../tests/v3/terrain_surface_consumers.test.ts)
- [v3/unified_preview_and_domain](../../tests/v3/unified_preview_and_domain.test.ts)
- [v3_scene_builder_helpers](../../tests/v3_scene_builder_helpers.test.ts)
- [v3_scene_builder_populate](../../tests/v3_scene_builder_populate.test.ts)

## tests-road-centerline-evaluateedgecenterline

線形・交差点

- [barrier_zones](../../tests/barrier_zones.test.ts)
- [deck_profile](../../tests/deck_profile.test.ts)
- [edge_cut_and_merge](../../tests/edge_cut_and_merge.test.ts)
- [expressway_merge](../../tests/expressway_merge.test.ts)
- [lane_network](../../tests/lane_network.test.ts)
- [portal_legs](../../tests/portal_legs.test.ts)
- [rail_elevation_and_angle_lint](../../tests/rail_elevation_and_angle_lint.test.ts)
- [right_turn_and_yellow_markings](../../tests/right_turn_and_yellow_markings.test.ts)
- [right_turn_guide_geometry](../../tests/right_turn_guide_geometry.test.ts)
- [road_edge_elevation](../../tests/road_edge_elevation.test.ts)
- [road_graph_crossings](../../tests/road_graph_crossings.test.ts)
- [v3/cli_tools](../../tests/v3/cli_tools.test.ts)
- [v3/junction_ramp_and_viaduct](../../tests/v3/junction_ramp_and_viaduct.test.ts)
- [v3/road_centerline_and_manual_objects](../../tests/v3/road_centerline_and_manual_objects.test.ts)
- [v3/road_graph_normalize](../../tests/v3/road_graph_normalize.test.ts)
- [v3/runtime_bridge_topology](../../tests/v3/runtime_bridge_topology.test.ts)
- [viaduct_pillar_junctions](../../tests/viaduct_pillar_junctions.test.ts)

## tests-road-terrainsurface-terrainsurface

地形と路面の高さ

- [chunk_slopes](../../tests/chunk_slopes.test.ts)
- [deck_profile](../../tests/deck_profile.test.ts)
- [retaining_walls](../../tests/retaining_walls.test.ts)
- [river_bridges_and_banks](../../tests/river_bridges_and_banks.test.ts)
- [road_centerline_profile](../../tests/road_centerline_profile.test.ts)
- [road_edge_elevation](../../tests/road_edge_elevation.test.ts)
- [road_network_primitives](../../tests/road_network_primitives.test.ts)
- [road_rail_ribbons](../../tests/road_rail_ribbons.test.ts)
- [road_ribbons_and_junction_surfaces](../../tests/road_ribbons_and_junction_surfaces.test.ts)
- [road_terrain_lift](../../tests/road_terrain_lift.test.ts)
- [roadside_shape](../../tests/roadside_shape.test.ts)
- [roadside_slopes](../../tests/roadside_slopes.test.ts)
- [station_precinct_plan](../../tests/station_precinct_plan.test.ts)
- [station_supports](../../tests/station_supports.test.ts)
- [structure_block_placement](../../tests/structure_block_placement.test.ts)
- [structure_building_footprint](../../tests/structure_building_footprint.test.ts)
- [structure_ground_tiles](../../tests/structure_ground_tiles.test.ts)
- [structure_station_complex](../../tests/structure_station_complex.test.ts)
- [terrain_mesh_shapes](../../tests/terrain_mesh_shapes.test.ts)
- [terrain_surface_heights](../../tests/terrain_surface_heights.test.ts)
- [v3/junction_ramp_and_viaduct](../../tests/v3/junction_ramp_and_viaduct.test.ts)
- [v3/junction_variants_and_stations](../../tests/v3/junction_variants_and_stations.test.ts)
- [v3/retaining_wall_and_outlines](../../tests/v3/retaining_wall_and_outlines.test.ts)
- [walk_surface](../../tests/walk_surface.test.ts)

## tests-buildings-placement-placechunkblocks

区画・建物の配置

- [building_height_cap](../../tests/building_height_cap.test.ts)
- [building_variety](../../tests/building_variety.test.ts)
- [chunk_road_blocks](../../tests/chunk_road_blocks.test.ts)
- [crows](../../tests/crows.test.ts)
- [editor_zone_editing](../../tests/editor_zone_editing.test.ts)
- [forest_canopy](../../tests/forest_canopy.test.ts)
- [ground_edge_and_roadside_meshes](../../tests/ground_edge_and_roadside_meshes.test.ts)
- [ground_edges](../../tests/ground_edges.test.ts)
- [landmark_plan](../../tests/landmark_plan.test.ts)
- [landmark_rendering](../../tests/landmark_rendering.test.ts)
- [mesh_material_sharing_and_disposal](../../tests/mesh_material_sharing_and_disposal.test.ts)
- [night_glow_mesh](../../tests/night_glow_mesh.test.ts)
- [park_trees](../../tests/park_trees.test.ts)
- [parkingLots](../../tests/parkingLots.test.ts)
- [precompute_map_project](../../tests/precompute_map_project.test.ts)
- [rail_station](../../tests/rail_station.test.ts)
- [river_and_bridge](../../tests/river_and_bridge.test.ts)
- [rooftop_plan](../../tests/rooftop_plan.test.ts)
- [shibuya_extra](../../tests/shibuya_extra.test.ts)
- [shibuya_facade](../../tests/shibuya_facade.test.ts)
- [station_building_collision](../../tests/station_building_collision.test.ts)
- [street_dressing](../../tests/street_dressing.test.ts)
- [street_front](../../tests/street_front.test.ts)
- [street_trees](../../tests/street_trees.test.ts)
- [structure_block_placement](../../tests/structure_block_placement.test.ts)
- [subway_entrances](../../tests/subway_entrances.test.ts)
- [v3/building_collision_exact](../../tests/v3/building_collision_exact.test.ts)
- [v3/building_collision_tiles](../../tests/v3/building_collision_tiles.test.ts)
- [v3/building_side_signs](../../tests/v3/building_side_signs.test.ts)
- [v3/domain_architecture](../../tests/v3/domain_architecture.test.ts)
- [v3/dual_grid_water](../../tests/v3/dual_grid_water.test.ts)
- [v3/editor_layers_and_tools](../../tests/v3/editor_layers_and_tools.test.ts)
- [v3/junction_ramp_and_viaduct](../../tests/v3/junction_ramp_and_viaduct.test.ts)
- [v3/junction_variants_and_stations](../../tests/v3/junction_variants_and_stations.test.ts)
- [v3/procedural_mesh_builder](../../tests/v3/procedural_mesh_builder.test.ts)
- [v3/procedural_structures](../../tests/v3/procedural_structures.test.ts)
- [v3/rail_ramp_viaduct_structure](../../tests/v3/rail_ramp_viaduct_structure.test.ts)
- [v3/retaining_wall_and_outlines](../../tests/v3/retaining_wall_and_outlines.test.ts)
- [v3/road_zone_and_run_edge_cases](../../tests/v3/road_zone_and_run_edge_cases.test.ts)
- [v3/station_building_structure](../../tests/v3/station_building_structure.test.ts)
- [v4/v4_chunk_streamer_dressing](../../tests/v4/v4_chunk_streamer_dressing.test.ts)
- [wall_patterns](../../tests/wall_patterns.test.ts)
- [xray_player_height_cap](../../tests/xray_player_height_cap.test.ts)

## tests-buildings-buildingdesign-buildlayers

建物の種類・外形

- [building_lot_split](../../tests/building_lot_split.test.ts)
- [downtown_design_rules](../../tests/downtown_design_rules.test.ts)
- [wall_patterns](../../tests/wall_patterns.test.ts)
- [wall_relief](../../tests/wall_relief.test.ts)

## tests-buildings-proceduralmeshbuilder-buildproceduralbuildingsmesh

外壁・屋根・看板

- [building_outline_and_roof_materials](../../tests/building_outline_and_roof_materials.test.ts)
- [building_variety](../../tests/building_variety.test.ts)
- [mesh_material_sharing_and_disposal](../../tests/mesh_material_sharing_and_disposal.test.ts)
- [rooftop_layer](../../tests/rooftop_layer.test.ts)
- [shibuya_facade](../../tests/shibuya_facade.test.ts)
- [shibuya_visual_upgrades](../../tests/shibuya_visual_upgrades.test.ts)
- [v3/junction_ramp_and_viaduct](../../tests/v3/junction_ramp_and_viaduct.test.ts)
- [v3/procedural_mesh_attributes](../../tests/v3/procedural_mesh_attributes.test.ts)
- [v3/procedural_mesh_snapshot](../../tests/v3/procedural_mesh_snapshot.test.ts)
- [v3_scene_builder_populate](../../tests/v3_scene_builder_populate.test.ts)
- [wall_patterns](../../tests/wall_patterns.test.ts)
- [wall_relief](../../tests/wall_relief.test.ts)
- [window_glow](../../tests/window_glow.test.ts)

## tests-buildings-grassshellmesh-buildgrassclumpgroup

草の描画・間引き

- [mesh_material_sharing_and_disposal](../../tests/mesh_material_sharing_and_disposal.test.ts)
- [object_shadows](../../tests/object_shadows.test.ts)
- [v3/procedural_mesh_attributes](../../tests/v3/procedural_mesh_attributes.test.ts)
- [v3/procedural_mesh_builder](../../tests/v3/procedural_mesh_builder.test.ts)
- [v3/procedural_mesh_snapshot](../../tests/v3/procedural_mesh_snapshot.test.ts)

## tests-buildings-streetdressing

街路・樹木

- [entrance_spawn](../../tests/entrance_spawn.test.ts)
- [guardrail_posts_and_tree_pits](../../tests/guardrail_posts_and_tree_pits.test.ts)
- [kickboard_parking](../../tests/kickboard_parking.test.ts)
- [kickboard_wall_layout](../../tests/kickboard_wall_layout.test.ts)
- [knockable_instance_matrices](../../tests/knockable_instance_matrices.test.ts)
- [npc_spawn_points](../../tests/npc_spawn_points.test.ts)
- [street_dressing](../../tests/street_dressing.test.ts)
- [street_front](../../tests/street_front.test.ts)
- [street_furniture_shapes](../../tests/street_furniture_shapes.test.ts)
- [v3_scene_builder_helpers](../../tests/v3_scene_builder_helpers.test.ts)
- [v3_scene_builder_populate](../../tests/v3_scene_builder_populate.test.ts)
- [v4/v4_chunk_streamer_dressing](../../tests/v4/v4_chunk_streamer_dressing.test.ts)

## tests-buildings-facade-shapefacadering

壁面の模様と配色

- [shibuya_city_finish](../../tests/shibuya_city_finish.test.ts)
- [shibuya_facade](../../tests/shibuya_facade.test.ts)
- [wall_patterns](../../tests/wall_patterns.test.ts)
- [wall_relief](../../tests/wall_relief.test.ts)

## tests-buildings-crows-updatecrowflock

カラス・ハトの群れ

- [bird_schedule](../../tests/bird_schedule.test.ts)
- [crows](../../tests/crows.test.ts)
- [pigeon_sidewalk_height](../../tests/pigeon_sidewalk_height.test.ts)
- [pigeons](../../tests/pigeons.test.ts)

## tests-rail-raillines-buildraillinetracks

線路と運行経路

- [rail_elevation_and_angle_lint](../../tests/rail_elevation_and_angle_lint.test.ts)
- [rail_graph_geometry](../../tests/rail_graph_geometry.test.ts)
- [rail_station](../../tests/rail_station.test.ts)
- [train_run_audio](../../tests/train_run_audio.test.ts)
- [v3/elevated_network_restore](../../tests/v3/elevated_network_restore.test.ts)
- [v3/runtime_bridge_topology](../../tests/v3/runtime_bridge_topology.test.ts)

## tests-editor-previewcamerarig

3Dプレビューのカメラ

- [game_entry](../../tests/game_entry.test.ts)
- [preview_camera_pose](../../tests/preview_camera_pose.test.ts)
- [preview_camera_rig_values](../../tests/preview_camera_rig_values.test.ts)
- [preview_mobs](../../tests/preview_mobs.test.ts)
- [shared_module_boundaries](../../tests/shared_module_boundaries.test.ts)
