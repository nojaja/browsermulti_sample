<!-- npm run docs で自動生成。分類と代表テストは scripts/implementation_index.json で編集 -->

# 追加テスト候補

[機能別索引](INDEX.md)

## tests-rules-worldentities-initplacedvehicles

初期車両と配置枠の再出現

- 影響先 [actor_collision_and_avoidance](../../tests/actor_collision_and_avoidance.test.ts)
- 影響先 [biome_car_ratios](../../tests/biome_car_ratios.test.ts)
- 影響先 [biome_ped_counts](../../tests/biome_ped_counts.test.ts)
- 影響先 [biome_ped_override](../../tests/biome_ped_override.test.ts)
- 影響先 [bot_ai_behavior](../../tests/bot_ai_behavior.test.ts)
- 影響先 [camera_elevation](../../tests/camera_elevation.test.ts)
- 影響先 [car_thief_escape_route](../../tests/car_thief_escape_route.test.ts)
- 影響先 [carjack_door_animation](../../tests/carjack_door_animation.test.ts)
- 影響先 [casual_controls](../../tests/casual_controls.test.ts)
- 影響先 [character_actor](../../tests/character_actor.test.ts)
- 影響先 [character_stack_visuals](../../tests/character_stack_visuals.test.ts)
- 影響先 [chase_vfx_render](../../tests/chase_vfx_render.test.ts)
- 影響先 [combat_damage_states](../../tests/combat_damage_states.test.ts)
- 影響先 [combat_event_vfx_sync](../../tests/combat_event_vfx_sync.test.ts)
- 影響先 [combat_explosion](../../tests/combat_explosion.test.ts)
- 影響先 [combat_weapons](../../tests/combat_weapons.test.ts)
- 影響先 [entrance_spawn](../../tests/entrance_spawn.test.ts)
- 影響先 [explosion_vfx](../../tests/explosion_vfx.test.ts)
- 影響先 [expressway_traffic](../../tests/expressway_traffic.test.ts)
- 影響先 [gameapp_frame_update](../../tests/gameapp_frame_update.test.ts)
- 影響先 [gameapp_three_scene](../../tests/gameapp_three_scene.test.ts)
- 影響先 [kickboard_parking](../../tests/kickboard_parking.test.ts)
- 影響先 [kill_messages](../../tests/kill_messages.test.ts)
- 影響先 [knockable_system](../../tests/knockable_system.test.ts)
- 影響先 [left_hand_traffic](../../tests/left_hand_traffic.test.ts)
- 影響先 [molotov_vfx](../../tests/molotov_vfx.test.ts)
- 影響先 [muzzle_vfx](../../tests/muzzle_vfx.test.ts)
- 影響先 [new_vehicle_designs](../../tests/new_vehicle_designs.test.ts)
- 影響先 [npc_door_and_world_bounds](../../tests/npc_door_and_world_bounds.test.ts)
- 影響先 [npc_map_zones](../../tests/npc_map_zones.test.ts)
- 影響先 [npc_special_vehicles](../../tests/npc_special_vehicles.test.ts)
- 影響先 [npc_traffic_behavior](../../tests/npc_traffic_behavior.test.ts)
- 影響先 [npc_traffic_lane_rules](../../tests/npc_traffic_lane_rules.test.ts)
- 影響先 [npc_walk_and_ambience](../../tests/npc_walk_and_ambience.test.ts)
- 影響先 [police_wanted_ai](../../tests/police_wanted_ai.test.ts)
- 影響先 [police_wanted_arrest](../../tests/police_wanted_arrest.test.ts)
- 影響先 [preview_mobs](../../tests/preview_mobs.test.ts)
- 影響先 [roadblock_placement](../../tests/roadblock_placement.test.ts)
- 影響先 [scramble_crowd](../../tests/scramble_crowd.test.ts)
- 影響先 [sfx_assets_and_run_over](../../tests/sfx_assets_and_run_over.test.ts)
- 影響先 [slope_actor_motion](../../tests/slope_actor_motion.test.ts)
- 影響先 [slope_combinations](../../tests/slope_combinations.test.ts)
- 影響先 [spawn_visibility](../../tests/spawn_visibility.test.ts)
- 影響先 [sprite_stack_renderer](../../tests/sprite_stack_renderer.test.ts)
- 影響先 [tire_marks](../../tests/tire_marks.test.ts)
- 影響先 [tutorialSystem](../../tests/tutorialSystem.test.ts)
- 影響先 [ui_world_hud](../../tests/ui_world_hud.test.ts)
- 影響先 [v3/building_collision_exact](../../tests/v3/building_collision_exact.test.ts)
- 影響先 [v3/external_assets_and_v3_runtime](../../tests/v3/external_assets_and_v3_runtime.test.ts)
- 影響先 [v3/junction_variants_and_stations](../../tests/v3/junction_variants_and_stations.test.ts)
- 影響先 [v3/vehicle_drift_slip](../../tests/v3/vehicle_drift_slip.test.ts)
- 影響先 [vehicle_boarding_scenarios](../../tests/vehicle_boarding_scenarios.test.ts)
- 影響先 [vehicle_collision_and_jump](../../tests/vehicle_collision_and_jump.test.ts)
- 影響先 [vehicle_damage_rules](../../tests/vehicle_damage_rules.test.ts)
- 影響先 [vehicle_drift_and_engine_sound](../../tests/vehicle_drift_and_engine_sound.test.ts)
- 影響先 [vehicle_physics](../../tests/vehicle_physics.test.ts)
- 影響先 [vehicle_speed_durability](../../tests/vehicle_speed_durability.test.ts)
- 影響先 [vehicle_wreck](../../tests/vehicle_wreck.test.ts)
- 影響先 [wall_slide](../../tests/wall_slide.test.ts)
- 影響先 [world_state_foot_and_boarding](../../tests/world_state_foot_and_boarding.test.ts)
- 影響先 [world_state_player_rules](../../tests/world_state_player_rules.test.ts)
- 影響先 [world_v2](../../tests/world_v2.test.ts)

## tests-rules-mapcollisiongeometry-circleintersectsconvexpolygon

建物の角・擁壁と車両の接触

- 影響先 [barrier_zones](../../tests/barrier_zones.test.ts)
- 影響先 [map_collision_ground_steps](../../tests/map_collision_ground_steps.test.ts)
- 影響先 [map_collision_query](../../tests/map_collision_query.test.ts)
- 影響先 [station_building_collision](../../tests/station_building_collision.test.ts)
- 影響先 [v3/building_collision_exact](../../tests/v3/building_collision_exact.test.ts)
- 影響先 [v3/building_collision_tiles](../../tests/v3/building_collision_tiles.test.ts)
- 影響先 [v3/junction_ramp_and_viaduct](../../tests/v3/junction_ramp_and_viaduct.test.ts)
- 影響先 [v3/terrain_surface_consumers](../../tests/v3/terrain_surface_consumers.test.ts)
- 影響先 [v3/unified_preview_and_domain](../../tests/v3/unified_preview_and_domain.test.ts)

## tests-rules-hostlobby-readhostlobbysettings

ロビーの設定項目

- 入口 [lobby_screens](../../tests/lobby_screens.test.ts)
- 影響先 [lobby_state](../../tests/lobby_state.test.ts)
- 影響先 [lobby_state_rules](../../tests/lobby_state_rules.test.ts)
- 影響先 [preview_audio](../../tests/preview_audio.test.ts)
- 入口 [replay_ui_and_free_camera](../../tests/replay_ui_and_free_camera.test.ts)
- 影響先 [settings_and_result_screens](../../tests/settings_and_result_screens.test.ts)
- 影響先 [settings_zoom_and_map_links](../../tests/settings_zoom_and_map_links.test.ts)
- 影響先 [stored_settings_loading](../../tests/stored_settings_loading.test.ts)
- 影響先 [touch_control_modes](../../tests/touch_control_modes.test.ts)
- 影響先 [touch_control_plan_f](../../tests/touch_control_plan_f.test.ts)

## tests-rules-worldentities-worldstateoptions

ワールドの生成設定・依存関係

- 影響先 [bot_ai_controller_bounds_path](../../tests/bot_ai_controller_bounds_path.test.ts)
- 影響先 [bot_ai_controller_driving](../../tests/bot_ai_controller_driving.test.ts)
- 影響先 [bot_ai_controller_foot_decisions](../../tests/bot_ai_controller_foot_decisions.test.ts)
- 影響先 [bot_ai_controller_lane_goal](../../tests/bot_ai_controller_lane_goal.test.ts)
- 影響先 [bot_ai_controller_pickups_police](../../tests/bot_ai_controller_pickups_police.test.ts)
- 影響先 [bot_ai_controller_steering](../../tests/bot_ai_controller_steering.test.ts)
- 影響先 [bot_ai_controller_stuck_phase](../../tests/bot_ai_controller_stuck_phase.test.ts)
- 影響先 [bot_ai_controller_vehicle_decisions](../../tests/bot_ai_controller_vehicle_decisions.test.ts)
- 影響先 [bot_ai_navigation_and_combat](../../tests/bot_ai_navigation_and_combat.test.ts)
- 影響先 [bot_ai_stuck_and_hazard_avoidance](../../tests/bot_ai_stuck_and_hazard_avoidance.test.ts)
- 影響先 [bot_obstacle_jump_and_kickboard_switch](../../tests/bot_obstacle_jump_and_kickboard_switch.test.ts)
- 影響先 [bot_pathfinder_contract](../../tests/bot_pathfinder_contract.test.ts)
- 影響先 [bot_route_cost_and_fallback](../../tests/bot_route_cost_and_fallback.test.ts)
- 影響先 [bus_mission](../../tests/bus_mission.test.ts)
- 影響先 [combat_projectile_simulator](../../tests/combat_projectile_simulator.test.ts)
- 影響先 [combat_weapon_support](../../tests/combat_weapon_support.test.ts)
- 影響先 [expressway_driving_rules](../../tests/expressway_driving_rules.test.ts)
- 影響先 [expressway_spawner_rules](../../tests/expressway_spawner_rules.test.ts)
- 影響先 [expressway_traffic](../../tests/expressway_traffic.test.ts)
- 影響先 [front_wheel_steering](../../tests/front_wheel_steering.test.ts)
- 影響先 [kickboard_parking](../../tests/kickboard_parking.test.ts)
- 影響先 [lane_assist](../../tests/lane_assist.test.ts)
- 影響先 [lane_assist_values](../../tests/lane_assist_values.test.ts)
- 影響先 [lane_driver_boundaries](../../tests/lane_driver_boundaries.test.ts)
- 影響先 [lane_driver_routing](../../tests/lane_driver_routing.test.ts)
- 影響先 [lane_driver_rules](../../tests/lane_driver_rules.test.ts)
- 影響先 [lane_traffic](../../tests/lane_traffic.test.ts)
- 影響先 [mission_marker_frame](../../tests/mission_marker_frame.test.ts)
- 影響先 [mission_passengers](../../tests/mission_passengers.test.ts)
- 影響先 [mission_waiting_spot](../../tests/mission_waiting_spot.test.ts)
- 影響先 [npc_road_rules](../../tests/npc_road_rules.test.ts)
- 影響先 [npc_service_managers](../../tests/npc_service_managers.test.ts)
- 影響先 [npc_special_vehicles](../../tests/npc_special_vehicles.test.ts)
- 影響先 [npc_traffic_driving_states](../../tests/npc_traffic_driving_states.test.ts)
- 影響先 [occupant_exit](../../tests/occupant_exit.test.ts)
- 影響先 [pedestrian_exit_and_push_out](../../tests/pedestrian_exit_and_push_out.test.ts)
- 影響先 [pedestrian_road_escape_rules](../../tests/pedestrian_road_escape_rules.test.ts)
- 影響先 [pedestrian_spatial_dodge](../../tests/pedestrian_spatial_dodge.test.ts)
- 影響先 [pedestrian_walk_and_car_theft](../../tests/pedestrian_walk_and_car_theft.test.ts)
- 影響先 [peer_snapshot_lifecycle](../../tests/peer_snapshot_lifecycle.test.ts)
- 影響先 [police_dispatch_spawn_rules](../../tests/police_dispatch_spawn_rules.test.ts)
- 影響先 [police_dispatch_steering_rules](../../tests/police_dispatch_steering_rules.test.ts)
- 影響先 [police_pursuit_tactics](../../tests/police_pursuit_tactics.test.ts)
- 影響先 [police_pursuit_tactics_steps](../../tests/police_pursuit_tactics_steps.test.ts)
- 影響先 [rail_station](../../tests/rail_station.test.ts)
- 影響先 [renderer_vehicle_stack](../../tests/renderer_vehicle_stack.test.ts)
- 影響先 [renderer_vehicle_stack_sync](../../tests/renderer_vehicle_stack_sync.test.ts)
- 影響先 [right_turn_yield](../../tests/right_turn_yield.test.ts)
- 影響先 [right_turn_yield_rules](../../tests/right_turn_yield_rules.test.ts)
- 影響先 [skid_mark_system_precision](../../tests/skid_mark_system_precision.test.ts)
- 影響先 [traffic_avoidance](../../tests/traffic_avoidance.test.ts)
- 影響先 [traffic_driving_emergency](../../tests/traffic_driving_emergency.test.ts)
- 影響先 [traffic_driving_guards](../../tests/traffic_driving_guards.test.ts)
- 影響先 [traffic_driving_navigation](../../tests/traffic_driving_navigation.test.ts)
- 影響先 [traffic_driving_transit](../../tests/traffic_driving_transit.test.ts)
- 影響先 [traffic_obstacles](../../tests/traffic_obstacles.test.ts)
- 影響先 [traffic_spawner_vehicles](../../tests/traffic_spawner_vehicles.test.ts)
- 影響先 [trailer_articulation](../../tests/trailer_articulation.test.ts)
- 影響先 [trailer_articulation_geometry](../../tests/trailer_articulation_geometry.test.ts)
- 影響先 [train_rail_controller](../../tests/train_rail_controller.test.ts)
- 影響先 [train_tracks_and_chime](../../tests/train_tracks_and_chime.test.ts)
- 影響先 [vehicle_actor_reset](../../tests/vehicle_actor_reset.test.ts)
- 影響先 [vehicle_actor_rules](../../tests/vehicle_actor_rules.test.ts)
- 影響先 [vehicle_actor_timers](../../tests/vehicle_actor_timers.test.ts)
- 影響先 [vehicle_boarding](../../tests/vehicle_boarding.test.ts)
- 影響先 [vehicle_boarding_route](../../tests/vehicle_boarding_route.test.ts)
- 影響先 [vehicle_boarding_route_rules](../../tests/vehicle_boarding_route_rules.test.ts)
- 影響先 [vehicle_boarding_rules](../../tests/vehicle_boarding_rules.test.ts)
- 影響先 [vehicle_boarding_scenarios](../../tests/vehicle_boarding_scenarios.test.ts)
- 影響先 [vehicle_building_collision](../../tests/vehicle_building_collision.test.ts)
- 影響先 [vehicle_doors](../../tests/vehicle_doors.test.ts)
- 影響先 [vehicle_drive_controller_drive](../../tests/vehicle_drive_controller_drive.test.ts)
- 影響先 [vehicle_drive_controller_entry](../../tests/vehicle_drive_controller_entry.test.ts)
- 影響先 [vehicle_lean_and_levels](../../tests/vehicle_lean_and_levels.test.ts)
- 影響先 [vehicle_mission](../../tests/vehicle_mission.test.ts)
- 影響先 [vehicle_mission_bus_and_waiting](../../tests/vehicle_mission_bus_and_waiting.test.ts)
- 影響先 [vehicle_occupancy_damage](../../tests/vehicle_occupancy_damage.test.ts)
- 影響先 [vehicle_occupants](../../tests/vehicle_occupants.test.ts)
- 影響先 [vehicle_occupants_rules](../../tests/vehicle_occupants_rules.test.ts)
- 影響先 [vehicle_pair_contact](../../tests/vehicle_pair_contact.test.ts)
- 影響先 [vehicle_pair_damage](../../tests/vehicle_pair_damage.test.ts)
- 影響先 [vehicle_skid_and_damping](../../tests/vehicle_skid_and_damping.test.ts)
- 影響先 [vehicle_spawn_clearance_rules](../../tests/vehicle_spawn_clearance_rules.test.ts)
- 影響先 [vehicle_straight_and_sideways](../../tests/vehicle_straight_and_sideways.test.ts)
- 影響先 [vehicle_tank_and_controls](../../tests/vehicle_tank_and_controls.test.ts)
- 影響先 [vehicle_viaduct_barriers](../../tests/vehicle_viaduct_barriers.test.ts)
- 影響先 [world_and_vehicle_actor](../../tests/world_and_vehicle_actor.test.ts)

## tests-rules-gameapp

ゲーム本体の組み立て・試合の状態

- 影響先 [dist_audit](../../tests/dist_audit.test.ts)
- 入口 [gameapp_frame_update](../../tests/gameapp_frame_update.test.ts)
- 入口 [gameapp_input_and_shortcuts](../../tests/gameapp_input_and_shortcuts.test.ts)
- 入口 [gameapp_lobby_and_result](../../tests/gameapp_lobby_and_result.test.ts)
- 入口 [gameapp_loop_replay_debug](../../tests/gameapp_loop_replay_debug.test.ts)
- 入口 [gameapp_match_start_flow](../../tests/gameapp_match_start_flow.test.ts)
- 入口 [gameapp_rendering_and_lighting](../../tests/gameapp_rendering_and_lighting.test.ts)
- 入口 [gameapp_replay_seek](../../tests/gameapp_replay_seek.test.ts)
- 入口 [gameapp_resume_and_touch_return](../../tests/gameapp_resume_and_touch_return.test.ts)
- 入口 [gameapp_screens_and_hud](../../tests/gameapp_screens_and_hud.test.ts)
- 入口 [gameapp_three_scene](../../tests/gameapp_three_scene.test.ts)
- 入口 [gameapp_viewport_lifecycle](../../tests/gameapp_viewport_lifecycle.test.ts)
- 入口 [gameapp_warmup_and_aim](../../tests/gameapp_warmup_and_aim.test.ts)
- 入口 [guest_leave_match](../../tests/guest_leave_match.test.ts)
- 入口 [render_failure](../../tests/render_failure.test.ts)
- 入口 [touch_control_modes](../../tests/touch_control_modes.test.ts)
- 入口 [touch_control_plan_f](../../tests/touch_control_plan_f.test.ts)
- 入口 [ui_portrait_rotation](../../tests/ui_portrait_rotation.test.ts)

## tests-rules-gamerules-tick

時間切れ・勝敗

- 影響先 [gameapp_frame_update](../../tests/gameapp_frame_update.test.ts)
- 影響先 [gameapp_loop_replay_debug](../../tests/gameapp_loop_replay_debug.test.ts)
- 入口 [match_stats_rules](../../tests/match_stats_rules.test.ts)
- 影響先 [peer_world_sync_contract](../../tests/peer_world_sync_contract.test.ts)
- 入口 [replay_record_and_playback](../../tests/replay_record_and_playback.test.ts)
- 入口 [vehicle_pair_damage](../../tests/vehicle_pair_damage.test.ts)

## tests-rules-gamerules-recordkill

撃破・自滅の得点

- 入口 [combat_damage_crime_resolver](../../tests/combat_damage_crime_resolver.test.ts)
- 入口 [combat_projectile_simulator](../../tests/combat_projectile_simulator.test.ts)
- 入口 [combat_weapon_fire](../../tests/combat_weapon_fire.test.ts)
- 入口 [game_rules](../../tests/game_rules.test.ts)
- 入口 [game_rules_boundaries](../../tests/game_rules_boundaries.test.ts)
- 入口 [kill_messages](../../tests/kill_messages.test.ts)
- 入口 [match_stats_rules](../../tests/match_stats_rules.test.ts)
- 入口 [ui_score_hud](../../tests/ui_score_hud.test.ts)

## tests-rules-worldentities-moveactoronfoot

徒歩の移動と接触

- 影響先 [barrier_zones](../../tests/barrier_zones.test.ts)
- 影響先 [map_collision_clearance](../../tests/map_collision_clearance.test.ts)
- 影響先 [map_collision_ground_steps](../../tests/map_collision_ground_steps.test.ts)
- 影響先 [map_collision_query](../../tests/map_collision_query.test.ts)
- 影響先 [map_collision_terrain](../../tests/map_collision_terrain.test.ts)
- 影響先 [station_building_collision](../../tests/station_building_collision.test.ts)
- 影響先 [v3/building_collision_exact](../../tests/v3/building_collision_exact.test.ts)
- 影響先 [v3/building_collision_tiles](../../tests/v3/building_collision_tiles.test.ts)
- 影響先 [v3/junction_ramp_and_viaduct](../../tests/v3/junction_ramp_and_viaduct.test.ts)
- 影響先 [v3/terrain_surface_consumers](../../tests/v3/terrain_surface_consumers.test.ts)
- 影響先 [v3/unified_preview_and_domain](../../tests/v3/unified_preview_and_domain.test.ts)

## tests-rules-gamerandom

乱数の再現性

