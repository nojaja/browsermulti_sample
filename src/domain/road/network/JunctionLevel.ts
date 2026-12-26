/**
 * 地上の交差点の舗装面（平面の当てはめ）と口元の高さ
 */
import type { MapEdge, MapNode } from '../../schema/mapSchema';
import type { Vec2 } from '../centerline';
import { ROAD_WIDTH_METERS, SIDEWALK_WIDTH_METERS } from '../profiles';
import { type LayoutArm, type LayoutNode, STRAIGHT_TOLERANCE, resolveRoadLayout } from '../roadLayout';
import { isCustomLevelJunction, isElevatedJunction, junctionSurfaceZ, terrainHeightMax } from './EdgeElevation';
import type { GroundNodeLevel, TerrainRef } from './NetworkTypes';
import { triangulate } from './PolygonTriangulation';
import { terrainPointsUnder } from './TerrainClearance';

/** 交差点で水平化からスロープ平面フィットへ切り替える高低差閾値（m） */
const JUNCTION_SLOPE_FIT_MIN_SPAN = 6.5;

/** 座標と地形標高のサンプル点 */
interface TerrainSamplePoint {
  x: number;
  y: number;
  z: number;
}

/**
 * 交差点領域内の地形標高サンプル点一覧を収集する
 * @param ln レイアウトノード
 * @param node ノード
 * @param edgeMap エッジ辞書
 * @param terrain 地形参照
 * @returns サンプル点配列
 */
function collectJunctionTerrainSamples(
  ln: LayoutNode,
  node: MapNode,
  edgeMap: Map<string, MapEdge>,
  terrain: TerrainRef,
): TerrainSamplePoint[] {
  const samples: TerrainSamplePoint[] = [];
  /**
   * サンプル点を1つ追加する
   * @param p XY座標
   */
  const pushSample = (p: Vec2): void => {
    samples.push({ x: p[0], y: p[1], z: terrainHeightMax(terrain, p, node.z) });
  };
  pushSample([node.x, node.y]);
  for (const arm of ln.arms) {
    const e = edgeMap.get(arm.edgeId);
    if (!e || e.elevationMode !== 'ground') continue;
    const hw = ROAD_WIDTH_METERS[e.roadProfile] * 0.5;
    const leftSpan = hw + SIDEWALK_WIDTH_METERS[e.sidewalkLeft];
    const rightSpan = hw + SIDEWALK_WIDTH_METERS[e.sidewalkRight];
    const nx = -Math.sin(arm.angle);
    const ny = Math.cos(arm.angle);
    pushSample(arm.mouth);
    pushSample([arm.mouth[0] + nx * leftSpan, arm.mouth[1] + ny * leftSpan]);
    pushSample([arm.mouth[0] - nx * rightSpan, arm.mouth[1] - ny * rightSpan]);
  }
  for (const p of ln.carriageway) {
    pushSample(p);
    pushSample([(p[0] + node.x) * 0.5, (p[1] + node.y) * 0.5]);
  }
  for (const c of ln.sidewalkCorners) {
    for (const p of c.outer) pushSample(p);
  }
  return samples;
}

/**
 * 舗装・隅の歩道の下の地形メッシュと、枝の口元の横断面から、面が下回ってはいけない点を集める
 * @param ln レイアウトノード
 * @param node ノード
 * @param terrain 地形参照
 * @param above これより高い所のある地形だけを調べる（省略時はすべて）
 * @returns 地形の点
 */
function collectFootprintPoints(
  ln: LayoutNode,
  node: MapNode,
  terrain: TerrainRef,
  above?: number,
): TerrainSamplePoint[] {
  const { surface } = terrain;
  if (!surface) return [];
  const tris = triangulate(ln.carriageway).map((t) => t.map((i) => ln.carriageway[i]) as [Vec2, Vec2, Vec2]);
  for (const { inner, outer } of ln.sidewalkCorners) {
    for (let k = 0; k < inner.length - 1; k++) {
      tris.push([inner[k], outer[k], inner[k + 1]], [outer[k], outer[k + 1], inner[k + 1]]);
    }
  }
  const mouths = ln.arms.flatMap(({ mouth, angle, halfWidth, sidewalkPlus, sidewalkMinus }) =>
    [halfWidth + sidewalkPlus, -halfWidth - sidewalkMinus].flatMap((span) =>
      [0.25, 0.5, 0.75, 1].map((k): TerrainSamplePoint => {
        const p: Vec2 = [mouth[0] - Math.sin(angle) * span * k, mouth[1] + Math.cos(angle) * span * k];
        return { x: p[0], y: p[1], z: terrainHeightMax(terrain, p, node.z) };
      }),
    ),
  );
  return [
    ...tris.flatMap((t) => terrainPointsUnder(surface, t, above)).map(({ p, z }) => ({ x: p[0], y: p[1], z })),
    ...mouths,
  ];
}

