import type { MapEdge, MapNode, MapObjectPlacement, MapProject } from '../../../src/domain/schema/mapSchema';
import { WorldState } from '../../../src/game-app/game/WorldState';
import { buildParkTileRoles, createTestMapProject } from './testMapProject';
import { testMatchConfig } from './testMatchConfig';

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

/** 格子道路の原点（最も北西の交差点の座標） */
export const GRID_ORIGIN = 100;
/** 格子道路の交差点間隔 [m] */
export const GRID_SPACING = 120;

/**
 * 4×4 交差点の格子道路（原点 GRID_ORIGIN、間隔 GRID_SPACING、R2_4L・交差点 n{i}_{j} は (原点 + i×間隔, 原点 + j×間隔)）
 * @returns ノード・エッジ・配置物
 */
export function gridRoads(): { nodes: MapNode[]; edges: MapEdge[]; objects: MapObjectPlacement[] } {
  const nodes: MapNode[] = [];
  const edges: MapEdge[] = [];
  for (let i = 0; i < 4; i++) {
    for (let j = 0; j < 4; j++) {
      nodes.push(gnode(`n${i}_${j}`, GRID_ORIGIN + i * GRID_SPACING, GRID_ORIGIN + j * GRID_SPACING));
      if (i < 3) edges.push(gedge(`h${i}_${j}`, `n${i}_${j}`, `n${i + 1}_${j}`));
      if (j < 3) edges.push(gedge(`v${i}_${j}`, `n${i}_${j}`, `n${i}_${j + 1}`));
    }
  }
  return { nodes, edges, objects: [] };
}

/**
 * 軽量なテストプロジェクトを土台に、道路グラフ・地形だけを差し替えたワールド（平坦・建物なし・交通と歩行者の自動生成なし）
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
  const project = createTestMapProject({
    chunksX: 4,
    chunksY: 4,
    nodes: graph.nodes,
    edges: graph.edges,
    objects: graph.objects ?? [],
    tileRoles: buildParkTileRoles(4, 4),
    /**
     * 平坦・スロープなし地形セル
     * @returns 平坦セル
     */
    configureCell: () => ({ z: 0, slopeEast: false, slopeSouth: false }),
  });
  const world = new WorldState(
    testMatchConfig({ targetValue: 0, timeLimitSec: 0, copsEnabled }),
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
