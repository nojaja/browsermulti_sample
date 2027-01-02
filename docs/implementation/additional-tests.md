<!-- npm run docs で自動生成。分類と代表テストは scripts/implementation_index.json で編集 -->

# 追加テスト候補

[機能別索引](INDEX.md)

## tests-rules-worldentities-initplacedvehicles

初期車両と配置枠の再出現

- 影響先 [domain/building_collision_exact](../../tests/domain/building_collision_exact.test.ts)
- 影響先 [domain/placement/entrance_spawn](../../tests/domain/placement/entrance_spawn.test.ts)
- 影響先 [domain/placement/kickboard_parking](../../tests/domain/placement/kickboard_parking.test.ts)
- 影響先 [domain/road/camera_elevation](../../tests/domain/road/camera_elevation.test.ts)
- 影響先 [domain/road/junction_variants_and_stations](../../tests/domain/road/junction_variants_and_stations.test.ts)
- 影響先 [domain/vfx/chase_vfx_render](../../tests/domain/vfx/chase_vfx_render.test.ts)
- 影響先 [domain/vfx/vehicle_damage_rules](../../tests/domain/vfx/vehicle_damage_rules.test.ts)
- 影響先 [editor/biome_car_ratios](../../tests/editor/biome_car_ratios.test.ts)
- 影響先 [editor/biome_ped_counts](../../tests/editor/biome_ped_counts.test.ts)
- 影響先 [editor/biome_ped_override](../../tests/editor/biome_ped_override.test.ts)
- 影響先 [game-app/app/gameapp_frame_update](../../tests/game-app/app/gameapp_frame_update.test.ts)
- 影響先 [game-app/app/gameapp_three_scene](../../tests/game-app/app/gameapp_three_scene.test.ts)
- 影響先 [game-app/app/preview_mobs](../../tests/game-app/app/preview_mobs.test.ts)
- 影響先 [game-app/engine/audio/npc_walk_and_ambience](../../tests/game-app/engine/audio/npc_walk_and_ambience.test.ts)
- 影響先 [game-app/engine/audio/sfx_assets_and_run_over](../../tests/game-app/engine/audio/sfx_assets_and_run_over.test.ts)
- 影響先 [game-app/engine/camera/molotov_vfx](../../tests/game-app/engine/camera/molotov_vfx.test.ts)
- 影響先 [game-app/engine/lighting/muzzle_vfx](../../tests/game-app/engine/lighting/muzzle_vfx.test.ts)
- 影響先 [game-app/engine/sprite/carjack_door_animation](../../tests/game-app/engine/sprite/carjack_door_animation.test.ts)
- 影響先 [game-app/engine/sprite/character_stack_visuals](../../tests/game-app/engine/sprite/character_stack_visuals.test.ts)
- 影響先 [game-app/engine/sprite/explosion_vfx](../../tests/game-app/engine/sprite/explosion_vfx.test.ts)
- 影響先 [game-app/engine/sprite/npc_door_and_world_bounds](../../tests/game-app/engine/sprite/npc_door_and_world_bounds.test.ts)
- 影響先 [game-app/engine/sprite/slope_actor_motion](../../tests/game-app/engine/sprite/slope_actor_motion.test.ts)
- 影響先 [game-app/engine/sprite/sprite_stack_renderer](../../tests/game-app/engine/sprite/sprite_stack_renderer.test.ts)
- 影響先 [game-app/engine/sprite/vehicle_wreck](../../tests/game-app/engine/sprite/vehicle_wreck.test.ts)
- 影響先 [game-app/engine/world/left_hand_traffic](../../tests/game-app/engine/world/left_hand_traffic.test.ts)
- 影響先 [game-app/engine/world/world_v2](../../tests/game-app/engine/world/world_v2.test.ts)
- 影響先 [game-app/game/actor_collision_and_avoidance](../../tests/game-app/game/actor_collision_and_avoidance.test.ts)
- 影響先 [game-app/game/config/character_actor](../../tests/game-app/game/config/character_actor.test.ts)
- 影響先 [game-app/game/knockable_system](../../tests/game-app/game/knockable_system.test.ts)
- 影響先 [game-app/game/npc/pedestrian/car_thief_escape_route](../../tests/game-app/game/npc/pedestrian/car_thief_escape_route.test.ts)
- 影響先 [game-app/game/npc/pedestrian/scramble_crowd](../../tests/game-app/game/npc/pedestrian/scramble_crowd.test.ts)
- 影響先 [game-app/game/npc/police/police_wanted_ai](../../tests/game-app/game/npc/police/police_wanted_ai.test.ts)
- 影響先 [game-app/game/npc/police/police_wanted_arrest](../../tests/game-app/game/npc/police/police_wanted_arrest.test.ts)
- 影響先 [game-app/game/npc/police/roadblock_placement](../../tests/game-app/game/npc/police/roadblock_placement.test.ts)
- 影響先 [game-app/game/npc/traffic/expressway_traffic](../../tests/game-app/game/npc/traffic/expressway_traffic.test.ts)
- 影響先 [game-app/game/npc/traffic/npc_special_vehicles](../../tests/game-app/game/npc/traffic/npc_special_vehicles.test.ts)
- 影響先 [game-app/game/npc/traffic/npc_traffic_behavior](../../tests/game-app/game/npc/traffic/npc_traffic_behavior.test.ts)
- 影響先 [game-app/game/npc/traffic/npc_traffic_lane_rules](../../tests/game-app/game/npc/traffic/npc_traffic_lane_rules.test.ts)
- 影響先 [game-app/game/rules/kill_messages](../../tests/game-app/game/rules/kill_messages.test.ts)
- 影響先 [game-app/game/spawn_visibility](../../tests/game-app/game/spawn_visibility.test.ts)
- 影響先 [game-app/game/systems/bot/bot_ai_behavior](../../tests/game-app/game/systems/bot/bot_ai_behavior.test.ts)
- 影響先 [game-app/game/systems/combat/combat_damage_states](../../tests/game-app/game/systems/combat/combat_damage_states.test.ts)
- 影響先 [game-app/game/systems/combat/combat_event_vfx_sync](../../tests/game-app/game/systems/combat/combat_event_vfx_sync.test.ts)
- 影響先 [game-app/game/systems/combat/combat_explosion](../../tests/game-app/game/systems/combat/combat_explosion.test.ts)
- 影響先 [game-app/game/systems/combat/combat_weapons](../../tests/game-app/game/systems/combat/combat_weapons.test.ts)
- 影響先 [game-app/game/systems/tutorial/tutorialSystem](../../tests/game-app/game/systems/tutorial/tutorialSystem.test.ts)
- 影響先 [game-app/game/systems/vehicle/vehicle_drift_and_engine_sound](../../tests/game-app/game/systems/vehicle/vehicle_drift_and_engine_sound.test.ts)
- 影響先 [game-app/game/systems/vehicle/vehicle_drift_slip](../../tests/game-app/game/systems/vehicle/vehicle_drift_slip.test.ts)
- 影響先 [game-app/game/systems/vehicle/vehicle_physics](../../tests/game-app/game/systems/vehicle/vehicle_physics.test.ts)
- 影響先 [game-app/game/systems/vehicle/vehicle_speed_durability](../../tests/game-app/game/systems/vehicle/vehicle_speed_durability.test.ts)
- 影響先 [game-app/game/world_state_foot_and_boarding](../../tests/game-app/game/world_state_foot_and_boarding.test.ts)
- 影響先 [game-app/game/world_state_player_rules](../../tests/game-app/game/world_state_player_rules.test.ts)
- 影響先 [game-app/input/casual_controls](../../tests/game-app/input/casual_controls.test.ts)
- 影響先 [game-app/input/new_vehicle_designs](../../tests/game-app/input/new_vehicle_designs.test.ts)
- 影響先 [game-app/input/vehicle_collision_and_jump](../../tests/game-app/input/vehicle_collision_and_jump.test.ts)
- 影響先 [game-app/net/tire_marks](../../tests/game-app/net/tire_marks.test.ts)
- 影響先 [game-app/net/vehicle_boarding_scenarios](../../tests/game-app/net/vehicle_boarding_scenarios.test.ts)
- 影響先 [game-app/ui/ui_world_hud](../../tests/game-app/ui/ui_world_hud.test.ts)
- 影響先 [map/external_assets_and_v3_runtime](../../tests/map/external_assets_and_v3_runtime.test.ts)
- 影響先 [map/lighting/slope_combinations](../../tests/map/lighting/slope_combinations.test.ts)
- 影響先 [map/npc_map_zones](../../tests/map/npc_map_zones.test.ts)
- 影響先 [map/wall_slide](../../tests/map/wall_slide.test.ts)

## tests-rules-mapcollisiongeometry-circleintersectsconvexpolygon

建物の角・擁壁と車両の接触

- 影響先 [domain/building_collision_exact](../../tests/domain/building_collision_exact.test.ts)
- 影響先 [domain/road/junction_ramp_and_viaduct](../../tests/domain/road/junction_ramp_and_viaduct.test.ts)
- 影響先 [domain/station_building_collision](../../tests/domain/station_building_collision.test.ts)
- 影響先 [domain/terrain/terrain_surface_consumers](../../tests/domain/terrain/terrain_surface_consumers.test.ts)
- 影響先 [editor/barrier_zones](../../tests/editor/barrier_zones.test.ts)
- 影響先 [game-app/game/systems/collision/map_collision_ground_steps](../../tests/game-app/game/systems/collision/map_collision_ground_steps.test.ts)
- 影響先 [game-app/game/systems/collision/map_collision_query](../../tests/game-app/game/systems/collision/map_collision_query.test.ts)
- 影響先 [map/building_collision_tiles](../../tests/map/building_collision_tiles.test.ts)
- 影響先 [map/unified_preview_and_domain](../../tests/map/unified_preview_and_domain.test.ts)

## tests-rules-hostlobby-readhostlobbysettings

ロビーの設定項目

- 影響先 [domain/vfx/settings_and_result_screens](../../tests/domain/vfx/settings_and_result_screens.test.ts)
- 入口 [game-app/app/lobby_screens](../../tests/game-app/app/lobby_screens.test.ts)
- 影響先 [game-app/app/preview_audio](../../tests/game-app/app/preview_audio.test.ts)
- 入口 [game-app/app/screens/replay_ui_and_free_camera](../../tests/game-app/app/screens/replay_ui_and_free_camera.test.ts)
- 影響先 [game-app/app/screens/settings_zoom_and_map_links](../../tests/game-app/app/screens/settings_zoom_and_map_links.test.ts)
- 影響先 [game-app/app/stored_settings_loading](../../tests/game-app/app/stored_settings_loading.test.ts)
- 影響先 [game-app/input/touch_control_modes](../../tests/game-app/input/touch_control_modes.test.ts)
- 影響先 [game-app/input/touch_control_plan_f](../../tests/game-app/input/touch_control_plan_f.test.ts)
- 影響先 [game-app/net/lobby_state](../../tests/game-app/net/lobby_state.test.ts)
- 影響先 [game-app/net/lobby_state_rules](../../tests/game-app/net/lobby_state_rules.test.ts)

## tests-rules-worldentities-worldstateoptions

ワールドの生成設定・依存関係

- 影響先 [domain/math/vehicle_spawn_clearance_rules](../../tests/domain/math/vehicle_spawn_clearance_rules.test.ts)
- 影響先 [domain/placement/kickboard_parking](../../tests/domain/placement/kickboard_parking.test.ts)
- 影響先 [domain/rail/rail_station](../../tests/domain/rail/rail_station.test.ts)
- 影響先 [domain/rail/train_rail_controller](../../tests/domain/rail/train_rail_controller.test.ts)
- 影響先 [domain/road/expressway_driving_rules](../../tests/domain/road/expressway_driving_rules.test.ts)
- 影響先 [domain/road/lane_assist](../../tests/domain/road/lane_assist.test.ts)
- 影響先 [domain/road/lane_traffic](../../tests/domain/road/lane_traffic.test.ts)
- 影響先 [domain/road/npc_road_rules](../../tests/domain/road/npc_road_rules.test.ts)
- 影響先 [domain/road/right_turn_yield](../../tests/domain/road/right_turn_yield.test.ts)
- 影響先 [domain/road/right_turn_yield_rules](../../tests/domain/road/right_turn_yield_rules.test.ts)
- 影響先 [domain/vfx/renderer_vehicle_stack](../../tests/domain/vfx/renderer_vehicle_stack.test.ts)
- 影響先 [domain/vfx/vehicle_boarding_route](../../tests/domain/vfx/vehicle_boarding_route.test.ts)
- 影響先 [domain/vfx/vehicle_boarding_route_rules](../../tests/domain/vfx/vehicle_boarding_route_rules.test.ts)
- 影響先 [game-app/engine/audio/train_tracks_and_chime](../../tests/game-app/engine/audio/train_tracks_and_chime.test.ts)
- 影響先 [game-app/engine/sprite/renderer_vehicle_stack_sync](../../tests/game-app/engine/sprite/renderer_vehicle_stack_sync.test.ts)
- 影響先 [game-app/engine/vfx/skid_mark_system_precision](../../tests/game-app/engine/vfx/skid_mark_system_precision.test.ts)
- 影響先 [game-app/game/npc/pedestrian/pedestrian_exit_and_push_out](../../tests/game-app/game/npc/pedestrian/pedestrian_exit_and_push_out.test.ts)
- 影響先 [game-app/game/npc/pedestrian/pedestrian_road_escape_rules](../../tests/game-app/game/npc/pedestrian/pedestrian_road_escape_rules.test.ts)
- 影響先 [game-app/game/npc/pedestrian/pedestrian_spatial_dodge](../../tests/game-app/game/npc/pedestrian/pedestrian_spatial_dodge.test.ts)
- 影響先 [game-app/game/npc/pedestrian/pedestrian_walk_and_car_theft](../../tests/game-app/game/npc/pedestrian/pedestrian_walk_and_car_theft.test.ts)
- 影響先 [game-app/game/npc/police/police_dispatch_spawn_rules](../../tests/game-app/game/npc/police/police_dispatch_spawn_rules.test.ts)
- 影響先 [game-app/game/npc/police/police_dispatch_steering_rules](../../tests/game-app/game/npc/police/police_dispatch_steering_rules.test.ts)
- 影響先 [game-app/game/npc/police/police_pursuit_tactics](../../tests/game-app/game/npc/police/police_pursuit_tactics.test.ts)
- 影響先 [game-app/game/npc/police/police_pursuit_tactics_steps](../../tests/game-app/game/npc/police/police_pursuit_tactics_steps.test.ts)
- 影響先 [game-app/game/npc/traffic/expressway_spawner_rules](../../tests/game-app/game/npc/traffic/expressway_spawner_rules.test.ts)
- 影響先 [game-app/game/npc/traffic/expressway_traffic](../../tests/game-app/game/npc/traffic/expressway_traffic.test.ts)
- 影響先 [game-app/game/npc/traffic/lane_driver_boundaries](../../tests/game-app/game/npc/traffic/lane_driver_boundaries.test.ts)
- 影響先 [game-app/game/npc/traffic/lane_driver_routing](../../tests/game-app/game/npc/traffic/lane_driver_routing.test.ts)
- 影響先 [game-app/game/npc/traffic/lane_driver_rules](../../tests/game-app/game/npc/traffic/lane_driver_rules.test.ts)
- 影響先 [game-app/game/npc/traffic/npc_service_managers](../../tests/game-app/game/npc/traffic/npc_service_managers.test.ts)
- 影響先 [game-app/game/npc/traffic/npc_special_vehicles](../../tests/game-app/game/npc/traffic/npc_special_vehicles.test.ts)
- 影響先 [game-app/game/npc/traffic/npc_traffic_driving_states](../../tests/game-app/game/npc/traffic/npc_traffic_driving_states.test.ts)
- 影響先 [game-app/game/npc/traffic/traffic_avoidance](../../tests/game-app/game/npc/traffic/traffic_avoidance.test.ts)
- 影響先 [game-app/game/npc/traffic/traffic_driving_emergency](../../tests/game-app/game/npc/traffic/traffic_driving_emergency.test.ts)
- 影響先 [game-app/game/npc/traffic/traffic_driving_guards](../../tests/game-app/game/npc/traffic/traffic_driving_guards.test.ts)
- 影響先 [game-app/game/npc/traffic/traffic_driving_navigation](../../tests/game-app/game/npc/traffic/traffic_driving_navigation.test.ts)
- 影響先 [game-app/game/npc/traffic/traffic_driving_transit](../../tests/game-app/game/npc/traffic/traffic_driving_transit.test.ts)
- 影響先 [game-app/game/npc/traffic/traffic_obstacles](../../tests/game-app/game/npc/traffic/traffic_obstacles.test.ts)
- 影響先 [game-app/game/npc/traffic/traffic_spawner_vehicles](../../tests/game-app/game/npc/traffic/traffic_spawner_vehicles.test.ts)
- 影響先 [game-app/game/rules/vehicle_occupancy_damage](../../tests/game-app/game/rules/vehicle_occupancy_damage.test.ts)
- 影響先 [game-app/game/systems/bot/bot_ai_controller_bounds_path](../../tests/game-app/game/systems/bot/bot_ai_controller_bounds_path.test.ts)
- 影響先 [game-app/game/systems/bot/bot_ai_controller_driving](../../tests/game-app/game/systems/bot/bot_ai_controller_driving.test.ts)
- 影響先 [game-app/game/systems/bot/bot_ai_controller_foot_decisions](../../tests/game-app/game/systems/bot/bot_ai_controller_foot_decisions.test.ts)
- 影響先 [game-app/game/systems/bot/bot_ai_controller_lane_goal](../../tests/game-app/game/systems/bot/bot_ai_controller_lane_goal.test.ts)
- 影響先 [game-app/game/systems/bot/bot_ai_controller_pickups_police](../../tests/game-app/game/systems/bot/bot_ai_controller_pickups_police.test.ts)
- 影響先 [game-app/game/systems/bot/bot_ai_controller_steering](../../tests/game-app/game/systems/bot/bot_ai_controller_steering.test.ts)
- 影響先 [game-app/game/systems/bot/bot_ai_controller_stuck_phase](../../tests/game-app/game/systems/bot/bot_ai_controller_stuck_phase.test.ts)
- 影響先 [game-app/game/systems/bot/bot_ai_controller_vehicle_decisions](../../tests/game-app/game/systems/bot/bot_ai_controller_vehicle_decisions.test.ts)
- 影響先 [game-app/game/systems/bot/bot_ai_navigation_and_combat](../../tests/game-app/game/systems/bot/bot_ai_navigation_and_combat.test.ts)
- 影響先 [game-app/game/systems/bot/bot_ai_stuck_and_hazard_avoidance](../../tests/game-app/game/systems/bot/bot_ai_stuck_and_hazard_avoidance.test.ts)
- 影響先 [game-app/game/systems/bot/bot_obstacle_jump_and_kickboard_switch](../../tests/game-app/game/systems/bot/bot_obstacle_jump_and_kickboard_switch.test.ts)
- 影響先 [game-app/game/systems/bot/bot_pathfinder_contract](../../tests/game-app/game/systems/bot/bot_pathfinder_contract.test.ts)
- 影響先 [game-app/game/systems/bot/bot_route_cost_and_fallback](../../tests/game-app/game/systems/bot/bot_route_cost_and_fallback.test.ts)
- 影響先 [game-app/game/systems/combat/combat_projectile_simulator](../../tests/game-app/game/systems/combat/combat_projectile_simulator.test.ts)
- 影響先 [game-app/game/systems/combat/combat_weapon_support](../../tests/game-app/game/systems/combat/combat_weapon_support.test.ts)
- 影響先 [game-app/game/systems/mission/bus_mission](../../tests/game-app/game/systems/mission/bus_mission.test.ts)
- 影響先 [game-app/game/systems/mission/mission_marker_frame](../../tests/game-app/game/systems/mission/mission_marker_frame.test.ts)
- 影響先 [game-app/game/systems/mission/mission_passengers](../../tests/game-app/game/systems/mission/mission_passengers.test.ts)
- 影響先 [game-app/game/systems/mission/mission_waiting_spot](../../tests/game-app/game/systems/mission/mission_waiting_spot.test.ts)
- 影響先 [game-app/game/systems/mission/vehicle_mission](../../tests/game-app/game/systems/mission/vehicle_mission.test.ts)
- 影響先 [game-app/game/systems/mission/vehicle_mission_bus_and_waiting](../../tests/game-app/game/systems/mission/vehicle_mission_bus_and_waiting.test.ts)
- 影響先 [game-app/game/systems/vehicle/front_wheel_steering](../../tests/game-app/game/systems/vehicle/front_wheel_steering.test.ts)
- 影響先 [game-app/game/systems/vehicle/lane_assist_values](../../tests/game-app/game/systems/vehicle/lane_assist_values.test.ts)
- 影響先 [game-app/game/systems/vehicle/occupant_exit](../../tests/game-app/game/systems/vehicle/occupant_exit.test.ts)
- 影響先 [game-app/game/systems/vehicle/trailer_articulation](../../tests/game-app/game/systems/vehicle/trailer_articulation.test.ts)
- 影響先 [game-app/game/systems/vehicle/trailer_articulation_geometry](../../tests/game-app/game/systems/vehicle/trailer_articulation_geometry.test.ts)
- 影響先 [game-app/game/systems/vehicle/vehicle_boarding](../../tests/game-app/game/systems/vehicle/vehicle_boarding.test.ts)
- 影響先 [game-app/game/systems/vehicle/vehicle_boarding_rules](../../tests/game-app/game/systems/vehicle/vehicle_boarding_rules.test.ts)
- 影響先 [game-app/game/systems/vehicle/vehicle_building_collision](../../tests/game-app/game/systems/vehicle/vehicle_building_collision.test.ts)
- 影響先 [game-app/game/systems/vehicle/vehicle_drive_controller_drive](../../tests/game-app/game/systems/vehicle/vehicle_drive_controller_drive.test.ts)
- 影響先 [game-app/game/systems/vehicle/vehicle_drive_controller_entry](../../tests/game-app/game/systems/vehicle/vehicle_drive_controller_entry.test.ts)
- 影響先 [game-app/game/systems/vehicle/vehicle_lean_and_levels](../../tests/game-app/game/systems/vehicle/vehicle_lean_and_levels.test.ts)
- 影響先 [game-app/game/systems/vehicle/vehicle_pair_contact](../../tests/game-app/game/systems/vehicle/vehicle_pair_contact.test.ts)
- 影響先 [game-app/game/systems/vehicle/vehicle_pair_damage](../../tests/game-app/game/systems/vehicle/vehicle_pair_damage.test.ts)
- 影響先 [game-app/game/systems/vehicle/vehicle_skid_and_damping](../../tests/game-app/game/systems/vehicle/vehicle_skid_and_damping.test.ts)
- 影響先 [game-app/game/systems/vehicle/vehicle_straight_and_sideways](../../tests/game-app/game/systems/vehicle/vehicle_straight_and_sideways.test.ts)
- 影響先 [game-app/game/systems/vehicle/vehicle_tank_and_controls](../../tests/game-app/game/systems/vehicle/vehicle_tank_and_controls.test.ts)
- 影響先 [game-app/game/systems/vehicle/vehicle_viaduct_barriers](../../tests/game-app/game/systems/vehicle/vehicle_viaduct_barriers.test.ts)
- 影響先 [game-app/game/vehicle_actor_reset](../../tests/game-app/game/vehicle_actor_reset.test.ts)
- 影響先 [game-app/game/vehicle_actor_rules](../../tests/game-app/game/vehicle_actor_rules.test.ts)
- 影響先 [game-app/game/vehicle_actor_timers](../../tests/game-app/game/vehicle_actor_timers.test.ts)
- 影響先 [game-app/game/vehicle_occupants](../../tests/game-app/game/vehicle_occupants.test.ts)
- 影響先 [game-app/game/vehicle_occupants_rules](../../tests/game-app/game/vehicle_occupants_rules.test.ts)
- 影響先 [game-app/game/world_and_vehicle_actor](../../tests/game-app/game/world_and_vehicle_actor.test.ts)
- 影響先 [game-app/net/peer_snapshot_lifecycle](../../tests/game-app/net/peer_snapshot_lifecycle.test.ts)
- 影響先 [game-app/net/vehicle_boarding_scenarios](../../tests/game-app/net/vehicle_boarding_scenarios.test.ts)
- 影響先 [scripts/vehicle_doors](../../tests/scripts/vehicle_doors.test.ts)

## tests-rules-gameapp

ゲーム本体の組み立て・試合の状態

- 影響先 [game-app/app/dist_audit](../../tests/game-app/app/dist_audit.test.ts)
- 入口 [game-app/app/gameapp_frame_update](../../tests/game-app/app/gameapp_frame_update.test.ts)
- 入口 [game-app/app/gameapp_input_and_shortcuts](../../tests/game-app/app/gameapp_input_and_shortcuts.test.ts)
- 入口 [game-app/app/gameapp_lobby_and_result](../../tests/game-app/app/gameapp_lobby_and_result.test.ts)
- 入口 [game-app/app/gameapp_loop_replay_debug](../../tests/game-app/app/gameapp_loop_replay_debug.test.ts)
- 入口 [game-app/app/gameapp_match_start_flow](../../tests/game-app/app/gameapp_match_start_flow.test.ts)
- 入口 [game-app/app/gameapp_rendering_and_lighting](../../tests/game-app/app/gameapp_rendering_and_lighting.test.ts)
- 入口 [game-app/app/gameapp_replay_seek](../../tests/game-app/app/gameapp_replay_seek.test.ts)
- 入口 [game-app/app/gameapp_resume_and_touch_return](../../tests/game-app/app/gameapp_resume_and_touch_return.test.ts)
- 入口 [game-app/app/gameapp_screens_and_hud](../../tests/game-app/app/gameapp_screens_and_hud.test.ts)
- 入口 [game-app/app/gameapp_three_scene](../../tests/game-app/app/gameapp_three_scene.test.ts)
- 入口 [game-app/app/gameapp_viewport_lifecycle](../../tests/game-app/app/gameapp_viewport_lifecycle.test.ts)
- 入口 [game-app/app/gameapp_warmup_and_aim](../../tests/game-app/app/gameapp_warmup_and_aim.test.ts)
- 入口 [game-app/app/guest_leave_match](../../tests/game-app/app/guest_leave_match.test.ts)
- 入口 [game-app/app/render_failure](../../tests/game-app/app/render_failure.test.ts)
- 入口 [game-app/input/touch_control_modes](../../tests/game-app/input/touch_control_modes.test.ts)
- 入口 [game-app/input/touch_control_plan_f](../../tests/game-app/input/touch_control_plan_f.test.ts)
- 入口 [game-app/input/ui_portrait_rotation](../../tests/game-app/input/ui_portrait_rotation.test.ts)

## tests-rules-gamerules-tick

時間切れ・勝敗

- 影響先 [game-app/app/gameapp_frame_update](../../tests/game-app/app/gameapp_frame_update.test.ts)
- 影響先 [game-app/app/gameapp_loop_replay_debug](../../tests/game-app/app/gameapp_loop_replay_debug.test.ts)
- 入口 [game-app/game/rules/match_stats_rules](../../tests/game-app/game/rules/match_stats_rules.test.ts)
- 入口 [game-app/game/systems/vehicle/vehicle_pair_damage](../../tests/game-app/game/systems/vehicle/vehicle_pair_damage.test.ts)
- 影響先 [game-app/net/peer_world_sync_contract](../../tests/game-app/net/peer_world_sync_contract.test.ts)
- 入口 [game-app/net/replay_record_and_playback](../../tests/game-app/net/replay_record_and_playback.test.ts)

## tests-rules-gamerules-recordkill

撃破・自滅の得点

- 入口 [game-app/game/rules/game_rules](../../tests/game-app/game/rules/game_rules.test.ts)
- 入口 [game-app/game/rules/game_rules_boundaries](../../tests/game-app/game/rules/game_rules_boundaries.test.ts)
- 入口 [game-app/game/rules/kill_messages](../../tests/game-app/game/rules/kill_messages.test.ts)
- 入口 [game-app/game/rules/match_stats_rules](../../tests/game-app/game/rules/match_stats_rules.test.ts)
- 入口 [game-app/game/systems/combat/combat_damage_crime_resolver](../../tests/game-app/game/systems/combat/combat_damage_crime_resolver.test.ts)
- 入口 [game-app/game/systems/combat/combat_projectile_simulator](../../tests/game-app/game/systems/combat/combat_projectile_simulator.test.ts)
- 入口 [game-app/game/systems/combat/combat_weapon_fire](../../tests/game-app/game/systems/combat/combat_weapon_fire.test.ts)
- 入口 [game-app/ui/ui_score_hud](../../tests/game-app/ui/ui_score_hud.test.ts)

## tests-rules-worldentities-moveactoronfoot

徒歩の移動と接触

- 影響先 [domain/building_collision_exact](../../tests/domain/building_collision_exact.test.ts)
- 影響先 [domain/road/junction_ramp_and_viaduct](../../tests/domain/road/junction_ramp_and_viaduct.test.ts)
- 影響先 [domain/road/map_collision_clearance](../../tests/domain/road/map_collision_clearance.test.ts)
- 影響先 [domain/station_building_collision](../../tests/domain/station_building_collision.test.ts)
- 影響先 [domain/terrain/map_collision_terrain](../../tests/domain/terrain/map_collision_terrain.test.ts)
- 影響先 [domain/terrain/terrain_surface_consumers](../../tests/domain/terrain/terrain_surface_consumers.test.ts)
- 影響先 [editor/barrier_zones](../../tests/editor/barrier_zones.test.ts)
- 影響先 [game-app/game/systems/collision/map_collision_ground_steps](../../tests/game-app/game/systems/collision/map_collision_ground_steps.test.ts)
- 影響先 [game-app/game/systems/collision/map_collision_query](../../tests/game-app/game/systems/collision/map_collision_query.test.ts)
- 影響先 [map/building_collision_tiles](../../tests/map/building_collision_tiles.test.ts)
- 影響先 [map/unified_preview_and_domain](../../tests/map/unified_preview_and_domain.test.ts)

## tests-rules-gamerandom

乱数の再現性

