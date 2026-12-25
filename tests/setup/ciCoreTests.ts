/**
 * CI（`npm run qa:ci`）で実行する重要テストの一覧
 *
 * 全テストはローカルの `npm run qa` で実行する。CI では、クリーンな環境でだけ壊れやすいもの（生成アセット・
 * マップ配信・台帳）と、壊れると遊べなくなるもの（ワールド・通信・試合開始・描画の組み立て）に絞る。
 */
export const CI_CORE_TESTS: readonly string[] = [
  // 生成アセット・ゲームデータ・ライセンス台帳
  'tests/asset_fingerprint.test.ts',
  'tests/asset_pipeline.test.ts',
  'tests/building_atlas.test.ts',
  'tests/game_data.test.ts',
  'tests/new_vehicles.test.ts',
  'tests/radio_stations.test.ts',
  'tests/sprite_palette.test.ts',
  'tests/sprite_source.test.ts',
  // マップの変換・配信・読み込み
  'tests/map_catalog.test.ts',
  'tests/map_compiler_output.test.ts',
  'tests/map_linter.test.ts',
  'tests/v3/runtime_bridge_contract.test.ts',
  'tests/v3/v2_migration_and_external_assets.test.ts',
  'tests/v4/tar_format.test.ts',
  'tests/v4/v4_archive_and_tar.test.ts',
  'tests/v4/v4_map_loader_flow.test.ts',
  // ゲームの進行・決定論
  'tests/game_random.test.ts',
  'tests/game_rules.test.ts',
  'tests/v3/game_runtime_v3.test.ts',
  'tests/vehicle_physics.test.ts',
  'tests/world_determinism.test.ts',
  'tests/world_state.test.ts',
  // 通信・同期
  'tests/binary_protocol.test.ts',
  'tests/lobby_state.test.ts',
  'tests/network.test.ts',
  'tests/peer_sync.test.ts',
  'tests/seed_sync.test.ts',
  'tests/v4/map_transfer_protocol.test.ts',
  // 画面・描画の組み立て
  'tests/gameapp_match_start.test.ts',
  'tests/gameapp_ui_wiring.test.ts',
  'tests/sprite_stack_renderer.test.ts',
  'tests/v3_scene_builder_assets.test.ts',
  // エディタ
  'tests/editor_map_files.test.ts',
  'tests/v3/map_editor.test.ts',
  // 依存境界
  'tests/engine_module_boundaries.test.ts',
  'tests/v3/domain_architecture.test.ts',
];