- 入口 [actor_collision_and_avoidance](../../tests/actor_collision_and_avoidance.test.ts)
- 入口 [biome_car_ratios](../../tests/biome_car_ratios.test.ts)
- 入口 [biome_ped_counts](../../tests/biome_ped_counts.test.ts)
- 入口 [biome_ped_override](../../tests/biome_ped_override.test.ts)
- 入口 [bot_ai_behavior](../../tests/bot_ai_behavior.test.ts)
- 入口 [bot_lane_router_optimal](../../tests/bot_lane_router_optimal.test.ts)
- 入口 [bus_mission](../../tests/bus_mission.test.ts)
- 入口 [camera_elevation](../../tests/camera_elevation.test.ts)
- 入口 [car_thief_escape_route](../../tests/car_thief_escape_route.test.ts)
- 入口 [carjack_door_animation](../../tests/carjack_door_animation.test.ts)
- 入口 [casual_controls](../../tests/casual_controls.test.ts)
- 入口 [character_actor](../../tests/character_actor.test.ts)
- 入口 [character_stack_visuals](../../tests/character_stack_visuals.test.ts)
- 入口 [chase_vfx_render](../../tests/chase_vfx_render.test.ts)
- 入口 [chunk_generation_lookup](../../tests/chunk_generation_lookup.test.ts)
- 入口 [combat_damage_states](../../tests/combat_damage_states.test.ts)
- 入口 [combat_event_vfx_sync](../../tests/combat_event_vfx_sync.test.ts)
- 入口 [combat_explosion](../../tests/combat_explosion.test.ts)
- 入口 [combat_weapons](../../tests/combat_weapons.test.ts)
- 入口 [entrance_spawn](../../tests/entrance_spawn.test.ts)
- 入口 [explosion_vfx](../../tests/explosion_vfx.test.ts)
- 入口 [expressway_traffic](../../tests/expressway_traffic.test.ts)
- 入口 [game_random](../../tests/game_random.test.ts)
- 入口 [gameapp_frame_update](../../tests/gameapp_frame_update.test.ts)
- 入口 [gameapp_three_scene](../../tests/gameapp_three_scene.test.ts)
- 入口 [kickboard_parking](../../tests/kickboard_parking.test.ts)
- 入口 [kill_messages](../../tests/kill_messages.test.ts)
- 入口 [knockable_system](../../tests/knockable_system.test.ts)
- 入口 [lag_history_lookup](../../tests/lag_history_lookup.test.ts)
- 入口 [lane_traffic](../../tests/lane_traffic.test.ts)
- 入口 [left_hand_traffic](../../tests/left_hand_traffic.test.ts)
- 入口 [map_linter_boundaries](../../tests/map_linter_boundaries.test.ts)
- 入口 [molotov_vfx](../../tests/molotov_vfx.test.ts)
- 入口 [muzzle_vfx](../../tests/muzzle_vfx.test.ts)
- 入口 [new_vehicle_designs](../../tests/new_vehicle_designs.test.ts)
- 入口 [night_glow_collection](../../tests/night_glow_collection.test.ts)
- 入口 [npc_door_and_world_bounds](../../tests/npc_door_and_world_bounds.test.ts)
- 入口 [npc_map_zones](../../tests/npc_map_zones.test.ts)
- 入口 [npc_special_vehicles](../../tests/npc_special_vehicles.test.ts)
- 入口 [npc_traffic_behavior](../../tests/npc_traffic_behavior.test.ts)
- 入口 [npc_traffic_lane_rules](../../tests/npc_traffic_lane_rules.test.ts)
- 入口 [npc_walk_and_ambience](../../tests/npc_walk_and_ambience.test.ts)
- 入口 [plateau_zoning_reference](../../tests/plateau_zoning_reference.test.ts)
- 入口 [police_wanted_ai](../../tests/police_wanted_ai.test.ts)
- 入口 [police_wanted_arrest](../../tests/police_wanted_arrest.test.ts)
- 入口 [preview_mobs](../../tests/preview_mobs.test.ts)
- 入口 [roadblock_placement](../../tests/roadblock_placement.test.ts)
- 入口 [scramble_crowd](../../tests/scramble_crowd.test.ts)
- 入口 [sfx_assets_and_run_over](../../tests/sfx_assets_and_run_over.test.ts)
- 入口 [slope_actor_motion](../../tests/slope_actor_motion.test.ts)
- 入口 [slope_combinations](../../tests/slope_combinations.test.ts)
- 入口 [spawn_visibility](../../tests/spawn_visibility.test.ts)
- 入口 [sprite_stack_renderer](../../tests/sprite_stack_renderer.test.ts)
- 入口 [tire_marks](../../tests/tire_marks.test.ts)
- 入口 [tutorialSystem](../../tests/tutorialSystem.test.ts)
- 入口 [ui_world_hud](../../tests/ui_world_hud.test.ts)
- 入口 [v3/building_collision_exact](../../tests/v3/building_collision_exact.test.ts)
- 入口 [v3/external_assets_and_v3_runtime](../../tests/v3/external_assets_and_v3_runtime.test.ts)
- 入口 [v3/junction_variants_and_stations](../../tests/v3/junction_variants_and_stations.test.ts)
- 入口 [v3/vehicle_drift_slip](../../tests/v3/vehicle_drift_slip.test.ts)
- 入口 [vehicle_boarding_scenarios](../../tests/vehicle_boarding_scenarios.test.ts)
- 入口 [vehicle_collision_and_jump](../../tests/vehicle_collision_and_jump.test.ts)
- 入口 [vehicle_damage_rules](../../tests/vehicle_damage_rules.test.ts)
- 入口 [vehicle_drift_and_engine_sound](../../tests/vehicle_drift_and_engine_sound.test.ts)
- 入口 [vehicle_lamps_and_ground_pose](../../tests/vehicle_lamps_and_ground_pose.test.ts)
- 入口 [vehicle_mission](../../tests/vehicle_mission.test.ts)
- 入口 [vehicle_pair_contact](../../tests/vehicle_pair_contact.test.ts)
- 入口 [vehicle_physics](../../tests/vehicle_physics.test.ts)
- 入口 [vehicle_speed_durability](../../tests/vehicle_speed_durability.test.ts)
- 入口 [vehicle_wreck](../../tests/vehicle_wreck.test.ts)
- 入口 [wall_slide](../../tests/wall_slide.test.ts)
- 入口 [world_state_foot_and_boarding](../../tests/world_state_foot_and_boarding.test.ts)
- 入口 [world_state_lifecycle](../../tests/world_state_lifecycle.test.ts)
- 入口 [world_state_player_rules](../../tests/world_state_player_rules.test.ts)
- 入口 [world_state_wiring](../../tests/world_state_wiring.test.ts)
- 入口 [world_v2](../../tests/world_v2.test.ts)

## tests-rules-settingsandresultscreens-rendersettingsscreen

設定画面・結果画面

- 影響先 [casual_controls](../../tests/casual_controls.test.ts)
- 影響先 [gamepad_controls](../../tests/gamepad_controls.test.ts)
- 影響先 [input_device_contract](../../tests/input_device_contract.test.ts)
- 影響先 [lobby_screens](../../tests/lobby_screens.test.ts)
- 影響先 [mouse_aim_and_help_rows](../../tests/mouse_aim_and_help_rows.test.ts)
- 影響先 [preview_audio](../../tests/preview_audio.test.ts)
- 入口 [replay_ui_and_free_camera](../../tests/replay_ui_and_free_camera.test.ts)
- 影響先 [storage](../../tests/storage.test.ts)
- 影響先 [stored_settings_loading](../../tests/stored_settings_loading.test.ts)
- 影響先 [touch_control_modes](../../tests/touch_control_modes.test.ts)
- 影響先 [touch_control_plan_f](../../tests/touch_control_plan_f.test.ts)
- 影響先 [ui_host_lobby](../../tests/ui_host_lobby.test.ts)

## tests-rules-characteractor-playeractor

人物の状態・所持武器

- 入口 [bus_mission](../../tests/bus_mission.test.ts)
- 入口 [character_actor_z_physics](../../tests/character_actor_z_physics.test.ts)
- 入口 [character_stack_visuals](../../tests/character_stack_visuals.test.ts)
- 入口 [combat_weapon_fire](../../tests/combat_weapon_fire.test.ts)
- 影響先 [knockable_system](../../tests/knockable_system.test.ts)
- 入口 [map_collision_spawn_visibility](../../tests/map_collision_spawn_visibility.test.ts)
- 入口 [npc_pedestrian_lifecycle](../../tests/npc_pedestrian_lifecycle.test.ts)
- 入口 [occupant_exit](../../tests/occupant_exit.test.ts)
- 入口 [pedestrian_walk_and_car_theft](../../tests/pedestrian_walk_and_car_theft.test.ts)
- 入口 [peer_snapshot_lifecycle](../../tests/peer_snapshot_lifecycle.test.ts)
- 影響先 [peer_sync](../../tests/peer_sync.test.ts)
- 影響先 [peer_world_sync_contract](../../tests/peer_world_sync_contract.test.ts)
- 入口 [player_weapon_input](../../tests/player_weapon_input.test.ts)
- 入口 [renderer_character_stack](../../tests/renderer_character_stack.test.ts)
- 入口 [sprite_palette](../../tests/sprite_palette.test.ts)
- 入口 [tutorialSystem](../../tests/tutorialSystem.test.ts)
- 入口 [vehicle_boarding](../../tests/vehicle_boarding.test.ts)
- 入口 [vehicle_boarding_route](../../tests/vehicle_boarding_route.test.ts)
- 入口 [vehicle_boarding_route_rules](../../tests/vehicle_boarding_route_rules.test.ts)
- 入口 [vehicle_boarding_rules](../../tests/vehicle_boarding_rules.test.ts)
- 入口 [vehicle_doors](../../tests/vehicle_doors.test.ts)
- 入口 [vehicle_mission](../../tests/vehicle_mission.test.ts)
- 影響先 [vehicle_mission_sync](../../tests/vehicle_mission_sync.test.ts)
- 入口 [vehicle_occupants](../../tests/vehicle_occupants.test.ts)
- 入口 [vehicle_occupants_rules](../../tests/vehicle_occupants_rules.test.ts)
- 入口 [wall_slide](../../tests/wall_slide.test.ts)
- 入口 [world_and_vehicle_actor](../../tests/world_and_vehicle_actor.test.ts)

## tests-input-hud-touchcontrolmode-normalizetouchcontrolmode

タッチ操作方式の復元とボタン表示

- 影響先 [gameapp_viewport_lifecycle](../../tests/gameapp_viewport_lifecycle.test.ts)
- 影響先 [touch_buttons_and_ios_audio](../../tests/touch_buttons_and_ios_audio.test.ts)
- 影響先 [touch_overlay_vehicle_buttons](../../tests/touch_overlay_vehicle_buttons.test.ts)
- 影響先 [ui_portrait_rotation](../../tests/ui_portrait_rotation.test.ts)

## tests-input-hud-inputmanager-samplestate

入力の割り当て

- 入口 [background_frames](../../tests/background_frames.test.ts)
- 影響先 [binary_protocol](../../tests/binary_protocol.test.ts)
- 影響先 [bot_ai_behavior](../../tests/bot_ai_behavior.test.ts)
- 影響先 [bot_ai_controller_combat](../../tests/bot_ai_controller_combat.test.ts)
- 影響先 [bot_ai_controller_driving](../../tests/bot_ai_controller_driving.test.ts)
- 影響先 [bot_ai_controller_foot_decisions](../../tests/bot_ai_controller_foot_decisions.test.ts)
- 影響先 [bot_ai_controller_on_foot](../../tests/bot_ai_controller_on_foot.test.ts)
- 影響先 [bot_ai_controller_pickups_police](../../tests/bot_ai_controller_pickups_police.test.ts)
- 影響先 [bot_ai_controller_steering](../../tests/bot_ai_controller_steering.test.ts)
- 影響先 [bot_ai_controller_vehicle_decisions](../../tests/bot_ai_controller_vehicle_decisions.test.ts)
- 影響先 [bot_ai_lane_and_escape](../../tests/bot_ai_lane_and_escape.test.ts)
- 影響先 [bot_ai_mission_approach_and_lane](../../tests/bot_ai_mission_approach_and_lane.test.ts)
- 影響先 [bot_ai_navigation_and_combat](../../tests/bot_ai_navigation_and_combat.test.ts)
- 影響先 [bot_ai_police_and_proximity](../../tests/bot_ai_police_and_proximity.test.ts)
- 影響先 [bot_ai_score_strategy_integration](../../tests/bot_ai_score_strategy_integration.test.ts)
- 影響先 [bot_ai_steering_and_aim_stability](../../tests/bot_ai_steering_and_aim_stability.test.ts)
- 影響先 [bot_ai_stuck_and_hazard_avoidance](../../tests/bot_ai_stuck_and_hazard_avoidance.test.ts)
- 影響先 [bot_obstacle_jump_and_kickboard_switch](../../tests/bot_obstacle_jump_and_kickboard_switch.test.ts)
- 影響先 [bot_ranged_combat](../../tests/bot_ranged_combat.test.ts)
- 影響先 [bot_route_cost_and_fallback](../../tests/bot_route_cost_and_fallback.test.ts)
- 影響先 [bot_vehicle_stuck_and_steering](../../tests/bot_vehicle_stuck_and_steering.test.ts)
- 入口 [casual_controls](../../tests/casual_controls.test.ts)
- 影響先 [combat_damage_states](../../tests/combat_damage_states.test.ts)
- 影響先 [combat_explosion](../../tests/combat_explosion.test.ts)
- 影響先 [combat_weapons](../../tests/combat_weapons.test.ts)
- 影響先 [controls_behavior](../../tests/controls_behavior.test.ts)
- 影響先 [front_wheel_steering](../../tests/front_wheel_steering.test.ts)
- 入口 [gameapp_frame_update](../../tests/gameapp_frame_update.test.ts)
- 影響先 [gameapp_input_and_shortcuts](../../tests/gameapp_input_and_shortcuts.test.ts)
- 入口 [gameapp_loop_replay_debug](../../tests/gameapp_loop_replay_debug.test.ts)
- 影響先 [gameapp_ui_wiring](../../tests/gameapp_ui_wiring.test.ts)
- 入口 [input_device_contract](../../tests/input_device_contract.test.ts)
- 入口 [input_state_rules](../../tests/input_state_rules.test.ts)
- 影響先 [lane_assist](../../tests/lane_assist.test.ts)
- 影響先 [match_audio_director](../../tests/match_audio_director.test.ts)
- 影響先 [match_audio_vehicles_and_signals](../../tests/match_audio_vehicles_and_signals.test.ts)
- 影響先 [molotov_vfx](../../tests/molotov_vfx.test.ts)
- 影響先 [mouse_aim_and_help_rows](../../tests/mouse_aim_and_help_rows.test.ts)
- 影響先 [muzzle_vfx](../../tests/muzzle_vfx.test.ts)
- 入口 [new_vehicle_designs](../../tests/new_vehicle_designs.test.ts)
- 影響先 [npc_special_vehicles](../../tests/npc_special_vehicles.test.ts)
- 影響先 [npc_traffic_behavior](../../tests/npc_traffic_behavior.test.ts)
- 影響先 [player_foot_input](../../tests/player_foot_input.test.ts)
- 影響先 [player_weapon_input](../../tests/player_weapon_input.test.ts)
- 影響先 [proto_bike](../../tests/proto_bike.test.ts)
- 影響先 [tire_marks](../../tests/tire_marks.test.ts)
- 入口 [touch_buttons_and_ios_audio](../../tests/touch_buttons_and_ios_audio.test.ts)
- 入口 [touch_control_modes](../../tests/touch_control_modes.test.ts)
- 入口 [touch_control_plan_f](../../tests/touch_control_plan_f.test.ts)
- 影響先 [touch_overlay](../../tests/touch_overlay.test.ts)
- 影響先 [trailer_articulation](../../tests/trailer_articulation.test.ts)
- 入口 [tutorialInput](../../tests/tutorialInput.test.ts)
- 影響先 [tutorialSystem](../../tests/tutorialSystem.test.ts)
- 入口 [ui_portrait_rotation](../../tests/ui_portrait_rotation.test.ts)
- 影響先 [v3/junction_variants_and_stations](../../tests/v3/junction_variants_and_stations.test.ts)
- 影響先 [vehicle_boarding_route](../../tests/vehicle_boarding_route.test.ts)
- 影響先 [vehicle_boarding_scenarios](../../tests/vehicle_boarding_scenarios.test.ts)
- 影響先 [vehicle_collision_and_jump](../../tests/vehicle_collision_and_jump.test.ts)
- 影響先 [vehicle_drive_controller_drive](../../tests/vehicle_drive_controller_drive.test.ts)
- 影響先 [vehicle_gadgets_and_crusher](../../tests/vehicle_gadgets_and_crusher.test.ts)
- 影響先 [vehicle_mission](../../tests/vehicle_mission.test.ts)
- 影響先 [vehicle_physics](../../tests/vehicle_physics.test.ts)
- 影響先 [vehicle_physics_update](../../tests/vehicle_physics_update.test.ts)
- 影響先 [vehicle_tank_and_controls](../../tests/vehicle_tank_and_controls.test.ts)
- 影響先 [vehicle_wreck](../../tests/vehicle_wreck.test.ts)
- 影響先 [wanted_police_vehicle_attack](../../tests/wanted_police_vehicle_attack.test.ts)
- 影響先 [world_state](../../tests/world_state.test.ts)
- 影響先 [world_state_foot_and_boarding](../../tests/world_state_foot_and_boarding.test.ts)
- 影響先 [world_state_player_rules](../../tests/world_state_player_rules.test.ts)
- 影響先 [world_state_player_update](../../tests/world_state_player_update.test.ts)
- 影響先 [world_v2](../../tests/world_v2.test.ts)

## tests-input-hud-gamescenelighting-updatemouseaim

マウス照準

- 影響先 [gameapp_input_and_shortcuts](../../tests/gameapp_input_and_shortcuts.test.ts)
- 影響先 [gameapp_ui_wiring](../../tests/gameapp_ui_wiring.test.ts)
- 影響先 [gamepad_controls](../../tests/gamepad_controls.test.ts)
- 影響先 [input](../../tests/input.test.ts)
- 影響先 [input_device_contract](../../tests/input_device_contract.test.ts)
- 影響先 [input_state_rules](../../tests/input_state_rules.test.ts)
- 影響先 [mouse_aim_and_help_rows](../../tests/mouse_aim_and_help_rows.test.ts)
- 影響先 [touch_control_modes](../../tests/touch_control_modes.test.ts)
- 影響先 [tutorialInput](../../tests/tutorialInput.test.ts)

## tests-input-hud-touchoverlay

タッチ配置・操作方式

- 入口 [gameapp_viewport_lifecycle](../../tests/gameapp_viewport_lifecycle.test.ts)
- 入口 [touch_buttons_and_ios_audio](../../tests/touch_buttons_and_ios_audio.test.ts)
- 入口 [touch_control_modes](../../tests/touch_control_modes.test.ts)
- 入口 [touch_overlay](../../tests/touch_overlay.test.ts)
- 入口 [touch_overlay_vehicle_buttons](../../tests/touch_overlay_vehicle_buttons.test.ts)
- 影響先 [ui_orientation](../../tests/ui_orientation.test.ts)
- 入口 [vpad_layout](../../tests/vpad_layout.test.ts)

## tests-input-hud-inputmanager-playerinputstate

ゲスト入力の項目追加

- 入口 [bot_ai_controller_bounds_path](../../tests/bot_ai_controller_bounds_path.test.ts)
- 入口 [bot_ai_controller_combat](../../tests/bot_ai_controller_combat.test.ts)
- 入口 [bot_ai_controller_foot_decisions](../../tests/bot_ai_controller_foot_decisions.test.ts)
- 入口 [bot_ai_controller_lane_goal](../../tests/bot_ai_controller_lane_goal.test.ts)
- 入口 [bot_ai_controller_pickups_police](../../tests/bot_ai_controller_pickups_police.test.ts)
- 入口 [bot_ai_controller_steering](../../tests/bot_ai_controller_steering.test.ts)
- 入口 [bot_ai_controller_stuck_phase](../../tests/bot_ai_controller_stuck_phase.test.ts)
- 入口 [bot_ai_controller_vehicle_decisions](../../tests/bot_ai_controller_vehicle_decisions.test.ts)
- 入口 [bot_obstacle_jump_and_kickboard_switch](../../tests/bot_obstacle_jump_and_kickboard_switch.test.ts)
- 入口 [bot_target_selection_stability](../../tests/bot_target_selection_stability.test.ts)
- 影響先 [gameapp_loop_replay_debug](../../tests/gameapp_loop_replay_debug.test.ts)
- 入口 [match_audio_vehicles_and_signals](../../tests/match_audio_vehicles_and_signals.test.ts)
- 影響先 [network](../../tests/network.test.ts)
- 入口 [vehicle_drive_controller_drive](../../tests/vehicle_drive_controller_drive.test.ts)

## tests-input-hud-matchhudlayer-creatematchhudlayer

HUDの項目追加

- 入口 [gameapp_frame_update](../../tests/gameapp_frame_update.test.ts)
- 入口 [gameapp_input_and_shortcuts](../../tests/gameapp_input_and_shortcuts.test.ts)
- 入口 [gameapp_loop_replay_debug](../../tests/gameapp_loop_replay_debug.test.ts)
- 入口 [gameapp_match_start_flow](../../tests/gameapp_match_start_flow.test.ts)
- 入口 [gameapp_screens_and_hud](../../tests/gameapp_screens_and_hud.test.ts)
- 入口 [gameapp_ui_wiring](../../tests/gameapp_ui_wiring.test.ts)
- 入口 [gameapp_viewport_lifecycle](../../tests/gameapp_viewport_lifecycle.test.ts)
- 入口 [render_failure](../../tests/render_failure.test.ts)

## tests-input-hud-matchhudlayer-bindhotbarinput

武器欄のタップ・スワイプ

- 影響先 [casual_controls](../../tests/casual_controls.test.ts)
- 影響先 [gameapp_frame_update](../../tests/gameapp_frame_update.test.ts)
- 影響先 [gameapp_input_and_shortcuts](../../tests/gameapp_input_and_shortcuts.test.ts)
- 影響先 [gameapp_loop_replay_debug](../../tests/gameapp_loop_replay_debug.test.ts)
- 影響先 [gameapp_match_start_flow](../../tests/gameapp_match_start_flow.test.ts)
- 影響先 [gameapp_viewport_lifecycle](../../tests/gameapp_viewport_lifecycle.test.ts)
- 影響先 [input](../../tests/input.test.ts)
- 影響先 [input_device_contract](../../tests/input_device_contract.test.ts)
- 影響先 [input_state_rules](../../tests/input_state_rules.test.ts)
- 影響先 [render_failure](../../tests/render_failure.test.ts)
- 入口 [touch_control_modes](../../tests/touch_control_modes.test.ts)
- 入口 [ui_score_and_notices](../../tests/ui_score_and_notices.test.ts)
- 入口 [ui_score_hud](../../tests/ui_score_hud.test.ts)

## tests-input-hud-scorehudcontroller-settargetscore

得点・頭上表示・地図

- 入口 [contact_ao](../../tests/contact_ao.test.ts)
- 影響先 [match_hud_updater](../../tests/match_hud_updater.test.ts)
- 影響先 [minimap](../../tests/minimap.test.ts)
- 影響先 [opponent_indicators](../../tests/opponent_indicators.test.ts)
- 影響先 [peer_sync](../../tests/peer_sync.test.ts)
- 入口 [touch_control_modes](../../tests/touch_control_modes.test.ts)
- 入口 [ui_overlay_reuse](../../tests/ui_overlay_reuse.test.ts)
- 入口 [ui_pointer_and_world_hud](../../tests/ui_pointer_and_world_hud.test.ts)
- 影響先 [ui_popup_and_hotbar_contract](../../tests/ui_popup_and_hotbar_contract.test.ts)
- 影響先 [ui_radar_indicator](../../tests/ui_radar_indicator.test.ts)
- 入口 [ui_world_hud](../../tests/ui_world_hud.test.ts)

## tests-weapon-gameconfig-parseweaponspecs

武器ID・性能

- 影響先 [combat_deck_levels](../../tests/combat_deck_levels.test.ts)
- 影響先 [combat_fire_spread_and_pickup](../../tests/combat_fire_spread_and_pickup.test.ts)
- 影響先 [combat_projectile_simulator](../../tests/combat_projectile_simulator.test.ts)
- 影響先 [combat_weapon_fire](../../tests/combat_weapon_fire.test.ts)
- 影響先 [constants](../../tests/constants.test.ts)
- 影響先 [pedestrian_combat_ai](../../tests/pedestrian_combat_ai.test.ts)
- 影響先 [ui_score_and_notices](../../tests/ui_score_and_notices.test.ts)

## tests-weapon-damageandcrimeresolver-damageplayer

被弾・死亡

- 影響先 [combat_projectile_simulator](../../tests/combat_projectile_simulator.test.ts)
- 影響先 [combat_weapon_fire](../../tests/combat_weapon_fire.test.ts)
- 影響先 [game_rules](../../tests/game_rules.test.ts)
- 影響先 [game_rules_boundaries](../../tests/game_rules_boundaries.test.ts)
- 影響先 [game_rules_wanted_bounty](../../tests/game_rules_wanted_bounty.test.ts)
- 影響先 [kill_messages](../../tests/kill_messages.test.ts)
- 影響先 [match_stats_rules](../../tests/match_stats_rules.test.ts)
- 影響先 [ui_score_hud](../../tests/ui_score_hud.test.ts)

## tests-vehicle-gameconfig-parsevehiclespecs

車種・パラメータ追加