- 入口 [domain/building_collision_exact](../../tests/domain/building_collision_exact.test.ts)
- 入口 [domain/placement/chunk_generation_lookup](../../tests/domain/placement/chunk_generation_lookup.test.ts)
- 入口 [domain/placement/entrance_spawn](../../tests/domain/placement/entrance_spawn.test.ts)
- 入口 [domain/placement/kickboard_parking](../../tests/domain/placement/kickboard_parking.test.ts)
- 入口 [domain/plateau/plateau_zoning_reference](../../tests/domain/plateau/plateau_zoning_reference.test.ts)
- 入口 [domain/road/camera_elevation](../../tests/domain/road/camera_elevation.test.ts)
- 入口 [domain/road/junction_variants_and_stations](../../tests/domain/road/junction_variants_and_stations.test.ts)
- 入口 [domain/road/lane_traffic](../../tests/domain/road/lane_traffic.test.ts)
- 入口 [domain/vfx/chase_vfx_render](../../tests/domain/vfx/chase_vfx_render.test.ts)
- 入口 [domain/vfx/vehicle_damage_rules](../../tests/domain/vfx/vehicle_damage_rules.test.ts)
- 入口 [editor/biome_car_ratios](../../tests/editor/biome_car_ratios.test.ts)
- 入口 [editor/biome_ped_counts](../../tests/editor/biome_ped_counts.test.ts)
- 入口 [editor/biome_ped_override](../../tests/editor/biome_ped_override.test.ts)
- 入口 [game-app/app/gameapp_frame_update](../../tests/game-app/app/gameapp_frame_update.test.ts)
- 入口 [game-app/app/gameapp_three_scene](../../tests/game-app/app/gameapp_three_scene.test.ts)
- 入口 [game-app/app/preview_mobs](../../tests/game-app/app/preview_mobs.test.ts)
- 入口 [game-app/engine/audio/npc_walk_and_ambience](../../tests/game-app/engine/audio/npc_walk_and_ambience.test.ts)
- 入口 [game-app/engine/audio/sfx_assets_and_run_over](../../tests/game-app/engine/audio/sfx_assets_and_run_over.test.ts)
- 入口 [game-app/engine/camera/molotov_vfx](../../tests/game-app/engine/camera/molotov_vfx.test.ts)
- 入口 [game-app/engine/lighting/muzzle_vfx](../../tests/game-app/engine/lighting/muzzle_vfx.test.ts)
- 入口 [game-app/engine/lighting/vehicle_lamps_and_ground_pose](../../tests/game-app/engine/lighting/vehicle_lamps_and_ground_pose.test.ts)
- 入口 [game-app/engine/sprite/carjack_door_animation](../../tests/game-app/engine/sprite/carjack_door_animation.test.ts)
- 入口 [game-app/engine/sprite/character_stack_visuals](../../tests/game-app/engine/sprite/character_stack_visuals.test.ts)
- 入口 [game-app/engine/sprite/explosion_vfx](../../tests/game-app/engine/sprite/explosion_vfx.test.ts)
- 入口 [game-app/engine/sprite/npc_door_and_world_bounds](../../tests/game-app/engine/sprite/npc_door_and_world_bounds.test.ts)
- 入口 [game-app/engine/sprite/slope_actor_motion](../../tests/game-app/engine/sprite/slope_actor_motion.test.ts)
- 入口 [game-app/engine/sprite/sprite_stack_renderer](../../tests/game-app/engine/sprite/sprite_stack_renderer.test.ts)
- 入口 [game-app/engine/sprite/vehicle_wreck](../../tests/game-app/engine/sprite/vehicle_wreck.test.ts)
- 入口 [game-app/engine/world/left_hand_traffic](../../tests/game-app/engine/world/left_hand_traffic.test.ts)
- 入口 [game-app/engine/world/world_v2](../../tests/game-app/engine/world/world_v2.test.ts)
- 入口 [game-app/game/actor_collision_and_avoidance](../../tests/game-app/game/actor_collision_and_avoidance.test.ts)
- 入口 [game-app/game/config/character_actor](../../tests/game-app/game/config/character_actor.test.ts)
- 入口 [game-app/game/game_random](../../tests/game-app/game/game_random.test.ts)
- 入口 [game-app/game/knockable_system](../../tests/game-app/game/knockable_system.test.ts)
- 入口 [game-app/game/npc/pedestrian/car_thief_escape_route](../../tests/game-app/game/npc/pedestrian/car_thief_escape_route.test.ts)
- 入口 [game-app/game/npc/pedestrian/scramble_crowd](../../tests/game-app/game/npc/pedestrian/scramble_crowd.test.ts)
- 入口 [game-app/game/npc/police/police_wanted_ai](../../tests/game-app/game/npc/police/police_wanted_ai.test.ts)
- 入口 [game-app/game/npc/police/police_wanted_arrest](../../tests/game-app/game/npc/police/police_wanted_arrest.test.ts)
- 入口 [game-app/game/npc/police/roadblock_placement](../../tests/game-app/game/npc/police/roadblock_placement.test.ts)
- 入口 [game-app/game/npc/traffic/expressway_traffic](../../tests/game-app/game/npc/traffic/expressway_traffic.test.ts)
- 入口 [game-app/game/npc/traffic/npc_special_vehicles](../../tests/game-app/game/npc/traffic/npc_special_vehicles.test.ts)
- 入口 [game-app/game/npc/traffic/npc_traffic_behavior](../../tests/game-app/game/npc/traffic/npc_traffic_behavior.test.ts)
- 入口 [game-app/game/npc/traffic/npc_traffic_lane_rules](../../tests/game-app/game/npc/traffic/npc_traffic_lane_rules.test.ts)
- 入口 [game-app/game/rules/kill_messages](../../tests/game-app/game/rules/kill_messages.test.ts)
- 入口 [game-app/game/spawn_visibility](../../tests/game-app/game/spawn_visibility.test.ts)
- 入口 [game-app/game/systems/bot/bot_ai_behavior](../../tests/game-app/game/systems/bot/bot_ai_behavior.test.ts)
- 入口 [game-app/game/systems/bot/bot_lane_router_optimal](../../tests/game-app/game/systems/bot/bot_lane_router_optimal.test.ts)
- 入口 [game-app/game/systems/combat/combat_damage_states](../../tests/game-app/game/systems/combat/combat_damage_states.test.ts)
- 入口 [game-app/game/systems/combat/combat_event_vfx_sync](../../tests/game-app/game/systems/combat/combat_event_vfx_sync.test.ts)
- 入口 [game-app/game/systems/combat/combat_explosion](../../tests/game-app/game/systems/combat/combat_explosion.test.ts)
- 入口 [game-app/game/systems/combat/combat_weapons](../../tests/game-app/game/systems/combat/combat_weapons.test.ts)
- 入口 [game-app/game/systems/mission/bus_mission](../../tests/game-app/game/systems/mission/bus_mission.test.ts)
- 入口 [game-app/game/systems/mission/vehicle_mission](../../tests/game-app/game/systems/mission/vehicle_mission.test.ts)
- 入口 [game-app/game/systems/tutorial/tutorialSystem](../../tests/game-app/game/systems/tutorial/tutorialSystem.test.ts)
- 入口 [game-app/game/systems/vehicle/vehicle_drift_and_engine_sound](../../tests/game-app/game/systems/vehicle/vehicle_drift_and_engine_sound.test.ts)
- 入口 [game-app/game/systems/vehicle/vehicle_drift_slip](../../tests/game-app/game/systems/vehicle/vehicle_drift_slip.test.ts)
- 入口 [game-app/game/systems/vehicle/vehicle_pair_contact](../../tests/game-app/game/systems/vehicle/vehicle_pair_contact.test.ts)
- 入口 [game-app/game/systems/vehicle/vehicle_physics](../../tests/game-app/game/systems/vehicle/vehicle_physics.test.ts)
- 入口 [game-app/game/systems/vehicle/vehicle_speed_durability](../../tests/game-app/game/systems/vehicle/vehicle_speed_durability.test.ts)
- 入口 [game-app/game/world_state_foot_and_boarding](../../tests/game-app/game/world_state_foot_and_boarding.test.ts)
- 入口 [game-app/game/world_state_lifecycle](../../tests/game-app/game/world_state_lifecycle.test.ts)
- 入口 [game-app/game/world_state_player_rules](../../tests/game-app/game/world_state_player_rules.test.ts)
- 入口 [game-app/game/world_state_wiring](../../tests/game-app/game/world_state_wiring.test.ts)
- 入口 [game-app/input/casual_controls](../../tests/game-app/input/casual_controls.test.ts)
- 入口 [game-app/input/new_vehicle_designs](../../tests/game-app/input/new_vehicle_designs.test.ts)
- 入口 [game-app/input/vehicle_collision_and_jump](../../tests/game-app/input/vehicle_collision_and_jump.test.ts)
- 入口 [game-app/net/lag_history_lookup](../../tests/game-app/net/lag_history_lookup.test.ts)
- 入口 [game-app/net/tire_marks](../../tests/game-app/net/tire_marks.test.ts)
- 入口 [game-app/net/vehicle_boarding_scenarios](../../tests/game-app/net/vehicle_boarding_scenarios.test.ts)
- 入口 [game-app/ui/ui_world_hud](../../tests/game-app/ui/ui_world_hud.test.ts)
- 入口 [map/external_assets_and_v3_runtime](../../tests/map/external_assets_and_v3_runtime.test.ts)
- 入口 [map/lighting/night_glow_collection](../../tests/map/lighting/night_glow_collection.test.ts)
- 入口 [map/lighting/slope_combinations](../../tests/map/lighting/slope_combinations.test.ts)
- 入口 [map/map_linter_boundaries](../../tests/map/map_linter_boundaries.test.ts)
- 入口 [map/npc_map_zones](../../tests/map/npc_map_zones.test.ts)
- 入口 [map/wall_slide](../../tests/map/wall_slide.test.ts)

## tests-rules-settingsandresultscreens-rendersettingsscreen

設定画面・結果画面

- 影響先 [domain/vfx/storage](../../tests/domain/vfx/storage.test.ts)
- 影響先 [game-app/app/lobby_screens](../../tests/game-app/app/lobby_screens.test.ts)
- 影響先 [game-app/app/preview_audio](../../tests/game-app/app/preview_audio.test.ts)
- 入口 [game-app/app/screens/replay_ui_and_free_camera](../../tests/game-app/app/screens/replay_ui_and_free_camera.test.ts)
- 影響先 [game-app/app/screens/ui_host_lobby](../../tests/game-app/app/screens/ui_host_lobby.test.ts)
- 影響先 [game-app/app/stored_settings_loading](../../tests/game-app/app/stored_settings_loading.test.ts)
- 影響先 [game-app/input/casual_controls](../../tests/game-app/input/casual_controls.test.ts)
- 影響先 [game-app/input/gamepad_controls](../../tests/game-app/input/gamepad_controls.test.ts)
- 影響先 [game-app/input/input_device_contract](../../tests/game-app/input/input_device_contract.test.ts)
- 影響先 [game-app/input/mouse_aim_and_help_rows](../../tests/game-app/input/mouse_aim_and_help_rows.test.ts)
- 影響先 [game-app/input/touch_control_modes](../../tests/game-app/input/touch_control_modes.test.ts)
- 影響先 [game-app/input/touch_control_plan_f](../../tests/game-app/input/touch_control_plan_f.test.ts)

## tests-rules-characteractor-playeractor

人物の状態・所持武器

- 入口 [domain/vfx/renderer_character_stack](../../tests/domain/vfx/renderer_character_stack.test.ts)
- 入口 [domain/vfx/vehicle_boarding_route](../../tests/domain/vfx/vehicle_boarding_route.test.ts)
- 入口 [domain/vfx/vehicle_boarding_route_rules](../../tests/domain/vfx/vehicle_boarding_route_rules.test.ts)
- 入口 [game-app/engine/sprite/character_stack_visuals](../../tests/game-app/engine/sprite/character_stack_visuals.test.ts)
- 入口 [game-app/engine/sprite/sprite_palette](../../tests/game-app/engine/sprite/sprite_palette.test.ts)
- 入口 [game-app/game/character_actor_z_physics](../../tests/game-app/game/character_actor_z_physics.test.ts)
- 影響先 [game-app/game/knockable_system](../../tests/game-app/game/knockable_system.test.ts)
- 入口 [game-app/game/map_collision_spawn_visibility](../../tests/game-app/game/map_collision_spawn_visibility.test.ts)
- 入口 [game-app/game/npc/pedestrian/npc_pedestrian_lifecycle](../../tests/game-app/game/npc/pedestrian/npc_pedestrian_lifecycle.test.ts)
- 入口 [game-app/game/npc/pedestrian/pedestrian_walk_and_car_theft](../../tests/game-app/game/npc/pedestrian/pedestrian_walk_and_car_theft.test.ts)
- 入口 [game-app/game/player_weapon_input](../../tests/game-app/game/player_weapon_input.test.ts)
- 入口 [game-app/game/systems/combat/combat_weapon_fire](../../tests/game-app/game/systems/combat/combat_weapon_fire.test.ts)
- 入口 [game-app/game/systems/mission/bus_mission](../../tests/game-app/game/systems/mission/bus_mission.test.ts)
- 入口 [game-app/game/systems/mission/vehicle_mission](../../tests/game-app/game/systems/mission/vehicle_mission.test.ts)
- 影響先 [game-app/game/systems/mission/vehicle_mission_sync](../../tests/game-app/game/systems/mission/vehicle_mission_sync.test.ts)
- 入口 [game-app/game/systems/tutorial/tutorialSystem](../../tests/game-app/game/systems/tutorial/tutorialSystem.test.ts)
- 入口 [game-app/game/systems/vehicle/occupant_exit](../../tests/game-app/game/systems/vehicle/occupant_exit.test.ts)
- 入口 [game-app/game/systems/vehicle/vehicle_boarding](../../tests/game-app/game/systems/vehicle/vehicle_boarding.test.ts)
- 入口 [game-app/game/systems/vehicle/vehicle_boarding_rules](../../tests/game-app/game/systems/vehicle/vehicle_boarding_rules.test.ts)
- 入口 [game-app/game/vehicle_occupants](../../tests/game-app/game/vehicle_occupants.test.ts)
- 入口 [game-app/game/vehicle_occupants_rules](../../tests/game-app/game/vehicle_occupants_rules.test.ts)
- 入口 [game-app/game/world_and_vehicle_actor](../../tests/game-app/game/world_and_vehicle_actor.test.ts)
- 入口 [game-app/net/peer_snapshot_lifecycle](../../tests/game-app/net/peer_snapshot_lifecycle.test.ts)
- 影響先 [game-app/net/peer_sync](../../tests/game-app/net/peer_sync.test.ts)
- 影響先 [game-app/net/peer_world_sync_contract](../../tests/game-app/net/peer_world_sync_contract.test.ts)
- 入口 [map/wall_slide](../../tests/map/wall_slide.test.ts)
- 入口 [scripts/vehicle_doors](../../tests/scripts/vehicle_doors.test.ts)

## tests-input-hud-touchcontrolmode-normalizetouchcontrolmode

タッチ操作方式の復元とボタン表示

- 影響先 [game-app/app/gameapp_viewport_lifecycle](../../tests/game-app/app/gameapp_viewport_lifecycle.test.ts)
- 影響先 [game-app/input/touch_buttons_and_ios_audio](../../tests/game-app/input/touch_buttons_and_ios_audio.test.ts)
- 影響先 [game-app/input/touch_overlay_vehicle_buttons](../../tests/game-app/input/touch_overlay_vehicle_buttons.test.ts)
- 影響先 [game-app/input/ui_portrait_rotation](../../tests/game-app/input/ui_portrait_rotation.test.ts)

## tests-input-hud-inputmanager-samplestate

入力の割り当て

- 影響先 [domain/road/junction_variants_and_stations](../../tests/domain/road/junction_variants_and_stations.test.ts)
- 影響先 [domain/road/lane_assist](../../tests/domain/road/lane_assist.test.ts)
- 影響先 [domain/vfx/vehicle_boarding_route](../../tests/domain/vfx/vehicle_boarding_route.test.ts)
- 入口 [game-app/app/background_frames](../../tests/game-app/app/background_frames.test.ts)
- 入口 [game-app/app/gameapp_frame_update](../../tests/game-app/app/gameapp_frame_update.test.ts)
- 影響先 [game-app/app/gameapp_input_and_shortcuts](../../tests/game-app/app/gameapp_input_and_shortcuts.test.ts)
- 入口 [game-app/app/gameapp_loop_replay_debug](../../tests/game-app/app/gameapp_loop_replay_debug.test.ts)
- 影響先 [game-app/app/gameapp_ui_wiring](../../tests/game-app/app/gameapp_ui_wiring.test.ts)
- 影響先 [game-app/app/match_audio_director](../../tests/game-app/app/match_audio_director.test.ts)
- 影響先 [game-app/engine/audio/match_audio_vehicles_and_signals](../../tests/game-app/engine/audio/match_audio_vehicles_and_signals.test.ts)
- 影響先 [game-app/engine/camera/molotov_vfx](../../tests/game-app/engine/camera/molotov_vfx.test.ts)
- 影響先 [game-app/engine/lighting/muzzle_vfx](../../tests/game-app/engine/lighting/muzzle_vfx.test.ts)
- 影響先 [game-app/engine/sprite/proto_bike](../../tests/game-app/engine/sprite/proto_bike.test.ts)
- 影響先 [game-app/engine/sprite/vehicle_wreck](../../tests/game-app/engine/sprite/vehicle_wreck.test.ts)
- 影響先 [game-app/engine/world/world_v2](../../tests/game-app/engine/world/world_v2.test.ts)
- 影響先 [game-app/game/npc/traffic/npc_special_vehicles](../../tests/game-app/game/npc/traffic/npc_special_vehicles.test.ts)
- 影響先 [game-app/game/npc/traffic/npc_traffic_behavior](../../tests/game-app/game/npc/traffic/npc_traffic_behavior.test.ts)
- 影響先 [game-app/game/player_weapon_input](../../tests/game-app/game/player_weapon_input.test.ts)
- 影響先 [game-app/game/systems/bot/bot_ai_behavior](../../tests/game-app/game/systems/bot/bot_ai_behavior.test.ts)
- 影響先 [game-app/game/systems/bot/bot_ai_controller_combat](../../tests/game-app/game/systems/bot/bot_ai_controller_combat.test.ts)
- 影響先 [game-app/game/systems/bot/bot_ai_controller_driving](../../tests/game-app/game/systems/bot/bot_ai_controller_driving.test.ts)
- 影響先 [game-app/game/systems/bot/bot_ai_controller_foot_decisions](../../tests/game-app/game/systems/bot/bot_ai_controller_foot_decisions.test.ts)
- 影響先 [game-app/game/systems/bot/bot_ai_controller_on_foot](../../tests/game-app/game/systems/bot/bot_ai_controller_on_foot.test.ts)
- 影響先 [game-app/game/systems/bot/bot_ai_controller_pickups_police](../../tests/game-app/game/systems/bot/bot_ai_controller_pickups_police.test.ts)
- 影響先 [game-app/game/systems/bot/bot_ai_controller_steering](../../tests/game-app/game/systems/bot/bot_ai_controller_steering.test.ts)
- 影響先 [game-app/game/systems/bot/bot_ai_controller_vehicle_decisions](../../tests/game-app/game/systems/bot/bot_ai_controller_vehicle_decisions.test.ts)
- 影響先 [game-app/game/systems/bot/bot_ai_lane_and_escape](../../tests/game-app/game/systems/bot/bot_ai_lane_and_escape.test.ts)
- 影響先 [game-app/game/systems/bot/bot_ai_mission_approach_and_lane](../../tests/game-app/game/systems/bot/bot_ai_mission_approach_and_lane.test.ts)
- 影響先 [game-app/game/systems/bot/bot_ai_navigation_and_combat](../../tests/game-app/game/systems/bot/bot_ai_navigation_and_combat.test.ts)
- 影響先 [game-app/game/systems/bot/bot_ai_police_and_proximity](../../tests/game-app/game/systems/bot/bot_ai_police_and_proximity.test.ts)
- 影響先 [game-app/game/systems/bot/bot_ai_score_strategy_integration](../../tests/game-app/game/systems/bot/bot_ai_score_strategy_integration.test.ts)
- 影響先 [game-app/game/systems/bot/bot_ai_steering_and_aim_stability](../../tests/game-app/game/systems/bot/bot_ai_steering_and_aim_stability.test.ts)
- 影響先 [game-app/game/systems/bot/bot_ai_stuck_and_hazard_avoidance](../../tests/game-app/game/systems/bot/bot_ai_stuck_and_hazard_avoidance.test.ts)
- 影響先 [game-app/game/systems/bot/bot_obstacle_jump_and_kickboard_switch](../../tests/game-app/game/systems/bot/bot_obstacle_jump_and_kickboard_switch.test.ts)
- 影響先 [game-app/game/systems/bot/bot_ranged_combat](../../tests/game-app/game/systems/bot/bot_ranged_combat.test.ts)
- 影響先 [game-app/game/systems/bot/bot_route_cost_and_fallback](../../tests/game-app/game/systems/bot/bot_route_cost_and_fallback.test.ts)
- 影響先 [game-app/game/systems/bot/bot_vehicle_stuck_and_steering](../../tests/game-app/game/systems/bot/bot_vehicle_stuck_and_steering.test.ts)
- 影響先 [game-app/game/systems/combat/combat_damage_states](../../tests/game-app/game/systems/combat/combat_damage_states.test.ts)
- 影響先 [game-app/game/systems/combat/combat_explosion](../../tests/game-app/game/systems/combat/combat_explosion.test.ts)
- 影響先 [game-app/game/systems/combat/combat_weapons](../../tests/game-app/game/systems/combat/combat_weapons.test.ts)
- 影響先 [game-app/game/systems/mission/vehicle_mission](../../tests/game-app/game/systems/mission/vehicle_mission.test.ts)
- 影響先 [game-app/game/systems/player/player_foot_input](../../tests/game-app/game/systems/player/player_foot_input.test.ts)
- 影響先 [game-app/game/systems/tutorial/tutorialSystem](../../tests/game-app/game/systems/tutorial/tutorialSystem.test.ts)
- 影響先 [game-app/game/systems/vehicle/front_wheel_steering](../../tests/game-app/game/systems/vehicle/front_wheel_steering.test.ts)
- 影響先 [game-app/game/systems/vehicle/trailer_articulation](../../tests/game-app/game/systems/vehicle/trailer_articulation.test.ts)
- 影響先 [game-app/game/systems/vehicle/vehicle_drive_controller_drive](../../tests/game-app/game/systems/vehicle/vehicle_drive_controller_drive.test.ts)
- 影響先 [game-app/game/systems/vehicle/vehicle_physics](../../tests/game-app/game/systems/vehicle/vehicle_physics.test.ts)
- 影響先 [game-app/game/systems/vehicle/vehicle_physics_update](../../tests/game-app/game/systems/vehicle/vehicle_physics_update.test.ts)
- 影響先 [game-app/game/systems/vehicle/vehicle_tank_and_controls](../../tests/game-app/game/systems/vehicle/vehicle_tank_and_controls.test.ts)
- 影響先 [game-app/game/world_state](../../tests/game-app/game/world_state.test.ts)
- 影響先 [game-app/game/world_state_foot_and_boarding](../../tests/game-app/game/world_state_foot_and_boarding.test.ts)
- 影響先 [game-app/game/world_state_player_rules](../../tests/game-app/game/world_state_player_rules.test.ts)
- 影響先 [game-app/game/world_state_player_update](../../tests/game-app/game/world_state_player_update.test.ts)
- 影響先 [game-app/input/binary_protocol](../../tests/game-app/input/binary_protocol.test.ts)
- 入口 [game-app/input/casual_controls](../../tests/game-app/input/casual_controls.test.ts)
- 影響先 [game-app/input/controls_behavior](../../tests/game-app/input/controls_behavior.test.ts)
- 入口 [game-app/input/input_device_contract](../../tests/game-app/input/input_device_contract.test.ts)
- 入口 [game-app/input/input_state_rules](../../tests/game-app/input/input_state_rules.test.ts)
- 影響先 [game-app/input/mouse_aim_and_help_rows](../../tests/game-app/input/mouse_aim_and_help_rows.test.ts)
- 入口 [game-app/input/new_vehicle_designs](../../tests/game-app/input/new_vehicle_designs.test.ts)
- 入口 [game-app/input/touch_buttons_and_ios_audio](../../tests/game-app/input/touch_buttons_and_ios_audio.test.ts)
- 入口 [game-app/input/touch_control_modes](../../tests/game-app/input/touch_control_modes.test.ts)
- 入口 [game-app/input/touch_control_plan_f](../../tests/game-app/input/touch_control_plan_f.test.ts)
- 影響先 [game-app/input/touch_overlay](../../tests/game-app/input/touch_overlay.test.ts)
- 入口 [game-app/input/tutorialInput](../../tests/game-app/input/tutorialInput.test.ts)
- 入口 [game-app/input/ui_portrait_rotation](../../tests/game-app/input/ui_portrait_rotation.test.ts)
- 影響先 [game-app/input/vehicle_collision_and_jump](../../tests/game-app/input/vehicle_collision_and_jump.test.ts)
- 影響先 [game-app/input/vehicle_gadgets_and_crusher](../../tests/game-app/input/vehicle_gadgets_and_crusher.test.ts)
- 影響先 [game-app/input/wanted_police_vehicle_attack](../../tests/game-app/input/wanted_police_vehicle_attack.test.ts)
- 影響先 [game-app/net/tire_marks](../../tests/game-app/net/tire_marks.test.ts)
- 影響先 [game-app/net/vehicle_boarding_scenarios](../../tests/game-app/net/vehicle_boarding_scenarios.test.ts)

## tests-input-hud-gamescenelighting-updatemouseaim

マウス照準

- 影響先 [game-app/app/gameapp_input_and_shortcuts](../../tests/game-app/app/gameapp_input_and_shortcuts.test.ts)
- 影響先 [game-app/app/gameapp_ui_wiring](../../tests/game-app/app/gameapp_ui_wiring.test.ts)
- 影響先 [game-app/input/gamepad_controls](../../tests/game-app/input/gamepad_controls.test.ts)
- 影響先 [game-app/input/input](../../tests/game-app/input/input.test.ts)
- 影響先 [game-app/input/input_device_contract](../../tests/game-app/input/input_device_contract.test.ts)
- 影響先 [game-app/input/input_state_rules](../../tests/game-app/input/input_state_rules.test.ts)
- 影響先 [game-app/input/mouse_aim_and_help_rows](../../tests/game-app/input/mouse_aim_and_help_rows.test.ts)
- 影響先 [game-app/input/touch_control_modes](../../tests/game-app/input/touch_control_modes.test.ts)
- 影響先 [game-app/input/tutorialInput](../../tests/game-app/input/tutorialInput.test.ts)

## tests-input-hud-touchoverlay

タッチ配置・操作方式

- 入口 [game-app/app/gameapp_viewport_lifecycle](../../tests/game-app/app/gameapp_viewport_lifecycle.test.ts)
- 入口 [game-app/input/touch_buttons_and_ios_audio](../../tests/game-app/input/touch_buttons_and_ios_audio.test.ts)
- 入口 [game-app/input/touch_control_modes](../../tests/game-app/input/touch_control_modes.test.ts)
- 入口 [game-app/input/touch_overlay](../../tests/game-app/input/touch_overlay.test.ts)
- 入口 [game-app/input/touch_overlay_vehicle_buttons](../../tests/game-app/input/touch_overlay_vehicle_buttons.test.ts)
- 入口 [game-app/input/vpad_layout](../../tests/game-app/input/vpad_layout.test.ts)
- 影響先 [game-app/ui/ui_orientation](../../tests/game-app/ui/ui_orientation.test.ts)

## tests-input-hud-inputmanager-playerinputstate

ゲスト入力の項目追加

- 影響先 [game-app/app/gameapp_loop_replay_debug](../../tests/game-app/app/gameapp_loop_replay_debug.test.ts)
- 入口 [game-app/engine/audio/match_audio_vehicles_and_signals](../../tests/game-app/engine/audio/match_audio_vehicles_and_signals.test.ts)
- 入口 [game-app/game/systems/bot/bot_ai_controller_bounds_path](../../tests/game-app/game/systems/bot/bot_ai_controller_bounds_path.test.ts)
- 入口 [game-app/game/systems/bot/bot_ai_controller_combat](../../tests/game-app/game/systems/bot/bot_ai_controller_combat.test.ts)
- 入口 [game-app/game/systems/bot/bot_ai_controller_foot_decisions](../../tests/game-app/game/systems/bot/bot_ai_controller_foot_decisions.test.ts)
- 入口 [game-app/game/systems/bot/bot_ai_controller_lane_goal](../../tests/game-app/game/systems/bot/bot_ai_controller_lane_goal.test.ts)
- 入口 [game-app/game/systems/bot/bot_ai_controller_pickups_police](../../tests/game-app/game/systems/bot/bot_ai_controller_pickups_police.test.ts)
- 入口 [game-app/game/systems/bot/bot_ai_controller_steering](../../tests/game-app/game/systems/bot/bot_ai_controller_steering.test.ts)
- 入口 [game-app/game/systems/bot/bot_ai_controller_stuck_phase](../../tests/game-app/game/systems/bot/bot_ai_controller_stuck_phase.test.ts)
- 入口 [game-app/game/systems/bot/bot_ai_controller_vehicle_decisions](../../tests/game-app/game/systems/bot/bot_ai_controller_vehicle_decisions.test.ts)
- 入口 [game-app/game/systems/bot/bot_obstacle_jump_and_kickboard_switch](../../tests/game-app/game/systems/bot/bot_obstacle_jump_and_kickboard_switch.test.ts)
- 入口 [game-app/game/systems/bot/bot_target_selection_stability](../../tests/game-app/game/systems/bot/bot_target_selection_stability.test.ts)
- 入口 [game-app/game/systems/vehicle/vehicle_drive_controller_drive](../../tests/game-app/game/systems/vehicle/vehicle_drive_controller_drive.test.ts)
- 影響先 [game-app/net/network](../../tests/game-app/net/network.test.ts)

## tests-input-hud-matchhudlayer-creatematchhudlayer

HUDの項目追加

- 入口 [game-app/app/gameapp_frame_update](../../tests/game-app/app/gameapp_frame_update.test.ts)
- 入口 [game-app/app/gameapp_input_and_shortcuts](../../tests/game-app/app/gameapp_input_and_shortcuts.test.ts)
- 入口 [game-app/app/gameapp_loop_replay_debug](../../tests/game-app/app/gameapp_loop_replay_debug.test.ts)
- 入口 [game-app/app/gameapp_match_start_flow](../../tests/game-app/app/gameapp_match_start_flow.test.ts)
- 入口 [game-app/app/gameapp_screens_and_hud](../../tests/game-app/app/gameapp_screens_and_hud.test.ts)
- 入口 [game-app/app/gameapp_ui_wiring](../../tests/game-app/app/gameapp_ui_wiring.test.ts)
- 入口 [game-app/app/gameapp_viewport_lifecycle](../../tests/game-app/app/gameapp_viewport_lifecycle.test.ts)
- 入口 [game-app/app/render_failure](../../tests/game-app/app/render_failure.test.ts)

## tests-input-hud-matchhudlayer-bindhotbarinput

武器欄のタップ・スワイプ

- 影響先 [game-app/app/gameapp_frame_update](../../tests/game-app/app/gameapp_frame_update.test.ts)
- 影響先 [game-app/app/gameapp_input_and_shortcuts](../../tests/game-app/app/gameapp_input_and_shortcuts.test.ts)
- 影響先 [game-app/app/gameapp_loop_replay_debug](../../tests/game-app/app/gameapp_loop_replay_debug.test.ts)
- 影響先 [game-app/app/gameapp_match_start_flow](../../tests/game-app/app/gameapp_match_start_flow.test.ts)
- 影響先 [game-app/app/gameapp_viewport_lifecycle](../../tests/game-app/app/gameapp_viewport_lifecycle.test.ts)
- 影響先 [game-app/app/render_failure](../../tests/game-app/app/render_failure.test.ts)
- 影響先 [game-app/input/casual_controls](../../tests/game-app/input/casual_controls.test.ts)
- 影響先 [game-app/input/input](../../tests/game-app/input/input.test.ts)
- 影響先 [game-app/input/input_device_contract](../../tests/game-app/input/input_device_contract.test.ts)
- 影響先 [game-app/input/input_state_rules](../../tests/game-app/input/input_state_rules.test.ts)
- 入口 [game-app/input/touch_control_modes](../../tests/game-app/input/touch_control_modes.test.ts)
- 入口 [game-app/ui/ui_score_and_notices](../../tests/game-app/ui/ui_score_and_notices.test.ts)
- 入口 [game-app/ui/ui_score_hud](../../tests/game-app/ui/ui_score_hud.test.ts)

