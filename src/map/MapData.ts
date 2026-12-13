import type { MapProject } from '../domain/schema/mapSchema';
import type { MapId } from './MapSpecs';
import type { BlockOverrides, CityMapData, ManualPatches } from './MapTypes';
import {
  compileV3ProjectToCityMap,
  getCachedV3MapProject,
  getV4MapOpfsScope,
  invalidateV3MapProjectCache,
  loadV3MapProject,
  loadV4MapProject,
  MapNotFoundError,
  registerV3MapProject,
} from './V3RuntimeBridge';

export { compileCityMap } from './MapCompiler';
export * from './MapSpecs';
export { generateDefaultTopology } from './MapTopology';
export * from './MapTypes';
export {
  getV4MapOpfsScope,
  invalidateV3MapProjectCache,
  loadV3MapProject,
  loadV4MapProject,
  MapNotFoundError,
  registerV3MapProject,
};

/**
 * 処理名: Node 環境での v3 マップ同期読み込み
 *
 * 処理概要:
 * Node.js の fs / path が使える環境でのみ public/maps/v3/<mapId>.json を同期的に読み込む
 *
 * 実装理由:
 * テストや CLI では fetch による非同期ロードを待たずにマップを構築したいため。ブラウザでは undefined を返す
 * @param mapId 読み込むマップ ID
 * @returns 読み込んだ v3 マップ（読み込めない環境・ファイル無しの場合は undefined）
 */
function tryLoadV3ProjectFromNodeFs(mapId: MapId): MapProject | undefined {
  const proc = (globalThis as { process?: { getBuiltinModule?: (id: string) => unknown } }).process;
  const fsMod = proc?.getBuiltinModule?.('node:fs') as
    | { existsSync: (p: string) => boolean; readFileSync: (p: string, enc: string) => string }
    | undefined;
  const pathMod = proc?.getBuiltinModule?.('node:path') as { resolve: (...parts: string[]) => string } | undefined;
  if (!fsMod || !pathMod) return undefined;
  const candidates = [
    pathMod.resolve('.', 'public', 'maps', 'v3', `${mapId}.json`),
    pathMod.resolve('.', 'assets', 'map', 'v3', `${mapId}.json`),
  ];
  const v3Path = candidates.find((p) => fsMod.existsSync(p));
  if (!v3Path) return undefined;
  return JSON.parse(fsMod.readFileSync(v3Path, 'utf8')) as MapProject;
}

/**
 * 変換済み v3 マップ JSON (public/maps/v3/<mapId>.json) を用いて都市マップを構築する。
 * ソースコード内への静的マップ JSON バンドルは完全に廃止済み。
 * @param mapId 構築するマップ ID
 * @param _blockOverrides 旧 v2 の街区上書き（v3 では未使用）
 * @param _manualPatches 旧 v2 の手動パッチ（v3 では未使用）
 * @returns 本体ランタイム用の都市マップ
 */
export function generateCityMap(
  mapId: MapId,
  _blockOverrides?: BlockOverrides,
  _manualPatches?: ManualPatches,
): CityMapData {
  let project = getCachedV3MapProject(mapId);
  if (!project) {
    project = tryLoadV3ProjectFromNodeFs(mapId);
    if (project) {
      registerV3MapProject(mapId, project);
    }
  }
  if (!project) {
    throw new Error(`v3 map "${mapId}" is not loaded. Call loadV3MapProject("${mapId}") before starting the match.`);
  }
  return compileV3ProjectToCityMap(project, mapId);
}
