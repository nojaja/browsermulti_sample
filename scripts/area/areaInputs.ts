/**
 * 地域の取り込みに使うデータを、設定に書かれたファイルから読む
 */
import fs from 'node:fs';
import path from 'node:path';
import { projectGeoPoint } from '../../src/domain/geo/geoProjection';
import { boundsOverlap, pointsBounds } from '../../src/domain/math/bounds';
import type { PlateauBuilding } from '../../src/domain/plateau/plateauZoning';
import type { MapProject } from '../../src/domain/schema/mapSchema';
import type { OverpassOsmInput } from '../cli_pipeline';
import { mergeOsm, readAll } from './areaFiles';
import { type LandUseLot, readBuildings, readLandUse, readTerrainPoints } from './citygml';
import { LAND_USE_PUBLIC, LAND_USE_WOOD } from './greenery';
import { type AreaConfig, type AreaImportInput, createAreaFrame } from './importArea';
import type { Vec } from './roadGeneralize';

/** ファイルを文字列の断片として順に読む */
function readTextChunks(file: string): AsyncIterable<string> {
  return fs.createReadStream(file, { encoding: 'utf8', highWaterMark: 1 << 22 });
}

/** JSON ファイルを読む */
function readJson<T>(file: string): T {
  return JSON.parse(fs.readFileSync(file, 'utf8')) as T;
}

/** 緯度経度の輪をワールド座標へ投影し、マップに掛かるかも返す */
function createProjector(config: AreaConfig): (ring: readonly Vec[]) => { points: Vec[]; isInWorld: boolean } {
  const frame = createAreaFrame(config);
  return (ring) => {
    const points = ring.map(([lat, lon]) => projectGeoPoint(frame.geo, frame.rect, lat, lon));
    return { points, isInWorld: boundsOverlap(pointsBounds(points), frame.world) };
  };
}

/** 対象範囲の建物を全ファイルから読む */
async function loadBuildings(config: AreaConfig, root: string): Promise<PlateauBuilding[]> {
  const project = createProjector(config);
  const found = new Map<string, PlateauBuilding>();
  await Promise.all(
    config.inputs.buildings.map(async (file) => {
      for await (const b of readBuildings(readTextChunks(path.join(root, file)))) {
        const { points, isInWorld } = project(b.ring);
        if (isInWorld) found.set(b.id, { footprint: points, height: b.height, storeys: b.storeys, usage: b.usage });
      }
    }),
  );
  return [...found.values()];
}

/** 対象範囲の土地利用のうち、森と敷地の判定に使う分類だけを読む */
async function loadLandUse(config: AreaConfig, root: string): Promise<LandUseLot[]> {
  const project = createProjector(config);
  const files = config.greenery ? (config.inputs.landUse ?? []) : [];
  const lots: LandUseLot[] = [];
  for await (const { landUse, rings } of readAll(files, (file) => readLandUse(readTextChunks(path.join(root, file))))) {
    if (landUse !== LAND_USE_PUBLIC && landUse !== LAND_USE_WOOD) continue;
    const projected = rings.map(project);
    if (projected[0]?.isInWorld) lots.push({ landUse, rings: projected.map((r) => r.points) });
  }
  return lots;
}

/** 設定に書かれたファイルをすべて読む */
export async function loadAreaInput(config: AreaConfig, root: string): Promise<AreaImportInput> {
  const { osm, terrain } = config.inputs;
  const source = readJson<MapProject>(path.join(root, 'assets', 'map', 'v3', `${config.biomesFrom}.json`));
  const [buildings, landUse] = await Promise.all([loadBuildings(config, root), loadLandUse(config, root)]);
  return {
    config,
    osm: mergeOsm([osm].flat().map((file) => readJson<OverpassOsmInput>(path.join(root, file)))),
    buildings,
    landUse,
    terrainPoints: readAll(terrain, (file) => readTerrainPoints(readTextChunks(path.join(root, file)))),
    biomes: source.spec.biomes,
  };
}