## tests-input-hud-scorehudcontroller-settargetscore

得点・頭上表示・地図

- 入口 [game-app/engine/sprite/contact_ao](../../tests/game-app/engine/sprite/contact_ao.test.ts)
- 入口 [game-app/input/touch_control_modes](../../tests/game-app/input/touch_control_modes.test.ts)
- 影響先 [game-app/net/peer_sync](../../tests/game-app/net/peer_sync.test.ts)
- 影響先 [game-app/ui/match_hud_updater](../../tests/game-app/ui/match_hud_updater.test.ts)
- 影響先 [game-app/ui/minimap](../../tests/game-app/ui/minimap.test.ts)
- 影響先 [game-app/ui/opponent_indicators](../../tests/game-app/ui/opponent_indicators.test.ts)
- 入口 [game-app/ui/ui_overlay_reuse](../../tests/game-app/ui/ui_overlay_reuse.test.ts)
- 入口 [game-app/ui/ui_pointer_and_world_hud](../../tests/game-app/ui/ui_pointer_and_world_hud.test.ts)
- 影響先 [game-app/ui/ui_popup_and_hotbar_contract](../../tests/game-app/ui/ui_popup_and_hotbar_contract.test.ts)
- 影響先 [game-app/ui/ui_radar_indicator](../../tests/game-app/ui/ui_radar_indicator.test.ts)
- 入口 [game-app/ui/ui_world_hud](../../tests/game-app/ui/ui_world_hud.test.ts)

## tests-weapon-gameconfig-parseweaponspecs

武器ID・性能

- 影響先 [game-app/game/constants](../../tests/game-app/game/constants.test.ts)
- 影響先 [game-app/game/npc/pedestrian/pedestrian_combat_ai](../../tests/game-app/game/npc/pedestrian/pedestrian_combat_ai.test.ts)
- 影響先 [game-app/game/systems/combat/combat_deck_levels](../../tests/game-app/game/systems/combat/combat_deck_levels.test.ts)
- 影響先 [game-app/game/systems/combat/combat_fire_spread_and_pickup](../../tests/game-app/game/systems/combat/combat_fire_spread_and_pickup.test.ts)
- 影響先 [game-app/game/systems/combat/combat_projectile_simulator](../../tests/game-app/game/systems/combat/combat_projectile_simulator.test.ts)
- 影響先 [game-app/game/systems/combat/combat_weapon_fire](../../tests/game-app/game/systems/combat/combat_weapon_fire.test.ts)
- 影響先 [game-app/ui/ui_score_and_notices](../../tests/game-app/ui/ui_score_and_notices.test.ts)

## tests-weapon-damageandcrimeresolver-damageplayer

被弾・死亡

- 影響先 [game-app/game/rules/game_rules](../../tests/game-app/game/rules/game_rules.test.ts)
- 影響先 [game-app/game/rules/game_rules_boundaries](../../tests/game-app/game/rules/game_rules_boundaries.test.ts)
- 影響先 [game-app/game/rules/game_rules_wanted_bounty](../../tests/game-app/game/rules/game_rules_wanted_bounty.test.ts)
- 影響先 [game-app/game/rules/kill_messages](../../tests/game-app/game/rules/kill_messages.test.ts)
- 影響先 [game-app/game/rules/match_stats_rules](../../tests/game-app/game/rules/match_stats_rules.test.ts)
- 影響先 [game-app/game/systems/combat/combat_projectile_simulator](../../tests/game-app/game/systems/combat/combat_projectile_simulator.test.ts)
- 影響先 [game-app/game/systems/combat/combat_weapon_fire](../../tests/game-app/game/systems/combat/combat_weapon_fire.test.ts)
- 影響先 [game-app/ui/ui_score_hud](../../tests/game-app/ui/ui_score_hud.test.ts)

## tests-vehicle-gameconfig-parsevehiclespecs

車種・パラメータ追加

- 入口 [game-app/engine/audio/vehicle_music](../../tests/game-app/engine/audio/vehicle_music.test.ts)
- 入口 [game-app/game/systems/vehicle/vehicle_drivetrain_steps](../../tests/game-app/game/systems/vehicle/vehicle_drivetrain_steps.test.ts)
- 影響先 [game-app/game/systems/vehicle/vehicle_skid_and_damping](../../tests/game-app/game/systems/vehicle/vehicle_skid_and_damping.test.ts)
- 影響先 [game-app/game/vehicle_actor_timers](../../tests/game-app/game/vehicle_actor_timers.test.ts)
- 影響先 [game-app/game/world_and_vehicle_actor](../../tests/game-app/game/world_and_vehicle_actor.test.ts)
- 影響先 [game-app/net/peer_snapshot_lifecycle](../../tests/game-app/net/peer_snapshot_lifecycle.test.ts)
- 入口 [scripts/vehicle_doors](../../tests/scripts/vehicle_doors.test.ts)

## tests-vehicle-vehicledriveandweapons-beginenterorexit

乗降・座席

- 入口 [domain/vfx/renderer_character_stack](../../tests/domain/vfx/renderer_character_stack.test.ts)
- 入口 [domain/vfx/vehicle_boarding_route](../../tests/domain/vfx/vehicle_boarding_route.test.ts)
- 影響先 [domain/vfx/vehicle_boarding_route_rules](../../tests/domain/vfx/vehicle_boarding_route_rules.test.ts)
- 入口 [game-app/engine/audio/kickboard](../../tests/game-app/engine/audio/kickboard.test.ts)
- 影響先 [game-app/game/systems/vehicle/occupant_exit](../../tests/game-app/game/systems/vehicle/occupant_exit.test.ts)
- 入口 [game-app/game/systems/vehicle/vehicle_boarding](../../tests/game-app/game/systems/vehicle/vehicle_boarding.test.ts)
- 入口 [game-app/game/systems/vehicle/vehicle_boarding_rules](../../tests/game-app/game/systems/vehicle/vehicle_boarding_rules.test.ts)
- 影響先 [game-app/game/vehicle_actor_timers](../../tests/game-app/game/vehicle_actor_timers.test.ts)
- 影響先 [game-app/game/vehicle_occupants](../../tests/game-app/game/vehicle_occupants.test.ts)
- 影響先 [game-app/game/world_and_vehicle_actor](../../tests/game-app/game/world_and_vehicle_actor.test.ts)
- 影響先 [scripts/vehicle_doors](../../tests/scripts/vehicle_doors.test.ts)

## tests-vehicle-vehicledriveandweapons-drivevehicle

加速・旋回・変速

- 入口 [domain/road/lane_assist](../../tests/domain/road/lane_assist.test.ts)
- 影響先 [game-app/engine/audio/sound_model_values](../../tests/game-app/engine/audio/sound_model_values.test.ts)
- 影響先 [game-app/game/systems/vehicle/front_wheel_steering](../../tests/game-app/game/systems/vehicle/front_wheel_steering.test.ts)
- 影響先 [game-app/game/systems/vehicle/lane_assist_values](../../tests/game-app/game/systems/vehicle/lane_assist_values.test.ts)
- 影響先 [game-app/game/systems/vehicle/vehicle_drivetrain_and_audio](../../tests/game-app/game/systems/vehicle/vehicle_drivetrain_and_audio.test.ts)
- 影響先 [game-app/game/systems/vehicle/vehicle_physics_update](../../tests/game-app/game/systems/vehicle/vehicle_physics_update.test.ts)
- 影響先 [game-app/game/systems/vehicle/vehicle_skid_and_damping](../../tests/game-app/game/systems/vehicle/vehicle_skid_and_damping.test.ts)
- 影響先 [game-app/game/systems/vehicle/vehicle_tank_and_controls](../../tests/game-app/game/systems/vehicle/vehicle_tank_and_controls.test.ts)

## tests-vehicle-trailerarticulation

牽引・切り離し

- 入口 [domain/vfx/vehicle_boarding_route](../../tests/domain/vfx/vehicle_boarding_route.test.ts)
- 影響先 [game-app/game/npc/traffic/npc_traffic_avoidance](../../tests/game-app/game/npc/traffic/npc_traffic_avoidance.test.ts)
- 影響先 [game-app/game/npc/traffic/traffic_avoidance](../../tests/game-app/game/npc/traffic/traffic_avoidance.test.ts)
- 入口 [game-app/game/systems/vehicle/trailer_articulation_geometry](../../tests/game-app/game/systems/vehicle/trailer_articulation_geometry.test.ts)
- 入口 [game-app/game/systems/vehicle/vehicle_pair_contact](../../tests/game-app/game/systems/vehicle/vehicle_pair_contact.test.ts)
- 入口 [game-app/game/systems/vehicle/vehicle_physics_update](../../tests/game-app/game/systems/vehicle/vehicle_physics_update.test.ts)

## tests-vehicle-vehicleobbgeometry-computevehicleobbcontact

車体の矩形と接触の幾何

- 入口 [game-app/game/npc/police/police_wanted_arrest](../../tests/game-app/game/npc/police/police_wanted_arrest.test.ts)
- 影響先 [game-app/game/systems/vehicle/vehicle_boarding](../../tests/game-app/game/systems/vehicle/vehicle_boarding.test.ts)
- 入口 [game-app/game/systems/vehicle/vehicle_building_collision](../../tests/game-app/game/systems/vehicle/vehicle_building_collision.test.ts)
- 入口 [game-app/game/systems/vehicle/vehicle_pair_contact](../../tests/game-app/game/systems/vehicle/vehicle_pair_contact.test.ts)
- 入口 [game-app/input/vehicle_collision_and_jump](../../tests/game-app/input/vehicle_collision_and_jump.test.ts)

## tests-vehicle-vehicleboardingmotion-sampleboardingpose

乗降の姿勢・ドアの動き

- 影響先 [domain/vfx/renderer_character_stack](../../tests/domain/vfx/renderer_character_stack.test.ts)
- 影響先 [domain/vfx/vehicle_boarding_route](../../tests/domain/vfx/vehicle_boarding_route.test.ts)
- 影響先 [game-app/engine/audio/kickboard](../../tests/game-app/engine/audio/kickboard.test.ts)
- 影響先 [game-app/engine/sprite/character_stack_visuals](../../tests/game-app/engine/sprite/character_stack_visuals.test.ts)
- 影響先 [game-app/engine/sprite/sprite_palette](../../tests/game-app/engine/sprite/sprite_palette.test.ts)
- 影響先 [game-app/game/systems/vehicle/occupant_exit](../../tests/game-app/game/systems/vehicle/occupant_exit.test.ts)
- 影響先 [game-app/game/systems/vehicle/vehicle_boarding](../../tests/game-app/game/systems/vehicle/vehicle_boarding.test.ts)
- 影響先 [game-app/game/systems/vehicle/vehicle_boarding_rules](../../tests/game-app/game/systems/vehicle/vehicle_boarding_rules.test.ts)
- 影響先 [scripts/vehicle_doors](../../tests/scripts/vehicle_doors.test.ts)

## tests-vehicle-mission-missionrules-resolvemissionmodeforvehicle

対象車種・開始と中断

- 入口 [game-app/game/systems/mission/bus_mission](../../tests/game-app/game/systems/mission/bus_mission.test.ts)
- 入口 [game-app/game/systems/mission/mission_waiting_spot](../../tests/game-app/game/systems/mission/mission_waiting_spot.test.ts)
- 入口 [game-app/game/systems/mission/vehicle_mission](../../tests/game-app/game/systems/mission/vehicle_mission.test.ts)
- 入口 [game-app/game/systems/mission/vehicle_mission_bus_and_waiting](../../tests/game-app/game/systems/mission/vehicle_mission_bus_and_waiting.test.ts)
- 影響先 [game-app/game/systems/mission/vehicle_mission_sync](../../tests/game-app/game/systems/mission/vehicle_mission_sync.test.ts)
- 影響先 [game-app/ui/match_hud_updater](../../tests/game-app/ui/match_hud_updater.test.ts)

## tests-vehicle-mission-busmissions-stepbusmission

バス停・乗客

- 影響先 [domain/placement/sign_and_parking_meshes](../../tests/domain/placement/sign_and_parking_meshes.test.ts)
- 影響先 [domain/road/bus_stops](../../tests/domain/road/bus_stops.test.ts)
- 影響先 [domain/road/road_lane_and_junction_marks](../../tests/domain/road/road_lane_and_junction_marks.test.ts)
- 影響先 [game-app/game/systems/mission/bus_mission](../../tests/game-app/game/systems/mission/bus_mission.test.ts)
- 影響先 [game-app/game/systems/mission/vehicle_mission_bus_and_waiting](../../tests/game-app/game/systems/mission/vehicle_mission_bus_and_waiting.test.ts)

## tests-vehicle-mission-missionmarkerframe-isatmissiondestination

到着判定・マーカー

- 影響先 [game-app/game/systems/bot/bot_ai_controller_stuck_phase](../../tests/game-app/game/systems/bot/bot_ai_controller_stuck_phase.test.ts)
- 影響先 [game-app/game/systems/bot/bot_ai_controller_vehicle_decisions](../../tests/game-app/game/systems/bot/bot_ai_controller_vehicle_decisions.test.ts)
- 影響先 [game-app/game/systems/bot/bot_decision_rules_boundary](../../tests/game-app/game/systems/bot/bot_decision_rules_boundary.test.ts)
- 影響先 [game-app/game/systems/mission/mission_waiting_spot](../../tests/game-app/game/systems/mission/mission_waiting_spot.test.ts)

## tests-tutorial-tutorialschema

目標・ステップ追加

- 入口 [editor/editor_2d_renderer](../../tests/editor/editor_2d_renderer.test.ts)
- 入口 [editor/editor_tutorial_panel](../../tests/editor/editor_tutorial_panel.test.ts)
- 入口 [game-app/ui/controllerGlyphs](../../tests/game-app/ui/controllerGlyphs.test.ts)
- 入口 [game-app/ui/tutorialHud](../../tests/game-app/ui/tutorialHud.test.ts)

## tests-bot-botaicontroller-computebotinput

行動の優先順位

- 入口 [game-app/game/systems/bot/bot_ai_lane_and_escape](../../tests/game-app/game/systems/bot/bot_ai_lane_and_escape.test.ts)
- 入口 [game-app/game/systems/bot/bot_ai_mission_approach_and_lane](../../tests/game-app/game/systems/bot/bot_ai_mission_approach_and_lane.test.ts)
- 入口 [game-app/game/systems/bot/bot_ai_navigation_and_combat](../../tests/game-app/game/systems/bot/bot_ai_navigation_and_combat.test.ts)
- 入口 [game-app/game/systems/bot/bot_ai_police_and_proximity](../../tests/game-app/game/systems/bot/bot_ai_police_and_proximity.test.ts)
- 入口 [game-app/game/systems/bot/bot_ai_score_strategy_integration](../../tests/game-app/game/systems/bot/bot_ai_score_strategy_integration.test.ts)
- 入口 [game-app/game/systems/bot/bot_ai_steering_and_aim_stability](../../tests/game-app/game/systems/bot/bot_ai_steering_and_aim_stability.test.ts)
- 入口 [game-app/game/systems/bot/bot_ai_stuck_and_hazard_avoidance](../../tests/game-app/game/systems/bot/bot_ai_stuck_and_hazard_avoidance.test.ts)
- 入口 [game-app/game/systems/bot/bot_attack_response](../../tests/game-app/game/systems/bot/bot_attack_response.test.ts)
- 入口 [game-app/game/systems/bot/bot_goal_debug_overlay](../../tests/game-app/game/systems/bot/bot_goal_debug_overlay.test.ts)
- 入口 [game-app/game/systems/bot/bot_obstacle_jump_and_kickboard_switch](../../tests/game-app/game/systems/bot/bot_obstacle_jump_and_kickboard_switch.test.ts)
- 入口 [game-app/game/systems/mission/vehicle_mission](../../tests/game-app/game/systems/mission/vehicle_mission.test.ts)
- 影響先 [game-app/ui/ui_debug_panels](../../tests/game-app/ui/ui_debug_panels.test.ts)

## tests-bot-botscorestrategy-decidescorestrategy

スコア戦・個体差

- 入口 [game-app/game/systems/bot/bot_decision_rules_boundary](../../tests/game-app/game/systems/bot/bot_decision_rules_boundary.test.ts)
- 影響先 [game-app/game/systems/bot/bot_goal_debug_overlay](../../tests/game-app/game/systems/bot/bot_goal_debug_overlay.test.ts)
- 影響先 [game-app/game/systems/bot/bot_goal_stack](../../tests/game-app/game/systems/bot/bot_goal_stack.test.ts)
- 影響先 [game-app/game/systems/bot/bot_score_strategist](../../tests/game-app/game/systems/bot/bot_score_strategist.test.ts)

## tests-bot-botpathfinder-findpath

徒歩経路・障害物

- 入口 [game-app/game/systems/bot/bot_ai_controller_vehicle_decisions](../../tests/game-app/game/systems/bot/bot_ai_controller_vehicle_decisions.test.ts)
- 入口 [game-app/game/systems/bot/bot_ai_navigation_and_combat](../../tests/game-app/game/systems/bot/bot_ai_navigation_and_combat.test.ts)
- 入口 [game-app/game/systems/bot/bot_ai_steering_and_aim_stability](../../tests/game-app/game/systems/bot/bot_ai_steering_and_aim_stability.test.ts)
- 入口 [game-app/game/systems/bot/bot_ai_stuck_and_hazard_avoidance](../../tests/game-app/game/systems/bot/bot_ai_stuck_and_hazard_avoidance.test.ts)
- 入口 [game-app/game/systems/bot/bot_pathfinder](../../tests/game-app/game/systems/bot/bot_pathfinder.test.ts)
- 入口 [game-app/game/systems/bot/bot_pathfinder_contract](../../tests/game-app/game/systems/bot/bot_pathfinder_contract.test.ts)
- 入口 [game-app/game/systems/bot/bot_route_cost_and_fallback](../../tests/game-app/game/systems/bot/bot_route_cost_and_fallback.test.ts)

## tests-bot-botworldsense

周囲の把握（射線・警察・アイテム）

- 影響先 [game-app/game/systems/bot/bot_ai_lane_and_escape](../../tests/game-app/game/systems/bot/bot_ai_lane_and_escape.test.ts)
- 影響先 [game-app/game/systems/bot/bot_ai_mission_approach_and_lane](../../tests/game-app/game/systems/bot/bot_ai_mission_approach_and_lane.test.ts)
- 影響先 [game-app/game/systems/bot/bot_ai_navigation_and_combat](../../tests/game-app/game/systems/bot/bot_ai_navigation_and_combat.test.ts)
- 影響先 [game-app/game/systems/bot/bot_ai_score_strategy_integration](../../tests/game-app/game/systems/bot/bot_ai_score_strategy_integration.test.ts)
- 影響先 [game-app/game/systems/bot/bot_ai_steering_and_aim_stability](../../tests/game-app/game/systems/bot/bot_ai_steering_and_aim_stability.test.ts)
- 影響先 [game-app/game/systems/bot/bot_ai_stuck_and_hazard_avoidance](../../tests/game-app/game/systems/bot/bot_ai_stuck_and_hazard_avoidance.test.ts)
- 影響先 [game-app/game/systems/bot/bot_attack_response](../../tests/game-app/game/systems/bot/bot_attack_response.test.ts)
- 影響先 [game-app/game/systems/bot/bot_delivered_vehicle](../../tests/game-app/game/systems/bot/bot_delivered_vehicle.test.ts)
- 影響先 [game-app/game/systems/bot/bot_goal_debug_overlay](../../tests/game-app/game/systems/bot/bot_goal_debug_overlay.test.ts)
- 影響先 [game-app/game/systems/bot/bot_obstacle_jump_and_kickboard_switch](../../tests/game-app/game/systems/bot/bot_obstacle_jump_and_kickboard_switch.test.ts)
- 影響先 [game-app/game/systems/mission/vehicle_mission](../../tests/game-app/game/systems/mission/vehicle_mission.test.ts)
- 影響先 [game-app/game/systems/vehicle/vehicle_lean_and_levels](../../tests/game-app/game/systems/vehicle/vehicle_lean_and_levels.test.ts)

## tests-bot-botpathfollowing

経路の追従・再計算

- 影響先 [game-app/game/systems/bot/bot_ai_controller_foot_decisions](../../tests/game-app/game/systems/bot/bot_ai_controller_foot_decisions.test.ts)
- 影響先 [game-app/game/systems/bot/bot_ai_controller_lane_goal](../../tests/game-app/game/systems/bot/bot_ai_controller_lane_goal.test.ts)
- 影響先 [game-app/game/systems/bot/bot_ai_controller_pickups_police](../../tests/game-app/game/systems/bot/bot_ai_controller_pickups_police.test.ts)
- 影響先 [game-app/game/systems/bot/bot_ai_controller_stuck_phase](../../tests/game-app/game/systems/bot/bot_ai_controller_stuck_phase.test.ts)
- 影響先 [game-app/game/systems/bot/bot_ai_controller_vehicle_decisions](../../tests/game-app/game/systems/bot/bot_ai_controller_vehicle_decisions.test.ts)
- 影響先 [game-app/game/systems/bot/bot_ai_mission_approach_and_lane](../../tests/game-app/game/systems/bot/bot_ai_mission_approach_and_lane.test.ts)
- 影響先 [game-app/game/systems/bot/bot_ai_steering_and_aim_stability](../../tests/game-app/game/systems/bot/bot_ai_steering_and_aim_stability.test.ts)
- 影響先 [game-app/game/systems/bot/bot_ai_stuck_and_hazard_avoidance](../../tests/game-app/game/systems/bot/bot_ai_stuck_and_hazard_avoidance.test.ts)
- 影響先 [game-app/game/systems/bot/bot_lane_router_optimal](../../tests/game-app/game/systems/bot/bot_lane_router_optimal.test.ts)
- 影響先 [game-app/game/systems/bot/bot_lane_router_search](../../tests/game-app/game/systems/bot/bot_lane_router_search.test.ts)
- 影響先 [game-app/game/systems/bot/bot_pathfinder](../../tests/game-app/game/systems/bot/bot_pathfinder.test.ts)
- 影響先 [game-app/game/systems/bot/bot_pathfinder_contract](../../tests/game-app/game/systems/bot/bot_pathfinder_contract.test.ts)
- 影響先 [game-app/game/systems/bot/bot_pathfinder_prune](../../tests/game-app/game/systems/bot/bot_pathfinder_prune.test.ts)
- 影響先 [game-app/game/systems/bot/bot_pathfinder_search_contract](../../tests/game-app/game/systems/bot/bot_pathfinder_search_contract.test.ts)
- 影響先 [game-app/game/systems/bot/bot_route_cost_and_fallback](../../tests/game-app/game/systems/bot/bot_route_cost_and_fallback.test.ts)

## tests-npc-traffic-biometables-buildbiomespawnsfrommeta

出現数・車種

- 影響先 [editor/biome_ped_counts](../../tests/editor/biome_ped_counts.test.ts)
- 影響先 [editor/biome_ped_override](../../tests/editor/biome_ped_override.test.ts)
- 影響先 [editor/editorTutorialLayer](../../tests/editor/editorTutorialLayer.test.ts)
- 影響先 [editor/editor_detail_panels](../../tests/editor/editor_detail_panels.test.ts)
- 影響先 [editor/editor_map_files](../../tests/editor/editor_map_files.test.ts)
- 影響先 [game-app/game/vehicle_actor_rules](../../tests/game-app/game/vehicle_actor_rules.test.ts)
- 影響先 [game-app/game/world_and_vehicle_actor](../../tests/game-app/game/world_and_vehicle_actor.test.ts)

## tests-npc-traffic-npctrafficmanager-steptraffic

通常走行・車線

- 影響先 [game-app/game/npc/traffic/ambulance_ai_safety](../../tests/game-app/game/npc/traffic/ambulance_ai_safety.test.ts)
- 影響先 [game-app/game/npc/traffic/lane_driver_boundaries](../../tests/game-app/game/npc/traffic/lane_driver_boundaries.test.ts)
- 入口 [game-app/game/npc/traffic/npc_service_managers](../../tests/game-app/game/npc/traffic/npc_service_managers.test.ts)
- 影響先 [game-app/game/npc/traffic/npc_traffic_avoidance](../../tests/game-app/game/npc/traffic/npc_traffic_avoidance.test.ts)
- 影響先 [game-app/game/npc/traffic/npc_traffic_steering](../../tests/game-app/game/npc/traffic/npc_traffic_steering.test.ts)
- 影響先 [game-app/game/npc/traffic/traffic_avoidance](../../tests/game-app/game/npc/traffic/traffic_avoidance.test.ts)
- 影響先 [game-app/game/npc/traffic/traffic_driving_emergency](../../tests/game-app/game/npc/traffic/traffic_driving_emergency.test.ts)
- 影響先 [game-app/game/npc/traffic/traffic_driving_guards](../../tests/game-app/game/npc/traffic/traffic_driving_guards.test.ts)
- 影響先 [game-app/game/npc/traffic/traffic_driving_navigation](../../tests/game-app/game/npc/traffic/traffic_driving_navigation.test.ts)
- 影響先 [game-app/game/npc/traffic/traffic_spawner_population](../../tests/game-app/game/npc/traffic/traffic_spawner_population.test.ts)
- 影響先 [game-app/game/npc/traffic/traffic_spawner_vehicles](../../tests/game-app/game/npc/traffic/traffic_spawner_vehicles.test.ts)

## tests-npc-traffic-npcpedestrianmanager-spawnpedestrian

歩行者・群衆

- 影響先 [domain/placement/npc_spawn_points](../../tests/domain/placement/npc_spawn_points.test.ts)
- 影響先 [domain/road/junction_ramp_and_viaduct](../../tests/domain/road/junction_ramp_and_viaduct.test.ts)
- 影響先 [domain/road/junction_variants_and_stations](../../tests/domain/road/junction_variants_and_stations.test.ts)
- 影響先 [domain/road/npc_road_rules](../../tests/domain/road/npc_road_rules.test.ts)
- 影響先 [game-app/game/npc/pedestrian/npc_spawn_and_stuck_recovery](../../tests/game-app/game/npc/pedestrian/npc_spawn_and_stuck_recovery.test.ts)
- 入口 [game-app/game/npc/pedestrian/pedestrian_exit_and_push_out](../../tests/game-app/game/npc/pedestrian/pedestrian_exit_and_push_out.test.ts)
- 影響先 [game-app/game/npc/pedestrian/pedestrian_road_escape_rules](../../tests/game-app/game/npc/pedestrian/pedestrian_road_escape_rules.test.ts)
- 影響先 [game-app/game/npc/pedestrian/pedestrian_walk_and_car_theft](../../tests/game-app/game/npc/pedestrian/pedestrian_walk_and_car_theft.test.ts)
- 影響先 [game-app/game/npc/pedestrian/scramble_crowd](../../tests/game-app/game/npc/pedestrian/scramble_crowd.test.ts)

## tests-npc-traffic-npcvehiclemanager

NPC管理の窓口

- 影響先 [game-app/game/npc/pedestrian/pedestrian_exit_and_push_out](../../tests/game-app/game/npc/pedestrian/pedestrian_exit_and_push_out.test.ts)
- 影響先 [game-app/game/npc/pedestrian/pedestrian_spatial_dodge](../../tests/game-app/game/npc/pedestrian/pedestrian_spatial_dodge.test.ts)
- 影響先 [game-app/game/npc/pedestrian/pedestrian_walk_and_car_theft](../../tests/game-app/game/npc/pedestrian/pedestrian_walk_and_car_theft.test.ts)
- 影響先 [game-app/game/npc/traffic/npc_service_managers](../../tests/game-app/game/npc/traffic/npc_service_managers.test.ts)

## tests-npc-traffic-pedestrianwalkandcartheft

歩行者の巡回・横断・車両窃盗

- 影響先 [domain/road/junction_ramp_and_viaduct](../../tests/domain/road/junction_ramp_and_viaduct.test.ts)
- 影響先 [domain/road/junction_variants_and_stations](../../tests/domain/road/junction_variants_and_stations.test.ts)
- 影響先 [domain/road/npc_road_rules](../../tests/domain/road/npc_road_rules.test.ts)
- 影響先 [game-app/game/npc/pedestrian/npc_spawn_and_stuck_recovery](../../tests/game-app/game/npc/pedestrian/npc_spawn_and_stuck_recovery.test.ts)
- 影響先 [game-app/game/npc/pedestrian/pedestrian_combat_ai](../../tests/game-app/game/npc/pedestrian/pedestrian_combat_ai.test.ts)
- 影響先 [game-app/game/npc/pedestrian/pedestrian_spatial_dodge](../../tests/game-app/game/npc/pedestrian/pedestrian_spatial_dodge.test.ts)

## tests-multiplayer-roomsignaling-createhostroom

部屋作成・参加・退出

- 入口 [game-app/app/lobby_screens](../../tests/game-app/app/lobby_screens.test.ts)
- 影響先 [game-app/app/match_net_bridge](../../tests/game-app/app/match_net_bridge.test.ts)
- 影響先 [game-app/net/connection_diagnostics](../../tests/game-app/net/connection_diagnostics.test.ts)
- 影響先 [game-app/net/connection_diagnostics_outcomes](../../tests/game-app/net/connection_diagnostics_outcomes.test.ts)
- 影響先 [game-app/net/connection_status_panel](../../tests/game-app/net/connection_status_panel.test.ts)
- 入口 [game-app/net/network](../../tests/game-app/net/network.test.ts)
- 入口 [game-app/net/room_signaling_diagnostics](../../tests/game-app/net/room_signaling_diagnostics.test.ts)
- 影響先 [game-app/ui/ui_debug_panels](../../tests/game-app/ui/ui_debug_panels.test.ts)

## tests-multiplayer-binaryprotocol-encodeinputpacket

ゲストの入力

- 影響先 [game-app/app/gameapp_frame_update](../../tests/game-app/app/gameapp_frame_update.test.ts)
- 影響先 [game-app/app/gameapp_loop_replay_debug](../../tests/game-app/app/gameapp_loop_replay_debug.test.ts)
- 影響先 [game-app/net/map_transfer_integration](../../tests/game-app/net/map_transfer_integration.test.ts)
- 入口 [game-app/net/network](../../tests/game-app/net/network.test.ts)

## tests-multiplayer-hostsnapshot-buildhostsnapshotentities

頻繁に変わる位置・速度

- 影響先 [game-app/app/match_net_bridge](../../tests/game-app/app/match_net_bridge.test.ts)
- 入口 [game-app/net/loading_player_protection](../../tests/game-app/net/loading_player_protection.test.ts)
- 影響先 [game-app/net/network](../../tests/game-app/net/network.test.ts)
- 入口 [game-app/net/new_vehicles](../../tests/game-app/net/new_vehicles.test.ts)
- 入口 [game-app/net/tire_marks](../../tests/game-app/net/tire_marks.test.ts)
- 入口 [game-app/net/vehicle_boarding_scenarios](../../tests/game-app/net/vehicle_boarding_scenarios.test.ts)