- 影響先 [peer_snapshot_lifecycle](../../tests/peer_snapshot_lifecycle.test.ts)
- 影響先 [vehicle_actor_timers](../../tests/vehicle_actor_timers.test.ts)
- 入口 [vehicle_doors](../../tests/vehicle_doors.test.ts)
- 入口 [vehicle_drivetrain_steps](../../tests/vehicle_drivetrain_steps.test.ts)
- 入口 [vehicle_music](../../tests/vehicle_music.test.ts)
- 影響先 [vehicle_skid_and_damping](../../tests/vehicle_skid_and_damping.test.ts)
- 影響先 [world_and_vehicle_actor](../../tests/world_and_vehicle_actor.test.ts)

## tests-vehicle-vehicledriveandweapons-beginenterorexit

乗降・座席

- 入口 [kickboard](../../tests/kickboard.test.ts)
- 影響先 [occupant_exit](../../tests/occupant_exit.test.ts)
- 入口 [renderer_character_stack](../../tests/renderer_character_stack.test.ts)
- 影響先 [vehicle_actor_timers](../../tests/vehicle_actor_timers.test.ts)
- 入口 [vehicle_boarding](../../tests/vehicle_boarding.test.ts)
- 入口 [vehicle_boarding_route](../../tests/vehicle_boarding_route.test.ts)
- 影響先 [vehicle_boarding_route_rules](../../tests/vehicle_boarding_route_rules.test.ts)
- 入口 [vehicle_boarding_rules](../../tests/vehicle_boarding_rules.test.ts)
- 影響先 [vehicle_doors](../../tests/vehicle_doors.test.ts)
- 影響先 [vehicle_occupants](../../tests/vehicle_occupants.test.ts)
- 影響先 [world_and_vehicle_actor](../../tests/world_and_vehicle_actor.test.ts)

## tests-vehicle-vehicledriveandweapons-drivevehicle

加速・旋回・変速

- 影響先 [front_wheel_steering](../../tests/front_wheel_steering.test.ts)
- 入口 [lane_assist](../../tests/lane_assist.test.ts)
- 影響先 [lane_assist_values](../../tests/lane_assist_values.test.ts)
- 影響先 [sound_model_values](../../tests/sound_model_values.test.ts)
- 影響先 [vehicle_drivetrain_and_audio](../../tests/vehicle_drivetrain_and_audio.test.ts)
- 影響先 [vehicle_physics_update](../../tests/vehicle_physics_update.test.ts)
- 影響先 [vehicle_skid_and_damping](../../tests/vehicle_skid_and_damping.test.ts)
- 影響先 [vehicle_tank_and_controls](../../tests/vehicle_tank_and_controls.test.ts)

## tests-vehicle-trailerarticulation

牽引・切り離し

- 影響先 [npc_traffic_avoidance](../../tests/npc_traffic_avoidance.test.ts)
- 影響先 [traffic_avoidance](../../tests/traffic_avoidance.test.ts)
- 入口 [trailer_articulation_geometry](../../tests/trailer_articulation_geometry.test.ts)
- 入口 [vehicle_boarding_route](../../tests/vehicle_boarding_route.test.ts)
- 入口 [vehicle_pair_contact](../../tests/vehicle_pair_contact.test.ts)
- 入口 [vehicle_physics_update](../../tests/vehicle_physics_update.test.ts)

## tests-vehicle-vehicleobbgeometry-computevehicleobbcontact

車体の矩形と接触の幾何

- 入口 [police_wanted_arrest](../../tests/police_wanted_arrest.test.ts)
- 影響先 [vehicle_boarding](../../tests/vehicle_boarding.test.ts)
- 入口 [vehicle_building_collision](../../tests/vehicle_building_collision.test.ts)
- 入口 [vehicle_collision_and_jump](../../tests/vehicle_collision_and_jump.test.ts)
- 入口 [vehicle_pair_contact](../../tests/vehicle_pair_contact.test.ts)

## tests-vehicle-vehicleboardingmotion-sampleboardingpose

乗降の姿勢・ドアの動き

- 影響先 [character_stack_visuals](../../tests/character_stack_visuals.test.ts)
- 影響先 [kickboard](../../tests/kickboard.test.ts)
- 影響先 [occupant_exit](../../tests/occupant_exit.test.ts)
- 影響先 [renderer_character_stack](../../tests/renderer_character_stack.test.ts)
- 影響先 [sprite_palette](../../tests/sprite_palette.test.ts)
- 影響先 [vehicle_boarding](../../tests/vehicle_boarding.test.ts)
- 影響先 [vehicle_boarding_route](../../tests/vehicle_boarding_route.test.ts)
- 影響先 [vehicle_boarding_rules](../../tests/vehicle_boarding_rules.test.ts)
- 影響先 [vehicle_doors](../../tests/vehicle_doors.test.ts)

## tests-vehicle-mission-missionrules-resolvemissionmodeforvehicle

対象車種・開始と中断

- 入口 [bus_mission](../../tests/bus_mission.test.ts)
- 影響先 [match_hud_updater](../../tests/match_hud_updater.test.ts)
- 入口 [mission_waiting_spot](../../tests/mission_waiting_spot.test.ts)
- 入口 [vehicle_mission](../../tests/vehicle_mission.test.ts)
- 入口 [vehicle_mission_bus_and_waiting](../../tests/vehicle_mission_bus_and_waiting.test.ts)
- 影響先 [vehicle_mission_sync](../../tests/vehicle_mission_sync.test.ts)

## tests-vehicle-mission-busmissions-stepbusmission

バス停・乗客

- 影響先 [bus_mission](../../tests/bus_mission.test.ts)
- 影響先 [bus_stops](../../tests/bus_stops.test.ts)
- 影響先 [road_lane_and_junction_marks](../../tests/road_lane_and_junction_marks.test.ts)
- 影響先 [sign_and_parking_meshes](../../tests/sign_and_parking_meshes.test.ts)
- 影響先 [vehicle_mission_bus_and_waiting](../../tests/vehicle_mission_bus_and_waiting.test.ts)

## tests-vehicle-mission-missionmarkerframe-isatmissiondestination

到着判定・マーカー

- 影響先 [bot_ai_controller_stuck_phase](../../tests/bot_ai_controller_stuck_phase.test.ts)
- 影響先 [bot_ai_controller_vehicle_decisions](../../tests/bot_ai_controller_vehicle_decisions.test.ts)
- 影響先 [bot_decision_rules_boundary](../../tests/bot_decision_rules_boundary.test.ts)
- 影響先 [mission_waiting_spot](../../tests/mission_waiting_spot.test.ts)

## tests-tutorial-tutorialschema

目標・ステップ追加

- 入口 [controllerGlyphs](../../tests/controllerGlyphs.test.ts)
- 入口 [editor_2d_renderer](../../tests/editor_2d_renderer.test.ts)
- 入口 [editor_tutorial_panel](../../tests/editor_tutorial_panel.test.ts)
- 入口 [tutorialHud](../../tests/tutorialHud.test.ts)

## tests-bot-botaicontroller-computebotinput

行動の優先順位

- 入口 [bot_ai_lane_and_escape](../../tests/bot_ai_lane_and_escape.test.ts)
- 入口 [bot_ai_mission_approach_and_lane](../../tests/bot_ai_mission_approach_and_lane.test.ts)
- 入口 [bot_ai_navigation_and_combat](../../tests/bot_ai_navigation_and_combat.test.ts)
- 入口 [bot_ai_police_and_proximity](../../tests/bot_ai_police_and_proximity.test.ts)
- 入口 [bot_ai_score_strategy_integration](../../tests/bot_ai_score_strategy_integration.test.ts)
- 入口 [bot_ai_steering_and_aim_stability](../../tests/bot_ai_steering_and_aim_stability.test.ts)
- 入口 [bot_ai_stuck_and_hazard_avoidance](../../tests/bot_ai_stuck_and_hazard_avoidance.test.ts)
- 入口 [bot_attack_response](../../tests/bot_attack_response.test.ts)
- 入口 [bot_goal_debug_overlay](../../tests/bot_goal_debug_overlay.test.ts)
- 入口 [bot_obstacle_jump_and_kickboard_switch](../../tests/bot_obstacle_jump_and_kickboard_switch.test.ts)
- 影響先 [ui_debug_panels](../../tests/ui_debug_panels.test.ts)
- 入口 [vehicle_mission](../../tests/vehicle_mission.test.ts)

## tests-bot-botscorestrategy-decidescorestrategy

スコア戦・個体差

- 入口 [bot_decision_rules_boundary](../../tests/bot_decision_rules_boundary.test.ts)
- 影響先 [bot_goal_debug_overlay](../../tests/bot_goal_debug_overlay.test.ts)
- 影響先 [bot_goal_stack](../../tests/bot_goal_stack.test.ts)
- 影響先 [bot_score_strategist](../../tests/bot_score_strategist.test.ts)

## tests-bot-botpathfinder-findpath

徒歩経路・障害物

- 入口 [bot_ai_controller_vehicle_decisions](../../tests/bot_ai_controller_vehicle_decisions.test.ts)
- 入口 [bot_ai_navigation_and_combat](../../tests/bot_ai_navigation_and_combat.test.ts)
- 入口 [bot_ai_steering_and_aim_stability](../../tests/bot_ai_steering_and_aim_stability.test.ts)
- 入口 [bot_ai_stuck_and_hazard_avoidance](../../tests/bot_ai_stuck_and_hazard_avoidance.test.ts)
- 入口 [bot_pathfinder](../../tests/bot_pathfinder.test.ts)
- 入口 [bot_pathfinder_contract](../../tests/bot_pathfinder_contract.test.ts)
- 入口 [bot_route_cost_and_fallback](../../tests/bot_route_cost_and_fallback.test.ts)

## tests-bot-botworldsense

周囲の把握（射線・警察・アイテム）

- 影響先 [bot_ai_lane_and_escape](../../tests/bot_ai_lane_and_escape.test.ts)
- 影響先 [bot_ai_mission_approach_and_lane](../../tests/bot_ai_mission_approach_and_lane.test.ts)
- 影響先 [bot_ai_navigation_and_combat](../../tests/bot_ai_navigation_and_combat.test.ts)
- 影響先 [bot_ai_score_strategy_integration](../../tests/bot_ai_score_strategy_integration.test.ts)
- 影響先 [bot_ai_steering_and_aim_stability](../../tests/bot_ai_steering_and_aim_stability.test.ts)
- 影響先 [bot_ai_stuck_and_hazard_avoidance](../../tests/bot_ai_stuck_and_hazard_avoidance.test.ts)
- 影響先 [bot_attack_response](../../tests/bot_attack_response.test.ts)
- 影響先 [bot_delivered_vehicle](../../tests/bot_delivered_vehicle.test.ts)
- 影響先 [bot_goal_debug_overlay](../../tests/bot_goal_debug_overlay.test.ts)
- 影響先 [bot_obstacle_jump_and_kickboard_switch](../../tests/bot_obstacle_jump_and_kickboard_switch.test.ts)
- 影響先 [vehicle_lean_and_levels](../../tests/vehicle_lean_and_levels.test.ts)
- 影響先 [vehicle_mission](../../tests/vehicle_mission.test.ts)

## tests-bot-botpathfollowing

経路の追従・再計算

- 影響先 [bot_ai_controller_foot_decisions](../../tests/bot_ai_controller_foot_decisions.test.ts)
- 影響先 [bot_ai_controller_lane_goal](../../tests/bot_ai_controller_lane_goal.test.ts)
- 影響先 [bot_ai_controller_pickups_police](../../tests/bot_ai_controller_pickups_police.test.ts)
- 影響先 [bot_ai_controller_stuck_phase](../../tests/bot_ai_controller_stuck_phase.test.ts)
- 影響先 [bot_ai_controller_vehicle_decisions](../../tests/bot_ai_controller_vehicle_decisions.test.ts)
- 影響先 [bot_ai_mission_approach_and_lane](../../tests/bot_ai_mission_approach_and_lane.test.ts)
- 影響先 [bot_ai_steering_and_aim_stability](../../tests/bot_ai_steering_and_aim_stability.test.ts)
- 影響先 [bot_ai_stuck_and_hazard_avoidance](../../tests/bot_ai_stuck_and_hazard_avoidance.test.ts)
- 影響先 [bot_lane_router_optimal](../../tests/bot_lane_router_optimal.test.ts)
- 影響先 [bot_lane_router_search](../../tests/bot_lane_router_search.test.ts)
- 影響先 [bot_pathfinder](../../tests/bot_pathfinder.test.ts)
- 影響先 [bot_pathfinder_contract](../../tests/bot_pathfinder_contract.test.ts)
- 影響先 [bot_pathfinder_prune](../../tests/bot_pathfinder_prune.test.ts)
- 影響先 [bot_pathfinder_search_contract](../../tests/bot_pathfinder_search_contract.test.ts)
- 影響先 [bot_route_cost_and_fallback](../../tests/bot_route_cost_and_fallback.test.ts)

## tests-npc-traffic-biometables-buildbiomespawnsfrommeta

出現数・車種

- 影響先 [biome_ped_counts](../../tests/biome_ped_counts.test.ts)
- 影響先 [biome_ped_override](../../tests/biome_ped_override.test.ts)
- 影響先 [editorTutorialLayer](../../tests/editorTutorialLayer.test.ts)
- 影響先 [editor_detail_panels](../../tests/editor_detail_panels.test.ts)
- 影響先 [editor_map_files](../../tests/editor_map_files.test.ts)
- 影響先 [vehicle_actor_rules](../../tests/vehicle_actor_rules.test.ts)
- 影響先 [world_and_vehicle_actor](../../tests/world_and_vehicle_actor.test.ts)

## tests-npc-traffic-npctrafficmanager-steptraffic

通常走行・車線

- 影響先 [ambulance_ai_safety](../../tests/ambulance_ai_safety.test.ts)
- 影響先 [lane_driver_boundaries](../../tests/lane_driver_boundaries.test.ts)
- 入口 [npc_service_managers](../../tests/npc_service_managers.test.ts)
- 影響先 [npc_traffic_avoidance](../../tests/npc_traffic_avoidance.test.ts)
- 影響先 [npc_traffic_steering](../../tests/npc_traffic_steering.test.ts)
- 影響先 [traffic_avoidance](../../tests/traffic_avoidance.test.ts)
- 影響先 [traffic_driving_emergency](../../tests/traffic_driving_emergency.test.ts)
- 影響先 [traffic_driving_guards](../../tests/traffic_driving_guards.test.ts)
- 影響先 [traffic_driving_navigation](../../tests/traffic_driving_navigation.test.ts)
- 影響先 [traffic_spawner_population](../../tests/traffic_spawner_population.test.ts)
- 影響先 [traffic_spawner_vehicles](../../tests/traffic_spawner_vehicles.test.ts)

## tests-npc-traffic-npcpedestrianmanager-spawnpedestrian

歩行者・群衆

- 影響先 [npc_road_rules](../../tests/npc_road_rules.test.ts)
- 影響先 [npc_spawn_and_stuck_recovery](../../tests/npc_spawn_and_stuck_recovery.test.ts)
- 影響先 [npc_spawn_points](../../tests/npc_spawn_points.test.ts)
- 入口 [pedestrian_exit_and_push_out](../../tests/pedestrian_exit_and_push_out.test.ts)
- 影響先 [pedestrian_road_escape_rules](../../tests/pedestrian_road_escape_rules.test.ts)
- 影響先 [pedestrian_walk_and_car_theft](../../tests/pedestrian_walk_and_car_theft.test.ts)
- 影響先 [scramble_crowd](../../tests/scramble_crowd.test.ts)
- 影響先 [v3/junction_ramp_and_viaduct](../../tests/v3/junction_ramp_and_viaduct.test.ts)
- 影響先 [v3/junction_variants_and_stations](../../tests/v3/junction_variants_and_stations.test.ts)

## tests-npc-traffic-npcvehiclemanager

NPC管理の窓口

- 影響先 [npc_service_managers](../../tests/npc_service_managers.test.ts)
- 影響先 [pedestrian_exit_and_push_out](../../tests/pedestrian_exit_and_push_out.test.ts)
- 影響先 [pedestrian_spatial_dodge](../../tests/pedestrian_spatial_dodge.test.ts)
- 影響先 [pedestrian_walk_and_car_theft](../../tests/pedestrian_walk_and_car_theft.test.ts)

## tests-npc-traffic-pedestrianwalkandcartheft

歩行者の巡回・横断・車両窃盗

- 影響先 [npc_road_rules](../../tests/npc_road_rules.test.ts)
- 影響先 [npc_spawn_and_stuck_recovery](../../tests/npc_spawn_and_stuck_recovery.test.ts)
- 影響先 [pedestrian_combat_ai](../../tests/pedestrian_combat_ai.test.ts)
- 影響先 [pedestrian_spatial_dodge](../../tests/pedestrian_spatial_dodge.test.ts)
- 影響先 [v3/junction_ramp_and_viaduct](../../tests/v3/junction_ramp_and_viaduct.test.ts)
- 影響先 [v3/junction_variants_and_stations](../../tests/v3/junction_variants_and_stations.test.ts)

## tests-multiplayer-roomsignaling-createhostroom

部屋作成・参加・退出

- 影響先 [connection_diagnostics](../../tests/connection_diagnostics.test.ts)
- 影響先 [connection_diagnostics_outcomes](../../tests/connection_diagnostics_outcomes.test.ts)
- 影響先 [connection_status_panel](../../tests/connection_status_panel.test.ts)
- 入口 [lobby_screens](../../tests/lobby_screens.test.ts)
- 影響先 [match_net_bridge](../../tests/match_net_bridge.test.ts)
- 入口 [network](../../tests/network.test.ts)
- 入口 [room_signaling_diagnostics](../../tests/room_signaling_diagnostics.test.ts)
- 影響先 [ui_debug_panels](../../tests/ui_debug_panels.test.ts)

## tests-multiplayer-binaryprotocol-encodeinputpacket

ゲストの入力

- 影響先 [gameapp_frame_update](../../tests/gameapp_frame_update.test.ts)
- 影響先 [gameapp_loop_replay_debug](../../tests/gameapp_loop_replay_debug.test.ts)
- 入口 [network](../../tests/network.test.ts)
- 影響先 [v4/map_transfer_integration](../../tests/v4/map_transfer_integration.test.ts)

## tests-multiplayer-hostsnapshot-buildhostsnapshotentities

頻繁に変わる位置・速度

- 入口 [loading_player_protection](../../tests/loading_player_protection.test.ts)
- 影響先 [match_net_bridge](../../tests/match_net_bridge.test.ts)
- 影響先 [network](../../tests/network.test.ts)
- 入口 [new_vehicles](../../tests/new_vehicles.test.ts)
- 入口 [tire_marks](../../tests/tire_marks.test.ts)
- 入口 [vehicle_boarding_scenarios](../../tests/vehicle_boarding_scenarios.test.ts)

## tests-multiplayer-peersync-buildworldsyncpayload

装備・車両・ミッションの状態

- 入口 [knockable_system](../../tests/knockable_system.test.ts)
- 影響先 [match_net_bridge](../../tests/match_net_bridge.test.ts)
- 影響先 [replay_record_and_playback](../../tests/replay_record_and_playback.test.ts)
- 入口 [vehicle_mission_sync](../../tests/vehicle_mission_sync.test.ts)
- 入口 [vehicle_occupants](../../tests/vehicle_occupants.test.ts)

## tests-multiplayer-matchmaptransfer-requestmapfromhost

未所持マップの要求・受信

- 影響先 [chunk_wall_reuse](../../tests/chunk_wall_reuse.test.ts)
- 影響先 [editor_map_files](../../tests/editor_map_files.test.ts)
- 影響先 [editor_small_ops](../../tests/editor_small_ops.test.ts)
- 入口 [gameapp_match_start_flow](../../tests/gameapp_match_start_flow.test.ts)
- 影響先 [v4/editor_opfs](../../tests/v4/editor_opfs.test.ts)
- 影響先 [v4/opfs_map_storage_rules](../../tests/v4/opfs_map_storage_rules.test.ts)
- 影響先 [v4/opfs_storage_and_streaming](../../tests/v4/opfs_storage_and_streaming.test.ts)
- 影響先 [v4/v4_chunk_stream_order](../../tests/v4/v4_chunk_stream_order.test.ts)
- 影響先 [v4/v4_chunk_stream_parity](../../tests/v4/v4_chunk_stream_parity.test.ts)
- 影響先 [v4/v4_chunk_streamer](../../tests/v4/v4_chunk_streamer.test.ts)
- 影響先 [v4/v4_chunk_streamer_dressing](../../tests/v4/v4_chunk_streamer_dressing.test.ts)
- 影響先 [v4/v4_chunk_streamer_slope](../../tests/v4/v4_chunk_streamer_slope.test.ts)
- 影響先 [v4/v4_map_loader_flow](../../tests/v4/v4_map_loader_flow.test.ts)

## tests-replay-replayrecorder-recordevent

記録対象

- 入口 [gameapp_loop_replay_debug](../../tests/gameapp_loop_replay_debug.test.ts)
- 入口 [gameapp_replay_seek](../../tests/gameapp_replay_seek.test.ts)
- 影響先 [match_net_bridge](../../tests/match_net_bridge.test.ts)
- 入口 [replay_file_contents](../../tests/replay_file_contents.test.ts)
- 入口 [replay_format_and_player](../../tests/replay_format_and_player.test.ts)

## tests-rendering-spritestackrenderer-sync

スプライトの積層

- 入口 [actor_light_shade](../../tests/actor_light_shade.test.ts)
- 入口 [camera_elevation](../../tests/camera_elevation.test.ts)
- 入口 [carjack_door_animation](../../tests/carjack_door_animation.test.ts)
- 影響先 [character_stack_visuals](../../tests/character_stack_visuals.test.ts)
- 入口 [chase_vfx_render](../../tests/chase_vfx_render.test.ts)
- 入口 [combat_vfx_renderer](../../tests/combat_vfx_renderer.test.ts)
- 入口 [contact_ao](../../tests/contact_ao.test.ts)
- 入口 [explosion_vfx](../../tests/explosion_vfx.test.ts)
- 入口 [flamethrower_vfx](../../tests/flamethrower_vfx.test.ts)
- 入口 [graphics_shadow](../../tests/graphics_shadow.test.ts)
- 入口 [kickboard](../../tests/kickboard.test.ts)
- 入口 [mesh_material_sharing_and_disposal](../../tests/mesh_material_sharing_and_disposal.test.ts)
- 入口 [molotov_vfx](../../tests/molotov_vfx.test.ts)
- 入口 [muzzle_vfx](../../tests/muzzle_vfx.test.ts)
- 入口 [npc_door_and_world_bounds](../../tests/npc_door_and_world_bounds.test.ts)
- 入口 [object_shadows](../../tests/object_shadows.test.ts)
- 入口 [preview_mobs_wiring](../../tests/preview_mobs_wiring.test.ts)
- 入口 [proto_bike](../../tests/proto_bike.test.ts)
- 影響先 [renderer_vehicle_stack_sync](../../tests/renderer_vehicle_stack_sync.test.ts)
- 入口 [rocket_trail_vfx](../../tests/rocket_trail_vfx.test.ts)
- 入口 [slope_actor_motion](../../tests/slope_actor_motion.test.ts)
- 影響先 [sprite_palette](../../tests/sprite_palette.test.ts)
- 入口 [sprite_stack_renderer](../../tests/sprite_stack_renderer.test.ts)
- 入口 [sprite_stack_renderer_items](../../tests/sprite_stack_renderer_items.test.ts)
- 影響先 [sprite_stack_shape_and_lights](../../tests/sprite_stack_shape_and_lights.test.ts)
- 入口 [tire_marks](../../tests/tire_marks.test.ts)
- 入口 [vehicle_damage_vfx_render](../../tests/vehicle_damage_vfx_render.test.ts)
- 入口 [vehicle_dent_vfx](../../tests/vehicle_dent_vfx.test.ts)
- 入口 [vehicle_ground_pose](../../tests/vehicle_ground_pose.test.ts)
- 入口 [vehicle_lights](../../tests/vehicle_lights.test.ts)
- 入口 [vehicle_occupants](../../tests/vehicle_occupants.test.ts)
- 入口 [vehicle_physics](../../tests/vehicle_physics.test.ts)
- 入口 [vehicle_wreck](../../tests/vehicle_wreck.test.ts)
- 入口 [walk_surface](../../tests/walk_surface.test.ts)

