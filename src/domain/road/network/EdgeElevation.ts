import { smoothstep } from '../../math/scalar';
/**
 * エッジの標高モードと、地形・高架・取付道路の路面の高さ
 */
import type { MapEdge } from '../../schema/mapSchema';
import type { Vec2 } from '../centerline';
import { type ViaductCrossingRaise, normalizeViaductHeight, viaductCrossingRaiseAt } from '../viaductHeight';
import type { RampLanding, TerrainRef } from './NetworkTypes';

export const VIADUCT_HEIGHT_OFFSET_METERS = 10.0;

/**
 * エッジの標高モードと各地点のタイル標高から実効モード（ground / viaduct / tunnel / cliff）を判定する
 * @param edge エッジの標高設定
 * @param groundZ その地点の地形標高
 * @returns 実効モード
 */
export function resolveEdgeEffectiveMode(
  edge: Pick<MapEdge, 'elevationMode' | 'customHeightMeters'>,
  groundZ: number,
): 'ground' | 'viaduct' | 'ramp' | 'tunnel' | 'cliff' {
  if (edge.elevationMode === 'viaduct') return 'viaduct';
  if (edge.elevationMode === 'ramp') return 'ramp';
  if (edge.elevationMode === 'custom') {
    const diff = (edge.customHeightMeters ?? 0) - groundZ;
    if (diff <= -2.0) return 'tunnel';
    if (diff >= 2.0) return 'cliff';
    return 'ground';
  }
  return 'ground';
}

/** 崖のスロープ化を急勾配として警告する勾配（terrain_elevation_and_road_draping_spec §5.4、暫定値） */
export const STEEP_CLIFF_RAMP_GRADE = 0.15;

/**
 * 地形標高
 * @param terrain 地形
 * @param x ワールド X
 * @param y ワールド Y
 * @param fallbackZ 地形が無い場合の標高
 * @returns 標高
 */
export function groundZ(terrain: TerrainRef, x: number, y: number, fallbackZ: number): number {
  return terrain.surface ? terrain.surface.heightAt(x, y) : fallbackZ;
}

/**
 * 橋脚やスカートの足元の標高（川の中は川底、ほかは地面）
 * @param terrain 地形
 * @param x ワールド X
 * @param y ワールド Y
 * @param fallbackZ 地形が無い場合の標高
 * @returns 標高
 */
export function footingZ(terrain: TerrainRef, x: number, y: number, fallbackZ: number): number {
  return terrain.riverBedAt?.(x, y) ?? groundZ(terrain, x, y, fallbackZ);
}

/**
 * 指定ノードに接続する高架エッジの最大オフセット高さを求める
 * @param edges ノードに接続するエッジ配列
 * @param excludeId 除外するエッジ ID（省略時は全エッジを見る）
 * @returns 最大高架オフセット (m)。高架接続なし時は 0
 */
function nodeViaductOffset(edges: MapEdge[] | undefined, excludeId?: string): number {
  let maxH = 0;
  for (const e of edges ?? []) {
    if (e.id !== excludeId && e.elevationMode === 'viaduct') {
      maxH = Math.max(maxH, normalizeViaductHeight(e.viaductHeightMeters));
    }
  }
  return maxH;
}

/**
 * 取付道路 (ramp) の始点・終点の高架オフセット [startOff, endOff] を隣接エッジから算出する
 * @param edge 対象エッジ
 * @param edgesByNode ノードID → 接続エッジ配列
 * @returns [始点オフセット, 終点オフセット]
 */
export function computeRampOffsets(edge: MapEdge, edgesByNode: Map<string, MapEdge[]>): [number, number] {
  const fromOff = nodeViaductOffset(edgesByNode.get(edge.from), edge.id);
  const toOff = nodeViaductOffset(edgesByNode.get(edge.to), edge.id);
  if (fromOff === 0 && toOff === 0) return [0, VIADUCT_HEIGHT_OFFSET_METERS];
  return [fromOff, toOff];
}

/**
 * 縦断をならす指定のある高架道路か
 * @param edge エッジ
 * @returns ならすなら true
 */
export function isSmoothDeck(edge: MapEdge): boolean {
  return edge.kind === 'road' && edge.elevationMode === 'viaduct' && edge.deckProfile === 'smooth';
}

/** 取付道路の地上側の口元で、交差点の高さから地面の高さへ戻す長さ [m] */
const LANDING_BLEND_METERS = 24;

/**
 * 取付道路の下の地面の標高（地上側の口元では交差点の舗装に合わせる）
 * @param landing 地上側の口元（無ければ地面のまま）
 * @param p 位置
 * @param ground 地面の標高
 * @returns 標高
 */
function rampGroundZ(landing: RampLanding | undefined, p: Vec2, ground: number): number {
  if (!landing) return ground;
  const distance = Math.hypot(p[0] - landing.mouth[0], p[1] - landing.mouth[1]) - landing.halfWidth;
  const share = 1 - smoothstep(0, LANDING_BLEND_METERS, distance);
  return share === 0 ? ground : ground + (landing.level.zAt(p) - ground) * share;
}

