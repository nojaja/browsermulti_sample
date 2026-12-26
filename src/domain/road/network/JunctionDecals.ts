/**
 * 交差点の横断歩道・停止線・スクランブルの標示
 */
import type { MapEdge, MapNode } from '../../schema/mapSchema';
import { type Vec2, pointAtDistance, polylineLength } from '../centerline';
import { emitDecalMesh } from '../roadDecals';
import { isOneway } from '../roadLanes';
import { type LayoutArm, type LayoutEdge, type LayoutNode } from '../roadLayout';
import { projectCenterlineZ } from './CenterlineProfile';
import { isStraightCrossing } from './JunctionLevel';
import { CROSSWALK_FROM_MOUTH, hasCrosswalks, MIN_MARKED_LENGTH, STOP_LINE_FROM_CROSSWALK } from './LaneMarkings';
import type { Decal, EdgeCenterlineEntry } from './NetworkTypes';

/**
 * 枝上でノードから弧長 d の位置・向き・+n 法線
 * @param arm 枝
 * @param d ノードからの弧長
 * @returns 位置・角度・法線
 */
function alongArm(arm: LayoutArm, d: number): { p: Vec2; angle: number; n: Vec2 } {
  const at = pointAtDistance(arm.outward, d);
  return { p: at.point, angle: Math.atan2(at.tangent[1], at.tangent[0]), n: [-at.tangent[1], at.tangent[0]] };
}

/**
 * 停止線デカール 1 本を生成する（一方通行の道路の入り口側は null、出口側は道路中央に配置）
 * @param arm 枝
 * @param d ノードからの弧長
 * @param nodeId 交差点ノード ID
 * @param edge 対象エッジ
 * @param jz 位置 → 路面標高
 * @returns デカール（不要時は null）
 */
function stopLineAt(
  arm: LayoutArm,
  d: number,
  nodeId: string,
  edge: MapEdge | undefined,
  jz: (p: Vec2) => number,
): Decal | null {
  const at = alongArm(arm, d);
  if (edge && isOneway(edge)) {
    const dirFrom = edge.onewayDirection === 'backward' ? edge.to : edge.from;
    // 一方通行の道路の入り口側（交差点からの流出側）は停止線を描画しない
    if (dirFrom === nodeId) return null;
    // 一方通行の道路の出口側（交差点への流入側）は道路真ん中に停止線を描画する
    return { kind: 'stop_line', x: at.p[0], y: at.p[1], z: jz(at.p), angle: at.angle, width: arm.halfWidth * 1.5 };
  }
  const off = arm.halfWidth * 0.48;
  // 左側通行: ノードへ進入する車線は枝の +n 側（npc_vehicle_ai_spec.md §7.2）
  const p: Vec2 = [at.p[0] + at.n[0] * off, at.p[1] + at.n[1] * off];
  return { kind: 'stop_line', x: p[0], y: p[1], z: jz(p), angle: at.angle, width: arm.halfWidth * 0.85 };
}

/**
 * 枝上の座標の路面標高を取得する（中心線標高情報があれば水平化済み高さ、無ければ jz を返す）
 * @param edgeId エッジ ID
 * @param edgeCenterlines エッジ中心線標高マップ
 * @param jz フォールバック標高関数
 * @returns 位置 → 路面標高
 */
function armSurfaceZ(
  edgeId: string,
  edgeCenterlines: Map<string, EdgeCenterlineEntry>,
  jz: (p: Vec2) => number,
): (p: Vec2) => number {
  const entry = edgeCenterlines.get(edgeId);
  if (!entry) return jz;
  return entry.surfaceAt ?? ((p: Vec2) => projectCenterlineZ(entry.pts, entry.centerZs, p));
}

/** デカール配置と頂点標高関数のペア */
type DecalWithSurface = { decal: Decal; surfaceAt: (p: Vec2) => number };

/**
 * 横断歩道・停止線を口元基準で配置する（§5）
 * @param ln レイアウトノード
 * @param node ノード
 * @param layoutEdges レイアウトエッジ
 * @param edgeMap エッジ辞書
 * @param jz 位置 → 交差点路面標高
 * @param edgeCenterlines エッジ中心線標高マップ
 * @returns デカールと標高関数の組配列
 */