## tests-multiplayer-peersync-buildworldsyncpayload

装備・車両・ミッションの状態

- 影響先 [game-app/app/match_net_bridge](../../tests/game-app/app/match_net_bridge.test.ts)
- 入口 [game-app/game/knockable_system](../../tests/game-app/game/knockable_system.test.ts)
- 入口 [game-app/game/systems/mission/vehicle_mission_sync](../../tests/game-app/game/systems/mission/vehicle_mission_sync.test.ts)
- 入口 [game-app/game/vehicle_occupants](../../tests/game-app/game/vehicle_occupants.test.ts)
- 影響先 [game-app/net/replay_record_and_playback](../../tests/game-app/net/replay_record_and_playback.test.ts)

## tests-multiplayer-matchmaptransfer-requestmapfromhost

未所持マップの要求・受信

- 影響先 [editor/editor_map_files](../../tests/editor/editor_map_files.test.ts)
- 影響先 [editor/editor_opfs](../../tests/editor/editor_opfs.test.ts)
- 影響先 [editor/editor_small_ops](../../tests/editor/editor_small_ops.test.ts)
- 入口 [game-app/app/gameapp_match_start_flow](../../tests/game-app/app/gameapp_match_start_flow.test.ts)
- 影響先 [map/storage/chunk_wall_reuse](../../tests/map/storage/chunk_wall_reuse.test.ts)
- 影響先 [map/streaming/opfs_map_storage_rules](../../tests/map/streaming/opfs_map_storage_rules.test.ts)
- 影響先 [map/streaming/opfs_storage_and_streaming](../../tests/map/streaming/opfs_storage_and_streaming.test.ts)
- 影響先 [map/streaming/v4_chunk_stream_order](../../tests/map/streaming/v4_chunk_stream_order.test.ts)
- 影響先 [map/streaming/v4_chunk_stream_parity](../../tests/map/streaming/v4_chunk_stream_parity.test.ts)
- 影響先 [map/streaming/v4_chunk_streamer](../../tests/map/streaming/v4_chunk_streamer.test.ts)
- 影響先 [map/streaming/v4_chunk_streamer_dressing](../../tests/map/streaming/v4_chunk_streamer_dressing.test.ts)
- 影響先 [map/streaming/v4_chunk_streamer_slope](../../tests/map/streaming/v4_chunk_streamer_slope.test.ts)
- 影響先 [map/streaming/v4_map_loader_flow](../../tests/map/streaming/v4_map_loader_flow.test.ts)

## tests-replay-replayrecorder-recordevent

記録対象

- 入口 [game-app/app/gameapp_loop_replay_debug](../../tests/game-app/app/gameapp_loop_replay_debug.test.ts)
- 入口 [game-app/app/gameapp_replay_seek](../../tests/game-app/app/gameapp_replay_seek.test.ts)
- 影響先 [game-app/app/match_net_bridge](../../tests/game-app/app/match_net_bridge.test.ts)
- 入口 [game-app/net/replay_file_contents](../../tests/game-app/net/replay_file_contents.test.ts)
- 入口 [game-app/net/replay_format_and_player](../../tests/game-app/net/replay_format_and_player.test.ts)

## tests-rendering-spritestackrenderer-sync

スプライトの積層

- 入口 [domain/placement/actor_light_shade](../../tests/domain/placement/actor_light_shade.test.ts)
- 入口 [domain/placement/mesh_material_sharing_and_disposal](../../tests/domain/placement/mesh_material_sharing_and_disposal.test.ts)
- 入口 [domain/placement/object_shadows](../../tests/domain/placement/object_shadows.test.ts)
- 入口 [domain/road/camera_elevation](../../tests/domain/road/camera_elevation.test.ts)
- 入口 [domain/road/walk_surface](../../tests/domain/road/walk_surface.test.ts)
- 入口 [domain/vfx/chase_vfx_render](../../tests/domain/vfx/chase_vfx_render.test.ts)
- 入口 [game-app/engine/audio/kickboard](../../tests/game-app/engine/audio/kickboard.test.ts)
- 入口 [game-app/engine/camera/molotov_vfx](../../tests/game-app/engine/camera/molotov_vfx.test.ts)
- 入口 [game-app/engine/lighting/muzzle_vfx](../../tests/game-app/engine/lighting/muzzle_vfx.test.ts)
- 入口 [game-app/engine/sprite/carjack_door_animation](../../tests/game-app/engine/sprite/carjack_door_animation.test.ts)
- 影響先 [game-app/engine/sprite/character_stack_visuals](../../tests/game-app/engine/sprite/character_stack_visuals.test.ts)
- 入口 [game-app/engine/sprite/contact_ao](../../tests/game-app/engine/sprite/contact_ao.test.ts)
- 入口 [game-app/engine/sprite/explosion_vfx](../../tests/game-app/engine/sprite/explosion_vfx.test.ts)
- 入口 [game-app/engine/sprite/flamethrower_vfx](../../tests/game-app/engine/sprite/flamethrower_vfx.test.ts)
- 入口 [game-app/engine/sprite/graphics_shadow](../../tests/game-app/engine/sprite/graphics_shadow.test.ts)
- 入口 [game-app/engine/sprite/npc_door_and_world_bounds](../../tests/game-app/engine/sprite/npc_door_and_world_bounds.test.ts)
- 入口 [game-app/engine/sprite/proto_bike](../../tests/game-app/engine/sprite/proto_bike.test.ts)
- 影響先 [game-app/engine/sprite/renderer_vehicle_stack_sync](../../tests/game-app/engine/sprite/renderer_vehicle_stack_sync.test.ts)
- 入口 [game-app/engine/sprite/rocket_trail_vfx](../../tests/game-app/engine/sprite/rocket_trail_vfx.test.ts)
- 入口 [game-app/engine/sprite/slope_actor_motion](../../tests/game-app/engine/sprite/slope_actor_motion.test.ts)
- 影響先 [game-app/engine/sprite/sprite_palette](../../tests/game-app/engine/sprite/sprite_palette.test.ts)
- 入口 [game-app/engine/sprite/sprite_stack_renderer](../../tests/game-app/engine/sprite/sprite_stack_renderer.test.ts)
- 入口 [game-app/engine/sprite/sprite_stack_renderer_items](../../tests/game-app/engine/sprite/sprite_stack_renderer_items.test.ts)
- 影響先 [game-app/engine/sprite/sprite_stack_shape_and_lights](../../tests/game-app/engine/sprite/sprite_stack_shape_and_lights.test.ts)
- 入口 [game-app/engine/sprite/vehicle_dent_vfx](../../tests/game-app/engine/sprite/vehicle_dent_vfx.test.ts)
- 入口 [game-app/engine/sprite/vehicle_ground_pose](../../tests/game-app/engine/sprite/vehicle_ground_pose.test.ts)
- 入口 [game-app/engine/sprite/vehicle_wreck](../../tests/game-app/engine/sprite/vehicle_wreck.test.ts)
- 入口 [game-app/engine/vfx/vehicle_damage_vfx_render](../../tests/game-app/engine/vfx/vehicle_damage_vfx_render.test.ts)
- 入口 [game-app/engine/world/preview_mobs_wiring](../../tests/game-app/engine/world/preview_mobs_wiring.test.ts)
- 入口 [game-app/game/systems/combat/combat_vfx_renderer](../../tests/game-app/game/systems/combat/combat_vfx_renderer.test.ts)
- 入口 [game-app/game/systems/vehicle/vehicle_physics](../../tests/game-app/game/systems/vehicle/vehicle_physics.test.ts)
- 入口 [game-app/game/vehicle_occupants](../../tests/game-app/game/vehicle_occupants.test.ts)
- 入口 [game-app/net/tire_marks](../../tests/game-app/net/tire_marks.test.ts)
- 入口 [scripts/vehicle_lights](../../tests/scripts/vehicle_lights.test.ts)

## tests-rendering-gamesceneruntime-updatecameraandseethrough

カメラ・遮蔽

- 影響先 [domain/road/camera_elevation](../../tests/domain/road/camera_elevation.test.ts)
- 影響先 [game-app/app/gameapp_match_start_flow](../../tests/game-app/app/gameapp_match_start_flow.test.ts)
- 影響先 [game-app/app/screens/replay_ui_and_free_camera](../../tests/game-app/app/screens/replay_ui_and_free_camera.test.ts)
- 影響先 [integration/shared_module_boundaries](../../tests/integration/shared_module_boundaries.test.ts)
- 影響先 [map/shaders/see_through_double_cone](../../tests/map/shaders/see_through_double_cone.test.ts)
- 影響先 [map/shaders/see_through_fade_values](../../tests/map/shaders/see_through_fade_values.test.ts)
- 影響先 [shared/preview_camera_mode](../../tests/shared/preview_camera_mode.test.ts)
- 影響先 [shared/preview_camera_rig_values](../../tests/shared/preview_camera_rig_values.test.ts)

## tests-rendering-gamescenelighting-updatedaycycle

昼夜・影

- 影響先 [domain/placement/glass_glare](../../tests/domain/placement/glass_glare.test.ts)
- 影響先 [domain/placement/sun_path](../../tests/domain/placement/sun_path.test.ts)
- 影響先 [domain/placement/sun_shadow](../../tests/domain/placement/sun_shadow.test.ts)
- 影響先 [domain/placement/world_shadow_geometry](../../tests/domain/placement/world_shadow_geometry.test.ts)
- 影響先 [domain/road/map_lighting_mesh_contract](../../tests/domain/road/map_lighting_mesh_contract.test.ts)
- 影響先 [domain/vfx/night_glow_patches](../../tests/domain/vfx/night_glow_patches.test.ts)
- 影響先 [editor/editor_entry](../../tests/editor/editor_entry.test.ts)
- 影響先 [game-app/app/gameapp_frame_update](../../tests/game-app/app/gameapp_frame_update.test.ts)
- 影響先 [map/buildings/day_look_values](../../tests/map/buildings/day_look_values.test.ts)
- 影響先 [map/lighting/light_shader_injection](../../tests/map/lighting/light_shader_injection.test.ts)
- 影響先 [map/lighting/night_glow_collection](../../tests/map/lighting/night_glow_collection.test.ts)
- 影響先 [map/lighting/single_pass_materials](../../tests/map/lighting/single_pass_materials.test.ts)
- 影響先 [map/lighting/slope_combinations](../../tests/map/lighting/slope_combinations.test.ts)
- 影響先 [map/lighting/slope_visuals](../../tests/map/lighting/slope_visuals.test.ts)
- 影響先 [map/scene/preview_road_cache](../../tests/map/scene/preview_road_cache.test.ts)
- 影響先 [map/scene/rooftop_layer](../../tests/map/scene/rooftop_layer.test.ts)
- 影響先 [map/scene/rooftop_mesh](../../tests/map/scene/rooftop_mesh.test.ts)
- 影響先 [map/scene/v3_scene_builder_helpers](../../tests/map/scene/v3_scene_builder_helpers.test.ts)
- 影響先 [map/scene/v3_scene_builder_populate](../../tests/map/scene/v3_scene_builder_populate.test.ts)
- 影響先 [map/scene/world_light](../../tests/map/scene/world_light.test.ts)
- 影響先 [map/scene/world_shadow](../../tests/map/scene/world_shadow.test.ts)
- 入口 [shared/daylight_scene](../../tests/shared/daylight_scene.test.ts)

## tests-rendering-vehiclestackvisuals-placevehiclelights

車両灯火

- 影響先 [domain/vfx/vehicle_light_pool_curve](../../tests/domain/vfx/vehicle_light_pool_curve.test.ts)
- 影響先 [game-app/app/gameapp_three_scene](../../tests/game-app/app/gameapp_three_scene.test.ts)
- 入口 [game-app/engine/lighting/siren_vfx_precision](../../tests/game-app/engine/lighting/siren_vfx_precision.test.ts)
- 入口 [game-app/engine/lighting/vehicle_lamps_and_ground_pose](../../tests/game-app/engine/lighting/vehicle_lamps_and_ground_pose.test.ts)
- 入口 [game-app/engine/sprite/renderer_vehicle_stack_sync](../../tests/game-app/engine/sprite/renderer_vehicle_stack_sync.test.ts)
- 影響先 [map/lighting/single_pass_materials](../../tests/map/lighting/single_pass_materials.test.ts)
- 影響先 [map/lighting/slope_combinations](../../tests/map/lighting/slope_combinations.test.ts)
- 影響先 [map/lighting/slope_visuals](../../tests/map/lighting/slope_visuals.test.ts)
- 入口 [scripts/vehicle_lights](../../tests/scripts/vehicle_lights.test.ts)

## tests-rendering-graphicsfeatures-resolvegraphicsfeatures

画質・後処理

- 影響先 [domain/placement/visual_brushup_shibuya](../../tests/domain/placement/visual_brushup_shibuya.test.ts)
- 入口 [domain/vfx/chase_vfx_render](../../tests/domain/vfx/chase_vfx_render.test.ts)
- 入口 [editor/editor_entry](../../tests/editor/editor_entry.test.ts)
- 入口 [game-app/app/gameapp_three_scene](../../tests/game-app/app/gameapp_three_scene.test.ts)
- 入口 [game-app/app/gameapp_warmup_and_aim](../../tests/game-app/app/gameapp_warmup_and_aim.test.ts)
- 影響先 [map/surfaces/shibuya_city_finish](../../tests/map/surfaces/shibuya_city_finish.test.ts)
- 入口 [shared/game_entry](../../tests/shared/game_entry.test.ts)
- 影響先 [shared/post_fx_grade](../../tests/shared/post_fx_grade.test.ts)

## tests-rendering-lightingshadowsystem-gettimeofdaypalette

時間帯の配色・もや・影のずれ

- 入口 [domain/placement/visual_brushup_shibuya](../../tests/domain/placement/visual_brushup_shibuya.test.ts)
- 影響先 [domain/vfx/road_marking_material](../../tests/domain/vfx/road_marking_material.test.ts)
- 入口 [game-app/app/gameapp_frame_update](../../tests/game-app/app/gameapp_frame_update.test.ts)
- 影響先 [game-app/app/gameapp_rendering_and_lighting](../../tests/game-app/app/gameapp_rendering_and_lighting.test.ts)
- 入口 [game-app/engine/world/chunk_renderer_layers_precision](../../tests/game-app/engine/world/chunk_renderer_layers_precision.test.ts)
- 入口 [map/buildings/day_look_values](../../tests/map/buildings/day_look_values.test.ts)
- 入口 [map/lighting/day_cycle_render](../../tests/map/lighting/day_cycle_render.test.ts)
- 入口 [map/scene/rooftop_layer](../../tests/map/scene/rooftop_layer.test.ts)
- 入口 [shared/daylight_scene](../../tests/shared/daylight_scene.test.ts)
- 入口 [shared/visual_update_lighting](../../tests/shared/visual_update_lighting.test.ts)

## tests-rendering-nightlights-nightlightstrength

夜間の灯り（窓・街灯・車両）

- 影響先 [domain/road/map_lighting_mesh_contract](../../tests/domain/road/map_lighting_mesh_contract.test.ts)
- 影響先 [domain/vfx/night_glow_patches](../../tests/domain/vfx/night_glow_patches.test.ts)
- 影響先 [domain/vfx/night_tuning](../../tests/domain/vfx/night_tuning.test.ts)
- 影響先 [domain/vfx/night_tuning_settings](../../tests/domain/vfx/night_tuning_settings.test.ts)
- 影響先 [domain/vfx/settings_and_result_screens](../../tests/domain/vfx/settings_and_result_screens.test.ts)
- 影響先 [domain/vfx/storage](../../tests/domain/vfx/storage.test.ts)
- 影響先 [editor/editor_entry](../../tests/editor/editor_entry.test.ts)
- 影響先 [game-app/app/gameapp_frame_update](../../tests/game-app/app/gameapp_frame_update.test.ts)
- 影響先 [game-app/app/stored_settings_loading](../../tests/game-app/app/stored_settings_loading.test.ts)
- 影響先 [map/buildings/day_look_values](../../tests/map/buildings/day_look_values.test.ts)
- 影響先 [map/lighting/day_cycle_render](../../tests/map/lighting/day_cycle_render.test.ts)
- 影響先 [map/lighting/night_glow_collection](../../tests/map/lighting/night_glow_collection.test.ts)
- 影響先 [map/lighting/single_pass_materials](../../tests/map/lighting/single_pass_materials.test.ts)
- 影響先 [map/lighting/slope_combinations](../../tests/map/lighting/slope_combinations.test.ts)
- 影響先 [map/lighting/slope_visuals](../../tests/map/lighting/slope_visuals.test.ts)
- 影響先 [map/scene/night_glow_mesh](../../tests/map/scene/night_glow_mesh.test.ts)

## tests-combat-vfx-combateventvfxsync-syncprojectiles

弾・炎・爆発

- 影響先 [game-app/app/gameapp_warmup_and_aim](../../tests/game-app/app/gameapp_warmup_and_aim.test.ts)
- 影響先 [game-app/engine/vfx/explosion_vfx_precision](../../tests/game-app/engine/vfx/explosion_vfx_precision.test.ts)
- 影響先 [game-app/engine/vfx/molotov_vfx_precision](../../tests/game-app/engine/vfx/molotov_vfx_precision.test.ts)
- 影響先 [game-app/engine/vfx/rocket_trail_vfx_precision](../../tests/game-app/engine/vfx/rocket_trail_vfx_precision.test.ts)
- 影響先 [game-app/engine/vfx/vehicle_damage_vfx_render](../../tests/game-app/engine/vfx/vehicle_damage_vfx_render.test.ts)
- 入口 [game-app/game/systems/combat/combat_event_vfx](../../tests/game-app/game/systems/combat/combat_event_vfx.test.ts)
- 入口 [game-app/game/systems/combat/combat_event_vfx_sync](../../tests/game-app/game/systems/combat/combat_event_vfx_sync.test.ts)

## tests-combat-vfx-particlepoolbuffer-allocate

粒子の割り当て・寿命

- 影響先 [domain/vfx/chase_vfx_render](../../tests/domain/vfx/chase_vfx_render.test.ts)
- 影響先 [game-app/engine/sprite/character_stack_visuals](../../tests/game-app/engine/sprite/character_stack_visuals.test.ts)
- 影響先 [game-app/engine/sprite/sprite_palette](../../tests/game-app/engine/sprite/sprite_palette.test.ts)
- 影響先 [game-app/engine/vfx/particle_material](../../tests/game-app/engine/vfx/particle_material.test.ts)
- 入口 [game-app/engine/vfx/vehicle_damage_vfx_render](../../tests/game-app/engine/vfx/vehicle_damage_vfx_render.test.ts)
- 影響先 [game-app/game/systems/combat/combat_vfx_renderer](../../tests/game-app/game/systems/combat/combat_vfx_renderer.test.ts)

## tests-combat-vfx-particlematerial-createparticlematerial

粒子の合成・シェーダー

- 影響先 [domain/vfx/chase_vfx_render](../../tests/domain/vfx/chase_vfx_render.test.ts)
- 影響先 [game-app/engine/vfx/decal_particle_pool_precision](../../tests/game-app/engine/vfx/decal_particle_pool_precision.test.ts)
- 影響先 [game-app/engine/vfx/vehicle_damage_vfx_render](../../tests/game-app/engine/vfx/vehicle_damage_vfx_render.test.ts)
- 入口 [map/lighting/single_pass_materials](../../tests/map/lighting/single_pass_materials.test.ts)

## tests-combat-vfx-particlepoolbuffer-resolvevfxbaseheight

粒子・路面の高さ

- 影響先 [game-app/engine/vfx/decal_particle_pool_precision](../../tests/game-app/engine/vfx/decal_particle_pool_precision.test.ts)
- 入口 [game-app/engine/vfx/vehicle_damage_vfx_render](../../tests/game-app/engine/vfx/vehicle_damage_vfx_render.test.ts)
- 入口 [game-app/game/systems/combat/combat_vfx_pool_buffer](../../tests/game-app/game/systems/combat/combat_vfx_pool_buffer.test.ts)
- 影響先 [game-app/game/systems/vehicle/vehicle_physics](../../tests/game-app/game/systems/vehicle/vehicle_physics.test.ts)

## tests-combat-vfx-vehicledamagevfx

車体損傷・タイヤ痕

- 影響先 [domain/road/walk_surface](../../tests/domain/road/walk_surface.test.ts)
- 入口 [domain/vfx/chase_vfx_render](../../tests/domain/vfx/chase_vfx_render.test.ts)
- 入口 [domain/vfx/domain_vfx_values](../../tests/domain/vfx/domain_vfx_values.test.ts)
- 入口 [domain/vfx/renderer_vehicle_stack](../../tests/domain/vfx/renderer_vehicle_stack.test.ts)
- 入口 [domain/vfx/vehicle_damage_rules](../../tests/domain/vfx/vehicle_damage_rules.test.ts)
- 入口 [game-app/engine/sprite/renderer_vehicle_stack_sync](../../tests/game-app/engine/sprite/renderer_vehicle_stack_sync.test.ts)
- 影響先 [game-app/engine/vfx/skid_mark_system_precision](../../tests/game-app/engine/vfx/skid_mark_system_precision.test.ts)
- 入口 [game-app/engine/vfx/vehicle_damage_vfx_render](../../tests/game-app/engine/vfx/vehicle_damage_vfx_render.test.ts)
- 入口 [game-app/engine/vfx/vehicle_dent_vfx_precision](../../tests/game-app/engine/vfx/vehicle_dent_vfx_precision.test.ts)
- 入口 [game-app/game/systems/combat/combat_vfx_pool_spawn](../../tests/game-app/game/systems/combat/combat_vfx_pool_spawn.test.ts)

## tests-combat-vfx-worldstate-cleartickevents

イベントの寿命・同期

- 影響先 [game-app/app/gameapp_loop_replay_debug](../../tests/game-app/app/gameapp_loop_replay_debug.test.ts)
- 入口 [game-app/game/systems/combat/combat_event_vfx](../../tests/game-app/game/systems/combat/combat_event_vfx.test.ts)
- 入口 [game-app/game/systems/combat/combat_event_vfx_sync](../../tests/game-app/game/systems/combat/combat_event_vfx_sync.test.ts)
- 入口 [game-app/net/replay_record_and_playback](../../tests/game-app/net/replay_record_and_playback.test.ts)

## tests-audio-audioplayback-ensureaudiocontext

再生環境と音量の初期化

- 影響先 [game-app/engine/audio/audio_engine_dynamics](../../tests/game-app/engine/audio/audio_engine_dynamics.test.ts)
- 影響先 [game-app/engine/audio/audio_engine_effects](../../tests/game-app/engine/audio/audio_engine_effects.test.ts)
- 影響先 [game-app/engine/audio/audio_engine_synthesis](../../tests/game-app/engine/audio/audio_engine_synthesis.test.ts)
- 影響先 [game-app/engine/audio/doppler_and_building_echo](../../tests/game-app/engine/audio/doppler_and_building_echo.test.ts)
- 影響先 [game-app/engine/audio/npc_walk_and_ambience](../../tests/game-app/engine/audio/npc_walk_and_ambience.test.ts)
- 影響先 [game-app/engine/audio/road_noise](../../tests/game-app/engine/audio/road_noise.test.ts)
- 影響先 [game-app/engine/audio/vehicle_engine_mix](../../tests/game-app/engine/audio/vehicle_engine_mix.test.ts)
- 影響先 [game-app/engine/audio/vehicle_music](../../tests/game-app/engine/audio/vehicle_music.test.ts)
- 影響先 [scripts/new_sfx](../../tests/scripts/new_sfx.test.ts)

## tests-audio-audioconfig-audio_asset_paths

素材と再生経路

- 入口 [game-app/engine/audio/external_config](../../tests/game-app/engine/audio/external_config.test.ts)
- 入口 [game-app/engine/audio/radio_memory_and_assets](../../tests/game-app/engine/audio/radio_memory_and_assets.test.ts)
- 入口 [game-app/engine/audio/radio_stations](../../tests/game-app/engine/audio/radio_stations.test.ts)
- 入口 [game-app/engine/audio/sfx_assets_and_run_over](../../tests/game-app/engine/audio/sfx_assets_and_run_over.test.ts)
- 入口 [game-app/engine/audio/vehicle_music](../../tests/game-app/engine/audio/vehicle_music.test.ts)
- 入口 [game-app/game/systems/vehicle/vehicle_drivetrain_and_audio](../../tests/game-app/game/systems/vehicle/vehicle_drivetrain_and_audio.test.ts)
- 入口 [scripts/new_sfx](../../tests/scripts/new_sfx.test.ts)

## tests-audio-enginesounddynamics-step

自車のエンジン音・変速・発進

- 入口 [game-app/engine/audio/audio_engine_lifecycle](../../tests/game-app/engine/audio/audio_engine_lifecycle.test.ts)
- 入口 [game-app/engine/audio/audio_engine_radio_state](../../tests/game-app/engine/audio/audio_engine_radio_state.test.ts)
- 入口 [game-app/engine/audio/audio_engine_routing](../../tests/game-app/engine/audio/audio_engine_routing.test.ts)
- 入口 [game-app/engine/audio/audio_engine_synthesis](../../tests/game-app/engine/audio/audio_engine_synthesis.test.ts)
- 入口 [game-app/engine/audio/audio_gain_routing](../../tests/game-app/engine/audio/audio_gain_routing.test.ts)
- 影響先 [game-app/engine/audio/engine_gear_sound](../../tests/game-app/engine/audio/engine_gear_sound.test.ts)
- 入口 [game-app/engine/audio/radio_loading_noise](../../tests/game-app/engine/audio/radio_loading_noise.test.ts)
- 入口 [game-app/engine/audio/radio_memory_and_assets](../../tests/game-app/engine/audio/radio_memory_and_assets.test.ts)
- 影響先 [game-app/engine/audio/sound_model_values](../../tests/game-app/engine/audio/sound_model_values.test.ts)
- 入口 [game-app/engine/audio/tire_and_engine_sound](../../tests/game-app/engine/audio/tire_and_engine_sound.test.ts)
- 入口 [game-app/engine/audio/vehicle_music](../../tests/game-app/engine/audio/vehicle_music.test.ts)
- 入口 [game-app/engine/audio/vehicle_radio_music](../../tests/game-app/engine/audio/vehicle_radio_music.test.ts)
- 入口 [game-app/game/systems/vehicle/vehicle_drift_and_engine_sound](../../tests/game-app/game/systems/vehicle/vehicle_drift_and_engine_sound.test.ts)
- 入口 [game-app/game/systems/vehicle/vehicle_drivetrain_and_audio](../../tests/game-app/game/systems/vehicle/vehicle_drivetrain_and_audio.test.ts)

## tests-audio-vehicleenginemix-mixothervehicleengines

他車のエンジン音・路面

- 影響先 [game-app/app/match_audio_director](../../tests/game-app/app/match_audio_director.test.ts)
- 影響先 [game-app/app/match_audio_nearest_train](../../tests/game-app/app/match_audio_nearest_train.test.ts)
- 入口 [game-app/engine/audio/doppler_and_building_echo](../../tests/game-app/engine/audio/doppler_and_building_echo.test.ts)
- 影響先 [game-app/engine/audio/match_audio_road_trains](../../tests/game-app/engine/audio/match_audio_road_trains.test.ts)
- 影響先 [game-app/engine/audio/match_audio_vehicles_and_signals](../../tests/game-app/engine/audio/match_audio_vehicles_and_signals.test.ts)

## tests-audio-matchaudiodirector-updatestationchimes

列車・駅

- 影響先 [game-app/engine/audio/audio_engine_dynamics](../../tests/game-app/engine/audio/audio_engine_dynamics.test.ts)
- 影響先 [game-app/engine/audio/road_noise](../../tests/game-app/engine/audio/road_noise.test.ts)
- 影響先 [game-app/engine/audio/train_run_synth_rules](../../tests/game-app/engine/audio/train_run_synth_rules.test.ts)
- 影響先 [game-app/engine/audio/train_tracks_and_chime](../../tests/game-app/engine/audio/train_tracks_and_chime.test.ts)

## tests-audio-matchaudiodirector-updatespatialambienceforplayer

空間音響

- 入口 [game-app/app/match_audio_nearest_train](../../tests/game-app/app/match_audio_nearest_train.test.ts)
- 入口 [game-app/engine/audio/match_audio_road_trains](../../tests/game-app/engine/audio/match_audio_road_trains.test.ts)
- 入口 [game-app/engine/audio/road_noise](../../tests/game-app/engine/audio/road_noise.test.ts)
- 影響先 [game-app/engine/audio/vehicle_engine_mix](../../tests/game-app/engine/audio/vehicle_engine_mix.test.ts)

## tests-audio-pedestriansignalaudio-pedestriansignalscheduler

歩行者信号の誘導音

