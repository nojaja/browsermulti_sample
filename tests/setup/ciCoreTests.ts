/**
 * CI（`npm run qa:ci`）で実行する重要テストの一覧
 *
 * 全テストはローカルの `npm run qa` で実行する。CI では、クリーンな環境でだけ壊れやすいもの（生成アセット・
 * マップ配信・台帳）と、壊れると遊べなくなるもの（ワールド・通信・試合開始・描画の組み立て）に絞る。
 */
export const CI_CORE_TESTS: readonly string[] = [
  // 生成アセット・ゲームデータ・ライセンス台帳
  'tests/scripts/asset_fingerprint.test.ts',
  'tests/scripts/asset_pipeline.test.ts',
  'tests/scripts/building_atlas.test.ts',
  'tests/scripts/game_data.test.ts',
  'tests/game-app/net/new_vehicles.test.ts',
  'tests/game-app/engine/audio/radio_stations.test.ts',
  'tests/game-app/engine/sprite/sprite_palette.test.ts',
  'tests/scripts/sprite_source.test.ts',
  // マップの変換・配信・読み込み
  'tests/map/map_catalog.test.ts',
  'tests/map/map_compiler_output.test.ts',
  'tests/map/map_linter.test.ts',
  'tests/map/runtime/runtime_bridge_contract.test.ts',
  'tests/map/external_assets_and_v3_runtime.test.ts',
  'tests/domain/map/tar_format.test.ts',
  'tests/domain/map/v4_archive_and_tar.test.ts',
  'tests/map/streaming/v4_map_loader_flow.test.ts',
  // ゲームの進行・決定論
  'tests/game-app/game/game_random.test.ts',
  'tests/game-app/game/rules/game_rules.test.ts',
  'tests/map/runtime/game_runtime_v3.test.ts',
  'tests/game-app/game/systems/vehicle/vehicle_physics.test.ts',
  'tests/game-app/game/rules/world_determinism.test.ts',
  'tests/game-app/game/world_state.test.ts',
  // 通信・同期
  'tests/game-app/input/binary_protocol.test.ts',
  'tests/game-app/net/lobby_state.test.ts',
  'tests/game-app/net/network.test.ts',
  'tests/game-app/net/peer_sync.test.ts',
  'tests/game-app/app/seed_sync.test.ts',
  'tests/game-app/net/map_transfer_protocol.test.ts',
  // 画面・描画の組み立て
  'tests/game-app/app/gameapp_match_start.test.ts',
  'tests/game-app/app/gameapp_ui_wiring.test.ts',
  'tests/game-app/engine/sprite/sprite_stack_renderer.test.ts',
  'tests/map/scene/v3_scene_builder_assets.test.ts',
  // エディタ
  'tests/editor/editor_map_files.test.ts',
  'tests/editor/map_editor.test.ts',
  // 依存境界
  'tests/integration/engine_module_boundaries.test.ts',
  'tests/integration/domain_architecture.test.ts',
];