## tests-rendering-gamesceneruntime-updatecameraandseethrough

カメラ・遮蔽

- 影響先 [camera_elevation](../../tests/camera_elevation.test.ts)
- 影響先 [gameapp_match_start_flow](../../tests/gameapp_match_start_flow.test.ts)
- 影響先 [preview_camera_mode](../../tests/preview_camera_mode.test.ts)
- 影響先 [preview_camera_rig_values](../../tests/preview_camera_rig_values.test.ts)
- 影響先 [replay_ui_and_free_camera](../../tests/replay_ui_and_free_camera.test.ts)
- 影響先 [see_through_double_cone](../../tests/see_through_double_cone.test.ts)
- 影響先 [see_through_fade_values](../../tests/see_through_fade_values.test.ts)
- 影響先 [shared_module_boundaries](../../tests/shared_module_boundaries.test.ts)

## tests-rendering-gamescenelighting-updatedaycycle

昼夜・影

- 影響先 [day_look_values](../../tests/day_look_values.test.ts)
- 入口 [daylight_scene](../../tests/daylight_scene.test.ts)
- 影響先 [editor_entry](../../tests/editor_entry.test.ts)
- 影響先 [gameapp_frame_update](../../tests/gameapp_frame_update.test.ts)
- 影響先 [glass_glare](../../tests/glass_glare.test.ts)
- 影響先 [light_shader_injection](../../tests/light_shader_injection.test.ts)
- 影響先 [map_lighting_mesh_contract](../../tests/map_lighting_mesh_contract.test.ts)
- 影響先 [night_glow_collection](../../tests/night_glow_collection.test.ts)
- 影響先 [night_glow_patches](../../tests/night_glow_patches.test.ts)
- 影響先 [preview_road_cache](../../tests/preview_road_cache.test.ts)
- 影響先 [rooftop_layer](../../tests/rooftop_layer.test.ts)
- 影響先 [rooftop_mesh](../../tests/rooftop_mesh.test.ts)
- 影響先 [single_pass_materials](../../tests/single_pass_materials.test.ts)
- 影響先 [slope_combinations](../../tests/slope_combinations.test.ts)
- 影響先 [slope_visuals](../../tests/slope_visuals.test.ts)
- 影響先 [sun_path](../../tests/sun_path.test.ts)
- 影響先 [sun_shadow](../../tests/sun_shadow.test.ts)
- 影響先 [v3_scene_builder_helpers](../../tests/v3_scene_builder_helpers.test.ts)
- 影響先 [v3_scene_builder_populate](../../tests/v3_scene_builder_populate.test.ts)
- 影響先 [world_light](../../tests/world_light.test.ts)
- 影響先 [world_shadow](../../tests/world_shadow.test.ts)
- 影響先 [world_shadow_geometry](../../tests/world_shadow_geometry.test.ts)

## tests-rendering-vehiclestackvisuals-placevehiclelights

車両灯火

- 影響先 [gameapp_three_scene](../../tests/gameapp_three_scene.test.ts)
- 入口 [renderer_vehicle_stack_sync](../../tests/renderer_vehicle_stack_sync.test.ts)
- 影響先 [single_pass_materials](../../tests/single_pass_materials.test.ts)
- 入口 [siren_vfx_precision](../../tests/siren_vfx_precision.test.ts)
- 影響先 [slope_combinations](../../tests/slope_combinations.test.ts)
- 影響先 [slope_visuals](../../tests/slope_visuals.test.ts)
- 入口 [vehicle_lamps_and_ground_pose](../../tests/vehicle_lamps_and_ground_pose.test.ts)
- 影響先 [vehicle_light_pool_curve](../../tests/vehicle_light_pool_curve.test.ts)
- 入口 [vehicle_lights](../../tests/vehicle_lights.test.ts)

## tests-rendering-graphicsfeatures-resolvegraphicsfeatures

画質・後処理

- 入口 [chase_vfx_render](../../tests/chase_vfx_render.test.ts)
- 入口 [editor_entry](../../tests/editor_entry.test.ts)
- 入口 [game_entry](../../tests/game_entry.test.ts)
- 入口 [gameapp_three_scene](../../tests/gameapp_three_scene.test.ts)
- 入口 [gameapp_warmup_and_aim](../../tests/gameapp_warmup_and_aim.test.ts)
- 影響先 [post_fx_grade](../../tests/post_fx_grade.test.ts)
- 影響先 [shibuya_city_finish](../../tests/shibuya_city_finish.test.ts)
- 影響先 [visual_brushup_shibuya](../../tests/visual_brushup_shibuya.test.ts)

## tests-rendering-lightingshadowsystem-gettimeofdaypalette

時間帯の配色・もや・影のずれ

- 入口 [chunk_renderer_layers_precision](../../tests/chunk_renderer_layers_precision.test.ts)
- 入口 [day_cycle_render](../../tests/day_cycle_render.test.ts)
- 入口 [day_look_values](../../tests/day_look_values.test.ts)
- 入口 [daylight_scene](../../tests/daylight_scene.test.ts)
- 入口 [gameapp_frame_update](../../tests/gameapp_frame_update.test.ts)
- 影響先 [gameapp_rendering_and_lighting](../../tests/gameapp_rendering_and_lighting.test.ts)
- 影響先 [road_marking_material](../../tests/road_marking_material.test.ts)
- 入口 [rooftop_layer](../../tests/rooftop_layer.test.ts)
- 入口 [visual_brushup_shibuya](../../tests/visual_brushup_shibuya.test.ts)
- 入口 [visual_update_lighting](../../tests/visual_update_lighting.test.ts)

## tests-rendering-nightlights-nightlightstrength

夜間の灯り（窓・街灯・車両）

- 影響先 [day_cycle_render](../../tests/day_cycle_render.test.ts)
- 影響先 [day_look_values](../../tests/day_look_values.test.ts)
- 影響先 [editor_entry](../../tests/editor_entry.test.ts)
- 影響先 [gameapp_frame_update](../../tests/gameapp_frame_update.test.ts)
- 影響先 [map_lighting_mesh_contract](../../tests/map_lighting_mesh_contract.test.ts)
- 影響先 [night_glow_collection](../../tests/night_glow_collection.test.ts)
- 影響先 [night_glow_mesh](../../tests/night_glow_mesh.test.ts)
- 影響先 [night_glow_patches](../../tests/night_glow_patches.test.ts)
- 影響先 [night_tuning](../../tests/night_tuning.test.ts)
- 影響先 [night_tuning_settings](../../tests/night_tuning_settings.test.ts)
- 影響先 [settings_and_result_screens](../../tests/settings_and_result_screens.test.ts)
- 影響先 [single_pass_materials](../../tests/single_pass_materials.test.ts)
- 影響先 [slope_combinations](../../tests/slope_combinations.test.ts)
- 影響先 [slope_visuals](../../tests/slope_visuals.test.ts)
- 影響先 [storage](../../tests/storage.test.ts)
- 影響先 [stored_settings_loading](../../tests/stored_settings_loading.test.ts)

## tests-combat-vfx-combateventvfxsync-syncprojectiles

弾・炎・爆発

- 入口 [combat_event_vfx](../../tests/combat_event_vfx.test.ts)
- 入口 [combat_event_vfx_sync](../../tests/combat_event_vfx_sync.test.ts)
- 影響先 [explosion_vfx_precision](../../tests/explosion_vfx_precision.test.ts)
- 影響先 [gameapp_warmup_and_aim](../../tests/gameapp_warmup_and_aim.test.ts)
- 影響先 [molotov_vfx_precision](../../tests/molotov_vfx_precision.test.ts)
- 影響先 [rocket_trail_vfx_precision](../../tests/rocket_trail_vfx_precision.test.ts)
- 影響先 [vehicle_damage_vfx_render](../../tests/vehicle_damage_vfx_render.test.ts)

## tests-combat-vfx-particlepoolbuffer-allocate

粒子の割り当て・寿命

- 影響先 [character_stack_visuals](../../tests/character_stack_visuals.test.ts)
- 影響先 [chase_vfx_render](../../tests/chase_vfx_render.test.ts)
- 影響先 [combat_vfx_renderer](../../tests/combat_vfx_renderer.test.ts)
- 影響先 [particle_material](../../tests/particle_material.test.ts)
- 影響先 [sprite_palette](../../tests/sprite_palette.test.ts)
- 入口 [vehicle_damage_vfx_render](../../tests/vehicle_damage_vfx_render.test.ts)

## tests-combat-vfx-particlematerial-createparticlematerial

粒子の合成・シェーダー

- 影響先 [chase_vfx_render](../../tests/chase_vfx_render.test.ts)
- 影響先 [decal_particle_pool_precision](../../tests/decal_particle_pool_precision.test.ts)
- 入口 [single_pass_materials](../../tests/single_pass_materials.test.ts)
- 影響先 [vehicle_damage_vfx_render](../../tests/vehicle_damage_vfx_render.test.ts)

## tests-combat-vfx-particlepoolbuffer-resolvevfxbaseheight

粒子・路面の高さ

- 入口 [combat_vfx_pool_buffer](../../tests/combat_vfx_pool_buffer.test.ts)
- 影響先 [decal_particle_pool_precision](../../tests/decal_particle_pool_precision.test.ts)
- 入口 [vehicle_damage_vfx_render](../../tests/vehicle_damage_vfx_render.test.ts)
- 影響先 [vehicle_physics](../../tests/vehicle_physics.test.ts)

## tests-combat-vfx-vehicledamagevfx

車体損傷・タイヤ痕

- 入口 [chase_vfx_render](../../tests/chase_vfx_render.test.ts)
- 入口 [combat_vfx_pool_spawn](../../tests/combat_vfx_pool_spawn.test.ts)
- 入口 [domain_vfx_values](../../tests/domain_vfx_values.test.ts)
- 入口 [renderer_vehicle_stack](../../tests/renderer_vehicle_stack.test.ts)
- 入口 [renderer_vehicle_stack_sync](../../tests/renderer_vehicle_stack_sync.test.ts)
- 影響先 [skid_mark_system_precision](../../tests/skid_mark_system_precision.test.ts)
- 入口 [vehicle_damage_rules](../../tests/vehicle_damage_rules.test.ts)
- 入口 [vehicle_damage_vfx_render](../../tests/vehicle_damage_vfx_render.test.ts)
- 入口 [vehicle_dent_vfx_precision](../../tests/vehicle_dent_vfx_precision.test.ts)
- 影響先 [walk_surface](../../tests/walk_surface.test.ts)

## tests-combat-vfx-worldstate-cleartickevents

イベントの寿命・同期

- 入口 [combat_event_vfx](../../tests/combat_event_vfx.test.ts)
- 入口 [combat_event_vfx_sync](../../tests/combat_event_vfx_sync.test.ts)
- 影響先 [gameapp_loop_replay_debug](../../tests/gameapp_loop_replay_debug.test.ts)
- 入口 [replay_record_and_playback](../../tests/replay_record_and_playback.test.ts)

## tests-audio-audioplayback-ensureaudiocontext

再生環境と音量の初期化

- 影響先 [audio_engine_dynamics](../../tests/audio_engine_dynamics.test.ts)
- 影響先 [audio_engine_effects](../../tests/audio_engine_effects.test.ts)
- 影響先 [audio_engine_synthesis](../../tests/audio_engine_synthesis.test.ts)
- 影響先 [doppler_and_building_echo](../../tests/doppler_and_building_echo.test.ts)
- 影響先 [new_sfx](../../tests/new_sfx.test.ts)
- 影響先 [npc_walk_and_ambience](../../tests/npc_walk_and_ambience.test.ts)
- 影響先 [road_noise](../../tests/road_noise.test.ts)
- 影響先 [vehicle_engine_mix](../../tests/vehicle_engine_mix.test.ts)
- 影響先 [vehicle_music](../../tests/vehicle_music.test.ts)

## tests-audio-audioconfig-audio_asset_paths

素材と再生経路

- 入口 [external_config](../../tests/external_config.test.ts)
- 入口 [new_sfx](../../tests/new_sfx.test.ts)
- 入口 [radio_memory_and_assets](../../tests/radio_memory_and_assets.test.ts)
- 入口 [radio_stations](../../tests/radio_stations.test.ts)
- 入口 [sfx_assets_and_run_over](../../tests/sfx_assets_and_run_over.test.ts)
- 入口 [vehicle_drivetrain_and_audio](../../tests/vehicle_drivetrain_and_audio.test.ts)
- 入口 [vehicle_music](../../tests/vehicle_music.test.ts)

## tests-audio-enginesounddynamics-step

自車のエンジン音・変速・発進

- 入口 [audio_engine_lifecycle](../../tests/audio_engine_lifecycle.test.ts)
- 入口 [audio_engine_radio_state](../../tests/audio_engine_radio_state.test.ts)
- 入口 [audio_engine_routing](../../tests/audio_engine_routing.test.ts)
- 入口 [audio_engine_synthesis](../../tests/audio_engine_synthesis.test.ts)
- 入口 [audio_gain_routing](../../tests/audio_gain_routing.test.ts)
- 影響先 [engine_gear_sound](../../tests/engine_gear_sound.test.ts)
- 入口 [radio_loading_noise](../../tests/radio_loading_noise.test.ts)
- 入口 [radio_memory_and_assets](../../tests/radio_memory_and_assets.test.ts)
- 影響先 [sound_model_values](../../tests/sound_model_values.test.ts)
- 入口 [v3/tire_and_engine_sound](../../tests/v3/tire_and_engine_sound.test.ts)
- 入口 [vehicle_drift_and_engine_sound](../../tests/vehicle_drift_and_engine_sound.test.ts)
- 入口 [vehicle_drivetrain_and_audio](../../tests/vehicle_drivetrain_and_audio.test.ts)
- 入口 [vehicle_music](../../tests/vehicle_music.test.ts)
- 入口 [vehicle_radio_music](../../tests/vehicle_radio_music.test.ts)

## tests-audio-vehicleenginemix-mixothervehicleengines

他車のエンジン音・路面

- 入口 [doppler_and_building_echo](../../tests/doppler_and_building_echo.test.ts)
- 影響先 [match_audio_director](../../tests/match_audio_director.test.ts)
- 影響先 [match_audio_nearest_train](../../tests/match_audio_nearest_train.test.ts)
- 影響先 [match_audio_road_trains](../../tests/match_audio_road_trains.test.ts)
- 影響先 [match_audio_vehicles_and_signals](../../tests/match_audio_vehicles_and_signals.test.ts)

## tests-audio-matchaudiodirector-updatestationchimes

列車・駅

- 影響先 [audio_engine_dynamics](../../tests/audio_engine_dynamics.test.ts)
- 影響先 [road_noise](../../tests/road_noise.test.ts)
- 影響先 [train_run_synth_rules](../../tests/train_run_synth_rules.test.ts)
- 影響先 [train_tracks_and_chime](../../tests/train_tracks_and_chime.test.ts)

## tests-audio-matchaudiodirector-updatespatialambienceforplayer

空間音響

- 入口 [match_audio_nearest_train](../../tests/match_audio_nearest_train.test.ts)
- 入口 [match_audio_road_trains](../../tests/match_audio_road_trains.test.ts)
- 入口 [road_noise](../../tests/road_noise.test.ts)
- 影響先 [vehicle_engine_mix](../../tests/vehicle_engine_mix.test.ts)

## tests-audio-pedestriansignalaudio-pedestriansignalscheduler

歩行者信号の誘導音

- 影響先 [audio_engine_dynamics](../../tests/audio_engine_dynamics.test.ts)
- 影響先 [audio_engine_effects](../../tests/audio_engine_effects.test.ts)
- 影響先 [audio_engine_lifecycle](../../tests/audio_engine_lifecycle.test.ts)
- 影響先 [audio_engine_playback](../../tests/audio_engine_playback.test.ts)
- 影響先 [audio_engine_radio_state](../../tests/audio_engine_radio_state.test.ts)
- 影響先 [audio_engine_routing](../../tests/audio_engine_routing.test.ts)
- 影響先 [audio_engine_synthesis](../../tests/audio_engine_synthesis.test.ts)
- 影響先 [audio_gain_routing](../../tests/audio_gain_routing.test.ts)
- 影響先 [background_frames](../../tests/background_frames.test.ts)
- 影響先 [doppler_and_building_echo](../../tests/doppler_and_building_echo.test.ts)
- 影響先 [engine_gear_sound](../../tests/engine_gear_sound.test.ts)
- 影響先 [external_config](../../tests/external_config.test.ts)
- 影響先 [gameapp_screens_and_hud](../../tests/gameapp_screens_and_hud.test.ts)
- 影響先 [japanese_signals](../../tests/japanese_signals.test.ts)
- 影響先 [junction_poles_and_decals](../../tests/junction_poles_and_decals.test.ts)
- 影響先 [map_lighting_mesh_contract](../../tests/map_lighting_mesh_contract.test.ts)
- 影響先 [match_audio_director](../../tests/match_audio_director.test.ts)
- 影響先 [match_audio_nearest_train](../../tests/match_audio_nearest_train.test.ts)
- 影響先 [match_audio_road_trains](../../tests/match_audio_road_trains.test.ts)
- 影響先 [match_audio_vehicles_and_signals](../../tests/match_audio_vehicles_and_signals.test.ts)
- 影響先 [match_hud_updater](../../tests/match_hud_updater.test.ts)
- 影響先 [new_sfx](../../tests/new_sfx.test.ts)
- 影響先 [new_vehicles](../../tests/new_vehicles.test.ts)
- 影響先 [npc_walk_and_ambience](../../tests/npc_walk_and_ambience.test.ts)
- 影響先 [peer_sync](../../tests/peer_sync.test.ts)
- 影響先 [preview_audio](../../tests/preview_audio.test.ts)
- 影響先 [preview_mobs](../../tests/preview_mobs.test.ts)
- 影響先 [radio_loading_noise](../../tests/radio_loading_noise.test.ts)
- 影響先 [radio_memory_and_assets](../../tests/radio_memory_and_assets.test.ts)
- 影響先 [road_noise](../../tests/road_noise.test.ts)
- 影響先 [scramble_crowd](../../tests/scramble_crowd.test.ts)
- 影響先 [sfx_assets_and_run_over](../../tests/sfx_assets_and_run_over.test.ts)
- 影響先 [signal_timing](../../tests/signal_timing.test.ts)
- 影響先 [signal_timing_schedule](../../tests/signal_timing_schedule.test.ts)
- 影響先 [touch_buttons_and_ios_audio](../../tests/touch_buttons_and_ios_audio.test.ts)
- 影響先 [traffic_signal_shapes](../../tests/traffic_signal_shapes.test.ts)
- 影響先 [v3/runtime_bridge_tile_raster](../../tests/v3/runtime_bridge_tile_raster.test.ts)
- 影響先 [v3/tire_and_engine_sound](../../tests/v3/tire_and_engine_sound.test.ts)
- 影響先 [vehicle_drift_and_engine_sound](../../tests/vehicle_drift_and_engine_sound.test.ts)
- 影響先 [vehicle_drivetrain_and_audio](../../tests/vehicle_drivetrain_and_audio.test.ts)
- 影響先 [vehicle_engine_mix](../../tests/vehicle_engine_mix.test.ts)
- 影響先 [vehicle_music](../../tests/vehicle_music.test.ts)
- 影響先 [vehicle_radio_music](../../tests/vehicle_radio_music.test.ts)

## tests-audio-trainrunmodel-resolvetraindrive

列車の走行音の計算

- 影響先 [doppler_and_building_echo](../../tests/doppler_and_building_echo.test.ts)
- 影響先 [match_audio_director](../../tests/match_audio_director.test.ts)
- 影響先 [match_audio_nearest_train](../../tests/match_audio_nearest_train.test.ts)
- 影響先 [match_audio_road_trains](../../tests/match_audio_road_trains.test.ts)
- 影響先 [match_audio_vehicles_and_signals](../../tests/match_audio_vehicles_and_signals.test.ts)
- 影響先 [road_noise](../../tests/road_noise.test.ts)
- 入口 [train_run_synth_rules](../../tests/train_run_synth_rules.test.ts)

## tests-map-generation-mapsurfacequery-getgroundelevationat

接地高度と建物の上面

- 影響先 [barrier_zones](../../tests/barrier_zones.test.ts)
- 影響先 [map_collision_clearance](../../tests/map_collision_clearance.test.ts)
- 影響先 [station_building_collision](../../tests/station_building_collision.test.ts)
- 影響先 [v3/building_collision_exact](../../tests/v3/building_collision_exact.test.ts)
- 影響先 [v3/terrain_surface_consumers](../../tests/v3/terrain_surface_consumers.test.ts)
- 影響先 [v3/unified_preview_and_domain](../../tests/v3/unified_preview_and_domain.test.ts)

## tests-map-generation-entry

原本・配布形式

- 影響先 [lobby_screens](../../tests/lobby_screens.test.ts)
- 影響先 [tutorialSchema](../../tests/tutorialSchema.test.ts)
- 影響先 [v4/v4_archive_and_tar](../../tests/v4/v4_archive_and_tar.test.ts)
- 影響先 [v4/v4_chunk_split_and_assembly](../../tests/v4/v4_chunk_split_and_assembly.test.ts)
- 影響先 [v4/v4_map_loader_flow](../../tests/v4/v4_map_loader_flow.test.ts)

## tests-map-generation-mapprojectloader-loadv4mapproject

読み込み・キャッシュ

- 影響先 [chunk_wall_reuse](../../tests/chunk_wall_reuse.test.ts)
- 入口 [v4/map_transfer_integration](../../tests/v4/map_transfer_integration.test.ts)
- 影響先 [v4/opfs_storage_and_streaming](../../tests/v4/opfs_storage_and_streaming.test.ts)
- 影響先 [v4/v4_chunk_stream_order](../../tests/v4/v4_chunk_stream_order.test.ts)
- 影響先 [v4/v4_chunk_stream_parity](../../tests/v4/v4_chunk_stream_parity.test.ts)
- 影響先 [v4/v4_chunk_streamer](../../tests/v4/v4_chunk_streamer.test.ts)
- 影響先 [v4/v4_chunk_streamer_dressing](../../tests/v4/v4_chunk_streamer_dressing.test.ts)
- 影響先 [v4/v4_chunk_streamer_slope](../../tests/v4/v4_chunk_streamer_slope.test.ts)

## tests-map-generation-v3runtimebridge-compilev3projecttocitymap

ゲーム用地図への変換