- 影響先 [domain/road/japanese_signals](../../tests/domain/road/japanese_signals.test.ts)
- 影響先 [domain/road/junction_poles_and_decals](../../tests/domain/road/junction_poles_and_decals.test.ts)
- 影響先 [domain/road/map_lighting_mesh_contract](../../tests/domain/road/map_lighting_mesh_contract.test.ts)
- 影響先 [domain/road/signal_timing](../../tests/domain/road/signal_timing.test.ts)
- 影響先 [domain/road/signal_timing_schedule](../../tests/domain/road/signal_timing_schedule.test.ts)
- 影響先 [domain/road/traffic_signal_shapes](../../tests/domain/road/traffic_signal_shapes.test.ts)
- 影響先 [game-app/app/background_frames](../../tests/game-app/app/background_frames.test.ts)
- 影響先 [game-app/app/gameapp_screens_and_hud](../../tests/game-app/app/gameapp_screens_and_hud.test.ts)
- 影響先 [game-app/app/match_audio_director](../../tests/game-app/app/match_audio_director.test.ts)
- 影響先 [game-app/app/match_audio_nearest_train](../../tests/game-app/app/match_audio_nearest_train.test.ts)
- 影響先 [game-app/app/preview_audio](../../tests/game-app/app/preview_audio.test.ts)
- 影響先 [game-app/app/preview_mobs](../../tests/game-app/app/preview_mobs.test.ts)
- 影響先 [game-app/engine/audio/audio_engine_dynamics](../../tests/game-app/engine/audio/audio_engine_dynamics.test.ts)
- 影響先 [game-app/engine/audio/audio_engine_effects](../../tests/game-app/engine/audio/audio_engine_effects.test.ts)
- 影響先 [game-app/engine/audio/audio_engine_lifecycle](../../tests/game-app/engine/audio/audio_engine_lifecycle.test.ts)
- 影響先 [game-app/engine/audio/audio_engine_playback](../../tests/game-app/engine/audio/audio_engine_playback.test.ts)
- 影響先 [game-app/engine/audio/audio_engine_radio_state](../../tests/game-app/engine/audio/audio_engine_radio_state.test.ts)
- 影響先 [game-app/engine/audio/audio_engine_routing](../../tests/game-app/engine/audio/audio_engine_routing.test.ts)
- 影響先 [game-app/engine/audio/audio_engine_synthesis](../../tests/game-app/engine/audio/audio_engine_synthesis.test.ts)
- 影響先 [game-app/engine/audio/audio_gain_routing](../../tests/game-app/engine/audio/audio_gain_routing.test.ts)
- 影響先 [game-app/engine/audio/doppler_and_building_echo](../../tests/game-app/engine/audio/doppler_and_building_echo.test.ts)
- 影響先 [game-app/engine/audio/engine_gear_sound](../../tests/game-app/engine/audio/engine_gear_sound.test.ts)
- 影響先 [game-app/engine/audio/external_config](../../tests/game-app/engine/audio/external_config.test.ts)
- 影響先 [game-app/engine/audio/match_audio_road_trains](../../tests/game-app/engine/audio/match_audio_road_trains.test.ts)
- 影響先 [game-app/engine/audio/match_audio_vehicles_and_signals](../../tests/game-app/engine/audio/match_audio_vehicles_and_signals.test.ts)
- 影響先 [game-app/engine/audio/npc_walk_and_ambience](../../tests/game-app/engine/audio/npc_walk_and_ambience.test.ts)
- 影響先 [game-app/engine/audio/radio_loading_noise](../../tests/game-app/engine/audio/radio_loading_noise.test.ts)
- 影響先 [game-app/engine/audio/radio_memory_and_assets](../../tests/game-app/engine/audio/radio_memory_and_assets.test.ts)
- 影響先 [game-app/engine/audio/road_noise](../../tests/game-app/engine/audio/road_noise.test.ts)
- 影響先 [game-app/engine/audio/sfx_assets_and_run_over](../../tests/game-app/engine/audio/sfx_assets_and_run_over.test.ts)
- 影響先 [game-app/engine/audio/tire_and_engine_sound](../../tests/game-app/engine/audio/tire_and_engine_sound.test.ts)
- 影響先 [game-app/engine/audio/vehicle_engine_mix](../../tests/game-app/engine/audio/vehicle_engine_mix.test.ts)
- 影響先 [game-app/engine/audio/vehicle_music](../../tests/game-app/engine/audio/vehicle_music.test.ts)
- 影響先 [game-app/engine/audio/vehicle_radio_music](../../tests/game-app/engine/audio/vehicle_radio_music.test.ts)
- 影響先 [game-app/game/npc/pedestrian/scramble_crowd](../../tests/game-app/game/npc/pedestrian/scramble_crowd.test.ts)
- 影響先 [game-app/game/systems/vehicle/vehicle_drift_and_engine_sound](../../tests/game-app/game/systems/vehicle/vehicle_drift_and_engine_sound.test.ts)
- 影響先 [game-app/game/systems/vehicle/vehicle_drivetrain_and_audio](../../tests/game-app/game/systems/vehicle/vehicle_drivetrain_and_audio.test.ts)
- 影響先 [game-app/input/touch_buttons_and_ios_audio](../../tests/game-app/input/touch_buttons_and_ios_audio.test.ts)
- 影響先 [game-app/net/new_vehicles](../../tests/game-app/net/new_vehicles.test.ts)
- 影響先 [game-app/net/peer_sync](../../tests/game-app/net/peer_sync.test.ts)
- 影響先 [game-app/ui/match_hud_updater](../../tests/game-app/ui/match_hud_updater.test.ts)
- 影響先 [map/runtime/runtime_bridge_tile_raster](../../tests/map/runtime/runtime_bridge_tile_raster.test.ts)
- 影響先 [scripts/new_sfx](../../tests/scripts/new_sfx.test.ts)

## tests-audio-trainrunmodel-resolvetraindrive

列車の走行音の計算

- 影響先 [game-app/app/match_audio_director](../../tests/game-app/app/match_audio_director.test.ts)
- 影響先 [game-app/app/match_audio_nearest_train](../../tests/game-app/app/match_audio_nearest_train.test.ts)
- 影響先 [game-app/engine/audio/doppler_and_building_echo](../../tests/game-app/engine/audio/doppler_and_building_echo.test.ts)
- 影響先 [game-app/engine/audio/match_audio_road_trains](../../tests/game-app/engine/audio/match_audio_road_trains.test.ts)
- 影響先 [game-app/engine/audio/match_audio_vehicles_and_signals](../../tests/game-app/engine/audio/match_audio_vehicles_and_signals.test.ts)
- 影響先 [game-app/engine/audio/road_noise](../../tests/game-app/engine/audio/road_noise.test.ts)
- 入口 [game-app/engine/audio/train_run_synth_rules](../../tests/game-app/engine/audio/train_run_synth_rules.test.ts)

## tests-map-generation-mapsurfacequery-getgroundelevationat

接地高度と建物の上面

- 影響先 [domain/building_collision_exact](../../tests/domain/building_collision_exact.test.ts)
- 影響先 [domain/road/map_collision_clearance](../../tests/domain/road/map_collision_clearance.test.ts)
- 影響先 [domain/station_building_collision](../../tests/domain/station_building_collision.test.ts)
- 影響先 [domain/terrain/terrain_surface_consumers](../../tests/domain/terrain/terrain_surface_consumers.test.ts)
- 影響先 [editor/barrier_zones](../../tests/editor/barrier_zones.test.ts)
- 影響先 [map/unified_preview_and_domain](../../tests/map/unified_preview_and_domain.test.ts)

## tests-map-generation-entry

原本・配布形式

- 影響先 [domain/map/tutorialSchema](../../tests/domain/map/tutorialSchema.test.ts)
- 影響先 [domain/map/v4_archive_and_tar](../../tests/domain/map/v4_archive_and_tar.test.ts)
- 影響先 [domain/map/v4_chunk_split_and_assembly](../../tests/domain/map/v4_chunk_split_and_assembly.test.ts)
- 影響先 [game-app/app/lobby_screens](../../tests/game-app/app/lobby_screens.test.ts)
- 影響先 [map/streaming/v4_map_loader_flow](../../tests/map/streaming/v4_map_loader_flow.test.ts)

## tests-map-generation-mapprojectloader-loadv4mapproject

読み込み・キャッシュ

- 入口 [game-app/net/map_transfer_integration](../../tests/game-app/net/map_transfer_integration.test.ts)
- 影響先 [map/storage/chunk_wall_reuse](../../tests/map/storage/chunk_wall_reuse.test.ts)
- 影響先 [map/streaming/opfs_storage_and_streaming](../../tests/map/streaming/opfs_storage_and_streaming.test.ts)
- 影響先 [map/streaming/v4_chunk_stream_order](../../tests/map/streaming/v4_chunk_stream_order.test.ts)
- 影響先 [map/streaming/v4_chunk_stream_parity](../../tests/map/streaming/v4_chunk_stream_parity.test.ts)
- 影響先 [map/streaming/v4_chunk_streamer](../../tests/map/streaming/v4_chunk_streamer.test.ts)
- 影響先 [map/streaming/v4_chunk_streamer_dressing](../../tests/map/streaming/v4_chunk_streamer_dressing.test.ts)
- 影響先 [map/streaming/v4_chunk_streamer_slope](../../tests/map/streaming/v4_chunk_streamer_slope.test.ts)

## tests-map-generation-v3runtimebridge-compilev3projecttocitymap

ゲーム用地図への変換

- 入口 [domain/building_collision_exact](../../tests/domain/building_collision_exact.test.ts)
- 影響先 [domain/placement/landmark_rendering](../../tests/domain/placement/landmark_rendering.test.ts)
- 入口 [domain/placement/river_and_bridge](../../tests/domain/placement/river_and_bridge.test.ts)
- 影響先 [domain/placement/subway_entrances](../../tests/domain/placement/subway_entrances.test.ts)
- 入口 [domain/rail/train_stations](../../tests/domain/rail/train_stations.test.ts)
- 影響先 [domain/road/border_and_river_tiles](../../tests/domain/road/border_and_river_tiles.test.ts)
- 入口 [domain/road/junction_variants_and_stations](../../tests/domain/road/junction_variants_and_stations.test.ts)
- 入口 [domain/road/procedural_traffic_signals](../../tests/domain/road/procedural_traffic_signals.test.ts)
- 入口 [domain/station_building_collision](../../tests/domain/station_building_collision.test.ts)
- 入口 [domain/terrain/terrain_surface_consumers](../../tests/domain/terrain/terrain_surface_consumers.test.ts)
- 入口 [editor/barrier_zones](../../tests/editor/barrier_zones.test.ts)
- 入口 [editor/biome_ped_override](../../tests/editor/biome_ped_override.test.ts)
- 影響先 [game-app/engine/world/chunk_renderer_roads](../../tests/game-app/engine/world/chunk_renderer_roads.test.ts)
- 影響先 [game-app/engine/world/left_hand_traffic](../../tests/game-app/engine/world/left_hand_traffic.test.ts)
- 影響先 [game-app/engine/world/world_v2](../../tests/game-app/engine/world/world_v2.test.ts)
- 入口 [game-app/input/new_vehicle_designs](../../tests/game-app/input/new_vehicle_designs.test.ts)
- 入口 [map/building_collision_tiles](../../tests/map/building_collision_tiles.test.ts)
- 影響先 [map/chunk_renderer_props](../../tests/map/chunk_renderer_props.test.ts)
- 入口 [map/external_assets_and_v3_runtime](../../tests/map/external_assets_and_v3_runtime.test.ts)
- 入口 [map/map](../../tests/map/map.test.ts)
- 影響先 [map/map_compiler_output](../../tests/map/map_compiler_output.test.ts)
- 影響先 [map/map_linter_boundaries](../../tests/map/map_linter_boundaries.test.ts)
- 影響先 [map/map_v2](../../tests/map/map_v2.test.ts)
- 入口 [map/road_centerline_and_manual_objects](../../tests/map/road_centerline_and_manual_objects.test.ts)
- 入口 [map/runtime/game_runtime_v3](../../tests/map/runtime/game_runtime_v3.test.ts)
- 入口 [map/runtime/runtime_bridge_topology](../../tests/map/runtime/runtime_bridge_topology.test.ts)
- 影響先 [map/runtime/tunnel_edge_roads](../../tests/map/runtime/tunnel_edge_roads.test.ts)
- 入口 [map/unified_preview_and_domain](../../tests/map/unified_preview_and_domain.test.ts)

## tests-map-generation-v3scenebuilder-populatev3scenegroup

初回描画・追加読み込み

- 入口 [domain/placement/footprint_ao](../../tests/domain/placement/footprint_ao.test.ts)
- 入口 [domain/placement/object_shadows](../../tests/domain/placement/object_shadows.test.ts)
- 入口 [domain/placement/park_trees](../../tests/domain/placement/park_trees.test.ts)
- 入口 [domain/placement/street_trees](../../tests/domain/placement/street_trees.test.ts)
- 入口 [domain/placement/subway_entrances](../../tests/domain/placement/subway_entrances.test.ts)
- 入口 [domain/road/construction_sites](../../tests/domain/road/construction_sites.test.ts)
- 入口 [domain/road/deck_fittings](../../tests/domain/road/deck_fittings.test.ts)
- 入口 [domain/road/expressway_signs](../../tests/domain/road/expressway_signs.test.ts)
- 入口 [domain/road/japanese_signals](../../tests/domain/road/japanese_signals.test.ts)
- 入口 [domain/road/scene_markers_and_tree_surfaces](../../tests/domain/road/scene_markers_and_tree_surfaces.test.ts)
- 入口 [domain/road/street_lights](../../tests/domain/road/street_lights.test.ts)
- 入口 [domain/terrain/terrain_surface_consumers](../../tests/domain/terrain/terrain_surface_consumers.test.ts)
- 入口 [editor/editor_preview_scene_lifecycle](../../tests/editor/editor_preview_scene_lifecycle.test.ts)
- 影響先 [game-app/app/chunk_stream_radii](../../tests/game-app/app/chunk_stream_radii.test.ts)
- 入口 [map/lighting/slope_visuals](../../tests/map/lighting/slope_visuals.test.ts)
- 入口 [map/rail_ramp_viaduct_structure](../../tests/map/rail_ramp_viaduct_structure.test.ts)
- 入口 [map/scene/preview_road_cache](../../tests/map/scene/preview_road_cache.test.ts)
- 入口 [map/scene/road_layers](../../tests/map/scene/road_layers.test.ts)
- 入口 [map/scene/rooftop_layer](../../tests/map/scene/rooftop_layer.test.ts)
- 入口 [map/scene/street_dressing](../../tests/map/scene/street_dressing.test.ts)
- 入口 [map/scene/v3_scene_builder_assets](../../tests/map/scene/v3_scene_builder_assets.test.ts)
- 入口 [map/scene/v3_scene_builder_populate](../../tests/map/scene/v3_scene_builder_populate.test.ts)
- 入口 [map/scene/v3_scene_builder_work_limits](../../tests/map/scene/v3_scene_builder_work_limits.test.ts)
- 入口 [map/scene/world_light](../../tests/map/scene/world_light.test.ts)
- 入口 [map/scene/world_shadow](../../tests/map/scene/world_shadow.test.ts)
- 影響先 [map/storage/chunk_wall_reuse](../../tests/map/storage/chunk_wall_reuse.test.ts)
- 影響先 [map/streaming/v4_chunk_stream_order](../../tests/map/streaming/v4_chunk_stream_order.test.ts)
- 影響先 [map/streaming/v4_chunk_streamer](../../tests/map/streaming/v4_chunk_streamer.test.ts)

## tests-map-generation-v3scenebuilder-disposev3chunkentry

解放・再利用

- 影響先 [domain/grass_shell_budget](../../tests/domain/grass_shell_budget.test.ts)
- 影響先 [domain/road/roadside_scene](../../tests/domain/road/roadside_scene.test.ts)
- 影響先 [editor/editor_preview_scene](../../tests/editor/editor_preview_scene.test.ts)
- 影響先 [editor/editor_preview_scene_streaming](../../tests/editor/editor_preview_scene_streaming.test.ts)
- 影響先 [game-app/app/chunk_stream_radii](../../tests/game-app/app/chunk_stream_radii.test.ts)
- 入口 [map/scene/v3_scene_builder_helpers](../../tests/map/scene/v3_scene_builder_helpers.test.ts)
- 影響先 [map/storage/chunk_wall_reuse](../../tests/map/storage/chunk_wall_reuse.test.ts)
- 影響先 [map/streaming/v4_chunk_stream_parity](../../tests/map/streaming/v4_chunk_stream_parity.test.ts)
- 影響先 [map/streaming/v4_chunk_streamer](../../tests/map/streaming/v4_chunk_streamer.test.ts)
- 影響先 [map/streaming/v4_chunk_streamer_dressing](../../tests/map/streaming/v4_chunk_streamer_dressing.test.ts)
- 影響先 [map/streaming/v4_chunk_streamer_slope](../../tests/map/streaming/v4_chunk_streamer_slope.test.ts)

## tests-map-generation-mapschema-mapedge

マップのデータ定義

- 入口 [domain/math/chunk_block_placement](../../tests/domain/math/chunk_block_placement.test.ts)
- 入口 [domain/math/landmark_sites](../../tests/domain/math/landmark_sites.test.ts)
- 入口 [domain/placement/crows](../../tests/domain/placement/crows.test.ts)
- 入口 [domain/placement/landmark_plan](../../tests/domain/placement/landmark_plan.test.ts)
- 影響先 [domain/placement/landmark_rendering](../../tests/domain/placement/landmark_rendering.test.ts)
- 入口 [domain/placement/placement_road_query](../../tests/domain/placement/placement_road_query.test.ts)
- 入口 [domain/placement/retaining_wall_and_outlines](../../tests/domain/placement/retaining_wall_and_outlines.test.ts)
- 入口 [domain/placement/river_and_bridge](../../tests/domain/placement/river_and_bridge.test.ts)
- 入口 [domain/placement/sidewalk_facilities](../../tests/domain/placement/sidewalk_facilities.test.ts)
- 入口 [domain/placement/station_rail_directions](../../tests/domain/placement/station_rail_directions.test.ts)
- 入口 [domain/placement/street_trees](../../tests/domain/placement/street_trees.test.ts)
- 入口 [domain/placement/structure_ground_tiles](../../tests/domain/placement/structure_ground_tiles.test.ts)
- 入口 [domain/placement/structure_road_clearance](../../tests/domain/placement/structure_road_clearance.test.ts)
- 入口 [domain/placement/structure_station_complex](../../tests/domain/placement/structure_station_complex.test.ts)
- 影響先 [domain/placement/subway_entrances](../../tests/domain/placement/subway_entrances.test.ts)
- 影響先 [domain/rail/facility_and_spawn_placer](../../tests/domain/rail/facility_and_spawn_placer.test.ts)
- 入口 [domain/rail/rail_elevation_and_angle_lint](../../tests/domain/rail/rail_elevation_and_angle_lint.test.ts)
- 入口 [domain/rail/rail_graph_geometry](../../tests/domain/rail/rail_graph_geometry.test.ts)
- 入口 [domain/rail/rail_station](../../tests/domain/rail/rail_station.test.ts)
- 入口 [domain/rail/road_small_rules](../../tests/domain/rail/road_small_rules.test.ts)
- 入口 [domain/rail/station_precinct_plan](../../tests/domain/rail/station_precinct_plan.test.ts)
- 入口 [domain/rail/station_sites](../../tests/domain/rail/station_sites.test.ts)
- 影響先 [domain/road/border_and_river_tiles](../../tests/domain/road/border_and_river_tiles.test.ts)
- 入口 [domain/road/bus_stop_rules](../../tests/domain/road/bus_stop_rules.test.ts)
- 入口 [domain/road/construction_sites](../../tests/domain/road/construction_sites.test.ts)
- 入口 [domain/road/deck_fitting_plan](../../tests/domain/road/deck_fitting_plan.test.ts)
- 入口 [domain/road/deck_fittings](../../tests/domain/road/deck_fittings.test.ts)
- 入口 [domain/road/deck_profile](../../tests/domain/road/deck_profile.test.ts)
- 入口 [domain/road/edge_cut_and_merge](../../tests/domain/road/edge_cut_and_merge.test.ts)
- 入口 [domain/road/expressway_fork_markings](../../tests/domain/road/expressway_fork_markings.test.ts)
- 入口 [domain/road/expressway_lanes](../../tests/domain/road/expressway_lanes.test.ts)
- 入口 [domain/road/expressway_marking_shapes](../../tests/domain/road/expressway_marking_shapes.test.ts)
- 入口 [domain/road/expressway_merge](../../tests/domain/road/expressway_merge.test.ts)
- 入口 [domain/road/junction_poles_and_decals](../../tests/domain/road/junction_poles_and_decals.test.ts)
- 影響先 [domain/road/junction_ramp_and_viaduct](../../tests/domain/road/junction_ramp_and_viaduct.test.ts)
- 入口 [domain/road/junction_variants_and_stations](../../tests/domain/road/junction_variants_and_stations.test.ts)
- 入口 [domain/road/lane_assist](../../tests/domain/road/lane_assist.test.ts)
- 入口 [domain/road/lane_network](../../tests/domain/road/lane_network.test.ts)
- 入口 [domain/road/lane_network_crosswalks](../../tests/domain/road/lane_network_crosswalks.test.ts)
- 入口 [domain/road/lane_network_rules](../../tests/domain/road/lane_network_rules.test.ts)
- 影響先 [domain/road/map_collision_clearance](../../tests/domain/road/map_collision_clearance.test.ts)
- 影響先 [domain/road/npc_road_rules](../../tests/domain/road/npc_road_rules.test.ts)
- 入口 [domain/road/procedural_traffic_signals](../../tests/domain/road/procedural_traffic_signals.test.ts)
- 入口 [domain/road/rail_branch_barriers](../../tests/domain/road/rail_branch_barriers.test.ts)
- 入口 [domain/road/rail_joint_geometry](../../tests/domain/road/rail_joint_geometry.test.ts)
- 入口 [domain/road/right_turn_and_yellow_markings](../../tests/domain/road/right_turn_and_yellow_markings.test.ts)
- 入口 [domain/road/right_turn_guide_geometry](../../tests/domain/road/right_turn_guide_geometry.test.ts)
- 入口 [domain/road/river_bridges_and_banks](../../tests/domain/road/river_bridges_and_banks.test.ts)
- 入口 [domain/road/road_centerline_profile](../../tests/domain/road/road_centerline_profile.test.ts)
- 入口 [domain/road/road_edge_elevation](../../tests/domain/road/road_edge_elevation.test.ts)
- 入口 [domain/road/road_geometry_junction](../../tests/domain/road/road_geometry_junction.test.ts)
- 入口 [domain/road/road_graph_crossings](../../tests/domain/road/road_graph_crossings.test.ts)
- 入口 [domain/road/road_graph_normalize](../../tests/domain/road/road_graph_normalize.test.ts)
- 入口 [domain/road/road_lane_and_junction_marks](../../tests/domain/road/road_lane_and_junction_marks.test.ts)
- 入口 [domain/road/road_layout_rules](../../tests/domain/road/road_layout_rules.test.ts)
- 入口 [domain/road/road_rail_ribbons](../../tests/domain/road/road_rail_ribbons.test.ts)
- 入口 [domain/road/road_ribbons_and_junction_surfaces](../../tests/domain/road/road_ribbons_and_junction_surfaces.test.ts)
- 入口 [domain/road/road_terrain_draping](../../tests/domain/road/road_terrain_draping.test.ts)
- 入口 [domain/road/station_supports](../../tests/domain/road/station_supports.test.ts)
- 入口 [domain/road/steep_road_grounding](../../tests/domain/road/steep_road_grounding.test.ts)
- 入口 [domain/road/street_light_layout](../../tests/domain/road/street_light_layout.test.ts)
- 入口 [domain/road/street_lights](../../tests/domain/road/street_lights.test.ts)
- 入口 [domain/road/viaduct_height_and_crossing](../../tests/domain/road/viaduct_height_and_crossing.test.ts)
- 入口 [domain/road/viaduct_pillar_junctions](../../tests/domain/road/viaduct_pillar_junctions.test.ts)
- 入口 [domain/road/viaduct_shade](../../tests/domain/road/viaduct_shade.test.ts)
- 入口 [domain/road_zone_and_run_edge_cases](../../tests/domain/road_zone_and_run_edge_cases.test.ts)
- 影響先 [domain/terrain/map_collision_terrain](../../tests/domain/terrain/map_collision_terrain.test.ts)
- 影響先 [domain/vfx/renderer_vehicle_stack](../../tests/domain/vfx/renderer_vehicle_stack.test.ts)
- 入口 [domain/water/river_cutout](../../tests/domain/water/river_cutout.test.ts)
- 入口 [domain/water/river_network_rules](../../tests/domain/water/river_network_rules.test.ts)
- 入口 [editor/barrier_zones](../../tests/editor/barrier_zones.test.ts)
- 影響先 [editor/biome_ped_counts](../../tests/editor/biome_ped_counts.test.ts)
- 入口 [editor/editor_2d_renderer](../../tests/editor/editor_2d_renderer.test.ts)
- 入口 [editor/editor_expressway](../../tests/editor/editor_expressway.test.ts)
- 入口 [editor/editor_graph_connectors](../../tests/editor/editor_graph_connectors.test.ts)
- 入口 [editor/editor_graph_picking](../../tests/editor/editor_graph_picking.test.ts)
- 影響先 [game-app/app/gameapp_frame_update](../../tests/game-app/app/gameapp_frame_update.test.ts)
- 入口 [game-app/engine/audio/train_run_audio](../../tests/game-app/engine/audio/train_run_audio.test.ts)
- 影響先 [game-app/engine/sprite/explosion_vfx](../../tests/game-app/engine/sprite/explosion_vfx.test.ts)
- 影響先 [game-app/engine/sprite/graphics_shadow](../../tests/game-app/engine/sprite/graphics_shadow.test.ts)
- 影響先 [game-app/engine/sprite/npc_door_and_world_bounds](../../tests/game-app/engine/sprite/npc_door_and_world_bounds.test.ts)
- 影響先 [game-app/engine/sprite/sprite_stack_renderer_items](../../tests/game-app/engine/sprite/sprite_stack_renderer_items.test.ts)
- 影響先 [game-app/engine/sprite/sprite_stack_shape_and_lights](../../tests/game-app/engine/sprite/sprite_stack_shape_and_lights.test.ts)
- 影響先 [game-app/engine/vfx/skid_mark_system_precision](../../tests/game-app/engine/vfx/skid_mark_system_precision.test.ts)
- 影響先 [game-app/engine/world/chunk_elevation_walls](../../tests/game-app/engine/world/chunk_elevation_walls.test.ts)
- 影響先 [game-app/engine/world/chunk_renderer_markings_precision](../../tests/game-app/engine/world/chunk_renderer_markings_precision.test.ts)
- 影響先 [game-app/engine/world/chunk_renderer_roads](../../tests/game-app/engine/world/chunk_renderer_roads.test.ts)
- 影響先 [game-app/engine/world/left_hand_traffic](../../tests/game-app/engine/world/left_hand_traffic.test.ts)
- 影響先 [game-app/engine/world/world_v2](../../tests/game-app/engine/world/world_v2.test.ts)
- 影響先 [game-app/game/config/character_actor](../../tests/game-app/game/config/character_actor.test.ts)
- 影響先 [game-app/game/constants](../../tests/game-app/game/constants.test.ts)
- 影響先 [game-app/game/map_collision_spawn_visibility](../../tests/game-app/game/map_collision_spawn_visibility.test.ts)
- 影響先 [game-app/game/npc/npc_road_navigation](../../tests/game-app/game/npc/npc_road_navigation.test.ts)
- 影響先 [game-app/game/npc/pedestrian/car_thief_escape_route](../../tests/game-app/game/npc/pedestrian/car_thief_escape_route.test.ts)
- 影響先 [game-app/game/npc/pedestrian/npc_pedestrian_lifecycle](../../tests/game-app/game/npc/pedestrian/npc_pedestrian_lifecycle.test.ts)
- 影響先 [game-app/game/npc/pedestrian/npc_spawn_and_stuck_recovery](../../tests/game-app/game/npc/pedestrian/npc_spawn_and_stuck_recovery.test.ts)
- 影響先 [game-app/game/npc/pedestrian/pedestrian_combat_ai](../../tests/game-app/game/npc/pedestrian/pedestrian_combat_ai.test.ts)
- 影響先 [game-app/game/npc/pedestrian/pedestrian_exit_and_push_out](../../tests/game-app/game/npc/pedestrian/pedestrian_exit_and_push_out.test.ts)
- 影響先 [game-app/game/npc/pedestrian/pedestrian_road_escape_rules](../../tests/game-app/game/npc/pedestrian/pedestrian_road_escape_rules.test.ts)
- 影響先 [game-app/game/npc/pedestrian/pedestrian_walk_and_car_theft](../../tests/game-app/game/npc/pedestrian/pedestrian_walk_and_car_theft.test.ts)
- 影響先 [game-app/game/npc/police/police_dispatch_roadblock_rules](../../tests/game-app/game/npc/police/police_dispatch_roadblock_rules.test.ts)
- 影響先 [game-app/game/npc/police/police_dispatch_steering_rules](../../tests/game-app/game/npc/police/police_dispatch_steering_rules.test.ts)
- 影響先 [game-app/game/npc/police/police_dispatch_system](../../tests/game-app/game/npc/police/police_dispatch_system.test.ts)
- 影響先 [game-app/game/npc/police/police_pursuit_tactics](../../tests/game-app/game/npc/police/police_pursuit_tactics.test.ts)
- 影響先 [game-app/game/npc/police/police_pursuit_tactics_steps](../../tests/game-app/game/npc/police/police_pursuit_tactics_steps.test.ts)
- 影響先 [game-app/game/npc/police/police_wanted_ai](../../tests/game-app/game/npc/police/police_wanted_ai.test.ts)
- 影響先 [game-app/game/npc/police/police_wanted_arrest](../../tests/game-app/game/npc/police/police_wanted_arrest.test.ts)
- 影響先 [game-app/game/npc/police/police_wanted_profile_fsm](../../tests/game-app/game/npc/police/police_wanted_profile_fsm.test.ts)
- 影響先 [game-app/game/npc/police/roadblock_candidates](../../tests/game-app/game/npc/police/roadblock_candidates.test.ts)
- 影響先 [game-app/game/npc/police/roadblock_placement](../../tests/game-app/game/npc/police/roadblock_placement.test.ts)
- 影響先 [game-app/game/npc/traffic/ambulance_ai_safety](../../tests/game-app/game/npc/traffic/ambulance_ai_safety.test.ts)
- 入口 [game-app/game/npc/traffic/expressway_traffic](../../tests/game-app/game/npc/traffic/expressway_traffic.test.ts)
- 影響先 [game-app/game/npc/traffic/lane_driver_rules](../../tests/game-app/game/npc/traffic/lane_driver_rules.test.ts)
- 影響先 [game-app/game/npc/traffic/npc_head_on_yield](../../tests/game-app/game/npc/traffic/npc_head_on_yield.test.ts)
- 影響先 [game-app/game/npc/traffic/npc_service_managers](../../tests/game-app/game/npc/traffic/npc_service_managers.test.ts)
- 影響先 [game-app/game/npc/traffic/npc_special_vehicles](../../tests/game-app/game/npc/traffic/npc_special_vehicles.test.ts)
- 影響先 [game-app/game/npc/traffic/npc_traffic_avoidance](../../tests/game-app/game/npc/traffic/npc_traffic_avoidance.test.ts)
- 影響先 [game-app/game/npc/traffic/npc_traffic_behavior](../../tests/game-app/game/npc/traffic/npc_traffic_behavior.test.ts)
- 影響先 [game-app/game/npc/traffic/npc_traffic_lane_rules](../../tests/game-app/game/npc/traffic/npc_traffic_lane_rules.test.ts)
- 影響先 [game-app/game/npc/traffic/npc_traffic_steering](../../tests/game-app/game/npc/traffic/npc_traffic_steering.test.ts)
- 影響先 [game-app/game/npc/traffic/traffic_avoidance](../../tests/game-app/game/npc/traffic/traffic_avoidance.test.ts)
- 影響先 [game-app/game/npc/traffic/traffic_driving_navigation](../../tests/game-app/game/npc/traffic/traffic_driving_navigation.test.ts)
- 影響先 [game-app/game/npc/traffic/traffic_spawner_population](../../tests/game-app/game/npc/traffic/traffic_spawner_population.test.ts)
- 影響先 [game-app/game/npc/traffic/traffic_spawner_vehicles](../../tests/game-app/game/npc/traffic/traffic_spawner_vehicles.test.ts)
- 影響先 [game-app/game/systems/bot/bot_ai_behavior](../../tests/game-app/game/systems/bot/bot_ai_behavior.test.ts)
- 影響先 [game-app/game/systems/bot/bot_ai_controller_bounds_path](../../tests/game-app/game/systems/bot/bot_ai_controller_bounds_path.test.ts)
- 影響先 [game-app/game/systems/bot/bot_ai_controller_foot_decisions](../../tests/game-app/game/systems/bot/bot_ai_controller_foot_decisions.test.ts)
- 影響先 [game-app/game/systems/bot/bot_ai_controller_stuck_phase](../../tests/game-app/game/systems/bot/bot_ai_controller_stuck_phase.test.ts)
- 影響先 [game-app/game/systems/bot/bot_ai_lane_and_escape](../../tests/game-app/game/systems/bot/bot_ai_lane_and_escape.test.ts)
- 影響先 [game-app/game/systems/bot/bot_ai_mission_approach_and_lane](../../tests/game-app/game/systems/bot/bot_ai_mission_approach_and_lane.test.ts)
- 影響先 [game-app/game/systems/bot/bot_ai_navigation_and_combat](../../tests/game-app/game/systems/bot/bot_ai_navigation_and_combat.test.ts)
- 影響先 [game-app/game/systems/bot/bot_ai_steering_and_aim_stability](../../tests/game-app/game/systems/bot/bot_ai_steering_and_aim_stability.test.ts)
- 影響先 [game-app/game/systems/bot/bot_ai_stuck_and_hazard_avoidance](../../tests/game-app/game/systems/bot/bot_ai_stuck_and_hazard_avoidance.test.ts)
- 影響先 [game-app/game/systems/bot/bot_obstacle_jump_and_kickboard_switch](../../tests/game-app/game/systems/bot/bot_obstacle_jump_and_kickboard_switch.test.ts)
- 影響先 [game-app/game/systems/bot/bot_pathfinder](../../tests/game-app/game/systems/bot/bot_pathfinder.test.ts)
- 影響先 [game-app/game/systems/bot/bot_pathfinder_search_contract](../../tests/game-app/game/systems/bot/bot_pathfinder_search_contract.test.ts)
- 影響先 [game-app/game/systems/bot/bot_route_cost_and_fallback](../../tests/game-app/game/systems/bot/bot_route_cost_and_fallback.test.ts)
- 影響先 [game-app/game/systems/bot/bot_score_strategist](../../tests/game-app/game/systems/bot/bot_score_strategist.test.ts)
- 影響先 [game-app/game/systems/bot/bot_vehicle_stuck_and_steering](../../tests/game-app/game/systems/bot/bot_vehicle_stuck_and_steering.test.ts)
- 影響先 [game-app/game/systems/collision/building_bucket_grid](../../tests/game-app/game/systems/collision/building_bucket_grid.test.ts)
- 影響先 [game-app/game/systems/collision/map_collision_ground_steps](../../tests/game-app/game/systems/collision/map_collision_ground_steps.test.ts)
- 影響先 [game-app/game/systems/collision/map_collision_query](../../tests/game-app/game/systems/collision/map_collision_query.test.ts)
- 影響先 [game-app/game/systems/collision/map_surface_query](../../tests/game-app/game/systems/collision/map_surface_query.test.ts)
- 影響先 [game-app/game/systems/combat/combat_deck_levels](../../tests/game-app/game/systems/combat/combat_deck_levels.test.ts)
- 影響先 [game-app/game/systems/combat/combat_explosion](../../tests/game-app/game/systems/combat/combat_explosion.test.ts)
- 影響先 [game-app/game/systems/combat/combat_fire_spread_and_pickup](../../tests/game-app/game/systems/combat/combat_fire_spread_and_pickup.test.ts)
- 影響先 [game-app/game/systems/combat/combat_projectile_simulator](../../tests/game-app/game/systems/combat/combat_projectile_simulator.test.ts)
- 影響先 [game-app/game/systems/combat/combat_vfx_renderer](../../tests/game-app/game/systems/combat/combat_vfx_renderer.test.ts)
- 影響先 [game-app/game/systems/combat/combat_weapon_fire](../../tests/game-app/game/systems/combat/combat_weapon_fire.test.ts)
- 影響先 [game-app/game/systems/combat/combat_weapons](../../tests/game-app/game/systems/combat/combat_weapons.test.ts)
- 影響先 [game-app/game/systems/mission/bus_mission](../../tests/game-app/game/systems/mission/bus_mission.test.ts)
- 影響先 [game-app/game/systems/mission/vehicle_mission](../../tests/game-app/game/systems/mission/vehicle_mission.test.ts)
- 影響先 [game-app/game/systems/vehicle/vehicle_physics](../../tests/game-app/game/systems/vehicle/vehicle_physics.test.ts)
- 影響先 [game-app/game/systems/vehicle/vehicle_physics_update](../../tests/game-app/game/systems/vehicle/vehicle_physics_update.test.ts)
- 影響先 [game-app/game/world_state_foot_and_boarding](../../tests/game-app/game/world_state_foot_and_boarding.test.ts)
- 影響先 [game-app/game/world_state_player_rules](../../tests/game-app/game/world_state_player_rules.test.ts)
- 影響先 [game-app/input/vehicle_collision_and_jump](../../tests/game-app/input/vehicle_collision_and_jump.test.ts)
- 影響先 [game-app/input/wanted_police_vehicle_attack](../../tests/game-app/input/wanted_police_vehicle_attack.test.ts)
- 影響先 [game-app/net/new_vehicles](../../tests/game-app/net/new_vehicles.test.ts)
- 影響先 [game-app/net/tire_marks](../../tests/game-app/net/tire_marks.test.ts)
- 入口 [game-app/ui/minimap](../../tests/game-app/ui/minimap.test.ts)
- 入口 [game-app/ui/minimap_drawing](../../tests/game-app/ui/minimap_drawing.test.ts)
- 影響先 [game-app/ui/ui_score_and_notices](../../tests/game-app/ui/ui_score_and_notices.test.ts)
- 入口 [integration/domain_architecture](../../tests/integration/domain_architecture.test.ts)
- 影響先 [map/building_collision_tiles](../../tests/map/building_collision_tiles.test.ts)
- 影響先 [map/chunk_renderer_props](../../tests/map/chunk_renderer_props.test.ts)
- 影響先 [map/compiler/block_archetype_layout](../../tests/map/compiler/block_archetype_layout.test.ts)
- 影響先 [map/compiler/road_rasterizer](../../tests/map/compiler/road_rasterizer.test.ts)
- 影響先 [map/compiler/topology_zone_intersection](../../tests/map/compiler/topology_zone_intersection.test.ts)
- 入口 [map/elevated_network_restore](../../tests/map/elevated_network_restore.test.ts)
- 影響先 [map/map](../../tests/map/map.test.ts)
- 影響先 [map/map_catalog](../../tests/map/map_catalog.test.ts)
- 影響先 [map/map_compiler_output](../../tests/map/map_compiler_output.test.ts)
- 影響先 [map/map_linter](../../tests/map/map_linter.test.ts)
- 影響先 [map/map_linter_boundaries](../../tests/map/map_linter_boundaries.test.ts)
- 影響先 [map/map_topology_layout](../../tests/map/map_topology_layout.test.ts)
- 影響先 [map/map_v2](../../tests/map/map_v2.test.ts)
- 影響先 [map/npc_map_zones](../../tests/map/npc_map_zones.test.ts)
- 影響先 [map/respawn_building_exclusion](../../tests/map/respawn_building_exclusion.test.ts)
- 入口 [map/road_centerline_and_manual_objects](../../tests/map/road_centerline_and_manual_objects.test.ts)
- 入口 [map/runtime/game_runtime_v3](../../tests/map/runtime/game_runtime_v3.test.ts)
- 入口 [map/runtime/runtime_bridge_contract](../../tests/map/runtime/runtime_bridge_contract.test.ts)
- 影響先 [map/runtime/runtime_bridge_spawn_points](../../tests/map/runtime/runtime_bridge_spawn_points.test.ts)
- 入口 [map/runtime/runtime_bridge_tile_raster](../../tests/map/runtime/runtime_bridge_tile_raster.test.ts)
- 入口 [map/runtime/runtime_bridge_topology](../../tests/map/runtime/runtime_bridge_topology.test.ts)
- 影響先 [map/spawn_barrier_exclusion](../../tests/map/spawn_barrier_exclusion.test.ts)
- 影響先 [map/unified_preview_and_domain](../../tests/map/unified_preview_and_domain.test.ts)
- 入口 [map/wall_slide](../../tests/map/wall_slide.test.ts)
- 入口 [scripts/area_expressway](../../tests/scripts/area_expressway.test.ts)
- 影響先 [shared/lighting_shadow_values](../../tests/shared/lighting_shadow_values.test.ts)

