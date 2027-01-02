import type { MapProject } from '../../src/domain/schema/mapSchema';
import { readTestMapProject, TEST_MAP_FILES } from '../helpers/map/testMaps';

/**
 * テスト専用マップ（assets/map/v3_test）のオンデマンド読込ローダー。
 * 全テストファイル起動時に全マップ JSON（約 1.27MB）や V3RuntimeBridge を一括ロードしないことで起動を高速化する。
 * @param mapId マップ ID
 * @returns テスト用マッププロジェクト（対象外なら undefined）
 */
function loadTestMapOnDemand(mapId: string): MapProject | undefined {
  if (!Object.hasOwn(TEST_MAP_FILES, mapId)) return undefined;
  return readTestMapProject(mapId);
}

(globalThis as { __v3TestMapLoader?: (mapId: string) => MapProject | undefined }).__v3TestMapLoader =
  loadTestMapOnDemand;

/**
 * テスト環境（happy-dom / jsdom）で相対パスへの fetch が localhost:3000 へ実接続して
 * ECONNREFUSED を起こすのを防ぐオフラインスタブ
 * @returns 404 応答の Promise
 */
function offlineTestFetch(): Promise<Response> {
  return Promise.resolve({
    ok: false,
    status: 404,
    statusText: 'Not Found (test offline)',
    /**
     * 空の JSON オブジェクトを返す
     * @returns 空オブジェクト
     */
    json: async () => ({}),
    /**
     * 空のテキストを返す
     * @returns 空文字列
     */
    text: async () => '',
  } as Response);
}

if (typeof window !== 'undefined') {
  globalThis.fetch = offlineTestFetch;
  window.fetch = offlineTestFetch;
}
