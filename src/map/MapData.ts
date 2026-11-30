import type { MapProject } from '../../domain/schema/mapSchema';
import type { MapId } from './MapSpecs';
import type { BlockOverrides, CityMapData, ManualPatches } from './MapTypes';
import {
  compileV3ProjectToCityMap,
  getCachedV3MapProject,
  loadV3MapProject,
  registerV3MapProject,
} from './V3RuntimeBridge';

export { compileCityMap } from './MapCompiler';
export * from './MapSpecs';
export { generateDefaultTopology } from './MapTopology';
export * from './MapTypes';
export { loadV3MapProject, registerV3MapProject };

function tryLoadV3ProjectFromNodeFs(mapId: MapId): MapProject | undefined {
  const proc = (globalThis as { process?: { getBuiltinModule?: (id: string) => unknown } }).process;
  const fsMod = proc?.getBuiltinModule?.('node:fs') as
    | { existsSync: (p: string) => boolean; readFileSync: (p: string, enc: string) => string }
    | undefined;
  const pathMod = proc?.getBuiltinModule?.('node:path') as { resolve: (...parts: string[]) => string } | undefined;
  if (!fsMod || !pathMod) return undefined;
  const v3Path = pathMod.resolve('.', 'public', 'maps', 'v3', `${mapId}.json`);
  if (!fsMod.existsSync(v3Path)) return undefined;
  return JSON.parse(fsMod.readFileSync(v3Path, 'utf8')) as MapProject;
}

/**
 * 変換済み v3 マップ JSON (public/maps/v3/<mapId>.json) を用いて都市マップを構築する。
 * ソースコード内への静的マップ JSON バンドルは完全に廃止済み。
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