## tests-map-generation-maptopology-generatedefaulttopology

既定の道路網の生成

- 入口 [game-app/engine/world/chunk_renderer_roads](../../tests/game-app/engine/world/chunk_renderer_roads.test.ts)
- 入口 [game-app/engine/world/left_hand_traffic](../../tests/game-app/engine/world/left_hand_traffic.test.ts)
- 入口 [game-app/engine/world/world_v2](../../tests/game-app/engine/world/world_v2.test.ts)
- 入口 [map/chunk_renderer_props](../../tests/map/chunk_renderer_props.test.ts)

## tests-map-generation-roadrasterizer-rasterizeallroads

道路のタイル化

- 影響先 [game-app/engine/world/chunk_renderer_roads](../../tests/game-app/engine/world/chunk_renderer_roads.test.ts)
- 影響先 [game-app/engine/world/left_hand_traffic](../../tests/game-app/engine/world/left_hand_traffic.test.ts)
- 影響先 [game-app/engine/world/world_v2](../../tests/game-app/engine/world/world_v2.test.ts)
- 影響先 [map/chunk_renderer_props](../../tests/map/chunk_renderer_props.test.ts)
- 影響先 [map/map_compiler_output](../../tests/map/map_compiler_output.test.ts)
- 影響先 [map/map_linter_boundaries](../../tests/map/map_linter_boundaries.test.ts)
- 影響先 [map/map_v2](../../tests/map/map_v2.test.ts)

## tests-map-generation-facilityandspawnplacer-placefacilitiesandspawns

施設・出現地点・駅の配置

- 影響先 [game-app/engine/world/chunk_renderer_roads](../../tests/game-app/engine/world/chunk_renderer_roads.test.ts)
- 影響先 [game-app/engine/world/left_hand_traffic](../../tests/game-app/engine/world/left_hand_traffic.test.ts)
- 影響先 [game-app/engine/world/world_v2](../../tests/game-app/engine/world/world_v2.test.ts)
- 影響先 [map/chunk_renderer_props](../../tests/map/chunk_renderer_props.test.ts)
- 影響先 [map/map_compiler_output](../../tests/map/map_compiler_output.test.ts)
- 影響先 [map/map_linter_boundaries](../../tests/map/map_linter_boundaries.test.ts)
- 影響先 [map/map_v2](../../tests/map/map_v2.test.ts)

## tests-map-generation-previewscenedescriptor-buildpreviewscenedescriptor

描画用データの組み立て

- 入口 [domain/road/camera_elevation](../../tests/domain/road/camera_elevation.test.ts)
- 入口 [domain/terrain/terrain_surface_consumers](../../tests/domain/terrain/terrain_surface_consumers.test.ts)
- 入口 [editor/editor_preview_scene](../../tests/editor/editor_preview_scene.test.ts)
- 入口 [map/rail_ramp_viaduct_structure](../../tests/map/rail_ramp_viaduct_structure.test.ts)
- 入口 [map/runtime/game_runtime_v3](../../tests/map/runtime/game_runtime_v3.test.ts)
- 入口 [map/runtime/runtime_bridge_contract](../../tests/map/runtime/runtime_bridge_contract.test.ts)
- 入口 [map/scene/preview_road_cache](../../tests/map/scene/preview_road_cache.test.ts)
- 入口 [map/scene/rooftop_layer](../../tests/map/scene/rooftop_layer.test.ts)
- 入口 [map/scene/v3_scene_builder_helpers](../../tests/map/scene/v3_scene_builder_helpers.test.ts)
- 入口 [map/scene/v3_scene_builder_populate](../../tests/map/scene/v3_scene_builder_populate.test.ts)
- 入口 [map/unified_preview_and_domain](../../tests/map/unified_preview_and_domain.test.ts)

## tests-map-generation-chunkmeshes-addchunkedtrianglemesh

チャンクごとのメッシュ分割・道路の層

- 影響先 [domain/placement/footprint_ao](../../tests/domain/placement/footprint_ao.test.ts)
- 影響先 [domain/placement/object_shadows](../../tests/domain/placement/object_shadows.test.ts)
- 影響先 [domain/placement/park_trees](../../tests/domain/placement/park_trees.test.ts)
- 影響先 [domain/placement/street_trees](../../tests/domain/placement/street_trees.test.ts)
- 影響先 [domain/placement/subway_entrances](../../tests/domain/placement/subway_entrances.test.ts)
- 影響先 [domain/road/construction_sites](../../tests/domain/road/construction_sites.test.ts)
- 影響先 [domain/road/deck_fittings](../../tests/domain/road/deck_fittings.test.ts)
- 影響先 [domain/road/expressway_signs](../../tests/domain/road/expressway_signs.test.ts)
- 影響先 [domain/road/japanese_signals](../../tests/domain/road/japanese_signals.test.ts)
- 影響先 [domain/road/scene_markers_and_tree_surfaces](../../tests/domain/road/scene_markers_and_tree_surfaces.test.ts)
- 影響先 [domain/road/street_lights](../../tests/domain/road/street_lights.test.ts)
- 影響先 [domain/terrain/terrain_surface_consumers](../../tests/domain/terrain/terrain_surface_consumers.test.ts)
- 影響先 [editor/editor_preview_scene_lifecycle](../../tests/editor/editor_preview_scene_lifecycle.test.ts)
- 影響先 [map/lighting/slope_visuals](../../tests/map/lighting/slope_visuals.test.ts)
- 影響先 [map/rail_ramp_viaduct_structure](../../tests/map/rail_ramp_viaduct_structure.test.ts)
- 影響先 [map/scene/preview_road_cache](../../tests/map/scene/preview_road_cache.test.ts)
- 影響先 [map/scene/rooftop_layer](../../tests/map/scene/rooftop_layer.test.ts)
- 影響先 [map/scene/street_dressing](../../tests/map/scene/street_dressing.test.ts)
- 影響先 [map/scene/v3_scene_builder_assets](../../tests/map/scene/v3_scene_builder_assets.test.ts)
- 入口 [map/scene/v3_scene_builder_populate](../../tests/map/scene/v3_scene_builder_populate.test.ts)
- 影響先 [map/scene/v3_scene_builder_work_limits](../../tests/map/scene/v3_scene_builder_work_limits.test.ts)
- 影響先 [map/scene/world_light](../../tests/map/scene/world_light.test.ts)
- 影響先 [map/scene/world_shadow](../../tests/map/scene/world_shadow.test.ts)
- 影響先 [map/streaming/v4_chunk_stream_parity](../../tests/map/streaming/v4_chunk_stream_parity.test.ts)

## tests-map-generation-scenelights-addtrafficsignals

信号・標識・建物の灯りの配置

- 影響先 [domain/placement/visual_brushup_shibuya](../../tests/domain/placement/visual_brushup_shibuya.test.ts)
- 影響先 [domain/road/japanese_signals](../../tests/domain/road/japanese_signals.test.ts)
- 影響先 [domain/road/map_lighting_mesh_contract](../../tests/domain/road/map_lighting_mesh_contract.test.ts)
- 影響先 [domain/road/traffic_signal_shapes](../../tests/domain/road/traffic_signal_shapes.test.ts)
- 影響先 [domain/vfx/night_glow_patches](../../tests/domain/vfx/night_glow_patches.test.ts)
- 影響先 [domain/vfx/night_light_shapes](../../tests/domain/vfx/night_light_shapes.test.ts)
- 影響先 [domain/vfx/road_marking_material](../../tests/domain/vfx/road_marking_material.test.ts)
- 影響先 [domain/vfx/searchlight](../../tests/domain/vfx/searchlight.test.ts)
- 影響先 [domain/vfx/searchlight_drawing](../../tests/domain/vfx/searchlight_drawing.test.ts)
- 影響先 [domain/vfx/vehicle_light_pool_curve](../../tests/domain/vfx/vehicle_light_pool_curve.test.ts)
- 影響先 [domain/vfx/vehicle_light_pools](../../tests/domain/vfx/vehicle_light_pools.test.ts)
- 影響先 [domain/vfx/window_glow](../../tests/domain/vfx/window_glow.test.ts)
- 影響先 [game-app/engine/lighting/siren_vfx](../../tests/game-app/engine/lighting/siren_vfx.test.ts)
- 影響先 [map/lighting/light_shader_injection](../../tests/map/lighting/light_shader_injection.test.ts)
- 影響先 [map/lighting/night_glow_collection](../../tests/map/lighting/night_glow_collection.test.ts)
- 影響先 [map/scene/night_glow_mesh](../../tests/map/scene/night_glow_mesh.test.ts)
- 影響先 [map/scene/night_lights](../../tests/map/scene/night_lights.test.ts)

## tests-road-centerline-evaluateedgecenterline

線形・交差点

- 影響先 [domain/one_way_lane_markings](../../tests/domain/one_way_lane_markings.test.ts)
- 影響先 [domain/placement/placement_road_query](../../tests/domain/placement/placement_road_query.test.ts)
- 影響先 [domain/placement/river_and_bridge](../../tests/domain/placement/river_and_bridge.test.ts)
- 影響先 [domain/placement/structure_polygon_ops](../../tests/domain/placement/structure_polygon_ops.test.ts)
- 影響先 [domain/placement/structure_road_clearance](../../tests/domain/placement/structure_road_clearance.test.ts)
- 影響先 [domain/procedural_structures](../../tests/domain/procedural_structures.test.ts)
- 入口 [domain/rail/rail_elevation_and_angle_lint](../../tests/domain/rail/rail_elevation_and_angle_lint.test.ts)
- 影響先 [domain/rail/rail_station](../../tests/domain/rail/rail_station.test.ts)
- 影響先 [domain/road/camera_elevation](../../tests/domain/road/camera_elevation.test.ts)
- 影響先 [domain/road/deck_fittings](../../tests/domain/road/deck_fittings.test.ts)
- 入口 [domain/road/deck_profile](../../tests/domain/road/deck_profile.test.ts)
- 入口 [domain/road/edge_cut_and_merge](../../tests/domain/road/edge_cut_and_merge.test.ts)
- 影響先 [domain/road/expressway_lanes](../../tests/domain/road/expressway_lanes.test.ts)
- 入口 [domain/road/expressway_merge](../../tests/domain/road/expressway_merge.test.ts)
- 影響先 [domain/road/expressway_signs](../../tests/domain/road/expressway_signs.test.ts)
- 入口 [domain/road/junction_ramp_and_viaduct](../../tests/domain/road/junction_ramp_and_viaduct.test.ts)
- 影響先 [domain/road/junction_variants_and_stations](../../tests/domain/road/junction_variants_and_stations.test.ts)
- 入口 [domain/road/lane_network](../../tests/domain/road/lane_network.test.ts)
- 影響先 [domain/road/lane_network_crosswalks](../../tests/domain/road/lane_network_crosswalks.test.ts)
- 影響先 [domain/road/lane_network_rules](../../tests/domain/road/lane_network_rules.test.ts)
- 入口 [domain/road/portal_legs](../../tests/domain/road/portal_legs.test.ts)
- 影響先 [domain/road/rail_branch_barriers](../../tests/domain/road/rail_branch_barriers.test.ts)
- 影響先 [domain/road/rail_joint_geometry](../../tests/domain/road/rail_joint_geometry.test.ts)
- 影響先 [domain/road/ramp_junction_continuity](../../tests/domain/road/ramp_junction_continuity.test.ts)
- 入口 [domain/road/right_turn_and_yellow_markings](../../tests/domain/road/right_turn_and_yellow_markings.test.ts)
- 入口 [domain/road/right_turn_guide_geometry](../../tests/domain/road/right_turn_guide_geometry.test.ts)
- 入口 [domain/road/road_edge_elevation](../../tests/domain/road/road_edge_elevation.test.ts)
- 入口 [domain/road/road_graph_crossings](../../tests/domain/road/road_graph_crossings.test.ts)
- 入口 [domain/road/road_graph_normalize](../../tests/domain/road/road_graph_normalize.test.ts)
- 影響先 [domain/road/road_markings](../../tests/domain/road/road_markings.test.ts)
- 影響先 [domain/road/road_ribbons_and_junction_surfaces](../../tests/domain/road/road_ribbons_and_junction_surfaces.test.ts)
- 影響先 [domain/road/road_slope_clearance](../../tests/domain/road/road_slope_clearance.test.ts)
- 影響先 [domain/road/road_terrain_draping](../../tests/domain/road/road_terrain_draping.test.ts)
- 影響先 [domain/road/roadside_slopes](../../tests/domain/road/roadside_slopes.test.ts)
- 影響先 [domain/road/steep_road_grounding](../../tests/domain/road/steep_road_grounding.test.ts)
- 影響先 [domain/road/viaduct_height_and_crossing](../../tests/domain/road/viaduct_height_and_crossing.test.ts)
- 入口 [domain/road/viaduct_pillar_junctions](../../tests/domain/road/viaduct_pillar_junctions.test.ts)
- 影響先 [domain/road/viaduct_shade](../../tests/domain/road/viaduct_shade.test.ts)
- 影響先 [domain/road/walk_surface](../../tests/domain/road/walk_surface.test.ts)
- 影響先 [domain/road_zone_and_run_edge_cases](../../tests/domain/road_zone_and_run_edge_cases.test.ts)
- 入口 [editor/barrier_zones](../../tests/editor/barrier_zones.test.ts)
- 影響先 [editor/editorTutorialLayer](../../tests/editor/editorTutorialLayer.test.ts)
- 影響先 [editor/editor_2d_performance](../../tests/editor/editor_2d_performance.test.ts)
- 影響先 [game-app/game/npc/traffic/expressway_traffic](../../tests/game-app/game/npc/traffic/expressway_traffic.test.ts)
- 影響先 [game-app/game/systems/mission/mission_marker_frame](../../tests/game-app/game/systems/mission/mission_marker_frame.test.ts)
- 影響先 [integration/domain_architecture](../../tests/integration/domain_architecture.test.ts)
- 影響先 [map/lighting/slope_combinations](../../tests/map/lighting/slope_combinations.test.ts)
- 影響先 [map/rail_ramp_viaduct_structure](../../tests/map/rail_ramp_viaduct_structure.test.ts)
- 入口 [map/road_centerline_and_manual_objects](../../tests/map/road_centerline_and_manual_objects.test.ts)
- 入口 [map/runtime/runtime_bridge_topology](../../tests/map/runtime/runtime_bridge_topology.test.ts)
- 影響先 [map/surfaces/shibuya_city_finish](../../tests/map/surfaces/shibuya_city_finish.test.ts)
- 影響先 [map/unified_preview_and_domain](../../tests/map/unified_preview_and_domain.test.ts)
- 影響先 [road_patterns/road_patterns](../../tests/road_patterns/road_patterns.test.ts)
- 入口 [scripts/cli_tools](../../tests/scripts/cli_tools.test.ts)

## tests-road-roadmarkings-planedgemarkings

白線・停止線・信号

- 入口 [domain/road/japanese_signals](../../tests/domain/road/japanese_signals.test.ts)
- 影響先 [domain/road/map_lighting_mesh_contract](../../tests/domain/road/map_lighting_mesh_contract.test.ts)
- 影響先 [domain/road/npc_road_rules](../../tests/domain/road/npc_road_rules.test.ts)
- 入口 [domain/road/right_turn_and_yellow_markings](../../tests/domain/road/right_turn_and_yellow_markings.test.ts)
- 影響先 [domain/road/signal_timing](../../tests/domain/road/signal_timing.test.ts)
- 影響先 [domain/road/traffic_signal_shapes](../../tests/domain/road/traffic_signal_shapes.test.ts)
- 影響先 [game-app/game/npc/npc_road_navigation](../../tests/game-app/game/npc/npc_road_navigation.test.ts)

## tests-road-terrainsurface-terrainsurface

地形と路面の高さ

- 影響先 [domain/placement/building_outline_and_roof_materials](../../tests/domain/placement/building_outline_and_roof_materials.test.ts)
- 入口 [domain/placement/chunk_slopes](../../tests/domain/placement/chunk_slopes.test.ts)
- 入口 [domain/placement/retaining_wall_and_outlines](../../tests/domain/placement/retaining_wall_and_outlines.test.ts)
- 入口 [domain/placement/retaining_walls](../../tests/domain/placement/retaining_walls.test.ts)
- 入口 [domain/placement/structure_block_placement](../../tests/domain/placement/structure_block_placement.test.ts)
- 入口 [domain/placement/structure_building_footprint](../../tests/domain/placement/structure_building_footprint.test.ts)
- 入口 [domain/placement/structure_ground_tiles](../../tests/domain/placement/structure_ground_tiles.test.ts)
- 入口 [domain/placement/structure_station_complex](../../tests/domain/placement/structure_station_complex.test.ts)
- 入口 [domain/rail/station_precinct_plan](../../tests/domain/rail/station_precinct_plan.test.ts)
- 入口 [domain/road/deck_profile](../../tests/domain/road/deck_profile.test.ts)
- 入口 [domain/road/junction_ramp_and_viaduct](../../tests/domain/road/junction_ramp_and_viaduct.test.ts)
- 入口 [domain/road/junction_variants_and_stations](../../tests/domain/road/junction_variants_and_stations.test.ts)
- 入口 [domain/road/river_bridges_and_banks](../../tests/domain/road/river_bridges_and_banks.test.ts)
- 入口 [domain/road/road_centerline_profile](../../tests/domain/road/road_centerline_profile.test.ts)
- 入口 [domain/road/road_edge_elevation](../../tests/domain/road/road_edge_elevation.test.ts)
- 入口 [domain/road/road_network_primitives](../../tests/domain/road/road_network_primitives.test.ts)
- 入口 [domain/road/road_rail_ribbons](../../tests/domain/road/road_rail_ribbons.test.ts)
- 入口 [domain/road/road_ribbons_and_junction_surfaces](../../tests/domain/road/road_ribbons_and_junction_surfaces.test.ts)
- 入口 [domain/road/road_terrain_lift](../../tests/domain/road/road_terrain_lift.test.ts)
- 入口 [domain/road/roadside_shape](../../tests/domain/road/roadside_shape.test.ts)
- 入口 [domain/road/roadside_slopes](../../tests/domain/road/roadside_slopes.test.ts)
- 入口 [domain/road/station_supports](../../tests/domain/road/station_supports.test.ts)
- 入口 [domain/road/walk_surface](../../tests/domain/road/walk_surface.test.ts)
- 入口 [domain/terrain/terrain_mesh_shapes](../../tests/domain/terrain/terrain_mesh_shapes.test.ts)
- 入口 [domain/terrain/terrain_surface_heights](../../tests/domain/terrain/terrain_surface_heights.test.ts)
- 影響先 [game-app/game/systems/collision/map_surface_query](../../tests/game-app/game/systems/collision/map_surface_query.test.ts)

## tests-road-viaductheight

高架・首都高

- 入口 [domain/road/deck_profile](../../tests/domain/road/deck_profile.test.ts)
- 影響先 [domain/road/expressway_fork_markings](../../tests/domain/road/expressway_fork_markings.test.ts)
- 影響先 [domain/road/expressway_lanes](../../tests/domain/road/expressway_lanes.test.ts)
- 入口 [domain/road/junction_poles_and_decals](../../tests/domain/road/junction_poles_and_decals.test.ts)
- 影響先 [game-app/game/npc/traffic/expressway_traffic](../../tests/game-app/game/npc/traffic/expressway_traffic.test.ts)
- 入口 [map/runtime/runtime_bridge_topology](../../tests/map/runtime/runtime_bridge_topology.test.ts)

## tests-road-viaductstructure-emitviaductdeckandbarriers

高架の床版・側壁・橋脚

- 影響先 [domain/road/deck_fitting_plan](../../tests/domain/road/deck_fitting_plan.test.ts)
- 影響先 [domain/road/junction_poles_and_decals](../../tests/domain/road/junction_poles_and_decals.test.ts)
- 影響先 [domain/road/viaduct_height_and_crossing](../../tests/domain/road/viaduct_height_and_crossing.test.ts)
- 影響先 [map/runtime/runtime_bridge_topology](../../tests/map/runtime/runtime_bridge_topology.test.ts)

## tests-road-lanemarkings-buildedgemarkings

車線の標示・右折の標示

- 影響先 [domain/one_way_lane_markings](../../tests/domain/one_way_lane_markings.test.ts)
- 影響先 [domain/placement/river_and_bridge](../../tests/domain/placement/river_and_bridge.test.ts)
- 影響先 [domain/procedural_structures](../../tests/domain/procedural_structures.test.ts)
- 影響先 [domain/rail/rail_station](../../tests/domain/rail/rail_station.test.ts)
- 影響先 [domain/road/camera_elevation](../../tests/domain/road/camera_elevation.test.ts)
- 影響先 [domain/road/deck_fittings](../../tests/domain/road/deck_fittings.test.ts)
- 影響先 [domain/road/deck_profile](../../tests/domain/road/deck_profile.test.ts)
- 影響先 [domain/road/expressway_merge](../../tests/domain/road/expressway_merge.test.ts)
- 影響先 [domain/road/expressway_signs](../../tests/domain/road/expressway_signs.test.ts)
- 影響先 [domain/road/junction_ramp_and_viaduct](../../tests/domain/road/junction_ramp_and_viaduct.test.ts)
- 影響先 [domain/road/junction_variants_and_stations](../../tests/domain/road/junction_variants_and_stations.test.ts)
- 影響先 [domain/road/lane_network](../../tests/domain/road/lane_network.test.ts)
- 影響先 [domain/road/lane_network_crosswalks](../../tests/domain/road/lane_network_crosswalks.test.ts)
- 影響先 [domain/road/rail_branch_barriers](../../tests/domain/road/rail_branch_barriers.test.ts)
- 影響先 [domain/road/rail_joint_geometry](../../tests/domain/road/rail_joint_geometry.test.ts)
- 影響先 [domain/road/ramp_junction_continuity](../../tests/domain/road/ramp_junction_continuity.test.ts)
- 入口 [domain/road/right_turn_and_yellow_markings](../../tests/domain/road/right_turn_and_yellow_markings.test.ts)
- 影響先 [domain/road/road_geometry_junction](../../tests/domain/road/road_geometry_junction.test.ts)
- 影響先 [domain/road/road_markings](../../tests/domain/road/road_markings.test.ts)
- 影響先 [domain/road/road_ribbons_and_junction_surfaces](../../tests/domain/road/road_ribbons_and_junction_surfaces.test.ts)
- 影響先 [domain/road/road_slope_clearance](../../tests/domain/road/road_slope_clearance.test.ts)
- 影響先 [domain/road/road_terrain_draping](../../tests/domain/road/road_terrain_draping.test.ts)
- 影響先 [domain/road/roadside_slopes](../../tests/domain/road/roadside_slopes.test.ts)
- 影響先 [domain/road/steep_road_grounding](../../tests/domain/road/steep_road_grounding.test.ts)
- 影響先 [domain/road/viaduct_height_and_crossing](../../tests/domain/road/viaduct_height_and_crossing.test.ts)
- 影響先 [domain/road/viaduct_pillar_junctions](../../tests/domain/road/viaduct_pillar_junctions.test.ts)
- 影響先 [domain/road/viaduct_shade](../../tests/domain/road/viaduct_shade.test.ts)
- 影響先 [domain/road/walk_surface](../../tests/domain/road/walk_surface.test.ts)
- 影響先 [domain/road_zone_and_run_edge_cases](../../tests/domain/road_zone_and_run_edge_cases.test.ts)
- 影響先 [editor/editorTutorialLayer](../../tests/editor/editorTutorialLayer.test.ts)
- 影響先 [editor/editor_2d_performance](../../tests/editor/editor_2d_performance.test.ts)
- 影響先 [integration/domain_architecture](../../tests/integration/domain_architecture.test.ts)
- 影響先 [map/lighting/slope_combinations](../../tests/map/lighting/slope_combinations.test.ts)
- 影響先 [map/rail_ramp_viaduct_structure](../../tests/map/rail_ramp_viaduct_structure.test.ts)
- 影響先 [map/surfaces/shibuya_city_finish](../../tests/map/surfaces/shibuya_city_finish.test.ts)
- 影響先 [map/unified_preview_and_domain](../../tests/map/unified_preview_and_domain.test.ts)
- 影響先 [road_patterns/road_patterns](../../tests/road_patterns/road_patterns.test.ts)