/**
 * 高架・取付道路の高さの基準にする標高（縦断をならす高架ではならした地面、ほかは地面）
 *
 * 取付道路は、ならす高架につながる端に近いほど、ならした地面に寄せる。
 * @param edge エッジ
 * @param terrain 地形
 * @param p 位置
 * @param fallbackZ 地形が無い場合の標高
 * @param t 始点→終点の割合 (0..1)
 * @returns 標高
 */
function deckBaseZ(edge: MapEdge, terrain: TerrainRef, p: Vec2, fallbackZ: number, t: number): number {
  const ground = groundZ(terrain, p[0], p[1], fallbackZ);
  const { deck } = terrain;
  if (!deck) return ground;
  const isRamp = edge.elevationMode === 'ramp';
  const [from, to] = [edge.from, edge.to].map((id) => Number(isRamp ? deck.nodeIds.has(id) : isSmoothDeck(edge)));
  const share = from + (to - from) * t;
  const base = isRamp ? rampGroundZ(deck.landings.get(edge.id), p, ground) : ground;
  return share === 0 ? base : base + (deck.groundAt(p) - base) * share;
}

/**
 * エッジの路面標高（標高モードを反映）
 * @param edge エッジ
 * @param terrain 地形
 * @param p 位置
 * @param fallbackZ 地形が無い場合の標高
 * @param t 始点→終点の割合 (0..1)
 * @param rampOffsets 取付道路の両端オフセット
 * @param crossingRaises 異種高架交差による嵩上げ交点一覧
 * @returns 路面標高
 */
export function edgeSurfaceZ(
  edge: MapEdge,
  terrain: TerrainRef,
  p: Vec2,
  fallbackZ: number,
  t = 0,
  rampOffsets: [number, number] = [0, VIADUCT_HEIGHT_OFFSET_METERS],
  crossingRaises?: ReadonlyArray<ViaductCrossingRaise>,
): number {
  if (edge.elevationMode === 'viaduct') {
    return (
      deckBaseZ(edge, terrain, p, fallbackZ, t) +
      normalizeViaductHeight(edge.viaductHeightMeters) +
      viaductCrossingRaiseAt(crossingRaises, p)
    );
  }
  if (edge.elevationMode === 'ramp') {
    const ratio = Math.max(0, Math.min(1, t));
    const off = rampOffsets[0] + (rampOffsets[1] - rampOffsets[0]) * ratio;
    return deckBaseZ(edge, terrain, p, fallbackZ, ratio) + off;
  }
  if (edge.elevationMode === 'custom') return edge.customHeightMeters ?? fallbackZ;
  return groundZ(terrain, p[0], p[1], fallbackZ);
}

/**
 * ノードに接続する枝が高架レベルの交差点か（全枝が高架、または高架+取付道路のみで構成）
 * @param armEdges 交差点に接続するエッジ
 * @returns 高架レベルなら true
 */
export function isElevatedJunction(armEdges: MapEdge[]): boolean {
  return (
    armEdges.some((e) => e.elevationMode === 'viaduct') &&
    armEdges.every((e) => e.elevationMode === 'viaduct' || e.elevationMode === 'ramp')
  );
}

/**
 * ノードに接続する枝がすべて高さ指定の交差点か
 * @param armEdges 交差点に接続するエッジ
 * @returns すべて高さ指定なら true
 */
export function isCustomLevelJunction(armEdges: MapEdge[]): boolean {
  return armEdges.length > 0 && armEdges.every((e) => e.elevationMode === 'custom');
}

/**
 * 交差点舗装の路面標高（高架交差点なら高架、全枝が指定高さなら平均、それ以外は地形）
 * @param armEdges 交差点に接続するエッジ
 * @param terrain 地形
 * @param p 位置
 * @param fallbackZ 地形が無い場合の標高
 * @returns 路面標高
 */
export function junctionSurfaceZ(armEdges: MapEdge[], terrain: TerrainRef, p: Vec2, fallbackZ: number): number {
  if (isElevatedJunction(armEdges)) {
    const offset = Math.max(VIADUCT_HEIGHT_OFFSET_METERS, nodeViaductOffset(armEdges));
    const base = terrain.deck && armEdges.some(isSmoothDeck) ? terrain.deck.groundAt(p) : undefined;
    return (base ?? groundZ(terrain, p[0], p[1], fallbackZ)) + offset;
  }
  if (isCustomLevelJunction(armEdges)) {
    return armEdges.reduce((s, e) => s + (e.customHeightMeters ?? fallbackZ), 0) / armEdges.length;
  }
  return groundZ(terrain, p[0], p[1], fallbackZ);
}

/**
 * 地形の連続評価と描画メッシュ上面のうち高い方を返す（道路が地形メッシュに埋まらないようにする）
 * @param terrain 地形参照
 * @param p 座標
 * @param fallbackZ 地形が無い場合の標高
 * @returns 地形標高
 */
export function terrainHeightMax(terrain: TerrainRef, p: Vec2, fallbackZ: number): number {
  const g = groundZ(terrain, p[0], p[1], fallbackZ);
  return terrain.surface ? Math.max(g, terrain.surface.meshHeightAt(p[0], p[1])) : g;
}
