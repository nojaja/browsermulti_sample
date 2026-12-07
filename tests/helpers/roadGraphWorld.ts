import type { MapEdge, MapNode, MapObjectPlacement, MapProject } from '../../domain/schema/mapSchema';
import { WorldState } from '../../src/game/WorldState';
import { generateCityMap } from '../../src/map/MapData';
import { getCachedV3MapProject } from '../../src/map/V3RuntimeBridge';

/**
 * テスト用ノード
 * @param id - ID
 * @param x - X
 * @param y - Y
 * @param extra - 追加項目
 * @returns ノード
 */
export const gnode = (id: string, x: number, y: number, extra: Partial<MapNode> = {}): MapNode => ({
  id,
  x,
  y,
  z: 0,
  ...extra,
});

/**
 * テスト用エッジ（地上・直線・R2_4L）
 * @param id - ID
 * @param from - 始点ノード
 * @param to - 終点ノード
 * @param extra - 追加項目
 * @returns エッジ
 */
export const gedge = (id: string, from: string, to: string, extra: Partial<MapEdge> = {}): MapEdge => ({
  id,
  kind: 'road',
  from,
  to,
  geometryType: 'line',
  controlPoints: [],
  elevationMode: 'ground',
  roadProfile: 'R2_4L',
  medianStyle: 'none',
  sidewalkLeft: 'S1_STANDARD',
  sidewalkRight: 'S1_STANDARD',
  ...extra,
});

/** 十字路の中心 */
export const CROSS_CENTER = 200;

/**
 * 十字路 J (200, 200)（東西南北へ 150m・R2_4L・行き止まり）
 * @param signal - 交差点に信号を置くか
 * @returns ノード・エッジ・配置物
 */
export function crossRoads(signal: boolean): { nodes: MapNode[]; edges: MapEdge[]; objects: MapObjectPlacement[] } {
  const c = CROSS_CENTER;
  return {
    nodes: [
      gnode('J', c, c, { hasTrafficLight: signal }),
      gnode('E', c + 150, c),
      gnode('W', c - 150, c),
      gnode('S', c, c + 150),
      gnode('N', c, c - 150),
    ],
    edges: [gedge('eE', 'J', 'E'), gedge('eW', 'J', 'W'), gedge('eS', 'J', 'S'), gedge('eN', 'J', 'N')],
    objects: [],
  };
}

/**
 * 渋谷マップを土台に、道路グラフ・地形だけを差し替えたワールド（平坦・建物なし・交通と歩行者の自動生成なし）
 * @param graph - ノード・エッジ・配置物
 * @param graph.nodes - ノード
 * @param graph.edges - エッジ
 * @param graph.objects - 配置物
 * @param copsEnabled - 警察を有効にするか
 * @returns ワールドとプロジェクト
 */
export function makeRoadGraphWorld(
  graph: {
    nodes: MapNode[];
    edges: MapEdge[];
    objects?: MapObjectPlacement[];
  },
  copsEnabled = false,
): { world: WorldState; project: MapProject } {
  generateCityMap('shibuya');
  const base = getCachedV3MapProject('shibuya');
  if (!base) throw new Error('shibuya の v3 マップが未登録');
  const project: MapProject = {
    ...base,
    spec: { ...base.spec, hasBorderPadding: false },
    nodes: graph.nodes,
    edges: graph.edges,
    objects: graph.objects ?? [],
    zoningAreas: [],
    tileRoles: {},
    terrainCells: base.terrainCells.map(() => ({ z: 0, slopeEast: false, slopeSouth: false })),
  };
  const world = new WorldState(
    { mode: 'points', mapId: 'shibuya', targetValue: 0, timeLimitSec: 0, copsEnabled, maxWantedLevel: 4 },
    { project },
  );
  for (const z of world.map.mapZones) {
    z.car_density = 0;
    z.ped_density = 0;
  }
  world.vehicles.clear();
  world.npcManager.pedestrians.length = 0;
  // 工事現場（visual_update_daytime_tokyo_spec §9.2）は使うテストで明示的に置く
  world.laneClosures.clear();
  return { world, project };
}

/**
 * ワールドを進める
 * @param world - ワールド
 * @param seconds - 秒数
 * @param each - 1 フレームごとの処理
 */
export function runWorld(world: WorldState, seconds: number, each?: (t: number) => void): void {
  const dt = 1 / 30;
  for (let t = 0; t < seconds; t += dt) {
    world.step(dt);
    each?.(t);
  }
}