## tests-road-roaddetailshader-setroadwetness

路面の質感・濡れ

- 影響先 [domain/placement/shibuya_roof_street](../../tests/domain/placement/shibuya_roof_street.test.ts)
- 入口 [domain/placement/visual_brushup_shibuya](../../tests/domain/placement/visual_brushup_shibuya.test.ts)
- 影響先 [map/scene/preview_road_cache](../../tests/map/scene/preview_road_cache.test.ts)
- 影響先 [map/scene/road_layers](../../tests/map/scene/road_layers.test.ts)
- 影響先 [map/scene/v3_scene_builder_helpers](../../tests/map/scene/v3_scene_builder_helpers.test.ts)
- 入口 [map/shaders/road_detail_shader_chunks](../../tests/map/shaders/road_detail_shader_chunks.test.ts)
- 影響先 [map/surfaces/road_surface_layers_contract](../../tests/map/surfaces/road_surface_layers_contract.test.ts)
- 影響先 [map/surfaces/shibuya_city_finish](../../tests/map/surfaces/shibuya_city_finish.test.ts)

## tests-road-watersurfacebuilder-builddualgridwatermeshes

水面の描画

- 入口 [domain/placement/dual_grid_water](../../tests/domain/placement/dual_grid_water.test.ts)
- 影響先 [domain/road/border_and_river_tiles](../../tests/domain/road/border_and_river_tiles.test.ts)
- 影響先 [domain/road/river_bridges_and_banks](../../tests/domain/road/river_bridges_and_banks.test.ts)
- 影響先 [domain/water/river_cutout](../../tests/domain/water/river_cutout.test.ts)
- 影響先 [domain/water/river_network_rules](../../tests/domain/water/river_network_rules.test.ts)

## tests-buildings-geometrybufferbuilder-pushquad

建物・地面の頂点属性と三角形の分割

- 影響先 [domain/placement/building_outline_and_roof_materials](../../tests/domain/placement/building_outline_and_roof_materials.test.ts)
- 影響先 [domain/placement/building_variety](../../tests/domain/placement/building_variety.test.ts)
- 影響先 [domain/placement/mesh_material_sharing_and_disposal](../../tests/domain/placement/mesh_material_sharing_and_disposal.test.ts)
- 影響先 [domain/placement/shibuya_facade](../../tests/domain/placement/shibuya_facade.test.ts)
- 影響先 [domain/placement/shibuya_visual_upgrades](../../tests/domain/placement/shibuya_visual_upgrades.test.ts)
- 影響先 [domain/placement/wall_patterns](../../tests/domain/placement/wall_patterns.test.ts)
- 影響先 [domain/placement/wall_relief](../../tests/domain/placement/wall_relief.test.ts)
- 影響先 [domain/road/junction_ramp_and_viaduct](../../tests/domain/road/junction_ramp_and_viaduct.test.ts)
- 影響先 [domain/vfx/window_glow](../../tests/domain/vfx/window_glow.test.ts)
- 影響先 [map/scene/procedural_mesh_builder](../../tests/map/scene/procedural_mesh_builder.test.ts)
- 影響先 [map/scene/rooftop_layer](../../tests/map/scene/rooftop_layer.test.ts)
- 影響先 [map/scene/v3_scene_builder_populate](../../tests/map/scene/v3_scene_builder_populate.test.ts)

## tests-buildings-roofclip-clipconvex

屋上の影・設備のはみ出し防止

- 影響先 [domain/placement/landmark_rendering](../../tests/domain/placement/landmark_rendering.test.ts)
- 影響先 [domain/placement/rooftop_plan](../../tests/domain/placement/rooftop_plan.test.ts)
- 影響先 [domain/placement/shibuya_extra](../../tests/domain/placement/shibuya_extra.test.ts)
- 影響先 [map/lighting/night_glow_collection](../../tests/map/lighting/night_glow_collection.test.ts)
- 入口 [map/scene/rooftop_layer](../../tests/map/scene/rooftop_layer.test.ts)

## tests-buildings-placement-placechunkblocks

区画・建物の配置

- 入口 [domain/building_collision_exact](../../tests/domain/building_collision_exact.test.ts)
- 入口 [domain/building_side_signs](../../tests/domain/building_side_signs.test.ts)
- 影響先 [domain/placement/building_design_layers](../../tests/domain/placement/building_design_layers.test.ts)
- 入口 [domain/placement/building_height_cap](../../tests/domain/placement/building_height_cap.test.ts)
- 影響先 [domain/placement/building_lot_split](../../tests/domain/placement/building_lot_split.test.ts)
- 入口 [domain/placement/building_variety](../../tests/domain/placement/building_variety.test.ts)
- 入口 [domain/placement/chunk_road_blocks](../../tests/domain/placement/chunk_road_blocks.test.ts)
- 入口 [domain/placement/crows](../../tests/domain/placement/crows.test.ts)
- 入口 [domain/placement/dual_grid_water](../../tests/domain/placement/dual_grid_water.test.ts)
- 入口 [domain/placement/forest_canopy](../../tests/domain/placement/forest_canopy.test.ts)
- 入口 [domain/placement/ground_edge_and_roadside_meshes](../../tests/domain/placement/ground_edge_and_roadside_meshes.test.ts)
- 入口 [domain/placement/ground_edges](../../tests/domain/placement/ground_edges.test.ts)
- 入口 [domain/placement/landmark_plan](../../tests/domain/placement/landmark_plan.test.ts)
- 入口 [domain/placement/landmark_rendering](../../tests/domain/placement/landmark_rendering.test.ts)
- 入口 [domain/placement/mesh_material_sharing_and_disposal](../../tests/domain/placement/mesh_material_sharing_and_disposal.test.ts)
- 入口 [domain/placement/park_trees](../../tests/domain/placement/park_trees.test.ts)
- 入口 [domain/placement/parkingLots](../../tests/domain/placement/parkingLots.test.ts)
- 影響先 [domain/placement/placement_road_query](../../tests/domain/placement/placement_road_query.test.ts)
- 影響先 [domain/placement/plateau_zoning](../../tests/domain/placement/plateau_zoning.test.ts)
- 入口 [domain/placement/retaining_wall_and_outlines](../../tests/domain/placement/retaining_wall_and_outlines.test.ts)
- 入口 [domain/placement/river_and_bridge](../../tests/domain/placement/river_and_bridge.test.ts)
- 入口 [domain/placement/rooftop_plan](../../tests/domain/placement/rooftop_plan.test.ts)
- 入口 [domain/placement/shibuya_extra](../../tests/domain/placement/shibuya_extra.test.ts)
- 入口 [domain/placement/shibuya_facade](../../tests/domain/placement/shibuya_facade.test.ts)
- 影響先 [domain/placement/station_rail_directions](../../tests/domain/placement/station_rail_directions.test.ts)
- 入口 [domain/placement/street_front](../../tests/domain/placement/street_front.test.ts)
- 入口 [domain/placement/street_trees](../../tests/domain/placement/street_trees.test.ts)
- 入口 [domain/placement/structure_block_placement](../../tests/domain/placement/structure_block_placement.test.ts)
- 影響先 [domain/placement/structure_building_footprint](../../tests/domain/placement/structure_building_footprint.test.ts)
- 影響先 [domain/placement/structure_catalog](../../tests/domain/placement/structure_catalog.test.ts)
- 影響先 [domain/placement/structure_polygon_ops](../../tests/domain/placement/structure_polygon_ops.test.ts)
- 入口 [domain/placement/subway_entrances](../../tests/domain/placement/subway_entrances.test.ts)
- 入口 [domain/placement/wall_patterns](../../tests/domain/placement/wall_patterns.test.ts)
- 入口 [domain/precompute_map_project](../../tests/domain/precompute_map_project.test.ts)
- 入口 [domain/procedural_structures](../../tests/domain/procedural_structures.test.ts)
- 入口 [domain/rail/rail_station](../../tests/domain/rail/rail_station.test.ts)
- 入口 [domain/road/junction_ramp_and_viaduct](../../tests/domain/road/junction_ramp_and_viaduct.test.ts)
- 入口 [domain/road/junction_variants_and_stations](../../tests/domain/road/junction_variants_and_stations.test.ts)
- 入口 [domain/road_zone_and_run_edge_cases](../../tests/domain/road_zone_and_run_edge_cases.test.ts)
- 入口 [domain/station_building_collision](../../tests/domain/station_building_collision.test.ts)
- 入口 [domain/station_building_structure](../../tests/domain/station_building_structure.test.ts)
- 入口 [domain/xray_player_height_cap](../../tests/domain/xray_player_height_cap.test.ts)
- 入口 [editor/editor_layers_and_tools](../../tests/editor/editor_layers_and_tools.test.ts)
- 入口 [editor/editor_zone_editing](../../tests/editor/editor_zone_editing.test.ts)
- 入口 [integration/domain_architecture](../../tests/integration/domain_architecture.test.ts)
- 入口 [map/building_collision_tiles](../../tests/map/building_collision_tiles.test.ts)
- 入口 [map/rail_ramp_viaduct_structure](../../tests/map/rail_ramp_viaduct_structure.test.ts)
- 入口 [map/scene/night_glow_mesh](../../tests/map/scene/night_glow_mesh.test.ts)
- 入口 [map/scene/procedural_mesh_builder](../../tests/map/scene/procedural_mesh_builder.test.ts)
- 入口 [map/scene/street_dressing](../../tests/map/scene/street_dressing.test.ts)
- 入口 [map/streaming/v4_chunk_streamer_dressing](../../tests/map/streaming/v4_chunk_streamer_dressing.test.ts)

## tests-buildings-buildingdesign-buildlayers

建物の種類・外形

- 影響先 [domain/math/landmark_sites](../../tests/domain/math/landmark_sites.test.ts)
- 入口 [domain/placement/building_lot_split](../../tests/domain/placement/building_lot_split.test.ts)
- 影響先 [domain/placement/covered_walls_and_steps](../../tests/domain/placement/covered_walls_and_steps.test.ts)
- 入口 [domain/placement/downtown_design_rules](../../tests/domain/placement/downtown_design_rules.test.ts)
- 影響先 [domain/placement/plateau_zoning](../../tests/domain/placement/plateau_zoning.test.ts)
- 影響先 [domain/placement/structure_building_footprint](../../tests/domain/placement/structure_building_footprint.test.ts)
- 影響先 [domain/placement/structure_catalog](../../tests/domain/placement/structure_catalog.test.ts)
- 入口 [domain/placement/wall_patterns](../../tests/domain/placement/wall_patterns.test.ts)
- 入口 [domain/placement/wall_relief](../../tests/domain/placement/wall_relief.test.ts)
- 影響先 [map/runtime/runtime_bridge_tile_raster](../../tests/map/runtime/runtime_bridge_tile_raster.test.ts)
- 影響先 [map/scene/world_shadow](../../tests/map/scene/world_shadow.test.ts)

## tests-buildings-proceduralmeshbuilder-buildproceduralbuildingsmesh

外壁・屋根・看板

- 入口 [domain/placement/building_outline_and_roof_materials](../../tests/domain/placement/building_outline_and_roof_materials.test.ts)
- 入口 [domain/placement/building_variety](../../tests/domain/placement/building_variety.test.ts)
- 影響先 [domain/placement/landmark_rendering](../../tests/domain/placement/landmark_rendering.test.ts)
- 入口 [domain/placement/mesh_material_sharing_and_disposal](../../tests/domain/placement/mesh_material_sharing_and_disposal.test.ts)
- 影響先 [domain/placement/shibuya_extra](../../tests/domain/placement/shibuya_extra.test.ts)
- 入口 [domain/placement/shibuya_facade](../../tests/domain/placement/shibuya_facade.test.ts)
- 入口 [domain/placement/shibuya_visual_upgrades](../../tests/domain/placement/shibuya_visual_upgrades.test.ts)
- 影響先 [domain/placement/sign_and_parking_meshes](../../tests/domain/placement/sign_and_parking_meshes.test.ts)
- 入口 [domain/placement/wall_patterns](../../tests/domain/placement/wall_patterns.test.ts)
- 入口 [domain/placement/wall_relief](../../tests/domain/placement/wall_relief.test.ts)
- 入口 [domain/road/junction_ramp_and_viaduct](../../tests/domain/road/junction_ramp_and_viaduct.test.ts)
- 入口 [domain/vfx/window_glow](../../tests/domain/vfx/window_glow.test.ts)
- 影響先 [map/buildings/day_look_values](../../tests/map/buildings/day_look_values.test.ts)
- 影響先 [map/buildings/giant_vision](../../tests/map/buildings/giant_vision.test.ts)
- 影響先 [map/buildings/signage_orientation](../../tests/map/buildings/signage_orientation.test.ts)
- 影響先 [map/lighting/night_glow_collection](../../tests/map/lighting/night_glow_collection.test.ts)
- 入口 [map/scene/procedural_mesh_attributes](../../tests/map/scene/procedural_mesh_attributes.test.ts)
- 入口 [map/scene/procedural_mesh_snapshot](../../tests/map/scene/procedural_mesh_snapshot.test.ts)
- 入口 [map/scene/rooftop_layer](../../tests/map/scene/rooftop_layer.test.ts)
- 影響先 [map/scene/rooftop_mesh](../../tests/map/scene/rooftop_mesh.test.ts)
- 入口 [map/scene/v3_scene_builder_populate](../../tests/map/scene/v3_scene_builder_populate.test.ts)

## tests-buildings-grassshellmesh-buildgrassclumpgroup

草の描画・間引き

- 入口 [domain/placement/mesh_material_sharing_and_disposal](../../tests/domain/placement/mesh_material_sharing_and_disposal.test.ts)
- 入口 [domain/placement/object_shadows](../../tests/domain/placement/object_shadows.test.ts)
- 影響先 [domain/placement/sun_shadow](../../tests/domain/placement/sun_shadow.test.ts)
- 影響先 [domain/placement/world_shadow_geometry](../../tests/domain/placement/world_shadow_geometry.test.ts)
- 影響先 [editor/editor_preview_scene](../../tests/editor/editor_preview_scene.test.ts)
- 影響先 [game-app/app/chunk_stream_radii](../../tests/game-app/app/chunk_stream_radii.test.ts)
- 影響先 [map/lighting/slope_visuals](../../tests/map/lighting/slope_visuals.test.ts)
- 入口 [map/scene/procedural_mesh_attributes](../../tests/map/scene/procedural_mesh_attributes.test.ts)
- 入口 [map/scene/procedural_mesh_builder](../../tests/map/scene/procedural_mesh_builder.test.ts)
- 入口 [map/scene/procedural_mesh_snapshot](../../tests/map/scene/procedural_mesh_snapshot.test.ts)
- 影響先 [map/scene/v3_scene_builder_helpers](../../tests/map/scene/v3_scene_builder_helpers.test.ts)
- 影響先 [map/scene/world_shadow](../../tests/map/scene/world_shadow.test.ts)

## tests-buildings-shellwindshader-attachshellwindshader

草・樹木・のぼりの風揺れ

- 影響先 [domain/placement/park_trees](../../tests/domain/placement/park_trees.test.ts)
- 影響先 [domain/placement/preview_and_vegetation_rendering](../../tests/domain/placement/preview_and_vegetation_rendering.test.ts)
- 影響先 [domain/placement/street_furniture_shapes](../../tests/domain/placement/street_furniture_shapes.test.ts)
- 影響先 [map/environment/street_dressing_mesh_geometry](../../tests/map/environment/street_dressing_mesh_geometry.test.ts)
- 影響先 [map/shaders/see_through_actors](../../tests/map/shaders/see_through_actors.test.ts)

## tests-buildings-streetdressing

街路・樹木

- 入口 [domain/placement/entrance_spawn](../../tests/domain/placement/entrance_spawn.test.ts)
- 影響先 [domain/placement/forest_canopy](../../tests/domain/placement/forest_canopy.test.ts)
- 影響先 [domain/placement/guardrail_curve](../../tests/domain/placement/guardrail_curve.test.ts)
- 入口 [domain/placement/guardrail_posts_and_tree_pits](../../tests/domain/placement/guardrail_posts_and_tree_pits.test.ts)
- 影響先 [domain/placement/guardrail_slope](../../tests/domain/placement/guardrail_slope.test.ts)
- 入口 [domain/placement/kickboard_parking](../../tests/domain/placement/kickboard_parking.test.ts)
- 入口 [domain/placement/kickboard_wall_layout](../../tests/domain/placement/kickboard_wall_layout.test.ts)
- 入口 [domain/placement/knockable_instance_matrices](../../tests/domain/placement/knockable_instance_matrices.test.ts)
- 入口 [domain/placement/npc_spawn_points](../../tests/domain/placement/npc_spawn_points.test.ts)
- 影響先 [domain/placement/park_trees](../../tests/domain/placement/park_trees.test.ts)
- 影響先 [domain/placement/preview_and_vegetation_rendering](../../tests/domain/placement/preview_and_vegetation_rendering.test.ts)
- 影響先 [domain/placement/shibuya_extra](../../tests/domain/placement/shibuya_extra.test.ts)
- 影響先 [domain/placement/shibuya_roof_street](../../tests/domain/placement/shibuya_roof_street.test.ts)
- 影響先 [domain/placement/sidewalk_facilities](../../tests/domain/placement/sidewalk_facilities.test.ts)
- 入口 [domain/placement/street_front](../../tests/domain/placement/street_front.test.ts)
- 入口 [domain/placement/street_furniture_shapes](../../tests/domain/placement/street_furniture_shapes.test.ts)
- 影響先 [domain/placement/world_shadow_geometry](../../tests/domain/placement/world_shadow_geometry.test.ts)
- 影響先 [domain/road/street_lights](../../tests/domain/road/street_lights.test.ts)
- 影響先 [domain/road/tactile_paving](../../tests/domain/road/tactile_paving.test.ts)
- 影響先 [map/environment/street_dressing_mesh_geometry](../../tests/map/environment/street_dressing_mesh_geometry.test.ts)
- 影響先 [map/lighting/slope_visuals](../../tests/map/lighting/slope_visuals.test.ts)
- 入口 [map/scene/street_dressing](../../tests/map/scene/street_dressing.test.ts)
- 入口 [map/scene/v3_scene_builder_helpers](../../tests/map/scene/v3_scene_builder_helpers.test.ts)
- 入口 [map/scene/v3_scene_builder_populate](../../tests/map/scene/v3_scene_builder_populate.test.ts)
- 影響先 [map/storage/chunk_wall_reuse](../../tests/map/storage/chunk_wall_reuse.test.ts)
- 入口 [map/streaming/v4_chunk_streamer_dressing](../../tests/map/streaming/v4_chunk_streamer_dressing.test.ts)
- 影響先 [map/surfaces/shibuya_city_finish](../../tests/map/surfaces/shibuya_city_finish.test.ts)

## tests-buildings-chunkenvironment-buildchunkenvgroup

チャンク表示

- 影響先 [domain/placement/footprint_ao](../../tests/domain/placement/footprint_ao.test.ts)
- 影響先 [domain/placement/object_shadows](../../tests/domain/placement/object_shadows.test.ts)
- 影響先 [domain/placement/park_trees](../../tests/domain/placement/park_trees.test.ts)
- 影響先 [domain/placement/street_trees](../../tests/domain/placement/street_trees.test.ts)
- 影響先 [domain/placement/subway_entrances](../../tests/domain/placement/subway_entrances.test.ts)
- 影響先 [domain/road/construction_sites](../../tests/domain/road/construction_sites.test.ts)
- 影響先 [domain/road/deck_fittings](../../tests/domain/road/deck_fittings.test.ts)
- 影響先 [domain/road/expressway_signs](../../tests/domain/road/expressway_signs.test.ts)
- 影響先 [domain/road/japanese_signals](../../tests/domain/road/japanese_signals.test.ts)
- 影響先 [domain/road/scene_markers_and_tree_surfaces](../../tests/domain/road/scene_markers_and_tree_surfaces.test.ts)
- 影響先 [domain/road/street_lights](../../tests/domain/road/street_lights.test.ts)
- 影響先 [domain/terrain/terrain_surface_consumers](../../tests/domain/terrain/terrain_surface_consumers.test.ts)
- 影響先 [editor/editor_preview_scene_lifecycle](../../tests/editor/editor_preview_scene_lifecycle.test.ts)
- 影響先 [map/lighting/slope_visuals](../../tests/map/lighting/slope_visuals.test.ts)
- 影響先 [map/rail_ramp_viaduct_structure](../../tests/map/rail_ramp_viaduct_structure.test.ts)
- 影響先 [map/scene/preview_road_cache](../../tests/map/scene/preview_road_cache.test.ts)
- 影響先 [map/scene/road_layers](../../tests/map/scene/road_layers.test.ts)
- 影響先 [map/scene/rooftop_layer](../../tests/map/scene/rooftop_layer.test.ts)
- 影響先 [map/scene/street_dressing](../../tests/map/scene/street_dressing.test.ts)
- 影響先 [map/scene/v3_scene_builder_assets](../../tests/map/scene/v3_scene_builder_assets.test.ts)
- 影響先 [map/scene/v3_scene_builder_work_limits](../../tests/map/scene/v3_scene_builder_work_limits.test.ts)
- 影響先 [map/scene/world_light](../../tests/map/scene/world_light.test.ts)
- 影響先 [map/scene/world_shadow](../../tests/map/scene/world_shadow.test.ts)

## tests-buildings-blockarchetypebuilder-compilecityblocks

街区の建物の割り当て

- 影響先 [game-app/engine/world/chunk_renderer_roads](../../tests/game-app/engine/world/chunk_renderer_roads.test.ts)
- 影響先 [game-app/engine/world/left_hand_traffic](../../tests/game-app/engine/world/left_hand_traffic.test.ts)
- 影響先 [game-app/engine/world/world_v2](../../tests/game-app/engine/world/world_v2.test.ts)
- 影響先 [map/chunk_renderer_props](../../tests/map/chunk_renderer_props.test.ts)
- 影響先 [map/map_compiler_output](../../tests/map/map_compiler_output.test.ts)
- 影響先 [map/map_linter_boundaries](../../tests/map/map_linter_boundaries.test.ts)
- 影響先 [map/map_v2](../../tests/map/map_v2.test.ts)

## tests-buildings-plateauzoning-applyplateauzoning

PLATEAUの用途・高さの反映