- 入口 [barrier_zones](../../tests/barrier_zones.test.ts)
- 入口 [biome_ped_override](../../tests/biome_ped_override.test.ts)
- 影響先 [border_and_river_tiles](../../tests/border_and_river_tiles.test.ts)
- 影響先 [chunk_renderer_props](../../tests/chunk_renderer_props.test.ts)
- 影響先 [chunk_renderer_roads](../../tests/chunk_renderer_roads.test.ts)
- 影響先 [landmark_rendering](../../tests/landmark_rendering.test.ts)
- 影響先 [left_hand_traffic](../../tests/left_hand_traffic.test.ts)
- 入口 [map](../../tests/map.test.ts)
- 影響先 [map_compiler_output](../../tests/map_compiler_output.test.ts)
- 影響先 [map_linter_boundaries](../../tests/map_linter_boundaries.test.ts)
- 影響先 [map_v2](../../tests/map_v2.test.ts)
- 入口 [new_vehicle_designs](../../tests/new_vehicle_designs.test.ts)
- 入口 [procedural_traffic_signals](../../tests/procedural_traffic_signals.test.ts)
- 入口 [river_and_bridge](../../tests/river_and_bridge.test.ts)
- 入口 [station_building_collision](../../tests/station_building_collision.test.ts)
- 影響先 [subway_entrances](../../tests/subway_entrances.test.ts)
- 入口 [train_stations](../../tests/train_stations.test.ts)
- 影響先 [tunnel_edge_roads](../../tests/tunnel_edge_roads.test.ts)
- 入口 [v3/building_collision_exact](../../tests/v3/building_collision_exact.test.ts)
- 入口 [v3/building_collision_tiles](../../tests/v3/building_collision_tiles.test.ts)
- 入口 [v3/external_assets_and_v3_runtime](../../tests/v3/external_assets_and_v3_runtime.test.ts)
- 入口 [v3/game_runtime_v3](../../tests/v3/game_runtime_v3.test.ts)
- 入口 [v3/junction_variants_and_stations](../../tests/v3/junction_variants_and_stations.test.ts)
- 入口 [v3/road_centerline_and_manual_objects](../../tests/v3/road_centerline_and_manual_objects.test.ts)
- 入口 [v3/runtime_bridge_topology](../../tests/v3/runtime_bridge_topology.test.ts)
- 入口 [v3/terrain_surface_consumers](../../tests/v3/terrain_surface_consumers.test.ts)
- 入口 [v3/unified_preview_and_domain](../../tests/v3/unified_preview_and_domain.test.ts)
- 影響先 [world_v2](../../tests/world_v2.test.ts)

## tests-map-generation-v3scenebuilder-populatev3scenegroup

初回描画・追加読み込み

- 影響先 [chunk_stream_radii](../../tests/chunk_stream_radii.test.ts)
- 影響先 [chunk_wall_reuse](../../tests/chunk_wall_reuse.test.ts)
- 入口 [construction_sites](../../tests/construction_sites.test.ts)
- 入口 [deck_fittings](../../tests/deck_fittings.test.ts)
- 入口 [editor_preview_scene_lifecycle](../../tests/editor_preview_scene_lifecycle.test.ts)
- 入口 [expressway_signs](../../tests/expressway_signs.test.ts)
- 入口 [footprint_ao](../../tests/footprint_ao.test.ts)
- 入口 [japanese_signals](../../tests/japanese_signals.test.ts)
- 入口 [object_shadows](../../tests/object_shadows.test.ts)
- 入口 [park_trees](../../tests/park_trees.test.ts)
- 入口 [preview_road_cache](../../tests/preview_road_cache.test.ts)
- 入口 [road_layers](../../tests/road_layers.test.ts)
- 入口 [rooftop_layer](../../tests/rooftop_layer.test.ts)
- 入口 [scene_markers_and_tree_surfaces](../../tests/scene_markers_and_tree_surfaces.test.ts)
- 入口 [slope_visuals](../../tests/slope_visuals.test.ts)
- 入口 [street_dressing](../../tests/street_dressing.test.ts)
- 入口 [street_lights](../../tests/street_lights.test.ts)
- 入口 [street_trees](../../tests/street_trees.test.ts)
- 入口 [subway_entrances](../../tests/subway_entrances.test.ts)
- 入口 [v3/rail_ramp_viaduct_structure](../../tests/v3/rail_ramp_viaduct_structure.test.ts)
- 入口 [v3/terrain_surface_consumers](../../tests/v3/terrain_surface_consumers.test.ts)
- 入口 [v3_scene_builder_assets](../../tests/v3_scene_builder_assets.test.ts)
- 入口 [v3_scene_builder_populate](../../tests/v3_scene_builder_populate.test.ts)
- 入口 [v3_scene_builder_work_limits](../../tests/v3_scene_builder_work_limits.test.ts)
- 影響先 [v4/v4_chunk_stream_order](../../tests/v4/v4_chunk_stream_order.test.ts)
- 影響先 [v4/v4_chunk_streamer](../../tests/v4/v4_chunk_streamer.test.ts)
- 入口 [world_light](../../tests/world_light.test.ts)
- 入口 [world_shadow](../../tests/world_shadow.test.ts)

## tests-map-generation-v3scenebuilder-disposev3chunkentry

解放・再利用

- 影響先 [chunk_stream_radii](../../tests/chunk_stream_radii.test.ts)
- 影響先 [chunk_wall_reuse](../../tests/chunk_wall_reuse.test.ts)
- 影響先 [editor_preview_scene_streaming](../../tests/editor_preview_scene_streaming.test.ts)
- 影響先 [roadside_scene](../../tests/roadside_scene.test.ts)
- 影響先 [v3/editor_preview_scene](../../tests/v3/editor_preview_scene.test.ts)
- 影響先 [v3/grass_shell_budget](../../tests/v3/grass_shell_budget.test.ts)
- 入口 [v3_scene_builder_helpers](../../tests/v3_scene_builder_helpers.test.ts)
- 影響先 [v4/v4_chunk_stream_parity](../../tests/v4/v4_chunk_stream_parity.test.ts)
- 影響先 [v4/v4_chunk_streamer](../../tests/v4/v4_chunk_streamer.test.ts)
- 影響先 [v4/v4_chunk_streamer_dressing](../../tests/v4/v4_chunk_streamer_dressing.test.ts)
- 影響先 [v4/v4_chunk_streamer_slope](../../tests/v4/v4_chunk_streamer_slope.test.ts)

## tests-map-generation-mapschema-mapedge

マップのデータ定義

- 影響先 [ambulance_ai_safety](../../tests/ambulance_ai_safety.test.ts)
- 入口 [area_expressway](../../tests/area_expressway.test.ts)
- 入口 [barrier_zones](../../tests/barrier_zones.test.ts)
- 影響先 [biome_ped_counts](../../tests/biome_ped_counts.test.ts)
- 影響先 [block_archetype_layout](../../tests/block_archetype_layout.test.ts)
- 影響先 [border_and_river_tiles](../../tests/border_and_river_tiles.test.ts)
- 影響先 [bot_ai_behavior](../../tests/bot_ai_behavior.test.ts)
- 影響先 [bot_ai_controller_bounds_path](../../tests/bot_ai_controller_bounds_path.test.ts)
- 影響先 [bot_ai_controller_foot_decisions](../../tests/bot_ai_controller_foot_decisions.test.ts)
- 影響先 [bot_ai_controller_stuck_phase](../../tests/bot_ai_controller_stuck_phase.test.ts)
- 影響先 [bot_ai_lane_and_escape](../../tests/bot_ai_lane_and_escape.test.ts)
- 影響先 [bot_ai_mission_approach_and_lane](../../tests/bot_ai_mission_approach_and_lane.test.ts)
- 影響先 [bot_ai_navigation_and_combat](../../tests/bot_ai_navigation_and_combat.test.ts)
- 影響先 [bot_ai_steering_and_aim_stability](../../tests/bot_ai_steering_and_aim_stability.test.ts)
- 影響先 [bot_ai_stuck_and_hazard_avoidance](../../tests/bot_ai_stuck_and_hazard_avoidance.test.ts)
- 影響先 [bot_obstacle_jump_and_kickboard_switch](../../tests/bot_obstacle_jump_and_kickboard_switch.test.ts)
- 影響先 [bot_pathfinder](../../tests/bot_pathfinder.test.ts)
- 影響先 [bot_pathfinder_search_contract](../../tests/bot_pathfinder_search_contract.test.ts)
- 影響先 [bot_route_cost_and_fallback](../../tests/bot_route_cost_and_fallback.test.ts)
- 影響先 [bot_score_strategist](../../tests/bot_score_strategist.test.ts)
- 影響先 [bot_vehicle_stuck_and_steering](../../tests/bot_vehicle_stuck_and_steering.test.ts)
- 影響先 [building_bucket_grid](../../tests/building_bucket_grid.test.ts)
- 影響先 [bus_mission](../../tests/bus_mission.test.ts)
- 入口 [bus_stop_rules](../../tests/bus_stop_rules.test.ts)
- 影響先 [car_thief_escape_route](../../tests/car_thief_escape_route.test.ts)
- 影響先 [character_actor](../../tests/character_actor.test.ts)
- 入口 [chunk_block_placement](../../tests/chunk_block_placement.test.ts)
- 影響先 [chunk_elevation_walls](../../tests/chunk_elevation_walls.test.ts)
- 影響先 [chunk_renderer_markings_precision](../../tests/chunk_renderer_markings_precision.test.ts)
- 影響先 [chunk_renderer_props](../../tests/chunk_renderer_props.test.ts)
- 影響先 [chunk_renderer_roads](../../tests/chunk_renderer_roads.test.ts)
- 影響先 [combat_deck_levels](../../tests/combat_deck_levels.test.ts)
- 影響先 [combat_explosion](../../tests/combat_explosion.test.ts)
- 影響先 [combat_fire_spread_and_pickup](../../tests/combat_fire_spread_and_pickup.test.ts)
- 影響先 [combat_projectile_simulator](../../tests/combat_projectile_simulator.test.ts)
- 影響先 [combat_vfx_renderer](../../tests/combat_vfx_renderer.test.ts)
- 影響先 [combat_weapon_fire](../../tests/combat_weapon_fire.test.ts)
- 影響先 [combat_weapons](../../tests/combat_weapons.test.ts)
- 影響先 [constants](../../tests/constants.test.ts)
- 入口 [construction_sites](../../tests/construction_sites.test.ts)
- 入口 [crows](../../tests/crows.test.ts)
- 入口 [deck_fitting_plan](../../tests/deck_fitting_plan.test.ts)
- 入口 [deck_fittings](../../tests/deck_fittings.test.ts)
- 入口 [deck_profile](../../tests/deck_profile.test.ts)
- 入口 [edge_cut_and_merge](../../tests/edge_cut_and_merge.test.ts)
- 入口 [editor_2d_renderer](../../tests/editor_2d_renderer.test.ts)
- 入口 [editor_expressway](../../tests/editor_expressway.test.ts)
- 入口 [editor_graph_picking](../../tests/editor_graph_picking.test.ts)
- 影響先 [explosion_vfx](../../tests/explosion_vfx.test.ts)
- 入口 [expressway_fork_markings](../../tests/expressway_fork_markings.test.ts)
- 入口 [expressway_lanes](../../tests/expressway_lanes.test.ts)
- 入口 [expressway_marking_shapes](../../tests/expressway_marking_shapes.test.ts)
- 入口 [expressway_merge](../../tests/expressway_merge.test.ts)
- 入口 [expressway_traffic](../../tests/expressway_traffic.test.ts)
- 影響先 [facility_and_spawn_placer](../../tests/facility_and_spawn_placer.test.ts)
- 影響先 [gameapp_frame_update](../../tests/gameapp_frame_update.test.ts)
- 影響先 [graphics_shadow](../../tests/graphics_shadow.test.ts)
- 入口 [junction_poles_and_decals](../../tests/junction_poles_and_decals.test.ts)
- 入口 [landmark_plan](../../tests/landmark_plan.test.ts)
- 影響先 [landmark_rendering](../../tests/landmark_rendering.test.ts)
- 入口 [landmark_sites](../../tests/landmark_sites.test.ts)
- 入口 [lane_assist](../../tests/lane_assist.test.ts)
- 影響先 [lane_driver_rules](../../tests/lane_driver_rules.test.ts)
- 入口 [lane_network](../../tests/lane_network.test.ts)
- 入口 [lane_network_crosswalks](../../tests/lane_network_crosswalks.test.ts)
- 入口 [lane_network_rules](../../tests/lane_network_rules.test.ts)
- 影響先 [left_hand_traffic](../../tests/left_hand_traffic.test.ts)
- 影響先 [lighting_shadow_values](../../tests/lighting_shadow_values.test.ts)
- 影響先 [map](../../tests/map.test.ts)
- 影響先 [map_catalog](../../tests/map_catalog.test.ts)
- 影響先 [map_collision_clearance](../../tests/map_collision_clearance.test.ts)
- 影響先 [map_collision_ground_steps](../../tests/map_collision_ground_steps.test.ts)
- 影響先 [map_collision_query](../../tests/map_collision_query.test.ts)
- 影響先 [map_collision_spawn_visibility](../../tests/map_collision_spawn_visibility.test.ts)
- 影響先 [map_collision_terrain](../../tests/map_collision_terrain.test.ts)
- 影響先 [map_compiler_output](../../tests/map_compiler_output.test.ts)
- 影響先 [map_linter](../../tests/map_linter.test.ts)
- 影響先 [map_linter_boundaries](../../tests/map_linter_boundaries.test.ts)
- 影響先 [map_surface_query](../../tests/map_surface_query.test.ts)
- 影響先 [map_topology_layout](../../tests/map_topology_layout.test.ts)
- 影響先 [map_v2](../../tests/map_v2.test.ts)
- 入口 [minimap](../../tests/minimap.test.ts)
- 入口 [minimap_drawing](../../tests/minimap_drawing.test.ts)
- 影響先 [new_vehicles](../../tests/new_vehicles.test.ts)
- 影響先 [npc_door_and_world_bounds](../../tests/npc_door_and_world_bounds.test.ts)
- 影響先 [npc_head_on_yield](../../tests/npc_head_on_yield.test.ts)
- 影響先 [npc_map_zones](../../tests/npc_map_zones.test.ts)
- 影響先 [npc_pedestrian_lifecycle](../../tests/npc_pedestrian_lifecycle.test.ts)
- 影響先 [npc_road_navigation](../../tests/npc_road_navigation.test.ts)
- 影響先 [npc_road_rules](../../tests/npc_road_rules.test.ts)
- 影響先 [npc_service_managers](../../tests/npc_service_managers.test.ts)
- 影響先 [npc_spawn_and_stuck_recovery](../../tests/npc_spawn_and_stuck_recovery.test.ts)
- 影響先 [npc_special_vehicles](../../tests/npc_special_vehicles.test.ts)
- 影響先 [npc_traffic_avoidance](../../tests/npc_traffic_avoidance.test.ts)
- 影響先 [npc_traffic_behavior](../../tests/npc_traffic_behavior.test.ts)
- 影響先 [npc_traffic_lane_rules](../../tests/npc_traffic_lane_rules.test.ts)
- 影響先 [npc_traffic_steering](../../tests/npc_traffic_steering.test.ts)
- 影響先 [pedestrian_combat_ai](../../tests/pedestrian_combat_ai.test.ts)
- 影響先 [pedestrian_exit_and_push_out](../../tests/pedestrian_exit_and_push_out.test.ts)
- 影響先 [pedestrian_road_escape_rules](../../tests/pedestrian_road_escape_rules.test.ts)
- 影響先 [pedestrian_walk_and_car_theft](../../tests/pedestrian_walk_and_car_theft.test.ts)
- 入口 [placement_road_query](../../tests/placement_road_query.test.ts)
- 影響先 [police_dispatch_roadblock_rules](../../tests/police_dispatch_roadblock_rules.test.ts)
- 影響先 [police_dispatch_steering_rules](../../tests/police_dispatch_steering_rules.test.ts)
- 影響先 [police_dispatch_system](../../tests/police_dispatch_system.test.ts)
- 影響先 [police_pursuit_tactics](../../tests/police_pursuit_tactics.test.ts)
- 影響先 [police_pursuit_tactics_steps](../../tests/police_pursuit_tactics_steps.test.ts)
- 影響先 [police_wanted_ai](../../tests/police_wanted_ai.test.ts)
- 影響先 [police_wanted_arrest](../../tests/police_wanted_arrest.test.ts)
- 影響先 [police_wanted_profile_fsm](../../tests/police_wanted_profile_fsm.test.ts)
- 入口 [procedural_traffic_signals](../../tests/procedural_traffic_signals.test.ts)
- 入口 [rail_branch_barriers](../../tests/rail_branch_barriers.test.ts)
- 入口 [rail_elevation_and_angle_lint](../../tests/rail_elevation_and_angle_lint.test.ts)
- 入口 [rail_graph_geometry](../../tests/rail_graph_geometry.test.ts)
- 入口 [rail_joint_geometry](../../tests/rail_joint_geometry.test.ts)
- 入口 [rail_station](../../tests/rail_station.test.ts)
- 影響先 [renderer_vehicle_stack](../../tests/renderer_vehicle_stack.test.ts)
- 影響先 [respawn_building_exclusion](../../tests/respawn_building_exclusion.test.ts)
- 入口 [right_turn_and_yellow_markings](../../tests/right_turn_and_yellow_markings.test.ts)
- 入口 [right_turn_guide_geometry](../../tests/right_turn_guide_geometry.test.ts)
- 入口 [river_and_bridge](../../tests/river_and_bridge.test.ts)
- 入口 [river_bridges_and_banks](../../tests/river_bridges_and_banks.test.ts)
- 入口 [river_cutout](../../tests/river_cutout.test.ts)
- 入口 [river_network_rules](../../tests/river_network_rules.test.ts)
- 入口 [road_centerline_profile](../../tests/road_centerline_profile.test.ts)
- 入口 [road_edge_elevation](../../tests/road_edge_elevation.test.ts)
- 入口 [road_graph_crossings](../../tests/road_graph_crossings.test.ts)
- 入口 [road_lane_and_junction_marks](../../tests/road_lane_and_junction_marks.test.ts)
- 入口 [road_layout_rules](../../tests/road_layout_rules.test.ts)
- 入口 [road_rail_ribbons](../../tests/road_rail_ribbons.test.ts)
- 影響先 [road_rasterizer](../../tests/road_rasterizer.test.ts)
- 入口 [road_ribbons_and_junction_surfaces](../../tests/road_ribbons_and_junction_surfaces.test.ts)
- 入口 [road_small_rules](../../tests/road_small_rules.test.ts)
- 影響先 [roadblock_candidates](../../tests/roadblock_candidates.test.ts)
- 影響先 [roadblock_placement](../../tests/roadblock_placement.test.ts)
- 入口 [sidewalk_facilities](../../tests/sidewalk_facilities.test.ts)
- 影響先 [skid_mark_system_precision](../../tests/skid_mark_system_precision.test.ts)
- 影響先 [spawn_barrier_exclusion](../../tests/spawn_barrier_exclusion.test.ts)
- 影響先 [sprite_stack_renderer_items](../../tests/sprite_stack_renderer_items.test.ts)
- 影響先 [sprite_stack_shape_and_lights](../../tests/sprite_stack_shape_and_lights.test.ts)
- 入口 [station_precinct_plan](../../tests/station_precinct_plan.test.ts)
- 入口 [station_rail_directions](../../tests/station_rail_directions.test.ts)
- 入口 [station_sites](../../tests/station_sites.test.ts)
- 入口 [station_supports](../../tests/station_supports.test.ts)
- 入口 [steep_road_grounding](../../tests/steep_road_grounding.test.ts)
- 入口 [street_light_layout](../../tests/street_light_layout.test.ts)
- 入口 [street_lights](../../tests/street_lights.test.ts)
- 入口 [street_trees](../../tests/street_trees.test.ts)
- 入口 [structure_ground_tiles](../../tests/structure_ground_tiles.test.ts)
- 入口 [structure_road_clearance](../../tests/structure_road_clearance.test.ts)
- 入口 [structure_station_complex](../../tests/structure_station_complex.test.ts)
- 影響先 [subway_entrances](../../tests/subway_entrances.test.ts)
- 影響先 [tire_marks](../../tests/tire_marks.test.ts)
- 影響先 [topology_zone_intersection](../../tests/topology_zone_intersection.test.ts)
- 影響先 [traffic_avoidance](../../tests/traffic_avoidance.test.ts)
- 影響先 [traffic_driving_navigation](../../tests/traffic_driving_navigation.test.ts)
- 影響先 [traffic_spawner_population](../../tests/traffic_spawner_population.test.ts)
- 影響先 [traffic_spawner_vehicles](../../tests/traffic_spawner_vehicles.test.ts)
- 入口 [train_run_audio](../../tests/train_run_audio.test.ts)
- 影響先 [ui_score_and_notices](../../tests/ui_score_and_notices.test.ts)
- 影響先 [v3/building_collision_tiles](../../tests/v3/building_collision_tiles.test.ts)
- 入口 [v3/domain_architecture](../../tests/v3/domain_architecture.test.ts)
- 入口 [v3/editor_graph_connectors](../../tests/v3/editor_graph_connectors.test.ts)
- 入口 [v3/elevated_network_restore](../../tests/v3/elevated_network_restore.test.ts)
- 入口 [v3/game_runtime_v3](../../tests/v3/game_runtime_v3.test.ts)
- 影響先 [v3/junction_ramp_and_viaduct](../../tests/v3/junction_ramp_and_viaduct.test.ts)
- 入口 [v3/junction_variants_and_stations](../../tests/v3/junction_variants_and_stations.test.ts)
- 入口 [v3/retaining_wall_and_outlines](../../tests/v3/retaining_wall_and_outlines.test.ts)
- 入口 [v3/road_centerline_and_manual_objects](../../tests/v3/road_centerline_and_manual_objects.test.ts)
- 入口 [v3/road_geometry_junction](../../tests/v3/road_geometry_junction.test.ts)
- 入口 [v3/road_graph_normalize](../../tests/v3/road_graph_normalize.test.ts)
- 入口 [v3/road_terrain_draping](../../tests/v3/road_terrain_draping.test.ts)
- 入口 [v3/road_zone_and_run_edge_cases](../../tests/v3/road_zone_and_run_edge_cases.test.ts)
- 入口 [v3/runtime_bridge_contract](../../tests/v3/runtime_bridge_contract.test.ts)
- 影響先 [v3/runtime_bridge_spawn_points](../../tests/v3/runtime_bridge_spawn_points.test.ts)
- 入口 [v3/runtime_bridge_tile_raster](../../tests/v3/runtime_bridge_tile_raster.test.ts)
- 入口 [v3/runtime_bridge_topology](../../tests/v3/runtime_bridge_topology.test.ts)
- 影響先 [v3/unified_preview_and_domain](../../tests/v3/unified_preview_and_domain.test.ts)
- 影響先 [vehicle_collision_and_jump](../../tests/vehicle_collision_and_jump.test.ts)
- 影響先 [vehicle_mission](../../tests/vehicle_mission.test.ts)
- 影響先 [vehicle_physics](../../tests/vehicle_physics.test.ts)
- 影響先 [vehicle_physics_update](../../tests/vehicle_physics_update.test.ts)
- 入口 [viaduct_height_and_crossing](../../tests/viaduct_height_and_crossing.test.ts)
- 入口 [viaduct_pillar_junctions](../../tests/viaduct_pillar_junctions.test.ts)
- 入口 [viaduct_shade](../../tests/viaduct_shade.test.ts)
- 入口 [wall_slide](../../tests/wall_slide.test.ts)
- 影響先 [wanted_police_vehicle_attack](../../tests/wanted_police_vehicle_attack.test.ts)
- 影響先 [world_state_foot_and_boarding](../../tests/world_state_foot_and_boarding.test.ts)
- 影響先 [world_state_player_rules](../../tests/world_state_player_rules.test.ts)
- 影響先 [world_v2](../../tests/world_v2.test.ts)