/**
 * 決まった傾きの平面を、どの点でも地形以上になるまで持ち上げる
 * @param gx X 方向の勾配
 * @param gy Y 方向の勾配
 * @param points 地形の点
 * @returns 任意座標での標高取得関数
 */
function planeOver(gx: number, gy: number, points: ReadonlyArray<TerrainSamplePoint>): (p: Vec2) => number {
  const z0 = Math.max(...points.map((s) => s.z - gx * s.x - gy * s.y));
  return (p) => z0 + gx * p[0] + gy * p[1];
}

/**
 * サンプル点群に最小二乗で合わせた平面を、どの点でも地形以上になるまで持ち上げる
 * @param samples 地形サンプル点群
 * @param footprint 面が下回ってはいけない点
 * @param fallbackZ 点が一直線に並び、平面が決まらないときの標高
 * @returns 任意座標での標高取得関数
 */
function fitJunctionPlane(
  samples: ReadonlyArray<TerrainSamplePoint>,
  footprint: ReadonlyArray<TerrainSamplePoint>,
  fallbackZ: number,
): (p: Vec2) => number {
  /**
   * サンプル点ごとの値の平均
   * @param f 点の値
   * @returns 平均
   */
  const mean = (f: (s: TerrainSamplePoint) => number): number =>
    samples.reduce((sum, s) => sum + f(s), 0) / samples.length;
  const [mx, my] = [mean((s) => s.x), mean((s) => s.y)];
  const xx = mean((s) => (s.x - mx) ** 2);
  const yy = mean((s) => (s.y - my) ** 2);
  const xy = mean((s) => (s.x - mx) * s.y);
  const xz = mean((s) => (s.x - mx) * s.z);
  const yz = mean((s) => (s.y - my) * s.z);
  const det = xx * yy - xy * xy;
  if (det < 1e-6) return () => fallbackZ;
  const gx = (xz * yy - yz * xy) / det;
  const gy = (yz * xx - xz * xy) / det;
  return planeOver(gx, gy, [...samples, ...footprint]);
}

/**
 * 単一の地上交差点ノードの路面標高モデルを求める（緩斜面は水平、急斜面は最小持ち上げ傾斜平面、単路の横断歩道は道に沿った傾きの平面）
 * @param ln レイアウトノード
 * @param node ノード
 * @param edgeMap エッジ辞書
 * @param terrain 地形参照
 * @returns 路面標高モデル（高架・指定高さと、地形の無い単路の横断歩道は null）
 */
function computeGroundNodeLevel(
  ln: LayoutNode,
  node: MapNode | undefined,
  edgeMap: Map<string, MapEdge>,
  terrain: TerrainRef,
): GroundNodeLevel | null {
  if (ln.carriageway.length < 3 || !node) return null;
  const armEdges = ln.arms.map((arm) => edgeMap.get(arm.edgeId)).filter((e): e is MapEdge => !!e);
  if (isElevatedJunction(armEdges) || isCustomLevelJunction(armEdges)) return null;
  const samples = collectJunctionTerrainSamples(ln, node, edgeMap, terrain);
  if (isStraightCrossing(ln)) {
    return terrain.surface ? { zAt: straightCrossingPlane(ln, node, terrain) } : null;
  }
  const zs = samples.map((s) => s.z);
  const isGentle = Math.max(...zs) - Math.min(...zs) <= JUNCTION_SLOPE_FIT_MIN_SPAN;
  const footprint = collectFootprintPoints(ln, node, terrain, isGentle ? Math.max(...zs) : undefined);
  const maxZ = Math.max(...zs, ...footprint.map((s) => s.z));
  return { zAt: isGentle ? () => maxZ : fitJunctionPlane(samples, footprint, maxZ) };
}