- 影響先 [domain/building_collision_exact](../../tests/domain/building_collision_exact.test.ts)
- 影響先 [domain/map/tutorialSchema](../../tests/domain/map/tutorialSchema.test.ts)
- 影響先 [domain/map/v4_archive_and_tar](../../tests/domain/map/v4_archive_and_tar.test.ts)
- 影響先 [domain/map/v4_chunk_split_and_assembly](../../tests/domain/map/v4_chunk_split_and_assembly.test.ts)
- 影響先 [domain/math/chunk_block_placement](../../tests/domain/math/chunk_block_placement.test.ts)
- 影響先 [domain/math/landmark_sites](../../tests/domain/math/landmark_sites.test.ts)
- 影響先 [domain/math/prng_reference](../../tests/domain/math/prng_reference.test.ts)
- 影響先 [domain/placement/building_variety](../../tests/domain/placement/building_variety.test.ts)
- 影響先 [domain/placement/chunk_road_blocks](../../tests/domain/placement/chunk_road_blocks.test.ts)
- 影響先 [domain/placement/chunk_slopes](../../tests/domain/placement/chunk_slopes.test.ts)
- 影響先 [domain/placement/crows](../../tests/domain/placement/crows.test.ts)
- 影響先 [domain/placement/dual_grid_water](../../tests/domain/placement/dual_grid_water.test.ts)
- 影響先 [domain/placement/forest_canopy](../../tests/domain/placement/forest_canopy.test.ts)
- 影響先 [domain/placement/ground_edges](../../tests/domain/placement/ground_edges.test.ts)
- 影響先 [domain/placement/landmark_designs](../../tests/domain/placement/landmark_designs.test.ts)
- 影響先 [domain/placement/landmark_plan](../../tests/domain/placement/landmark_plan.test.ts)
- 影響先 [domain/placement/landmark_rendering](../../tests/domain/placement/landmark_rendering.test.ts)
- 影響先 [domain/placement/mesh_material_sharing_and_disposal](../../tests/domain/placement/mesh_material_sharing_and_disposal.test.ts)
- 影響先 [domain/placement/park_trees](../../tests/domain/placement/park_trees.test.ts)
- 影響先 [domain/placement/placement_road_query](../../tests/domain/placement/placement_road_query.test.ts)
- 影響先 [domain/placement/retaining_wall_and_outlines](../../tests/domain/placement/retaining_wall_and_outlines.test.ts)
- 影響先 [domain/placement/retaining_walls](../../tests/domain/placement/retaining_walls.test.ts)
- 影響先 [domain/placement/river_and_bridge](../../tests/domain/placement/river_and_bridge.test.ts)
- 影響先 [domain/placement/sidewalk_facilities](../../tests/domain/placement/sidewalk_facilities.test.ts)
- 影響先 [domain/placement/station_rail_directions](../../tests/domain/placement/station_rail_directions.test.ts)
- 影響先 [domain/placement/street_trees](../../tests/domain/placement/street_trees.test.ts)
- 影響先 [domain/placement/structure_block_placement](../../tests/domain/placement/structure_block_placement.test.ts)
- 影響先 [domain/placement/structure_building_footprint](../../tests/domain/placement/structure_building_footprint.test.ts)
- 影響先 [domain/placement/structure_catalog](../../tests/domain/placement/structure_catalog.test.ts)
- 影響先 [domain/placement/structure_ground_tiles](../../tests/domain/placement/structure_ground_tiles.test.ts)
- 影響先 [domain/placement/structure_road_clearance](../../tests/domain/placement/structure_road_clearance.test.ts)
- 影響先 [domain/placement/structure_station_complex](../../tests/domain/placement/structure_station_complex.test.ts)
- 影響先 [domain/placement/subway_entrances](../../tests/domain/placement/subway_entrances.test.ts)
- 影響先 [domain/placement/wall_patterns](../../tests/domain/placement/wall_patterns.test.ts)
- 影響先 [domain/procedural_structures](../../tests/domain/procedural_structures.test.ts)
- 影響先 [domain/rail/rail_elevation_and_angle_lint](../../tests/domain/rail/rail_elevation_and_angle_lint.test.ts)
- 影響先 [domain/rail/rail_graph_geometry](../../tests/domain/rail/rail_graph_geometry.test.ts)
- 影響先 [domain/rail/rail_station](../../tests/domain/rail/rail_station.test.ts)
- 影響先 [domain/rail/road_small_rules](../../tests/domain/rail/road_small_rules.test.ts)
- 影響先 [domain/rail/station_precinct_plan](../../tests/domain/rail/station_precinct_plan.test.ts)
- 影響先 [domain/rail/station_sites](../../tests/domain/rail/station_sites.test.ts)
- 影響先 [domain/rail/station_structure_layout](../../tests/domain/rail/station_structure_layout.test.ts)
- 影響先 [domain/rail/train_stations](../../tests/domain/rail/train_stations.test.ts)
- 影響先 [domain/retaining_wall_blocks](../../tests/domain/retaining_wall_blocks.test.ts)
- 影響先 [domain/road/border_and_river_tiles](../../tests/domain/road/border_and_river_tiles.test.ts)
- 影響先 [domain/road/bus_stop_rules](../../tests/domain/road/bus_stop_rules.test.ts)
- 影響先 [domain/road/bus_stops](../../tests/domain/road/bus_stops.test.ts)
- 影響先 [domain/road/construction_sites](../../tests/domain/road/construction_sites.test.ts)
- 影響先 [domain/road/deck_fitting_plan](../../tests/domain/road/deck_fitting_plan.test.ts)
- 影響先 [domain/road/deck_fittings](../../tests/domain/road/deck_fittings.test.ts)
- 影響先 [domain/road/deck_profile](../../tests/domain/road/deck_profile.test.ts)
- 影響先 [domain/road/edge_cut_and_merge](../../tests/domain/road/edge_cut_and_merge.test.ts)
- 影響先 [domain/road/expressway_fork_markings](../../tests/domain/road/expressway_fork_markings.test.ts)
- 影響先 [domain/road/expressway_lanes](../../tests/domain/road/expressway_lanes.test.ts)
- 影響先 [domain/road/expressway_marking_shapes](../../tests/domain/road/expressway_marking_shapes.test.ts)
- 影響先 [domain/road/expressway_merge](../../tests/domain/road/expressway_merge.test.ts)
- 影響先 [domain/road/junction_poles_and_decals](../../tests/domain/road/junction_poles_and_decals.test.ts)
- 影響先 [domain/road/junction_ramp_and_viaduct](../../tests/domain/road/junction_ramp_and_viaduct.test.ts)
- 影響先 [domain/road/junction_variants_and_stations](../../tests/domain/road/junction_variants_and_stations.test.ts)
- 影響先 [domain/road/lane_assist](../../tests/domain/road/lane_assist.test.ts)
- 影響先 [domain/road/lane_network](../../tests/domain/road/lane_network.test.ts)
- 影響先 [domain/road/lane_network_crosswalks](../../tests/domain/road/lane_network_crosswalks.test.ts)
- 影響先 [domain/road/lane_network_rules](../../tests/domain/road/lane_network_rules.test.ts)
- 影響先 [domain/road/procedural_traffic_signals](../../tests/domain/road/procedural_traffic_signals.test.ts)
- 影響先 [domain/road/rail_branch_barriers](../../tests/domain/road/rail_branch_barriers.test.ts)
- 影響先 [domain/road/rail_joint_geometry](../../tests/domain/road/rail_joint_geometry.test.ts)
- 影響先 [domain/road/ramp_junction_continuity](../../tests/domain/road/ramp_junction_continuity.test.ts)
- 影響先 [domain/road/right_turn_and_yellow_markings](../../tests/domain/road/right_turn_and_yellow_markings.test.ts)
- 影響先 [domain/road/right_turn_guide_geometry](../../tests/domain/road/right_turn_guide_geometry.test.ts)
- 影響先 [domain/road/river_bridges_and_banks](../../tests/domain/road/river_bridges_and_banks.test.ts)
- 影響先 [domain/road/road_centerline_profile](../../tests/domain/road/road_centerline_profile.test.ts)
- 影響先 [domain/road/road_edge_elevation](../../tests/domain/road/road_edge_elevation.test.ts)
- 影響先 [domain/road/road_geometry_junction](../../tests/domain/road/road_geometry_junction.test.ts)
- 影響先 [domain/road/road_graph_crossings](../../tests/domain/road/road_graph_crossings.test.ts)
- 影響先 [domain/road/road_graph_normalize](../../tests/domain/road/road_graph_normalize.test.ts)
- 影響先 [domain/road/road_lane_and_junction_marks](../../tests/domain/road/road_lane_and_junction_marks.test.ts)
- 影響先 [domain/road/road_layout_rules](../../tests/domain/road/road_layout_rules.test.ts)
- 影響先 [domain/road/road_network_primitives](../../tests/domain/road/road_network_primitives.test.ts)
- 影響先 [domain/road/road_rail_ribbons](../../tests/domain/road/road_rail_ribbons.test.ts)
- 影響先 [domain/road/road_ribbons_and_junction_surfaces](../../tests/domain/road/road_ribbons_and_junction_surfaces.test.ts)
- 影響先 [domain/road/road_slope_clearance](../../tests/domain/road/road_slope_clearance.test.ts)
- 影響先 [domain/road/road_terrain_draping](../../tests/domain/road/road_terrain_draping.test.ts)
- 影響先 [domain/road/roadside_scene](../../tests/domain/road/roadside_scene.test.ts)
- 影響先 [domain/road/roadside_slopes](../../tests/domain/road/roadside_slopes.test.ts)
- 影響先 [domain/road/scene_markers_and_tree_surfaces](../../tests/domain/road/scene_markers_and_tree_surfaces.test.ts)
- 影響先 [domain/road/station_supports](../../tests/domain/road/station_supports.test.ts)
- 影響先 [domain/road/steep_road_grounding](../../tests/domain/road/steep_road_grounding.test.ts)
- 影響先 [domain/road/street_light_layout](../../tests/domain/road/street_light_layout.test.ts)
- 影響先 [domain/road/street_lights](../../tests/domain/road/street_lights.test.ts)
- 影響先 [domain/road/viaduct_height_and_crossing](../../tests/domain/road/viaduct_height_and_crossing.test.ts)
- 影響先 [domain/road/viaduct_pillar_junctions](../../tests/domain/road/viaduct_pillar_junctions.test.ts)
- 影響先 [domain/road/viaduct_shade](../../tests/domain/road/viaduct_shade.test.ts)
- 影響先 [domain/road/walk_surface_collision](../../tests/domain/road/walk_surface_collision.test.ts)
- 影響先 [domain/road_zone_and_run_edge_cases](../../tests/domain/road_zone_and_run_edge_cases.test.ts)
- 影響先 [domain/station_building_collision](../../tests/domain/station_building_collision.test.ts)
- 影響先 [domain/terrain/terrain_mesh_shapes](../../tests/domain/terrain/terrain_mesh_shapes.test.ts)
- 影響先 [domain/terrain/terrain_surface](../../tests/domain/terrain/terrain_surface.test.ts)
- 影響先 [domain/terrain/terrain_surface_consumers](../../tests/domain/terrain/terrain_surface_consumers.test.ts)
- 影響先 [domain/terrain/terrain_surface_heights](../../tests/domain/terrain/terrain_surface_heights.test.ts)
- 影響先 [domain/water/river_cutout](../../tests/domain/water/river_cutout.test.ts)
- 影響先 [domain/water/river_network_rules](../../tests/domain/water/river_network_rules.test.ts)
- 影響先 [domain/xray_player_height_cap](../../tests/domain/xray_player_height_cap.test.ts)
- 影響先 [editor/barrier_zones](../../tests/editor/barrier_zones.test.ts)
- 影響先 [editor/biome_car_ratios](../../tests/editor/biome_car_ratios.test.ts)
- 影響先 [editor/biome_ped_counts](../../tests/editor/biome_ped_counts.test.ts)
- 影響先 [editor/biome_ped_override](../../tests/editor/biome_ped_override.test.ts)
- 影響先 [editor/editor_2d_performance](../../tests/editor/editor_2d_performance.test.ts)
- 影響先 [editor/editor_2d_renderer](../../tests/editor/editor_2d_renderer.test.ts)
- 影響先 [editor/editor_detail_panels](../../tests/editor/editor_detail_panels.test.ts)
- 影響先 [editor/editor_draft_storage](../../tests/editor/editor_draft_storage.test.ts)
- 影響先 [editor/editor_elevation_object_layers](../../tests/editor/editor_elevation_object_layers.test.ts)
- 影響先 [editor/editor_entry](../../tests/editor/editor_entry.test.ts)
- 影響先 [editor/editor_expressway](../../tests/editor/editor_expressway.test.ts)
- 影響先 [editor/editor_graph_connectors](../../tests/editor/editor_graph_connectors.test.ts)
- 影響先 [editor/editor_graph_picking](../../tests/editor/editor_graph_picking.test.ts)
- 影響先 [editor/editor_layer_edits](../../tests/editor/editor_layer_edits.test.ts)
- 影響先 [editor/editor_layers_and_tools](../../tests/editor/editor_layers_and_tools.test.ts)
- 影響先 [editor/editor_map_files](../../tests/editor/editor_map_files.test.ts)
- 影響先 [editor/editor_opfs](../../tests/editor/editor_opfs.test.ts)
- 影響先 [editor/editor_preview_scene_lifecycle](../../tests/editor/editor_preview_scene_lifecycle.test.ts)
- 影響先 [editor/editor_preview_scene_streaming](../../tests/editor/editor_preview_scene_streaming.test.ts)
- 影響先 [editor/editor_small_ops](../../tests/editor/editor_small_ops.test.ts)
- 影響先 [editor/editor_tutorial_panel](../../tests/editor/editor_tutorial_panel.test.ts)
- 影響先 [editor/editor_zone_editing](../../tests/editor/editor_zone_editing.test.ts)
- 影響先 [editor/elevation_brush](../../tests/editor/elevation_brush.test.ts)
- 影響先 [editor/map_editor](../../tests/editor/map_editor.test.ts)
- 影響先 [game-app/app/v3_preview_runner](../../tests/game-app/app/v3_preview_runner.test.ts)
- 影響先 [game-app/engine/audio/train_run_audio](../../tests/game-app/engine/audio/train_run_audio.test.ts)
- 影響先 [game-app/engine/audio/train_tracks_and_chime](../../tests/game-app/engine/audio/train_tracks_and_chime.test.ts)
- 影響先 [game-app/game/npc/pedestrian/car_thief_escape_route](../../tests/game-app/game/npc/pedestrian/car_thief_escape_route.test.ts)
- 影響先 [game-app/game/npc/traffic/expressway_traffic](../../tests/game-app/game/npc/traffic/expressway_traffic.test.ts)
- 影響先 [game-app/game/systems/bot/bot_score_strategy](../../tests/game-app/game/systems/bot/bot_score_strategy.test.ts)
- 影響先 [game-app/game/systems/mission/bus_mission](../../tests/game-app/game/systems/mission/bus_mission.test.ts)
- 影響先 [game-app/game/systems/mission/mission_marker_frame](../../tests/game-app/game/systems/mission/mission_marker_frame.test.ts)
- 影響先 [game-app/game/systems/mission/vehicle_mission](../../tests/game-app/game/systems/mission/vehicle_mission.test.ts)
- 影響先 [game-app/game/systems/mission/vehicle_mission_bus_and_waiting](../../tests/game-app/game/systems/mission/vehicle_mission_bus_and_waiting.test.ts)
- 影響先 [game-app/game/systems/mission/vehicle_mission_bus_flow](../../tests/game-app/game/systems/mission/vehicle_mission_bus_flow.test.ts)
- 影響先 [game-app/game/systems/mission/vehicle_mission_rules](../../tests/game-app/game/systems/mission/vehicle_mission_rules.test.ts)
- 影響先 [game-app/game/systems/tutorial/tutorialSystem](../../tests/game-app/game/systems/tutorial/tutorialSystem.test.ts)
- 影響先 [game-app/game/vehicle_actor_rules](../../tests/game-app/game/vehicle_actor_rules.test.ts)
- 影響先 [game-app/input/new_vehicle_designs](../../tests/game-app/input/new_vehicle_designs.test.ts)
- 影響先 [game-app/net/map_transfer_integration](../../tests/game-app/net/map_transfer_integration.test.ts)
- 影響先 [game-app/ui/minimap](../../tests/game-app/ui/minimap.test.ts)
- 影響先 [game-app/ui/minimap_drawing](../../tests/game-app/ui/minimap_drawing.test.ts)
- 影響先 [integration/domain_architecture](../../tests/integration/domain_architecture.test.ts)
- 影響先 [map/building_collision_tiles](../../tests/map/building_collision_tiles.test.ts)
- 影響先 [map/elevated_network_restore](../../tests/map/elevated_network_restore.test.ts)
- 影響先 [map/lighting/night_glow_collection](../../tests/map/lighting/night_glow_collection.test.ts)
- 影響先 [map/lighting/slope_combinations](../../tests/map/lighting/slope_combinations.test.ts)
- 影響先 [map/road_centerline_and_manual_objects](../../tests/map/road_centerline_and_manual_objects.test.ts)
- 影響先 [map/runtime/game_runtime_v3](../../tests/map/runtime/game_runtime_v3.test.ts)
- 影響先 [map/runtime/runtime_bridge_contract](../../tests/map/runtime/runtime_bridge_contract.test.ts)
- 影響先 [map/runtime/runtime_bridge_spawn_points](../../tests/map/runtime/runtime_bridge_spawn_points.test.ts)
- 影響先 [map/runtime/runtime_bridge_tile_raster](../../tests/map/runtime/runtime_bridge_tile_raster.test.ts)
- 影響先 [map/runtime/runtime_bridge_topology](../../tests/map/runtime/runtime_bridge_topology.test.ts)
- 影響先 [map/runtime/tunnel_edge_roads](../../tests/map/runtime/tunnel_edge_roads.test.ts)
- 影響先 [map/scene/procedural_mesh_builder](../../tests/map/scene/procedural_mesh_builder.test.ts)
- 影響先 [map/scene/procedural_textures_rooftop_layer](../../tests/map/scene/procedural_textures_rooftop_layer.test.ts)
- 影響先 [map/scene/v3_scene_builder_populate](../../tests/map/scene/v3_scene_builder_populate.test.ts)
- 影響先 [map/scene/world_light](../../tests/map/scene/world_light.test.ts)
- 影響先 [map/scene/world_shadow](../../tests/map/scene/world_shadow.test.ts)
- 影響先 [map/storage/chunk_wall_reuse](../../tests/map/storage/chunk_wall_reuse.test.ts)
- 影響先 [map/streaming/opfs_storage_and_streaming](../../tests/map/streaming/opfs_storage_and_streaming.test.ts)
- 影響先 [map/streaming/v4_chunk_stream_order](../../tests/map/streaming/v4_chunk_stream_order.test.ts)
- 影響先 [map/streaming/v4_chunk_stream_parity](../../tests/map/streaming/v4_chunk_stream_parity.test.ts)
- 影響先 [map/streaming/v4_chunk_streamer](../../tests/map/streaming/v4_chunk_streamer.test.ts)
- 影響先 [map/streaming/v4_map_loader_flow](../../tests/map/streaming/v4_map_loader_flow.test.ts)
- 影響先 [map/unified_preview_and_domain](../../tests/map/unified_preview_and_domain.test.ts)
- 影響先 [map/wall_slide](../../tests/map/wall_slide.test.ts)
- 影響先 [road_patterns/road_patterns](../../tests/road_patterns/road_patterns.test.ts)
- 影響先 [scripts/area_expressway](../../tests/scripts/area_expressway.test.ts)
- 影響先 [scripts/cli_tools](../../tests/scripts/cli_tools.test.ts)

## tests-buildings-facade-shapefacadering

壁面の模様と配色

- 入口 [domain/placement/shibuya_facade](../../tests/domain/placement/shibuya_facade.test.ts)
- 入口 [domain/placement/wall_patterns](../../tests/domain/placement/wall_patterns.test.ts)
- 入口 [domain/placement/wall_relief](../../tests/domain/placement/wall_relief.test.ts)
- 入口 [map/surfaces/shibuya_city_finish](../../tests/map/surfaces/shibuya_city_finish.test.ts)

## tests-buildings-projectedshadow-computeprojectedshadowpolygon

建物の影の形

- 入口 [domain/placement/building_variety](../../tests/domain/placement/building_variety.test.ts)
- 影響先 [domain/placement/footprint_ao](../../tests/domain/placement/footprint_ao.test.ts)
- 影響先 [domain/placement/grass_shadow_fit](../../tests/domain/placement/grass_shadow_fit.test.ts)
- 影響先 [domain/placement/mesh_material_sharing_and_disposal](../../tests/domain/placement/mesh_material_sharing_and_disposal.test.ts)
- 影響先 [domain/placement/object_shadows](../../tests/domain/placement/object_shadows.test.ts)
- 影響先 [domain/placement/park_trees](../../tests/domain/placement/park_trees.test.ts)
- 影響先 [domain/placement/shibuya_roof_street](../../tests/domain/placement/shibuya_roof_street.test.ts)
- 影響先 [domain/placement/shibuya_visual_upgrades](../../tests/domain/placement/shibuya_visual_upgrades.test.ts)
- 影響先 [domain/placement/sun_shadow](../../tests/domain/placement/sun_shadow.test.ts)
- 入口 [domain/road/viaduct_shade](../../tests/domain/road/viaduct_shade.test.ts)
- 影響先 [map/lighting/light_shader_injection](../../tests/map/lighting/light_shader_injection.test.ts)
- 影響先 [map/lighting/single_pass_materials](../../tests/map/lighting/single_pass_materials.test.ts)
- 影響先 [map/lighting/slope_combinations](../../tests/map/lighting/slope_combinations.test.ts)
- 影響先 [map/lighting/slope_visuals](../../tests/map/lighting/slope_visuals.test.ts)
- 影響先 [map/scene/rooftop_layer](../../tests/map/scene/rooftop_layer.test.ts)
- 影響先 [map/scene/v3_scene_builder_populate](../../tests/map/scene/v3_scene_builder_populate.test.ts)
- 影響先 [map/scene/world_light](../../tests/map/scene/world_light.test.ts)
- 入口 [map/scene/world_shadow](../../tests/map/scene/world_shadow.test.ts)

## tests-buildings-groundedges-smoothgroundedges

歩道・緑地の縁取り

- 影響先 [domain/placement/building_outline_and_roof_materials](../../tests/domain/placement/building_outline_and_roof_materials.test.ts)
- 入口 [map/buildings/mesh_parts_and_shader_slots](../../tests/map/buildings/mesh_parts_and_shader_slots.test.ts)
- 影響先 [map/scene/procedural_mesh_attributes](../../tests/map/scene/procedural_mesh_attributes.test.ts)
- 影響先 [map/scene/procedural_mesh_builder](../../tests/map/scene/procedural_mesh_builder.test.ts)
- 影響先 [map/scene/procedural_mesh_snapshot](../../tests/map/scene/procedural_mesh_snapshot.test.ts)

## tests-buildings-crows-updatecrowflock

カラス・ハトの群れ

- 入口 [domain/placement/crows](../../tests/domain/placement/crows.test.ts)
- 入口 [domain/placement/pigeon_sidewalk_height](../../tests/domain/placement/pigeon_sidewalk_height.test.ts)
- 入口 [domain/vfx/bird_schedule](../../tests/domain/vfx/bird_schedule.test.ts)
- 影響先 [domain/vfx/crow_flock_renderer_detail](../../tests/domain/vfx/crow_flock_renderer_detail.test.ts)
- 影響先 [domain/vfx/pigeon_flock_renderer](../../tests/domain/vfx/pigeon_flock_renderer.test.ts)
- 入口 [domain/vfx/pigeons](../../tests/domain/vfx/pigeons.test.ts)
- 影響先 [game-app/app/preview_mobs](../../tests/game-app/app/preview_mobs.test.ts)
- 影響先 [game-app/engine/world/preview_mobs_wiring](../../tests/game-app/engine/world/preview_mobs_wiring.test.ts)

## tests-rail-stationstructure-buildstationstructure

ホーム・駅舎

- 影響先 [domain/placement/station_rail_directions](../../tests/domain/placement/station_rail_directions.test.ts)
- 影響先 [domain/placement/structure_station_complex](../../tests/domain/placement/structure_station_complex.test.ts)
- 入口 [domain/rail/rail_station](../../tests/domain/rail/rail_station.test.ts)
- 入口 [domain/rail/station_precinct_plan](../../tests/domain/rail/station_precinct_plan.test.ts)

## tests-rail-raillines-buildraillinetracks

線路と運行経路

- 入口 [domain/rail/rail_elevation_and_angle_lint](../../tests/domain/rail/rail_elevation_and_angle_lint.test.ts)
- 入口 [domain/rail/rail_graph_geometry](../../tests/domain/rail/rail_graph_geometry.test.ts)
- 入口 [domain/rail/rail_station](../../tests/domain/rail/rail_station.test.ts)
- 影響先 [domain/rail/train_rail_controller](../../tests/domain/rail/train_rail_controller.test.ts)
- 入口 [game-app/engine/audio/train_run_audio](../../tests/game-app/engine/audio/train_run_audio.test.ts)
- 影響先 [game-app/game/world_state_wiring](../../tests/game-app/game/world_state_wiring.test.ts)
- 入口 [map/elevated_network_restore](../../tests/map/elevated_network_restore.test.ts)
- 入口 [map/runtime/runtime_bridge_topology](../../tests/map/runtime/runtime_bridge_topology.test.ts)

## tests-rail-trainstations-placetrainstations

停車・再発車

- 入口 [domain/rail/facility_and_spawn_placer](../../tests/domain/rail/facility_and_spawn_placer.test.ts)
- 入口 [domain/rail/rail_graph_geometry](../../tests/domain/rail/rail_graph_geometry.test.ts)
- 入口 [domain/rail/rail_station](../../tests/domain/rail/rail_station.test.ts)
- 影響先 [game-app/engine/audio/train_run_audio](../../tests/game-app/engine/audio/train_run_audio.test.ts)

## tests-rail-railribbons-buildrailedgeribbons

線路の帯と高架の接続

- 影響先 [domain/one_way_lane_markings](../../tests/domain/one_way_lane_markings.test.ts)
- 影響先 [domain/placement/river_and_bridge](../../tests/domain/placement/river_and_bridge.test.ts)
- 影響先 [domain/procedural_structures](../../tests/domain/procedural_structures.test.ts)
- 影響先 [domain/rail/rail_station](../../tests/domain/rail/rail_station.test.ts)
- 影響先 [domain/road/camera_elevation](../../tests/domain/road/camera_elevation.test.ts)
- 影響先 [domain/road/deck_fittings](../../tests/domain/road/deck_fittings.test.ts)
- 影響先 [domain/road/deck_profile](../../tests/domain/road/deck_profile.test.ts)
- 影響先 [domain/road/expressway_merge](../../tests/domain/road/expressway_merge.test.ts)
- 影響先 [domain/road/expressway_signs](../../tests/domain/road/expressway_signs.test.ts)
- 影響先 [domain/road/junction_ramp_and_viaduct](../../tests/domain/road/junction_ramp_and_viaduct.test.ts)
- 影響先 [domain/road/junction_variants_and_stations](../../tests/domain/road/junction_variants_and_stations.test.ts)
- 影響先 [domain/road/lane_network](../../tests/domain/road/lane_network.test.ts)
- 影響先 [domain/road/lane_network_crosswalks](../../tests/domain/road/lane_network_crosswalks.test.ts)
- 影響先 [domain/road/rail_branch_barriers](../../tests/domain/road/rail_branch_barriers.test.ts)
- 影響先 [domain/road/rail_joint_geometry](../../tests/domain/road/rail_joint_geometry.test.ts)
- 影響先 [domain/road/ramp_junction_continuity](../../tests/domain/road/ramp_junction_continuity.test.ts)
- 影響先 [domain/road/right_turn_and_yellow_markings](../../tests/domain/road/right_turn_and_yellow_markings.test.ts)
- 影響先 [domain/road/road_geometry_junction](../../tests/domain/road/road_geometry_junction.test.ts)
- 影響先 [domain/road/road_markings](../../tests/domain/road/road_markings.test.ts)
- 影響先 [domain/road/road_ribbons_and_junction_surfaces](../../tests/domain/road/road_ribbons_and_junction_surfaces.test.ts)
- 影響先 [domain/road/road_slope_clearance](../../tests/domain/road/road_slope_clearance.test.ts)
- 影響先 [domain/road/road_terrain_draping](../../tests/domain/road/road_terrain_draping.test.ts)
- 影響先 [domain/road/roadside_slopes](../../tests/domain/road/roadside_slopes.test.ts)
- 影響先 [domain/road/steep_road_grounding](../../tests/domain/road/steep_road_grounding.test.ts)
- 影響先 [domain/road/viaduct_height_and_crossing](../../tests/domain/road/viaduct_height_and_crossing.test.ts)
- 影響先 [domain/road/viaduct_pillar_junctions](../../tests/domain/road/viaduct_pillar_junctions.test.ts)
- 影響先 [domain/road/viaduct_shade](../../tests/domain/road/viaduct_shade.test.ts)
- 影響先 [domain/road/walk_surface](../../tests/domain/road/walk_surface.test.ts)
- 影響先 [domain/road_zone_and_run_edge_cases](../../tests/domain/road_zone_and_run_edge_cases.test.ts)
- 影響先 [editor/editorTutorialLayer](../../tests/editor/editorTutorialLayer.test.ts)
- 影響先 [editor/editor_2d_performance](../../tests/editor/editor_2d_performance.test.ts)
- 影響先 [integration/domain_architecture](../../tests/integration/domain_architecture.test.ts)
- 影響先 [map/lighting/slope_combinations](../../tests/map/lighting/slope_combinations.test.ts)
- 影響先 [map/rail_ramp_viaduct_structure](../../tests/map/rail_ramp_viaduct_structure.test.ts)
- 影響先 [map/surfaces/shibuya_city_finish](../../tests/map/surfaces/shibuya_city_finish.test.ts)
- 影響先 [map/unified_preview_and_domain](../../tests/map/unified_preview_and_domain.test.ts)
- 影響先 [road_patterns/road_patterns](../../tests/road_patterns/road_patterns.test.ts)

## tests-editor-editorselectioncontroller-dragcreateedge

グラフ編集

- 影響先 [domain/rail/rail_station](../../tests/domain/rail/rail_station.test.ts)
- 影響先 [domain/road/edge_cut_and_merge](../../tests/domain/road/edge_cut_and_merge.test.ts)
- 影響先 [domain/road/road_graph_crossings](../../tests/domain/road/road_graph_crossings.test.ts)
- 影響先 [editor/editor_small_ops](../../tests/editor/editor_small_ops.test.ts)

## tests-editor-zoneediting-zoneeditor

区画・配置物

- 入口 [domain/placement/subway_entrances](../../tests/domain/placement/subway_entrances.test.ts)
- 影響先 [domain/road/viaduct_height_and_crossing](../../tests/domain/road/viaduct_height_and_crossing.test.ts)
- 影響先 [editor/editorTutorialLayer](../../tests/editor/editorTutorialLayer.test.ts)
- 入口 [editor/editor_elevation_object_layers](../../tests/editor/editor_elevation_object_layers.test.ts)
- 影響先 [editor/editor_expressway](../../tests/editor/editor_expressway.test.ts)
- 入口 [editor/editor_layers_and_tools](../../tests/editor/editor_layers_and_tools.test.ts)
- 影響先 [editor/editor_tutorial_panel](../../tests/editor/editor_tutorial_panel.test.ts)

## tests-editor-gridediting-painttilecell

タイル・チャンクの塗りと選択

- 影響先 [domain/placement/subway_entrances](../../tests/domain/placement/subway_entrances.test.ts)
- 影響先 [domain/road/edge_cut_and_merge](../../tests/domain/road/edge_cut_and_merge.test.ts)
- 影響先 [domain/road/junction_ramp_and_viaduct](../../tests/domain/road/junction_ramp_and_viaduct.test.ts)
- 影響先 [domain/road/junction_variants_and_stations](../../tests/domain/road/junction_variants_and_stations.test.ts)
- 影響先 [domain/road/road_graph_normalize](../../tests/domain/road/road_graph_normalize.test.ts)
- 影響先 [domain/road/viaduct_height_and_crossing](../../tests/domain/road/viaduct_height_and_crossing.test.ts)
- 影響先 [editor/barrier_zones](../../tests/editor/barrier_zones.test.ts)
- 影響先 [editor/biome_car_ratios](../../tests/editor/biome_car_ratios.test.ts)
- 影響先 [editor/biome_ped_counts](../../tests/editor/biome_ped_counts.test.ts)
- 影響先 [editor/biome_ped_override](../../tests/editor/biome_ped_override.test.ts)
- 影響先 [editor/editorTutorialLayer](../../tests/editor/editorTutorialLayer.test.ts)
- 影響先 [editor/editor_2d_input](../../tests/editor/editor_2d_input.test.ts)
- 影響先 [editor/editor_2d_renderer](../../tests/editor/editor_2d_renderer.test.ts)
- 影響先 [editor/editor_detail_panels](../../tests/editor/editor_detail_panels.test.ts)
- 影響先 [editor/editor_elevation_object_layers](../../tests/editor/editor_elevation_object_layers.test.ts)
- 影響先 [editor/editor_entry](../../tests/editor/editor_entry.test.ts)
- 影響先 [editor/editor_expressway](../../tests/editor/editor_expressway.test.ts)
- 影響先 [editor/editor_layer_controller_settings](../../tests/editor/editor_layer_controller_settings.test.ts)
- 影響先 [editor/editor_layer_edits](../../tests/editor/editor_layer_edits.test.ts)
- 影響先 [editor/editor_object_layer_background](../../tests/editor/editor_object_layer_background.test.ts)
- 影響先 [editor/editor_tutorial_panel](../../tests/editor/editor_tutorial_panel.test.ts)
- 影響先 [editor/editor_zone_editing](../../tests/editor/editor_zone_editing.test.ts)

## tests-editor-editormapfiles-bindeditormapfiles

保存・読み込み

- 影響先 [domain/road_zone_and_run_edge_cases](../../tests/domain/road_zone_and_run_edge_cases.test.ts)
- 入口 [editor/editor_entry](../../tests/editor/editor_entry.test.ts)
- 入口 [editor/editor_small_ops](../../tests/editor/editor_small_ops.test.ts)
- 影響先 [editor/editor_zone_editing](../../tests/editor/editor_zone_editing.test.ts)
- 影響先 [editor/map_editor](../../tests/editor/map_editor.test.ts)

## tests-editor-editorpreviewscene-update

3Dと実ゲームの比較

- 影響先 [domain/grass_shell_budget](../../tests/domain/grass_shell_budget.test.ts)
- 影響先 [domain/placement/footprint_ao](../../tests/domain/placement/footprint_ao.test.ts)
- 影響先 [domain/placement/object_shadows](../../tests/domain/placement/object_shadows.test.ts)
- 影響先 [domain/placement/park_trees](../../tests/domain/placement/park_trees.test.ts)
- 影響先 [domain/placement/street_trees](../../tests/domain/placement/street_trees.test.ts)
- 影響先 [domain/placement/subway_entrances](../../tests/domain/placement/subway_entrances.test.ts)
- 影響先 [domain/road/construction_sites](../../tests/domain/road/construction_sites.test.ts)
- 影響先 [domain/road/deck_fittings](../../tests/domain/road/deck_fittings.test.ts)
- 影響先 [domain/road/expressway_signs](../../tests/domain/road/expressway_signs.test.ts)
- 影響先 [domain/road/japanese_signals](../../tests/domain/road/japanese_signals.test.ts)
- 入口 [domain/road/roadside_scene](../../tests/domain/road/roadside_scene.test.ts)
- 影響先 [domain/road/scene_markers_and_tree_surfaces](../../tests/domain/road/scene_markers_and_tree_surfaces.test.ts)
- 影響先 [domain/road/street_lights](../../tests/domain/road/street_lights.test.ts)
- 影響先 [domain/terrain/terrain_surface_consumers](../../tests/domain/terrain/terrain_surface_consumers.test.ts)
- 影響先 [editor/editor_draft_storage](../../tests/editor/editor_draft_storage.test.ts)
- 入口 [editor/editor_preview_scene](../../tests/editor/editor_preview_scene.test.ts)
- 入口 [editor/editor_preview_scene_lifecycle](../../tests/editor/editor_preview_scene_lifecycle.test.ts)
- 影響先 [editor/editor_small_ops](../../tests/editor/editor_small_ops.test.ts)
- 影響先 [editor/map_editor](../../tests/editor/map_editor.test.ts)
- 影響先 [game-app/app/chunk_stream_radii](../../tests/game-app/app/chunk_stream_radii.test.ts)
- 影響先 [map/lighting/slope_visuals](../../tests/map/lighting/slope_visuals.test.ts)
- 影響先 [map/rail_ramp_viaduct_structure](../../tests/map/rail_ramp_viaduct_structure.test.ts)
- 影響先 [map/runtime/game_runtime_v3](../../tests/map/runtime/game_runtime_v3.test.ts)
- 影響先 [map/scene/preview_road_cache](../../tests/map/scene/preview_road_cache.test.ts)
- 影響先 [map/scene/road_layers](../../tests/map/scene/road_layers.test.ts)
- 影響先 [map/scene/rooftop_layer](../../tests/map/scene/rooftop_layer.test.ts)
- 影響先 [map/scene/street_dressing](../../tests/map/scene/street_dressing.test.ts)
- 影響先 [map/scene/v3_scene_builder_assets](../../tests/map/scene/v3_scene_builder_assets.test.ts)
- 影響先 [map/scene/v3_scene_builder_helpers](../../tests/map/scene/v3_scene_builder_helpers.test.ts)
- 影響先 [map/scene/v3_scene_builder_populate](../../tests/map/scene/v3_scene_builder_populate.test.ts)
- 影響先 [map/scene/v3_scene_builder_work_limits](../../tests/map/scene/v3_scene_builder_work_limits.test.ts)
- 影響先 [map/scene/world_light](../../tests/map/scene/world_light.test.ts)
- 影響先 [map/scene/world_shadow](../../tests/map/scene/world_shadow.test.ts)
- 影響先 [map/streaming/v4_chunk_stream_order](../../tests/map/streaming/v4_chunk_stream_order.test.ts)
- 影響先 [map/streaming/v4_chunk_stream_parity](../../tests/map/streaming/v4_chunk_stream_parity.test.ts)

## tests-editor-previewcamerarig

3Dプレビューのカメラ

- 影響先 [domain/road/camera_elevation](../../tests/domain/road/camera_elevation.test.ts)
- 影響先 [game-app/app/gameapp_match_start_flow](../../tests/game-app/app/gameapp_match_start_flow.test.ts)
- 入口 [game-app/app/preview_mobs](../../tests/game-app/app/preview_mobs.test.ts)
- 影響先 [game-app/app/screens/replay_ui_and_free_camera](../../tests/game-app/app/screens/replay_ui_and_free_camera.test.ts)
- 入口 [integration/shared_module_boundaries](../../tests/integration/shared_module_boundaries.test.ts)
- 入口 [map/preview/preview_camera_pose](../../tests/map/preview/preview_camera_pose.test.ts)
- 影響先 [shared/base_camera_controller](../../tests/shared/base_camera_controller.test.ts)
- 入口 [shared/game_entry](../../tests/shared/game_entry.test.ts)
- 入口 [shared/preview_camera_rig_values](../../tests/shared/preview_camera_rig_values.test.ts)