## tests-map-generation-maptopology-generatedefaulttopology

既定の道路網の生成

- 入口 [chunk_renderer_props](../../tests/chunk_renderer_props.test.ts)
- 入口 [chunk_renderer_roads](../../tests/chunk_renderer_roads.test.ts)
- 入口 [left_hand_traffic](../../tests/left_hand_traffic.test.ts)
- 入口 [world_v2](../../tests/world_v2.test.ts)

## tests-map-generation-roadrasterizer-rasterizeallroads

道路のタイル化

- 影響先 [chunk_renderer_props](../../tests/chunk_renderer_props.test.ts)
- 影響先 [chunk_renderer_roads](../../tests/chunk_renderer_roads.test.ts)
- 影響先 [left_hand_traffic](../../tests/left_hand_traffic.test.ts)
- 影響先 [map_compiler_output](../../tests/map_compiler_output.test.ts)
- 影響先 [map_linter_boundaries](../../tests/map_linter_boundaries.test.ts)
- 影響先 [map_v2](../../tests/map_v2.test.ts)
- 影響先 [world_v2](../../tests/world_v2.test.ts)

## tests-map-generation-facilityandspawnplacer-placefacilitiesandspawns

施設・出現地点・駅の配置

- 影響先 [chunk_renderer_props](../../tests/chunk_renderer_props.test.ts)
- 影響先 [chunk_renderer_roads](../../tests/chunk_renderer_roads.test.ts)
- 影響先 [left_hand_traffic](../../tests/left_hand_traffic.test.ts)
- 影響先 [map_compiler_output](../../tests/map_compiler_output.test.ts)
- 影響先 [map_linter_boundaries](../../tests/map_linter_boundaries.test.ts)
- 影響先 [map_v2](../../tests/map_v2.test.ts)
- 影響先 [world_v2](../../tests/world_v2.test.ts)

## tests-map-generation-previewscenedescriptor-buildpreviewscenedescriptor

描画用データの組み立て

- 入口 [camera_elevation](../../tests/camera_elevation.test.ts)
- 入口 [preview_road_cache](../../tests/preview_road_cache.test.ts)
- 入口 [rooftop_layer](../../tests/rooftop_layer.test.ts)
- 入口 [v3/editor_preview_scene](../../tests/v3/editor_preview_scene.test.ts)
- 入口 [v3/game_runtime_v3](../../tests/v3/game_runtime_v3.test.ts)
- 入口 [v3/rail_ramp_viaduct_structure](../../tests/v3/rail_ramp_viaduct_structure.test.ts)
- 入口 [v3/runtime_bridge_contract](../../tests/v3/runtime_bridge_contract.test.ts)
- 入口 [v3/terrain_surface_consumers](../../tests/v3/terrain_surface_consumers.test.ts)
- 入口 [v3/unified_preview_and_domain](../../tests/v3/unified_preview_and_domain.test.ts)
- 入口 [v3_scene_builder_helpers](../../tests/v3_scene_builder_helpers.test.ts)
- 入口 [v3_scene_builder_populate](../../tests/v3_scene_builder_populate.test.ts)

## tests-map-generation-chunkmeshes-addchunkedtrianglemesh

チャンクごとのメッシュ分割・道路の層

- 影響先 [construction_sites](../../tests/construction_sites.test.ts)
- 影響先 [deck_fittings](../../tests/deck_fittings.test.ts)
- 影響先 [editor_preview_scene_lifecycle](../../tests/editor_preview_scene_lifecycle.test.ts)
- 影響先 [expressway_signs](../../tests/expressway_signs.test.ts)
- 影響先 [footprint_ao](../../tests/footprint_ao.test.ts)
- 影響先 [japanese_signals](../../tests/japanese_signals.test.ts)
- 影響先 [object_shadows](../../tests/object_shadows.test.ts)
- 影響先 [park_trees](../../tests/park_trees.test.ts)
- 影響先 [preview_road_cache](../../tests/preview_road_cache.test.ts)
- 影響先 [rooftop_layer](../../tests/rooftop_layer.test.ts)
- 影響先 [scene_markers_and_tree_surfaces](../../tests/scene_markers_and_tree_surfaces.test.ts)
- 影響先 [slope_visuals](../../tests/slope_visuals.test.ts)
- 影響先 [street_dressing](../../tests/street_dressing.test.ts)
- 影響先 [street_lights](../../tests/street_lights.test.ts)
- 影響先 [street_trees](../../tests/street_trees.test.ts)
- 影響先 [subway_entrances](../../tests/subway_entrances.test.ts)
- 影響先 [v3/rail_ramp_viaduct_structure](../../tests/v3/rail_ramp_viaduct_structure.test.ts)
- 影響先 [v3/terrain_surface_consumers](../../tests/v3/terrain_surface_consumers.test.ts)
- 影響先 [v3_scene_builder_assets](../../tests/v3_scene_builder_assets.test.ts)
- 入口 [v3_scene_builder_populate](../../tests/v3_scene_builder_populate.test.ts)
- 影響先 [v3_scene_builder_work_limits](../../tests/v3_scene_builder_work_limits.test.ts)
- 影響先 [v4/v4_chunk_stream_parity](../../tests/v4/v4_chunk_stream_parity.test.ts)
- 影響先 [world_light](../../tests/world_light.test.ts)
- 影響先 [world_shadow](../../tests/world_shadow.test.ts)

## tests-map-generation-scenelights-addtrafficsignals

信号・標識・建物の灯りの配置

- 影響先 [japanese_signals](../../tests/japanese_signals.test.ts)
- 影響先 [light_shader_injection](../../tests/light_shader_injection.test.ts)
- 影響先 [map_lighting_mesh_contract](../../tests/map_lighting_mesh_contract.test.ts)
- 影響先 [night_glow_collection](../../tests/night_glow_collection.test.ts)
- 影響先 [night_glow_mesh](../../tests/night_glow_mesh.test.ts)
- 影響先 [night_glow_patches](../../tests/night_glow_patches.test.ts)
- 影響先 [night_light_shapes](../../tests/night_light_shapes.test.ts)
- 影響先 [night_lights](../../tests/night_lights.test.ts)
- 影響先 [road_marking_material](../../tests/road_marking_material.test.ts)
- 影響先 [searchlight](../../tests/searchlight.test.ts)
- 影響先 [searchlight_drawing](../../tests/searchlight_drawing.test.ts)
- 影響先 [siren_vfx](../../tests/siren_vfx.test.ts)
- 影響先 [traffic_signal_shapes](../../tests/traffic_signal_shapes.test.ts)
- 影響先 [vehicle_light_pool_curve](../../tests/vehicle_light_pool_curve.test.ts)
- 影響先 [vehicle_light_pools](../../tests/vehicle_light_pools.test.ts)
- 影響先 [visual_brushup_shibuya](../../tests/visual_brushup_shibuya.test.ts)
- 影響先 [window_glow](../../tests/window_glow.test.ts)

## tests-road-centerline-evaluateedgecenterline

線形・交差点

- 入口 [barrier_zones](../../tests/barrier_zones.test.ts)
- 影響先 [camera_elevation](../../tests/camera_elevation.test.ts)
- 影響先 [deck_fittings](../../tests/deck_fittings.test.ts)
- 入口 [deck_profile](../../tests/deck_profile.test.ts)
- 入口 [edge_cut_and_merge](../../tests/edge_cut_and_merge.test.ts)
- 影響先 [editorTutorialLayer](../../tests/editorTutorialLayer.test.ts)
- 影響先 [editor_2d_performance](../../tests/editor_2d_performance.test.ts)
- 影響先 [expressway_lanes](../../tests/expressway_lanes.test.ts)
- 入口 [expressway_merge](../../tests/expressway_merge.test.ts)
- 影響先 [expressway_signs](../../tests/expressway_signs.test.ts)
- 影響先 [expressway_traffic](../../tests/expressway_traffic.test.ts)
- 入口 [lane_network](../../tests/lane_network.test.ts)
- 影響先 [lane_network_crosswalks](../../tests/lane_network_crosswalks.test.ts)
- 影響先 [lane_network_rules](../../tests/lane_network_rules.test.ts)
- 影響先 [mission_marker_frame](../../tests/mission_marker_frame.test.ts)
- 影響先 [placement_road_query](../../tests/placement_road_query.test.ts)
- 入口 [portal_legs](../../tests/portal_legs.test.ts)
- 影響先 [rail_branch_barriers](../../tests/rail_branch_barriers.test.ts)
- 入口 [rail_elevation_and_angle_lint](../../tests/rail_elevation_and_angle_lint.test.ts)
- 影響先 [rail_joint_geometry](../../tests/rail_joint_geometry.test.ts)
- 影響先 [rail_station](../../tests/rail_station.test.ts)
- 入口 [right_turn_and_yellow_markings](../../tests/right_turn_and_yellow_markings.test.ts)
- 入口 [right_turn_guide_geometry](../../tests/right_turn_guide_geometry.test.ts)
- 影響先 [river_and_bridge](../../tests/river_and_bridge.test.ts)
- 入口 [road_edge_elevation](../../tests/road_edge_elevation.test.ts)
- 入口 [road_graph_crossings](../../tests/road_graph_crossings.test.ts)
- 影響先 [road_markings](../../tests/road_markings.test.ts)
- 影響先 [road_patterns/road_patterns](../../tests/road_patterns/road_patterns.test.ts)
- 影響先 [road_ribbons_and_junction_surfaces](../../tests/road_ribbons_and_junction_surfaces.test.ts)
- 影響先 [road_slope_clearance](../../tests/road_slope_clearance.test.ts)
- 影響先 [roadside_slopes](../../tests/roadside_slopes.test.ts)
- 影響先 [shibuya_city_finish](../../tests/shibuya_city_finish.test.ts)
- 影響先 [slope_combinations](../../tests/slope_combinations.test.ts)
- 影響先 [steep_road_grounding](../../tests/steep_road_grounding.test.ts)
- 影響先 [structure_polygon_ops](../../tests/structure_polygon_ops.test.ts)
- 影響先 [structure_road_clearance](../../tests/structure_road_clearance.test.ts)
- 入口 [v3/cli_tools](../../tests/v3/cli_tools.test.ts)
- 影響先 [v3/domain_architecture](../../tests/v3/domain_architecture.test.ts)
- 入口 [v3/junction_ramp_and_viaduct](../../tests/v3/junction_ramp_and_viaduct.test.ts)
- 影響先 [v3/junction_variants_and_stations](../../tests/v3/junction_variants_and_stations.test.ts)
- 影響先 [v3/one_way_lane_markings](../../tests/v3/one_way_lane_markings.test.ts)
- 影響先 [v3/procedural_structures](../../tests/v3/procedural_structures.test.ts)
- 影響先 [v3/rail_ramp_viaduct_structure](../../tests/v3/rail_ramp_viaduct_structure.test.ts)
- 影響先 [v3/ramp_junction_continuity](../../tests/v3/ramp_junction_continuity.test.ts)
- 入口 [v3/road_centerline_and_manual_objects](../../tests/v3/road_centerline_and_manual_objects.test.ts)
- 入口 [v3/road_graph_normalize](../../tests/v3/road_graph_normalize.test.ts)
- 影響先 [v3/road_terrain_draping](../../tests/v3/road_terrain_draping.test.ts)
- 影響先 [v3/road_zone_and_run_edge_cases](../../tests/v3/road_zone_and_run_edge_cases.test.ts)
- 入口 [v3/runtime_bridge_topology](../../tests/v3/runtime_bridge_topology.test.ts)
- 影響先 [v3/unified_preview_and_domain](../../tests/v3/unified_preview_and_domain.test.ts)
- 影響先 [viaduct_height_and_crossing](../../tests/viaduct_height_and_crossing.test.ts)
- 入口 [viaduct_pillar_junctions](../../tests/viaduct_pillar_junctions.test.ts)
- 影響先 [viaduct_shade](../../tests/viaduct_shade.test.ts)
- 影響先 [walk_surface](../../tests/walk_surface.test.ts)

## tests-road-roadmarkings-planedgemarkings

白線・停止線・信号

- 入口 [japanese_signals](../../tests/japanese_signals.test.ts)
- 影響先 [map_lighting_mesh_contract](../../tests/map_lighting_mesh_contract.test.ts)
- 影響先 [npc_road_navigation](../../tests/npc_road_navigation.test.ts)
- 影響先 [npc_road_rules](../../tests/npc_road_rules.test.ts)
- 入口 [right_turn_and_yellow_markings](../../tests/right_turn_and_yellow_markings.test.ts)
- 影響先 [signal_timing](../../tests/signal_timing.test.ts)
- 影響先 [traffic_signal_shapes](../../tests/traffic_signal_shapes.test.ts)

## tests-road-terrainsurface-terrainsurface

地形と路面の高さ

- 影響先 [building_outline_and_roof_materials](../../tests/building_outline_and_roof_materials.test.ts)
- 入口 [chunk_slopes](../../tests/chunk_slopes.test.ts)
- 入口 [deck_profile](../../tests/deck_profile.test.ts)
- 影響先 [map_surface_query](../../tests/map_surface_query.test.ts)
- 入口 [retaining_walls](../../tests/retaining_walls.test.ts)
- 入口 [river_bridges_and_banks](../../tests/river_bridges_and_banks.test.ts)
- 入口 [road_centerline_profile](../../tests/road_centerline_profile.test.ts)
- 入口 [road_edge_elevation](../../tests/road_edge_elevation.test.ts)
- 入口 [road_network_primitives](../../tests/road_network_primitives.test.ts)
- 入口 [road_rail_ribbons](../../tests/road_rail_ribbons.test.ts)
- 入口 [road_ribbons_and_junction_surfaces](../../tests/road_ribbons_and_junction_surfaces.test.ts)
- 入口 [road_terrain_lift](../../tests/road_terrain_lift.test.ts)
- 入口 [roadside_shape](../../tests/roadside_shape.test.ts)
- 入口 [roadside_slopes](../../tests/roadside_slopes.test.ts)
- 入口 [station_precinct_plan](../../tests/station_precinct_plan.test.ts)
- 入口 [station_supports](../../tests/station_supports.test.ts)
- 入口 [structure_block_placement](../../tests/structure_block_placement.test.ts)
- 入口 [structure_building_footprint](../../tests/structure_building_footprint.test.ts)
- 入口 [structure_ground_tiles](../../tests/structure_ground_tiles.test.ts)
- 入口 [structure_station_complex](../../tests/structure_station_complex.test.ts)
- 入口 [terrain_mesh_shapes](../../tests/terrain_mesh_shapes.test.ts)
- 入口 [terrain_surface_heights](../../tests/terrain_surface_heights.test.ts)
- 入口 [v3/junction_ramp_and_viaduct](../../tests/v3/junction_ramp_and_viaduct.test.ts)
- 入口 [v3/junction_variants_and_stations](../../tests/v3/junction_variants_and_stations.test.ts)
- 入口 [v3/retaining_wall_and_outlines](../../tests/v3/retaining_wall_and_outlines.test.ts)
- 入口 [walk_surface](../../tests/walk_surface.test.ts)

## tests-road-viaductheight

高架・首都高

- 入口 [deck_profile](../../tests/deck_profile.test.ts)
- 影響先 [expressway_fork_markings](../../tests/expressway_fork_markings.test.ts)
- 影響先 [expressway_lanes](../../tests/expressway_lanes.test.ts)
- 影響先 [expressway_traffic](../../tests/expressway_traffic.test.ts)
- 入口 [junction_poles_and_decals](../../tests/junction_poles_and_decals.test.ts)
- 入口 [v3/runtime_bridge_topology](../../tests/v3/runtime_bridge_topology.test.ts)

## tests-road-viaductstructure-emitviaductdeckandbarriers

高架の床版・側壁・橋脚

- 影響先 [deck_fitting_plan](../../tests/deck_fitting_plan.test.ts)
- 影響先 [junction_poles_and_decals](../../tests/junction_poles_and_decals.test.ts)
- 影響先 [v3/runtime_bridge_topology](../../tests/v3/runtime_bridge_topology.test.ts)
- 影響先 [viaduct_height_and_crossing](../../tests/viaduct_height_and_crossing.test.ts)

## tests-road-lanemarkings-buildedgemarkings

車線の標示・右折の標示

- 影響先 [camera_elevation](../../tests/camera_elevation.test.ts)
- 影響先 [deck_fittings](../../tests/deck_fittings.test.ts)
- 影響先 [deck_profile](../../tests/deck_profile.test.ts)
- 影響先 [editorTutorialLayer](../../tests/editorTutorialLayer.test.ts)
- 影響先 [editor_2d_performance](../../tests/editor_2d_performance.test.ts)
- 影響先 [expressway_merge](../../tests/expressway_merge.test.ts)
- 影響先 [expressway_signs](../../tests/expressway_signs.test.ts)
- 影響先 [lane_network](../../tests/lane_network.test.ts)
- 影響先 [lane_network_crosswalks](../../tests/lane_network_crosswalks.test.ts)
- 影響先 [rail_branch_barriers](../../tests/rail_branch_barriers.test.ts)
- 影響先 [rail_joint_geometry](../../tests/rail_joint_geometry.test.ts)
- 影響先 [rail_station](../../tests/rail_station.test.ts)
- 入口 [right_turn_and_yellow_markings](../../tests/right_turn_and_yellow_markings.test.ts)
- 影響先 [river_and_bridge](../../tests/river_and_bridge.test.ts)
- 影響先 [road_markings](../../tests/road_markings.test.ts)
- 影響先 [road_patterns/road_patterns](../../tests/road_patterns/road_patterns.test.ts)
- 影響先 [road_ribbons_and_junction_surfaces](../../tests/road_ribbons_and_junction_surfaces.test.ts)
- 影響先 [road_slope_clearance](../../tests/road_slope_clearance.test.ts)
- 影響先 [roadside_slopes](../../tests/roadside_slopes.test.ts)
- 影響先 [shibuya_city_finish](../../tests/shibuya_city_finish.test.ts)
- 影響先 [slope_combinations](../../tests/slope_combinations.test.ts)
- 影響先 [steep_road_grounding](../../tests/steep_road_grounding.test.ts)
- 影響先 [v3/domain_architecture](../../tests/v3/domain_architecture.test.ts)
- 影響先 [v3/junction_ramp_and_viaduct](../../tests/v3/junction_ramp_and_viaduct.test.ts)
- 影響先 [v3/junction_variants_and_stations](../../tests/v3/junction_variants_and_stations.test.ts)
- 影響先 [v3/one_way_lane_markings](../../tests/v3/one_way_lane_markings.test.ts)
- 影響先 [v3/procedural_structures](../../tests/v3/procedural_structures.test.ts)
- 影響先 [v3/rail_ramp_viaduct_structure](../../tests/v3/rail_ramp_viaduct_structure.test.ts)
- 影響先 [v3/ramp_junction_continuity](../../tests/v3/ramp_junction_continuity.test.ts)
- 影響先 [v3/road_geometry_junction](../../tests/v3/road_geometry_junction.test.ts)
- 影響先 [v3/road_terrain_draping](../../tests/v3/road_terrain_draping.test.ts)
- 影響先 [v3/road_zone_and_run_edge_cases](../../tests/v3/road_zone_and_run_edge_cases.test.ts)
- 影響先 [v3/unified_preview_and_domain](../../tests/v3/unified_preview_and_domain.test.ts)
- 影響先 [viaduct_height_and_crossing](../../tests/viaduct_height_and_crossing.test.ts)
- 影響先 [viaduct_pillar_junctions](../../tests/viaduct_pillar_junctions.test.ts)
- 影響先 [viaduct_shade](../../tests/viaduct_shade.test.ts)
- 影響先 [walk_surface](../../tests/walk_surface.test.ts)

## tests-road-roaddetailshader-setroadwetness

路面の質感・濡れ

- 影響先 [preview_road_cache](../../tests/preview_road_cache.test.ts)
- 入口 [road_detail_shader_chunks](../../tests/road_detail_shader_chunks.test.ts)
- 影響先 [road_layers](../../tests/road_layers.test.ts)
- 影響先 [road_surface_layers_contract](../../tests/road_surface_layers_contract.test.ts)
- 影響先 [shibuya_city_finish](../../tests/shibuya_city_finish.test.ts)
- 影響先 [shibuya_roof_street](../../tests/shibuya_roof_street.test.ts)
- 影響先 [v3_scene_builder_helpers](../../tests/v3_scene_builder_helpers.test.ts)
- 入口 [visual_brushup_shibuya](../../tests/visual_brushup_shibuya.test.ts)

## tests-road-watersurfacebuilder-builddualgridwatermeshes

水面の描画

- 影響先 [border_and_river_tiles](../../tests/border_and_river_tiles.test.ts)
- 影響先 [river_bridges_and_banks](../../tests/river_bridges_and_banks.test.ts)
- 影響先 [river_cutout](../../tests/river_cutout.test.ts)
- 影響先 [river_network_rules](../../tests/river_network_rules.test.ts)
- 入口 [v3/dual_grid_water](../../tests/v3/dual_grid_water.test.ts)

## tests-buildings-geometrybufferbuilder-pushquad

建物・地面の頂点属性と三角形の分割

- 影響先 [building_outline_and_roof_materials](../../tests/building_outline_and_roof_materials.test.ts)
- 影響先 [building_variety](../../tests/building_variety.test.ts)
- 影響先 [mesh_material_sharing_and_disposal](../../tests/mesh_material_sharing_and_disposal.test.ts)
- 影響先 [rooftop_layer](../../tests/rooftop_layer.test.ts)
- 影響先 [shibuya_facade](../../tests/shibuya_facade.test.ts)
- 影響先 [shibuya_visual_upgrades](../../tests/shibuya_visual_upgrades.test.ts)
- 影響先 [v3/junction_ramp_and_viaduct](../../tests/v3/junction_ramp_and_viaduct.test.ts)
- 影響先 [v3/procedural_mesh_builder](../../tests/v3/procedural_mesh_builder.test.ts)
- 影響先 [v3_scene_builder_populate](../../tests/v3_scene_builder_populate.test.ts)
- 影響先 [wall_patterns](../../tests/wall_patterns.test.ts)
- 影響先 [wall_relief](../../tests/wall_relief.test.ts)
- 影響先 [window_glow](../../tests/window_glow.test.ts)

## tests-buildings-roofclip-clipconvex

屋上の影・設備のはみ出し防止

- 影響先 [landmark_rendering](../../tests/landmark_rendering.test.ts)
- 影響先 [night_glow_collection](../../tests/night_glow_collection.test.ts)
- 入口 [rooftop_layer](../../tests/rooftop_layer.test.ts)
- 影響先 [rooftop_plan](../../tests/rooftop_plan.test.ts)
- 影響先 [shibuya_extra](../../tests/shibuya_extra.test.ts)

## tests-buildings-placement-placechunkblocks

区画・建物の配置