/**
 * 地上交差点ノードの路面標高マップを構築する
 * @param layout 道路レイアウト
 * @param nodeMap ノード辞書
 * @param edgeMap エッジ辞書
 * @param terrain 地形参照
 * @returns ノード ID → 路面標高モデル
 */
export function buildGroundNodeLevelMap(
  layout: ReturnType<typeof resolveRoadLayout>,
  nodeMap: Map<string, MapNode>,
  edgeMap: Map<string, MapEdge>,
  terrain: TerrainRef,
): Map<string, GroundNodeLevel> {
  const levels = new Map<string, GroundNodeLevel>();
  for (const [nodeId, ln] of layout.nodes) {
    const level = computeGroundNodeLevel(ln, nodeMap.get(nodeId), edgeMap, terrain);
    if (level !== null) levels.set(nodeId, level);
  }
  return levels;
}

/**
 * 2 枝の向きの差（0〜π）
 * @param a 枝 A
 * @param b 枝 B
 * @returns 差（rad）
 */
export function armAngleDiff(a: Pick<LayoutArm, 'angle'>, b: Pick<LayoutArm, 'angle'>): number {
  const d = Math.abs(a.angle - b.angle) % (Math.PI * 2);
  return d > Math.PI ? Math.PI * 2 - d : d;
}

/**
 * 一直線の道の途中にある横断歩道のノードか
 * @param ln レイアウトノード
 * @returns 一直線の横断歩道なら true
 */
export function isStraightCrossing(ln: LayoutNode): boolean {
  return ln.kind === 'pedestrian_crossing' && armAngleDiff(ln.arms[0], ln.arms[1]) >= Math.PI - STRAIGHT_TOLERANCE;
}

/**
 * 一直線の地上横断歩道ノード上で、座標 p を中心線軸へ射影した横断面最大標高を返す
 * @param ln レイアウトノード
 * @param node ノード
 * @param terrain 地形参照
 * @param p 対象座標
 * @returns 横断面水平標高
 */
function straightCrossingZ(ln: LayoutNode, node: MapNode, terrain: TerrainRef, p: Vec2): number {
  const { angle } = ln.arms[0];
  const [dirX, dirY] = [Math.cos(angle), Math.sin(angle)];
  const s = (p[0] - node.x) * dirX + (p[1] - node.y) * dirY;
  const halfSpan = Math.max(...ln.arms.map((a) => a.halfWidth + Math.max(a.sidewalkPlus, a.sidewalkMinus)));
  return Math.max(
    ...[-1, -0.5, 0, 0.5, 1].map((k) => {
      const off = halfSpan * k;
      const at: Vec2 = [node.x + dirX * s - dirY * off, node.y + dirY * s + dirX * off];
      return terrainHeightMax(terrain, at, node.z);
    }),
  );
}

/**
 * 一直線の横断歩道の面（両側の口元を結ぶ傾きで、横断方向は水平）
 * @param ln レイアウトノード
 * @param node ノード
 * @param terrain 地形参照
 * @returns 任意座標での標高取得関数
 */
function straightCrossingPlane(ln: LayoutNode, node: MapNode, terrain: TerrainRef): (p: Vec2) => number {
  const { angle } = ln.arms[0];
  const [dirX, dirY] = [Math.cos(angle), Math.sin(angle)];
  const [a, b] = ln.arms.map(({ mouth }) => ({
    s: (mouth[0] - node.x) * dirX + (mouth[1] - node.y) * dirY,
    z: straightCrossingZ(ln, node, terrain, mouth),
  }));
  const grade = Math.abs(a.s - b.s) > 1e-6 ? (a.z - b.z) / (a.s - b.s) : 0;
  return planeOver(grade * dirX, grade * dirY, collectFootprintPoints(ln, node, terrain));
}

/**
 * 交差点ノードの路面標高関数を構築する
 * @param node ノード
 * @param armEdges 接続エッジ配列
 * @param terrain 地形参照
 * @param level 地上の交差点の路面標高モデル（高架・指定高さには無い）
 * @returns 位置 → 路面標高
 */
export function createJunctionZFn(
  node: MapNode,
  armEdges: MapEdge[],
  terrain: TerrainRef,
  level: GroundNodeLevel | undefined,
): (p: Vec2) => number {
  if (level) return level.zAt;
  return (p) => junctionSurfaceZ(armEdges, terrain, p, node.z);
}
