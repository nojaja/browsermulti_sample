import fs from 'node:fs';
import path from 'node:path';
import type { MapProject } from '../../../src/domain/schema/mapSchema';
import type { MapId } from '../../../src/map/MapSpecs';

/**
 * テスト専用マップの置き場所。
 * 本番マップ（assets/map/v3）は編集されるため、テストはここに固定したマップを使う。
 * 機能テストは機能ごとのマップ、性能測定（tests/stretch）は性能測定用のマップを使い、どちらも本番マップの編集に追従させない。
 */
export const TEST_MAP_DIR = 'assets/map/v3_test';

/** 鉄道（環状線・駅の4段階ゾーン・トンネル遮断）の機能テスト用マップ */
export const RAIL_TEST_MAP = 'rail_test' as MapId;
/** 段差・立体インフラ・道路種別・橋脚・抜け道の機能テスト用マップ */
export const TERRAIN_TEST_MAP = 'terrain_test' as MapId;
/** 複数バイオームの機能テスト用マップ */
export const BIOME_TEST_MAP = 'biome_test' as MapId;
/** 片側1〜3車線の道路と交差点（車線走行）の機能テスト用マップ */
export const LANES_TEST_MAP = 'lanes_test' as MapId;
/** 取付道路（ramp）と地上交差点・10〜30m 高架の接続の機能テスト用マップ */
export const RAMP_TEST_MAP = 'ramp_test' as MapId;
/** 標高が変わる車道と、読み込み範囲の境界をまたぐ坂の機能テスト用マップ */
export const SLOPE_STREAM_TEST_MAP = 'slope_stream_test' as MapId;
/** 性能測定（定点観測）用の市街地マップ */
export const PERF_TEST_MAP = 'perf_test' as MapId;
/** 性能測定（定点観測）用の 5×5 チャンクのマップ（チャンクのカリング） */
export const PERF_CULLING_TEST_MAP = 'perf_culling_test' as MapId;

/** テスト専用マップがあるマップ ID と、そのファイル名 */
export const TEST_MAP_FILES: Readonly<Record<string, string>> = {
  shibuya: 'shibuya_test.json',
  [RAIL_TEST_MAP]: 'rail_test.json',
  [TERRAIN_TEST_MAP]: 'terrain_test.json',
  [BIOME_TEST_MAP]: 'biome_test.json',
  [LANES_TEST_MAP]: 'lanes_test.json',
  [RAMP_TEST_MAP]: 'ramp_test.json',
  [SLOPE_STREAM_TEST_MAP]: 'slope_stream_test.json',
  [PERF_TEST_MAP]: 'perf_test.json',
  [PERF_CULLING_TEST_MAP]: 'perf_culling_test.json',
};

/**
 * テスト専用マップのパスを返す
 * @param mapId マップ ID
 * @returns テスト専用マップのパス
 */
export function testMapPath(mapId: string): string {
  const file = TEST_MAP_FILES[mapId];
  if (!file)
    throw new Error(`テスト専用マップがありません: ${mapId}（${TEST_MAP_DIR} に置いて TEST_MAP_FILES に登録する）`);
  return path.resolve(process.cwd(), TEST_MAP_DIR, file);
}

/**
 * テスト専用マップを読み込む
 * @param mapId マップ ID
 * @returns v3 マップ
 */
export function readTestMapProject(mapId: string): MapProject {
  return JSON.parse(fs.readFileSync(testMapPath(mapId), 'utf8')) as MapProject;
}