- 影響先 [building_design_layers](../../tests/building_design_layers.test.ts)
- 入口 [building_height_cap](../../tests/building_height_cap.test.ts)
- 影響先 [building_lot_split](../../tests/building_lot_split.test.ts)
- 入口 [building_variety](../../tests/building_variety.test.ts)
- 入口 [chunk_road_blocks](../../tests/chunk_road_blocks.test.ts)
- 入口 [crows](../../tests/crows.test.ts)
- 入口 [editor_zone_editing](../../tests/editor_zone_editing.test.ts)
- 入口 [forest_canopy](../../tests/forest_canopy.test.ts)
- 入口 [ground_edge_and_roadside_meshes](../../tests/ground_edge_and_roadside_meshes.test.ts)
- 入口 [ground_edges](../../tests/ground_edges.test.ts)
- 入口 [landmark_plan](../../tests/landmark_plan.test.ts)
- 入口 [landmark_rendering](../../tests/landmark_rendering.test.ts)
- 入口 [mesh_material_sharing_and_disposal](../../tests/mesh_material_sharing_and_disposal.test.ts)
- 入口 [night_glow_mesh](../../tests/night_glow_mesh.test.ts)
- 入口 [park_trees](../../tests/park_trees.test.ts)
- 入口 [parkingLots](../../tests/parkingLots.test.ts)
- 影響先 [placement_road_query](../../tests/placement_road_query.test.ts)
- 影響先 [plateau_zoning](../../tests/plateau_zoning.test.ts)
- 入口 [precompute_map_project](../../tests/precompute_map_project.test.ts)
- 入口 [rail_station](../../tests/rail_station.test.ts)
- 入口 [river_and_bridge](../../tests/river_and_bridge.test.ts)
- 入口 [rooftop_plan](../../tests/rooftop_plan.test.ts)
- 入口 [shibuya_extra](../../tests/shibuya_extra.test.ts)
- 入口 [shibuya_facade](../../tests/shibuya_facade.test.ts)
- 入口 [station_building_collision](../../tests/station_building_collision.test.ts)
- 影響先 [station_rail_directions](../../tests/station_rail_directions.test.ts)
- 入口 [street_dressing](../../tests/street_dressing.test.ts)
- 入口 [street_front](../../tests/street_front.test.ts)
- 入口 [street_trees](../../tests/street_trees.test.ts)
- 入口 [structure_block_placement](../../tests/structure_block_placement.test.ts)
- 影響先 [structure_building_footprint](../../tests/structure_building_footprint.test.ts)
- 影響先 [structure_catalog](../../tests/structure_catalog.test.ts)
- 影響先 [structure_polygon_ops](../../tests/structure_polygon_ops.test.ts)
- 入口 [subway_entrances](../../tests/subway_entrances.test.ts)
- 入口 [v3/building_collision_exact](../../tests/v3/building_collision_exact.test.ts)
- 入口 [v3/building_collision_tiles](../../tests/v3/building_collision_tiles.test.ts)
- 入口 [v3/building_side_signs](../../tests/v3/building_side_signs.test.ts)
- 入口 [v3/domain_architecture](../../tests/v3/domain_architecture.test.ts)
- 入口 [v3/dual_grid_water](../../tests/v3/dual_grid_water.test.ts)
- 入口 [v3/editor_layers_and_tools](../../tests/v3/editor_layers_and_tools.test.ts)
- 入口 [v3/junction_ramp_and_viaduct](../../tests/v3/junction_ramp_and_viaduct.test.ts)
- 入口 [v3/junction_variants_and_stations](../../tests/v3/junction_variants_and_stations.test.ts)
- 入口 [v3/procedural_mesh_builder](../../tests/v3/procedural_mesh_builder.test.ts)
- 入口 [v3/procedural_structures](../../tests/v3/procedural_structures.test.ts)
- 入口 [v3/rail_ramp_viaduct_structure](../../tests/v3/rail_ramp_viaduct_structure.test.ts)
- 入口 [v3/retaining_wall_and_outlines](../../tests/v3/retaining_wall_and_outlines.test.ts)
- 入口 [v3/road_zone_and_run_edge_cases](../../tests/v3/road_zone_and_run_edge_cases.test.ts)
- 入口 [v3/station_building_structure](../../tests/v3/station_building_structure.test.ts)
- 入口 [v4/v4_chunk_streamer_dressing](../../tests/v4/v4_chunk_streamer_dressing.test.ts)
- 入口 [wall_patterns](../../tests/wall_patterns.test.ts)
- 入口 [xray_player_height_cap](../../tests/xray_player_height_cap.test.ts)

## tests-buildings-buildingdesign-buildlayers

建物の種類・外形

- 入口 [building_lot_split](../../tests/building_lot_split.test.ts)
- 影響先 [covered_walls_and_steps](../../tests/covered_walls_and_steps.test.ts)
- 入口 [downtown_design_rules](../../tests/downtown_design_rules.test.ts)
- 影響先 [landmark_sites](../../tests/landmark_sites.test.ts)
- 影響先 [plateau_zoning](../../tests/plateau_zoning.test.ts)
- 影響先 [structure_building_footprint](../../tests/structure_building_footprint.test.ts)
- 影響先 [structure_catalog](../../tests/structure_catalog.test.ts)
- 影響先 [v3/runtime_bridge_tile_raster](../../tests/v3/runtime_bridge_tile_raster.test.ts)
- 入口 [wall_patterns](../../tests/wall_patterns.test.ts)
- 入口 [wall_relief](../../tests/wall_relief.test.ts)
- 影響先 [world_shadow](../../tests/world_shadow.test.ts)

## tests-buildings-proceduralmeshbuilder-buildproceduralbuildingsmesh

外壁・屋根・看板

- 入口 [building_outline_and_roof_materials](../../tests/building_outline_and_roof_materials.test.ts)
- 入口 [building_variety](../../tests/building_variety.test.ts)
- 影響先 [day_look_values](../../tests/day_look_values.test.ts)
- 影響先 [giant_vision](../../tests/giant_vision.test.ts)
- 影響先 [landmark_rendering](../../tests/landmark_rendering.test.ts)
- 入口 [mesh_material_sharing_and_disposal](../../tests/mesh_material_sharing_and_disposal.test.ts)
- 影響先 [night_glow_collection](../../tests/night_glow_collection.test.ts)
- 入口 [rooftop_layer](../../tests/rooftop_layer.test.ts)
- 影響先 [rooftop_mesh](../../tests/rooftop_mesh.test.ts)
- 影響先 [shibuya_extra](../../tests/shibuya_extra.test.ts)
- 入口 [shibuya_facade](../../tests/shibuya_facade.test.ts)
- 入口 [shibuya_visual_upgrades](../../tests/shibuya_visual_upgrades.test.ts)
- 影響先 [sign_and_parking_meshes](../../tests/sign_and_parking_meshes.test.ts)
- 影響先 [signage_orientation](../../tests/signage_orientation.test.ts)
- 入口 [v3/junction_ramp_and_viaduct](../../tests/v3/junction_ramp_and_viaduct.test.ts)
- 入口 [v3/procedural_mesh_attributes](../../tests/v3/procedural_mesh_attributes.test.ts)
- 入口 [v3/procedural_mesh_snapshot](../../tests/v3/procedural_mesh_snapshot.test.ts)
- 入口 [v3_scene_builder_populate](../../tests/v3_scene_builder_populate.test.ts)
- 入口 [wall_patterns](../../tests/wall_patterns.test.ts)
- 入口 [wall_relief](../../tests/wall_relief.test.ts)
- 入口 [window_glow](../../tests/window_glow.test.ts)

## tests-buildings-grassshellmesh-buildgrassclumpgroup

草の描画・間引き

- 影響先 [chunk_stream_radii](../../tests/chunk_stream_radii.test.ts)
- 入口 [mesh_material_sharing_and_disposal](../../tests/mesh_material_sharing_and_disposal.test.ts)
- 入口 [object_shadows](../../tests/object_shadows.test.ts)
- 影響先 [slope_visuals](../../tests/slope_visuals.test.ts)
- 影響先 [sun_shadow](../../tests/sun_shadow.test.ts)
- 影響先 [v3/editor_preview_scene](../../tests/v3/editor_preview_scene.test.ts)
- 入口 [v3/procedural_mesh_attributes](../../tests/v3/procedural_mesh_attributes.test.ts)
- 入口 [v3/procedural_mesh_builder](../../tests/v3/procedural_mesh_builder.test.ts)
- 入口 [v3/procedural_mesh_snapshot](../../tests/v3/procedural_mesh_snapshot.test.ts)
- 影響先 [v3_scene_builder_helpers](../../tests/v3_scene_builder_helpers.test.ts)
- 影響先 [world_shadow](../../tests/world_shadow.test.ts)
- 影響先 [world_shadow_geometry](../../tests/world_shadow_geometry.test.ts)

## tests-buildings-shellwindshader-attachshellwindshader

草・樹木・のぼりの風揺れ

- 影響先 [park_trees](../../tests/park_trees.test.ts)
- 影響先 [preview_and_vegetation_rendering](../../tests/preview_and_vegetation_rendering.test.ts)
- 影響先 [see_through_actors](../../tests/see_through_actors.test.ts)
- 影響先 [street_dressing_mesh_geometry](../../tests/street_dressing_mesh_geometry.test.ts)
- 影響先 [street_furniture_shapes](../../tests/street_furniture_shapes.test.ts)

## tests-buildings-streetdressing

街路・樹木

- 影響先 [chunk_wall_reuse](../../tests/chunk_wall_reuse.test.ts)
- 入口 [entrance_spawn](../../tests/entrance_spawn.test.ts)
- 影響先 [forest_canopy](../../tests/forest_canopy.test.ts)
- 影響先 [guardrail_curve](../../tests/guardrail_curve.test.ts)
- 入口 [guardrail_posts_and_tree_pits](../../tests/guardrail_posts_and_tree_pits.test.ts)
- 影響先 [guardrail_slope](../../tests/guardrail_slope.test.ts)
- 入口 [kickboard_parking](../../tests/kickboard_parking.test.ts)
- 入口 [kickboard_wall_layout](../../tests/kickboard_wall_layout.test.ts)
- 入口 [knockable_instance_matrices](../../tests/knockable_instance_matrices.test.ts)
- 入口 [npc_spawn_points](../../tests/npc_spawn_points.test.ts)
- 影響先 [park_trees](../../tests/park_trees.test.ts)
- 影響先 [preview_and_vegetation_rendering](../../tests/preview_and_vegetation_rendering.test.ts)
- 影響先 [shibuya_city_finish](../../tests/shibuya_city_finish.test.ts)
- 影響先 [shibuya_extra](../../tests/shibuya_extra.test.ts)
- 影響先 [shibuya_roof_street](../../tests/shibuya_roof_street.test.ts)
- 影響先 [sidewalk_facilities](../../tests/sidewalk_facilities.test.ts)
- 影響先 [slope_visuals](../../tests/slope_visuals.test.ts)
- 入口 [street_dressing](../../tests/street_dressing.test.ts)
- 影響先 [street_dressing_mesh_geometry](../../tests/street_dressing_mesh_geometry.test.ts)
- 入口 [street_front](../../tests/street_front.test.ts)
- 入口 [street_furniture_shapes](../../tests/street_furniture_shapes.test.ts)
- 影響先 [street_lights](../../tests/street_lights.test.ts)
- 影響先 [tactile_paving](../../tests/tactile_paving.test.ts)
- 入口 [v3_scene_builder_helpers](../../tests/v3_scene_builder_helpers.test.ts)
- 入口 [v3_scene_builder_populate](../../tests/v3_scene_builder_populate.test.ts)
- 入口 [v4/v4_chunk_streamer_dressing](../../tests/v4/v4_chunk_streamer_dressing.test.ts)
- 影響先 [world_shadow_geometry](../../tests/world_shadow_geometry.test.ts)

## tests-buildings-chunkenvironment-buildchunkenvgroup

チャンク表示

- 影響先 [construction_sites](../../tests/construction_sites.test.ts)
- 影響先 [deck_fittings](../../tests/deck_fittings.test.ts)
- 影響先 [editor_preview_scene_lifecycle](../../tests/editor_preview_scene_lifecycle.test.ts)
- 影響先 [expressway_signs](../../tests/expressway_signs.test.ts)
- 影響先 [footprint_ao](../../tests/footprint_ao.test.ts)
- 影響先 [japanese_signals](../../tests/japanese_signals.test.ts)
- 影響先 [object_shadows](../../tests/object_shadows.test.ts)
- 影響先 [park_trees](../../tests/park_trees.test.ts)
- 影響先 [preview_road_cache](../../tests/preview_road_cache.test.ts)
- 影響先 [road_layers](../../tests/road_layers.test.ts)
- 影響先 [rooftop_layer](../../tests/rooftop_layer.test.ts)
- 影響先 [scene_markers_and_tree_surfaces](../../tests/scene_markers_and_tree_surfaces.test.ts)
- 影響先 [slope_visuals](../../tests/slope_visuals.test.ts)
- 影響先 [street_dressing](../../tests/street_dressing.test.ts)
- 影響先 [street_lights](../../tests/street_lights.test.ts)
- 影響先 [street_trees](../../tests/street_trees.test.ts)
- 影響先 [subway_entrances](../../tests/subway_entrances.test.ts)
- 影響先 [v3/rail_ramp_viaduct_structure](../../tests/v3/rail_ramp_viaduct_structure.test.ts)
- 影響先 [v3/terrain_surface_consumers](../../tests/v3/terrain_surface_consumers.test.ts)
- 影響先 [v3_scene_builder_assets](../../tests/v3_scene_builder_assets.test.ts)
- 影響先 [v3_scene_builder_work_limits](../../tests/v3_scene_builder_work_limits.test.ts)
- 影響先 [world_light](../../tests/world_light.test.ts)
- 影響先 [world_shadow](../../tests/world_shadow.test.ts)

## tests-buildings-blockarchetypebuilder-compilecityblocks

街区の建物の割り当て

- 影響先 [chunk_renderer_props](../../tests/chunk_renderer_props.test.ts)
- 影響先 [chunk_renderer_roads](../../tests/chunk_renderer_roads.test.ts)
- 影響先 [left_hand_traffic](../../tests/left_hand_traffic.test.ts)
- 影響先 [map_compiler_output](../../tests/map_compiler_output.test.ts)
- 影響先 [map_linter_boundaries](../../tests/map_linter_boundaries.test.ts)
- 影響先 [map_v2](../../tests/map_v2.test.ts)
- 影響先 [world_v2](../../tests/world_v2.test.ts)

## tests-buildings-plateauzoning-applyplateauzoning

PLATEAUの用途・高さの反映

- 影響先 [area_expressway](../../tests/area_expressway.test.ts)
- 影響先 [barrier_zones](../../tests/barrier_zones.test.ts)
- 影響先 [biome_car_ratios](../../tests/biome_car_ratios.test.ts)
- 影響先 [biome_ped_counts](../../tests/biome_ped_counts.test.ts)
- 影響先 [biome_ped_override](../../tests/biome_ped_override.test.ts)
- 影響先 [border_and_river_tiles](../../tests/border_and_river_tiles.test.ts)
- 影響先 [bot_score_strategy](../../tests/bot_score_strategy.test.ts)
- 影響先 [building_variety](../../tests/building_variety.test.ts)
- 影響先 [bus_mission](../../tests/bus_mission.test.ts)
- 影響先 [bus_stop_rules](../../tests/bus_stop_rules.test.ts)
- 影響先 [bus_stops](../../tests/bus_stops.test.ts)
- 影響先 [car_thief_escape_route](../../tests/car_thief_escape_route.test.ts)
- 影響先 [chunk_block_placement](../../tests/chunk_block_placement.test.ts)
- 影響先 [chunk_road_blocks](../../tests/chunk_road_blocks.test.ts)
- 影響先 [chunk_slopes](../../tests/chunk_slopes.test.ts)
- 影響先 [chunk_wall_reuse](../../tests/chunk_wall_reuse.test.ts)
- 影響先 [construction_sites](../../tests/construction_sites.test.ts)
- 影響先 [crows](../../tests/crows.test.ts)
- 影響先 [deck_fitting_plan](../../tests/deck_fitting_plan.test.ts)
- 影響先 [deck_fittings](../../tests/deck_fittings.test.ts)
- 影響先 [deck_profile](../../tests/deck_profile.test.ts)
- 影響先 [edge_cut_and_merge](../../tests/edge_cut_and_merge.test.ts)
- 影響先 [editor_2d_performance](../../tests/editor_2d_performance.test.ts)
- 影響先 [editor_2d_renderer](../../tests/editor_2d_renderer.test.ts)
- 影響先 [editor_detail_panels](../../tests/editor_detail_panels.test.ts)
- 影響先 [editor_entry](../../tests/editor_entry.test.ts)
- 影響先 [editor_expressway](../../tests/editor_expressway.test.ts)
- 影響先 [editor_graph_picking](../../tests/editor_graph_picking.test.ts)
- 影響先 [editor_layer_edits](../../tests/editor_layer_edits.test.ts)
- 影響先 [editor_map_files](../../tests/editor_map_files.test.ts)
- 影響先 [editor_preview_scene_lifecycle](../../tests/editor_preview_scene_lifecycle.test.ts)
- 影響先 [editor_preview_scene_streaming](../../tests/editor_preview_scene_streaming.test.ts)
- 影響先 [editor_small_ops](../../tests/editor_small_ops.test.ts)
- 影響先 [editor_tutorial_panel](../../tests/editor_tutorial_panel.test.ts)
- 影響先 [editor_zone_editing](../../tests/editor_zone_editing.test.ts)
- 影響先 [elevation_brush](../../tests/elevation_brush.test.ts)
- 影響先 [expressway_fork_markings](../../tests/expressway_fork_markings.test.ts)
- 影響先 [expressway_lanes](../../tests/expressway_lanes.test.ts)
- 影響先 [expressway_marking_shapes](../../tests/expressway_marking_shapes.test.ts)
- 影響先 [expressway_merge](../../tests/expressway_merge.test.ts)
- 影響先 [expressway_traffic](../../tests/expressway_traffic.test.ts)
- 影響先 [forest_canopy](../../tests/forest_canopy.test.ts)
- 影響先 [ground_edges](../../tests/ground_edges.test.ts)
- 影響先 [junction_poles_and_decals](../../tests/junction_poles_and_decals.test.ts)
- 影響先 [landmark_designs](../../tests/landmark_designs.test.ts)
- 影響先 [landmark_plan](../../tests/landmark_plan.test.ts)
- 影響先 [landmark_rendering](../../tests/landmark_rendering.test.ts)
- 影響先 [landmark_sites](../../tests/landmark_sites.test.ts)
- 影響先 [lane_assist](../../tests/lane_assist.test.ts)
- 影響先 [lane_network](../../tests/lane_network.test.ts)
- 影響先 [lane_network_crosswalks](../../tests/lane_network_crosswalks.test.ts)
- 影響先 [lane_network_rules](../../tests/lane_network_rules.test.ts)
- 影響先 [mesh_material_sharing_and_disposal](../../tests/mesh_material_sharing_and_disposal.test.ts)
- 影響先 [minimap](../../tests/minimap.test.ts)
- 影響先 [minimap_drawing](../../tests/minimap_drawing.test.ts)
- 影響先 [mission_marker_frame](../../tests/mission_marker_frame.test.ts)
- 影響先 [new_vehicle_designs](../../tests/new_vehicle_designs.test.ts)
- 影響先 [night_glow_collection](../../tests/night_glow_collection.test.ts)
- 影響先 [park_trees](../../tests/park_trees.test.ts)
- 影響先 [placement_road_query](../../tests/placement_road_query.test.ts)
- 影響先 [prng_reference](../../tests/prng_reference.test.ts)
- 影響先 [procedural_textures_rooftop_layer](../../tests/procedural_textures_rooftop_layer.test.ts)
- 影響先 [procedural_traffic_signals](../../tests/procedural_traffic_signals.test.ts)
- 影響先 [rail_branch_barriers](../../tests/rail_branch_barriers.test.ts)
- 影響先 [rail_elevation_and_angle_lint](../../tests/rail_elevation_and_angle_lint.test.ts)
- 影響先 [rail_graph_geometry](../../tests/rail_graph_geometry.test.ts)
- 影響先 [rail_joint_geometry](../../tests/rail_joint_geometry.test.ts)
- 影響先 [rail_station](../../tests/rail_station.test.ts)
- 影響先 [retaining_wall_blocks](../../tests/retaining_wall_blocks.test.ts)
- 影響先 [retaining_walls](../../tests/retaining_walls.test.ts)
- 影響先 [right_turn_and_yellow_markings](../../tests/right_turn_and_yellow_markings.test.ts)
- 影響先 [right_turn_guide_geometry](../../tests/right_turn_guide_geometry.test.ts)
- 影響先 [river_and_bridge](../../tests/river_and_bridge.test.ts)
- 影響先 [river_bridges_and_banks](../../tests/river_bridges_and_banks.test.ts)
- 影響先 [river_cutout](../../tests/river_cutout.test.ts)
- 影響先 [river_network_rules](../../tests/river_network_rules.test.ts)
- 影響先 [road_centerline_profile](../../tests/road_centerline_profile.test.ts)
- 影響先 [road_edge_elevation](../../tests/road_edge_elevation.test.ts)
- 影響先 [road_graph_crossings](../../tests/road_graph_crossings.test.ts)
- 影響先 [road_lane_and_junction_marks](../../tests/road_lane_and_junction_marks.test.ts)
- 影響先 [road_layout_rules](../../tests/road_layout_rules.test.ts)
- 影響先 [road_network_primitives](../../tests/road_network_primitives.test.ts)
- 影響先 [road_patterns/road_patterns](../../tests/road_patterns/road_patterns.test.ts)
- 影響先 [road_rail_ribbons](../../tests/road_rail_ribbons.test.ts)
- 影響先 [road_ribbons_and_junction_surfaces](../../tests/road_ribbons_and_junction_surfaces.test.ts)
- 影響先 [road_slope_clearance](../../tests/road_slope_clearance.test.ts)
- 影響先 [road_small_rules](../../tests/road_small_rules.test.ts)
- 影響先 [roadside_scene](../../tests/roadside_scene.test.ts)
- 影響先 [roadside_slopes](../../tests/roadside_slopes.test.ts)
- 影響先 [scene_markers_and_tree_surfaces](../../tests/scene_markers_and_tree_surfaces.test.ts)
- 影響先 [sidewalk_facilities](../../tests/sidewalk_facilities.test.ts)
- 影響先 [slope_combinations](../../tests/slope_combinations.test.ts)
- 影響先 [station_building_collision](../../tests/station_building_collision.test.ts)
- 影響先 [station_precinct_plan](../../tests/station_precinct_plan.test.ts)
- 影響先 [station_rail_directions](../../tests/station_rail_directions.test.ts)
- 影響先 [station_sites](../../tests/station_sites.test.ts)
- 影響先 [station_structure_layout](../../tests/station_structure_layout.test.ts)
- 影響先 [station_supports](../../tests/station_supports.test.ts)
- 影響先 [steep_road_grounding](../../tests/steep_road_grounding.test.ts)
- 影響先 [street_light_layout](../../tests/street_light_layout.test.ts)
- 影響先 [street_lights](../../tests/street_lights.test.ts)
- 影響先 [street_trees](../../tests/street_trees.test.ts)
- 影響先 [structure_block_placement](../../tests/structure_block_placement.test.ts)
- 影響先 [structure_building_footprint](../../tests/structure_building_footprint.test.ts)
- 影響先 [structure_catalog](../../tests/structure_catalog.test.ts)
- 影響先 [structure_ground_tiles](../../tests/structure_ground_tiles.test.ts)
- 影響先 [structure_road_clearance](../../tests/structure_road_clearance.test.ts)
- 影響先 [structure_station_complex](../../tests/structure_station_complex.test.ts)
- 影響先 [subway_entrances](../../tests/subway_entrances.test.ts)
- 影響先 [terrain_mesh_shapes](../../tests/terrain_mesh_shapes.test.ts)
- 影響先 [terrain_surface_heights](../../tests/terrain_surface_heights.test.ts)
- 影響先 [train_run_audio](../../tests/train_run_audio.test.ts)
- 影響先 [train_stations](../../tests/train_stations.test.ts)
- 影響先 [train_tracks_and_chime](../../tests/train_tracks_and_chime.test.ts)
- 影響先 [tunnel_edge_roads](../../tests/tunnel_edge_roads.test.ts)
- 影響先 [tutorialSchema](../../tests/tutorialSchema.test.ts)
- 影響先 [tutorialSystem](../../tests/tutorialSystem.test.ts)
- 影響先 [v3/building_collision_exact](../../tests/v3/building_collision_exact.test.ts)
- 影響先 [v3/building_collision_tiles](../../tests/v3/building_collision_tiles.test.ts)
- 影響先 [v3/cli_tools](../../tests/v3/cli_tools.test.ts)
- 影響先 [v3/domain_architecture](../../tests/v3/domain_architecture.test.ts)
- 影響先 [v3/dual_grid_water](../../tests/v3/dual_grid_water.test.ts)
- 影響先 [v3/editor_draft_storage](../../tests/v3/editor_draft_storage.test.ts)
- 影響先 [v3/editor_elevation_object_layers](../../tests/v3/editor_elevation_object_layers.test.ts)
- 影響先 [v3/editor_graph_connectors](../../tests/v3/editor_graph_connectors.test.ts)
- 影響先 [v3/editor_layers_and_tools](../../tests/v3/editor_layers_and_tools.test.ts)
- 影響先 [v3/elevated_network_restore](../../tests/v3/elevated_network_restore.test.ts)
- 影響先 [v3/game_runtime_v3](../../tests/v3/game_runtime_v3.test.ts)
- 影響先 [v3/junction_ramp_and_viaduct](../../tests/v3/junction_ramp_and_viaduct.test.ts)
- 影響先 [v3/junction_variants_and_stations](../../tests/v3/junction_variants_and_stations.test.ts)
- 影響先 [v3/map_editor](../../tests/v3/map_editor.test.ts)
- 影響先 [v3/procedural_mesh_builder](../../tests/v3/procedural_mesh_builder.test.ts)
- 影響先 [v3/procedural_structures](../../tests/v3/procedural_structures.test.ts)
- 影響先 [v3/ramp_junction_continuity](../../tests/v3/ramp_junction_continuity.test.ts)
- 影響先 [v3/retaining_wall_and_outlines](../../tests/v3/retaining_wall_and_outlines.test.ts)
- 影響先 [v3/road_centerline_and_manual_objects](../../tests/v3/road_centerline_and_manual_objects.test.ts)
- 影響先 [v3/road_geometry_junction](../../tests/v3/road_geometry_junction.test.ts)
- 影響先 [v3/road_graph_normalize](../../tests/v3/road_graph_normalize.test.ts)
- 影響先 [v3/road_terrain_draping](../../tests/v3/road_terrain_draping.test.ts)
- 影響先 [v3/road_zone_and_run_edge_cases](../../tests/v3/road_zone_and_run_edge_cases.test.ts)
- 影響先 [v3/runtime_bridge_contract](../../tests/v3/runtime_bridge_contract.test.ts)
- 影響先 [v3/runtime_bridge_spawn_points](../../tests/v3/runtime_bridge_spawn_points.test.ts)
- 影響先 [v3/runtime_bridge_tile_raster](../../tests/v3/runtime_bridge_tile_raster.test.ts)
- 影響先 [v3/runtime_bridge_topology](../../tests/v3/runtime_bridge_topology.test.ts)
- 影響先 [v3/terrain_surface](../../tests/v3/terrain_surface.test.ts)
- 影響先 [v3/terrain_surface_consumers](../../tests/v3/terrain_surface_consumers.test.ts)
- 影響先 [v3/unified_preview_and_domain](../../tests/v3/unified_preview_and_domain.test.ts)
- 影響先 [v3_preview_runner](../../tests/v3_preview_runner.test.ts)
- 影響先 [v3_scene_builder_populate](../../tests/v3_scene_builder_populate.test.ts)
- 影響先 [v4/editor_opfs](../../tests/v4/editor_opfs.test.ts)
- 影響先 [v4/map_transfer_integration](../../tests/v4/map_transfer_integration.test.ts)
- 影響先 [v4/opfs_storage_and_streaming](../../tests/v4/opfs_storage_and_streaming.test.ts)
- 影響先 [v4/v4_archive_and_tar](../../tests/v4/v4_archive_and_tar.test.ts)
- 影響先 [v4/v4_chunk_split_and_assembly](../../tests/v4/v4_chunk_split_and_assembly.test.ts)
- 影響先 [v4/v4_chunk_stream_order](../../tests/v4/v4_chunk_stream_order.test.ts)
- 影響先 [v4/v4_chunk_stream_parity](../../tests/v4/v4_chunk_stream_parity.test.ts)
- 影響先 [v4/v4_chunk_streamer](../../tests/v4/v4_chunk_streamer.test.ts)
- 影響先 [v4/v4_map_loader_flow](../../tests/v4/v4_map_loader_flow.test.ts)
- 影響先 [vehicle_actor_rules](../../tests/vehicle_actor_rules.test.ts)
- 影響先 [vehicle_mission](../../tests/vehicle_mission.test.ts)
- 影響先 [vehicle_mission_bus_and_waiting](../../tests/vehicle_mission_bus_and_waiting.test.ts)
- 影響先 [vehicle_mission_bus_flow](../../tests/vehicle_mission_bus_flow.test.ts)
- 影響先 [vehicle_mission_rules](../../tests/vehicle_mission_rules.test.ts)
- 影響先 [viaduct_height_and_crossing](../../tests/viaduct_height_and_crossing.test.ts)
- 影響先 [viaduct_pillar_junctions](../../tests/viaduct_pillar_junctions.test.ts)
- 影響先 [viaduct_shade](../../tests/viaduct_shade.test.ts)
- 影響先 [walk_surface_collision](../../tests/walk_surface_collision.test.ts)
- 影響先 [wall_patterns](../../tests/wall_patterns.test.ts)
- 影響先 [wall_slide](../../tests/wall_slide.test.ts)
- 影響先 [world_light](../../tests/world_light.test.ts)
- 影響先 [world_shadow](../../tests/world_shadow.test.ts)
- 影響先 [xray_player_height_cap](../../tests/xray_player_height_cap.test.ts)