function junctionDecals(
  ln: LayoutNode,
  node: MapNode,
  layoutEdges: Map<string, LayoutEdge>,
  edgeMap: Map<string, MapEdge>,
  jz: (p: Vec2) => number,
  edgeCenterlines: Map<string, EdgeCenterlineEntry>,
): DecalWithSurface[] {
  if (!hasCrosswalks(ln, node)) return [];
  const roomy = ln.arms.filter((arm) => polylineLength(layoutEdges.get(arm.edgeId)?.base ?? []) >= MIN_MARKED_LENGTH);
  if (isStraightCrossing(ln)) {
    // 単路の歩行者横断はノード中心に 1 本、停止線は対象枝のみ
    if (roomy.length < ln.arms.length) return [];
    const maxH = Math.max(...ln.arms.map((a) => a.halfWidth));
    const center: Vec2 = [node.x, node.y];
    const centerZ = jz(center);
    const stops: DecalWithSurface[] = [];
    for (const arm of ln.arms) {
      const armZ = armSurfaceZ(arm.edgeId, edgeCenterlines, jz);
      const stop = stopLineAt(arm, STOP_LINE_FROM_CROSSWALK, node.id, edgeMap.get(arm.edgeId), armZ);
      if (stop) stops.push({ decal: stop, surfaceAt: armZ });
    }
    /**
     * 単路横断歩道上の各頂点標高（中心高さ以上を保ち埋没を防ぐ）
     * @param p 頂点座標
     * @returns 標高
     */
    const straightCrosswalkZ = (p: Vec2): number => Math.max(jz(p), centerZ);
    return [
      {
        decal: { kind: 'crosswalk', x: node.x, y: node.y, z: centerZ, angle: ln.arms[0].angle, width: maxH * 1.9 },
        surfaceAt: straightCrosswalkZ,
      },
      ...stops,
    ];
  }
  return roomy.flatMap((arm) => {
    const armZ = armSurfaceZ(arm.edgeId, edgeCenterlines, jz);
    const out: DecalWithSurface[] = [];
    // 取付道路の枝は口元から上り始めるため、横断歩道を置くと宙に浮いた歩道橋に見える（§5）
    if (edgeMap.get(arm.edgeId)?.elevationMode !== 'ramp') {
      const cw = alongArm(arm, arm.trim + CROSSWALK_FROM_MOUTH);
      out.push({
        decal: {
          kind: 'crosswalk',
          x: cw.p[0],
          y: cw.p[1],
          z: armZ(cw.p),
          angle: cw.angle,
          width: arm.halfWidth * 1.9,
        },
        surfaceAt: armZ,
      });
    }
    const stop = stopLineAt(
      arm,
      arm.trim + CROSSWALK_FROM_MOUTH + STOP_LINE_FROM_CROSSWALK,
      node.id,
      edgeMap.get(arm.edgeId),
      armZ,
    );
    if (stop) out.push({ decal: stop, surfaceAt: armZ });
    return out;
  });
}

/**
 * スクランブル交差点の対角線横断歩道デカールを作る
 * @param ln レイアウトノード
 * @param node ノード
 * @param jz 位置 → 交差点路面標高
 * @returns 2 本の対角線のデカールと標高関数の組
 */
function scrambleDecals(ln: LayoutNode, node: MapNode, jz: (p: Vec2) => number): DecalWithSurface[] {
  const z = jz([node.x, node.y]);
  const maxMouthDist = ln.arms.reduce((m, a) => Math.max(m, Math.hypot(a.mouth[0] - node.x, a.mouth[1] - node.y)), 8);
  const width = maxMouthDist * 1.35;
  return [Math.PI / 4, -Math.PI / 4].map((turn) => ({
    decal: { kind: 'scramble_crosswalk', x: node.x, y: node.y, z, angle: ln.arms[0].angle + turn, width },
    surfaceAt: jz,
  }));
}

/**
 * 平らな路面の高さ
 * @returns 常に 0
 */
const flatZ = (): number => 0;

/**
 * 地上の交差点の横断歩道の配置（描画と同じ位置・向き・幅。高さは 0）。
 * 車線網のように平面の配置だけが要るときに、道路全体の形状を作らずに求める。
 * @param ln レイアウトノード
 * @param node ノード
 * @param layoutEdges レイアウトエッジ
 * @param edgeMap エッジ辞書（地上の道路だけ）
 * @returns 横断歩道・スクランブルの配置
 */
export function planGroundCrosswalks(
  ln: LayoutNode,
  node: MapNode,
  layoutEdges: Map<string, LayoutEdge>,
  edgeMap: Map<string, MapEdge>,
): Decal[] {
  const scramble = node.override === 'scramble' ? scrambleDecals(ln, node, flatZ) : [];
  return [...scramble, ...junctionDecals(ln, node, layoutEdges, edgeMap, flatZ, new Map())]
    .map((entry) => entry.decal)
    .filter((decal) => decal.kind !== 'stop_line');
}

/**
 * 交差点ノードのデカール一覧を構築してメッシュへ出力する
 * @param ln レイアウトノード
 * @param node ノード
 * @param layoutEdges レイアウトエッジ
 * @param edgeMap エッジ辞書
 * @param jz 位置 → 交差点路面標高
 * @param edgeCenterlines エッジ中心線標高マップ
 * @param isElevated 高架・指定高さ交差点か
 * @param isViaduct 高架交差点か
 * @param outDecalsMesh デカールメッシュ出力先
 * @returns デカール配置一覧
 */
export function emitNodeDecals(
  ln: LayoutNode,
  node: MapNode,
  layoutEdges: Map<string, LayoutEdge>,
  edgeMap: Map<string, MapEdge>,
  jz: (p: Vec2) => number,
  edgeCenterlines: Map<string, EdgeCenterlineEntry>,
  isElevated: boolean,
  isViaduct: boolean,
  outDecalsMesh: number[],
): Decal[] {
  const scramble = node.override === 'scramble' && !isElevated ? scrambleDecals(ln, node, jz) : [];
  const marked = isViaduct ? [] : junctionDecals(ln, node, layoutEdges, edgeMap, jz, edgeCenterlines);
  const entries = [...scramble, ...marked];
  for (const { decal, surfaceAt } of entries) emitDecalMesh([decal], outDecalsMesh, undefined, surfaceAt);
  return entries.map((e) => e.decal);
}
