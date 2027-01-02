import { resolveWorldObjects } from '../domain/index';
import { type MapProject, TERRAIN_CELLS_PER_CHUNK, TERRAIN_CELL_METERS } from '../domain/schema/mapSchema';
import { edgeDetail, hitGraph, nodeDetail } from './layers/GraphPicking';
import { type SelectedItemDetail } from './layers/LayerTypes';
/**
 * 処理名: 地形セル選択
 * @param p プロジェクト
 * @param wx クリック X
 * @param wy クリック Y
 * @returns 地形セルの標高・傾斜（範囲外は null）
 */
export function findElevationCellAt(p: MapProject, wx: number, wy: number): SelectedItemDetail | null {
  const cols = p.spec.chunksX * TERRAIN_CELLS_PER_CHUNK;
  const rows = p.spec.chunksY * TERRAIN_CELLS_PER_CHUNK;
  const rx = Math.floor(wx / TERRAIN_CELL_METERS);
  const ry = Math.floor(wy / TERRAIN_CELL_METERS);
  if (rx < 0 || ry < 0 || rx >= cols || ry >= rows) return null;
  const cell = p.terrainCells[ry * cols + rx];
  return {
    kind: 'elevation_cell',
    rx,
    ry,
    z: cell?.z ?? 0,
    slopeNorth: cell?.slopeNorth ?? true,
    slopeEast: cell?.slopeEast ?? true,
    slopeSouth: cell?.slopeSouth ?? true,
    slopeWest: cell?.slopeWest ?? true,
  };
}

/**
 * 処理名: オブジェクト選択
 * @param p プロジェクト
 * @param wx クリック X
 * @param wy クリック Y
 * @param hitRadius 判定半径
 * @returns 最初にヒットした配置オブジェクト（無い場合は null）
 */
export function findObjectAt(p: MapProject, wx: number, wy: number, hitRadius: number): SelectedItemDetail | null {
  const obj = resolveWorldObjects(p).find((o) => Math.hypot(o.x - wx, o.y - wy) <= hitRadius);
  if (!obj) return null;
  return {
    kind: 'object',
    id: obj.id,
    objectKind: obj.kind,
    x: obj.x,
    y: obj.y,
    z: obj.z,
    rotationRad: obj.rotationRad ?? 0,
    heightMode: obj.heightMode ?? 'terrain',
    weaponId: obj.weaponId,
    subKind: obj.subKind,
    stationName: obj.stationName,
  };
}

/**
 * 処理名: ノード・エッジ選択
 * @param p プロジェクト
 * @param wx クリック X
 * @param wy クリック Y
 * @param hitRadius 判定半径
 * @returns ヒットしたノード（優先）またはエッジ（無い場合は null）
 */
export function findGraphItemAt(p: MapProject, wx: number, wy: number, hitRadius: number): SelectedItemDetail | null {
  const hit = hitGraph(p, wx, wy, hitRadius);
  if (hit?.kind === 'node') {
    const node = p.nodes.find((n) => n.id === hit.id)!;
    return nodeDetail(p.edges, node);
  }
  const edge = hit && p.edges.find((e) => e.id === hit.id);
  return edge ? edgeDetail(edge) : null;
}