## tests-buildings-facade-shapefacadering

壁面の模様と配色

- 入口 [shibuya_city_finish](../../tests/shibuya_city_finish.test.ts)
- 入口 [shibuya_facade](../../tests/shibuya_facade.test.ts)
- 入口 [wall_patterns](../../tests/wall_patterns.test.ts)
- 入口 [wall_relief](../../tests/wall_relief.test.ts)

## tests-buildings-projectedshadow-computeprojectedshadowpolygon

建物の影の形

- 入口 [building_variety](../../tests/building_variety.test.ts)
- 影響先 [footprint_ao](../../tests/footprint_ao.test.ts)
- 影響先 [grass_shadow_fit](../../tests/grass_shadow_fit.test.ts)
- 影響先 [light_shader_injection](../../tests/light_shader_injection.test.ts)
- 影響先 [mesh_material_sharing_and_disposal](../../tests/mesh_material_sharing_and_disposal.test.ts)
- 影響先 [object_shadows](../../tests/object_shadows.test.ts)
- 影響先 [park_trees](../../tests/park_trees.test.ts)
- 影響先 [rooftop_layer](../../tests/rooftop_layer.test.ts)
- 影響先 [shibuya_roof_street](../../tests/shibuya_roof_street.test.ts)
- 影響先 [shibuya_visual_upgrades](../../tests/shibuya_visual_upgrades.test.ts)
- 影響先 [single_pass_materials](../../tests/single_pass_materials.test.ts)
- 影響先 [slope_combinations](../../tests/slope_combinations.test.ts)
- 影響先 [slope_visuals](../../tests/slope_visuals.test.ts)
- 影響先 [sun_shadow](../../tests/sun_shadow.test.ts)
- 影響先 [v3_scene_builder_populate](../../tests/v3_scene_builder_populate.test.ts)
- 入口 [viaduct_shade](../../tests/viaduct_shade.test.ts)
- 影響先 [world_light](../../tests/world_light.test.ts)
- 入口 [world_shadow](../../tests/world_shadow.test.ts)

## tests-buildings-groundedges-smoothgroundedges

歩道・緑地の縁取り

- 影響先 [building_outline_and_roof_materials](../../tests/building_outline_and_roof_materials.test.ts)
- 入口 [mesh_parts_and_shader_slots](../../tests/mesh_parts_and_shader_slots.test.ts)
- 影響先 [v3/procedural_mesh_attributes](../../tests/v3/procedural_mesh_attributes.test.ts)
- 影響先 [v3/procedural_mesh_builder](../../tests/v3/procedural_mesh_builder.test.ts)
- 影響先 [v3/procedural_mesh_snapshot](../../tests/v3/procedural_mesh_snapshot.test.ts)

## tests-buildings-crows-updatecrowflock

カラス・ハトの群れ

- 入口 [bird_schedule](../../tests/bird_schedule.test.ts)
- 影響先 [crow_flock_renderer_detail](../../tests/crow_flock_renderer_detail.test.ts)
- 入口 [crows](../../tests/crows.test.ts)
- 影響先 [pigeon_flock_renderer](../../tests/pigeon_flock_renderer.test.ts)
- 入口 [pigeon_sidewalk_height](../../tests/pigeon_sidewalk_height.test.ts)
- 入口 [pigeons](../../tests/pigeons.test.ts)
- 影響先 [preview_mobs](../../tests/preview_mobs.test.ts)
- 影響先 [preview_mobs_wiring](../../tests/preview_mobs_wiring.test.ts)

## tests-rail-stationstructure-buildstationstructure

ホーム・駅舎

- 入口 [rail_station](../../tests/rail_station.test.ts)
- 入口 [station_precinct_plan](../../tests/station_precinct_plan.test.ts)
- 影響先 [station_rail_directions](../../tests/station_rail_directions.test.ts)
- 影響先 [structure_station_complex](../../tests/structure_station_complex.test.ts)

## tests-rail-raillines-buildraillinetracks

線路と運行経路

- 入口 [rail_elevation_and_angle_lint](../../tests/rail_elevation_and_angle_lint.test.ts)
- 入口 [rail_graph_geometry](../../tests/rail_graph_geometry.test.ts)
- 入口 [rail_station](../../tests/rail_station.test.ts)
- 影響先 [train_rail_controller](../../tests/train_rail_controller.test.ts)
- 入口 [train_run_audio](../../tests/train_run_audio.test.ts)
- 入口 [v3/elevated_network_restore](../../tests/v3/elevated_network_restore.test.ts)
- 入口 [v3/runtime_bridge_topology](../../tests/v3/runtime_bridge_topology.test.ts)
- 影響先 [world_state_wiring](../../tests/world_state_wiring.test.ts)

## tests-rail-trainstations-placetrainstations

停車・再発車

- 入口 [facility_and_spawn_placer](../../tests/facility_and_spawn_placer.test.ts)
- 入口 [rail_graph_geometry](../../tests/rail_graph_geometry.test.ts)
- 入口 [rail_station](../../tests/rail_station.test.ts)
- 影響先 [train_run_audio](../../tests/train_run_audio.test.ts)

## tests-rail-railribbons-buildrailedgeribbons

線路の帯と高架の接続

- 影響先 [camera_elevation](../../tests/camera_elevation.test.ts)
- 影響先 [deck_fittings](../../tests/deck_fittings.test.ts)
- 影響先 [deck_profile](../../tests/deck_profile.test.ts)
- 影響先 [editorTutorialLayer](../../tests/editorTutorialLayer.test.ts)
- 影響先 [editor_2d_performance](../../tests/editor_2d_performance.test.ts)
- 影響先 [expressway_merge](../../tests/expressway_merge.test.ts)
- 影響先 [expressway_signs](../../tests/expressway_signs.test.ts)
- 影響先 [lane_network](../../tests/lane_network.test.ts)
- 影響先 [lane_network_crosswalks](../../tests/lane_network_crosswalks.test.ts)
- 影響先 [rail_branch_barriers](../../tests/rail_branch_barriers.test.ts)
- 影響先 [rail_joint_geometry](../../tests/rail_joint_geometry.test.ts)
- 影響先 [rail_station](../../tests/rail_station.test.ts)
- 影響先 [right_turn_and_yellow_markings](../../tests/right_turn_and_yellow_markings.test.ts)
- 影響先 [river_and_bridge](../../tests/river_and_bridge.test.ts)
- 影響先 [road_markings](../../tests/road_markings.test.ts)
- 影響先 [road_patterns/road_patterns](../../tests/road_patterns/road_patterns.test.ts)
- 影響先 [road_ribbons_and_junction_surfaces](../../tests/road_ribbons_and_junction_surfaces.test.ts)
- 影響先 [road_slope_clearance](../../tests/road_slope_clearance.test.ts)
- 影響先 [roadside_slopes](../../tests/roadside_slopes.test.ts)
- 影響先 [shibuya_city_finish](../../tests/shibuya_city_finish.test.ts)
- 影響先 [slope_combinations](../../tests/slope_combinations.test.ts)
- 影響先 [steep_road_grounding](../../tests/steep_road_grounding.test.ts)
- 影響先 [v3/domain_architecture](../../tests/v3/domain_architecture.test.ts)
- 影響先 [v3/junction_ramp_and_viaduct](../../tests/v3/junction_ramp_and_viaduct.test.ts)
- 影響先 [v3/junction_variants_and_stations](../../tests/v3/junction_variants_and_stations.test.ts)
- 影響先 [v3/one_way_lane_markings](../../tests/v3/one_way_lane_markings.test.ts)
- 影響先 [v3/procedural_structures](../../tests/v3/procedural_structures.test.ts)
- 影響先 [v3/rail_ramp_viaduct_structure](../../tests/v3/rail_ramp_viaduct_structure.test.ts)
- 影響先 [v3/ramp_junction_continuity](../../tests/v3/ramp_junction_continuity.test.ts)
- 影響先 [v3/road_geometry_junction](../../tests/v3/road_geometry_junction.test.ts)
- 影響先 [v3/road_terrain_draping](../../tests/v3/road_terrain_draping.test.ts)
- 影響先 [v3/road_zone_and_run_edge_cases](../../tests/v3/road_zone_and_run_edge_cases.test.ts)
- 影響先 [v3/unified_preview_and_domain](../../tests/v3/unified_preview_and_domain.test.ts)
- 影響先 [viaduct_height_and_crossing](../../tests/viaduct_height_and_crossing.test.ts)
- 影響先 [viaduct_pillar_junctions](../../tests/viaduct_pillar_junctions.test.ts)
- 影響先 [viaduct_shade](../../tests/viaduct_shade.test.ts)
- 影響先 [walk_surface](../../tests/walk_surface.test.ts)

## tests-editor-editorselectioncontroller-dragcreateedge

グラフ編集

- 影響先 [edge_cut_and_merge](../../tests/edge_cut_and_merge.test.ts)
- 影響先 [editor_small_ops](../../tests/editor_small_ops.test.ts)
- 影響先 [rail_station](../../tests/rail_station.test.ts)
- 影響先 [road_graph_crossings](../../tests/road_graph_crossings.test.ts)

## tests-editor-zoneediting-zoneeditor

区画・配置物

- 影響先 [editorTutorialLayer](../../tests/editorTutorialLayer.test.ts)
- 影響先 [editor_expressway](../../tests/editor_expressway.test.ts)
- 影響先 [editor_tutorial_panel](../../tests/editor_tutorial_panel.test.ts)
- 入口 [subway_entrances](../../tests/subway_entrances.test.ts)
- 入口 [v3/editor_elevation_object_layers](../../tests/v3/editor_elevation_object_layers.test.ts)
- 入口 [v3/editor_layers_and_tools](../../tests/v3/editor_layers_and_tools.test.ts)
- 影響先 [viaduct_height_and_crossing](../../tests/viaduct_height_and_crossing.test.ts)

## tests-editor-gridediting-painttilecell

タイル・チャンクの塗りと選択

- 影響先 [barrier_zones](../../tests/barrier_zones.test.ts)
- 影響先 [biome_car_ratios](../../tests/biome_car_ratios.test.ts)
- 影響先 [biome_ped_counts](../../tests/biome_ped_counts.test.ts)
- 影響先 [biome_ped_override](../../tests/biome_ped_override.test.ts)
- 影響先 [edge_cut_and_merge](../../tests/edge_cut_and_merge.test.ts)
- 影響先 [editorTutorialLayer](../../tests/editorTutorialLayer.test.ts)
- 影響先 [editor_2d_input](../../tests/editor_2d_input.test.ts)
- 影響先 [editor_2d_renderer](../../tests/editor_2d_renderer.test.ts)
- 影響先 [editor_detail_panels](../../tests/editor_detail_panels.test.ts)
- 影響先 [editor_entry](../../tests/editor_entry.test.ts)
- 影響先 [editor_expressway](../../tests/editor_expressway.test.ts)
- 影響先 [editor_layer_edits](../../tests/editor_layer_edits.test.ts)
- 影響先 [editor_object_layer_background](../../tests/editor_object_layer_background.test.ts)
- 影響先 [editor_tutorial_panel](../../tests/editor_tutorial_panel.test.ts)
- 影響先 [editor_zone_editing](../../tests/editor_zone_editing.test.ts)
- 影響先 [subway_entrances](../../tests/subway_entrances.test.ts)
- 影響先 [v3/editor_elevation_object_layers](../../tests/v3/editor_elevation_object_layers.test.ts)
- 影響先 [v3/editor_layer_controller_settings](../../tests/v3/editor_layer_controller_settings.test.ts)
- 影響先 [v3/junction_ramp_and_viaduct](../../tests/v3/junction_ramp_and_viaduct.test.ts)
- 影響先 [v3/junction_variants_and_stations](../../tests/v3/junction_variants_and_stations.test.ts)
- 影響先 [v3/road_graph_normalize](../../tests/v3/road_graph_normalize.test.ts)
- 影響先 [viaduct_height_and_crossing](../../tests/viaduct_height_and_crossing.test.ts)

## tests-editor-editormapfiles-bindeditormapfiles

保存・読み込み

- 入口 [editor_entry](../../tests/editor_entry.test.ts)
- 入口 [editor_small_ops](../../tests/editor_small_ops.test.ts)
- 影響先 [editor_zone_editing](../../tests/editor_zone_editing.test.ts)
- 影響先 [v3/map_editor](../../tests/v3/map_editor.test.ts)
- 影響先 [v3/road_zone_and_run_edge_cases](../../tests/v3/road_zone_and_run_edge_cases.test.ts)

## tests-editor-editorpreviewscene-update

3Dと実ゲームの比較

- 影響先 [chunk_stream_radii](../../tests/chunk_stream_radii.test.ts)
- 影響先 [construction_sites](../../tests/construction_sites.test.ts)
- 影響先 [deck_fittings](../../tests/deck_fittings.test.ts)
- 入口 [editor_preview_scene_lifecycle](../../tests/editor_preview_scene_lifecycle.test.ts)
- 影響先 [editor_small_ops](../../tests/editor_small_ops.test.ts)
- 影響先 [expressway_signs](../../tests/expressway_signs.test.ts)
- 影響先 [footprint_ao](../../tests/footprint_ao.test.ts)
- 影響先 [japanese_signals](../../tests/japanese_signals.test.ts)
- 影響先 [object_shadows](../../tests/object_shadows.test.ts)
- 影響先 [park_trees](../../tests/park_trees.test.ts)
- 影響先 [preview_road_cache](../../tests/preview_road_cache.test.ts)
- 影響先 [road_layers](../../tests/road_layers.test.ts)
- 入口 [roadside_scene](../../tests/roadside_scene.test.ts)
- 影響先 [rooftop_layer](../../tests/rooftop_layer.test.ts)
- 影響先 [scene_markers_and_tree_surfaces](../../tests/scene_markers_and_tree_surfaces.test.ts)
- 影響先 [slope_visuals](../../tests/slope_visuals.test.ts)
- 影響先 [street_dressing](../../tests/street_dressing.test.ts)
- 影響先 [street_lights](../../tests/street_lights.test.ts)
- 影響先 [street_trees](../../tests/street_trees.test.ts)
- 影響先 [subway_entrances](../../tests/subway_entrances.test.ts)
- 影響先 [v3/editor_draft_storage](../../tests/v3/editor_draft_storage.test.ts)
- 入口 [v3/editor_preview_scene](../../tests/v3/editor_preview_scene.test.ts)
- 影響先 [v3/game_runtime_v3](../../tests/v3/game_runtime_v3.test.ts)
- 影響先 [v3/grass_shell_budget](../../tests/v3/grass_shell_budget.test.ts)
- 影響先 [v3/map_editor](../../tests/v3/map_editor.test.ts)
- 影響先 [v3/rail_ramp_viaduct_structure](../../tests/v3/rail_ramp_viaduct_structure.test.ts)
- 影響先 [v3/terrain_surface_consumers](../../tests/v3/terrain_surface_consumers.test.ts)
- 影響先 [v3_scene_builder_assets](../../tests/v3_scene_builder_assets.test.ts)
- 影響先 [v3_scene_builder_helpers](../../tests/v3_scene_builder_helpers.test.ts)
- 影響先 [v3_scene_builder_populate](../../tests/v3_scene_builder_populate.test.ts)
- 影響先 [v3_scene_builder_work_limits](../../tests/v3_scene_builder_work_limits.test.ts)
- 影響先 [v4/v4_chunk_stream_order](../../tests/v4/v4_chunk_stream_order.test.ts)
- 影響先 [v4/v4_chunk_stream_parity](../../tests/v4/v4_chunk_stream_parity.test.ts)
- 影響先 [world_light](../../tests/world_light.test.ts)
- 影響先 [world_shadow](../../tests/world_shadow.test.ts)

## tests-editor-previewcamerarig

3Dプレビューのカメラ

- 影響先 [base_camera_controller](../../tests/base_camera_controller.test.ts)
- 影響先 [camera_elevation](../../tests/camera_elevation.test.ts)
- 入口 [game_entry](../../tests/game_entry.test.ts)
- 影響先 [gameapp_match_start_flow](../../tests/gameapp_match_start_flow.test.ts)
- 入口 [preview_camera_pose](../../tests/preview_camera_pose.test.ts)
- 入口 [preview_camera_rig_values](../../tests/preview_camera_rig_values.test.ts)
- 入口 [preview_mobs](../../tests/preview_mobs.test.ts)
- 影響先 [replay_ui_and_free_camera](../../tests/replay_ui_and_free_camera.test.ts)
- 入口 [shared_module_boundaries](../../tests/shared_module_boundaries.test.ts)
