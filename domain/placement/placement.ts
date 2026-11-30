import { selectBlueprintRendezvous } from '../math/prng';
import {
  type BlueprintSlot,
  CHUNK_METERS,
  type MapNode,
  type MapProject,
  PLACEMENT_BLOCK_METERS,
  PLACEMENT_BLOCKS_PER_CHUNK,
  type RoadProfileId,
  type ZoningArea,
} from '../schema/mapSchema';
import { evaluateTerrainElevation } from '../terrain/terrain';

export interface BlockPlacementResult {
  bx: number;
  by: number;
  assetId: string;
  rotationRad: number;
  isFallback: boolean;
}

const ROAD_CLEARANCE_HALF_METERS: Record<RoadProfileId, number> = {
  R1_2L: 6.5,
  R2_4L: 10.5,
  R3_4L_MED: 12.5,
  R4_6L_MED: 16.0,
};

function pointInPolygon(x: number, y: number, poly: Array<[number, number]>): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i];
    const [xj, yj] = poly[j];
    const intersect = yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi + 1e-9) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

function closestPointOnSegment(
  px: number,
  py: number,
  ax: number,
  ay: number,
  bx: number,
  by: number,
): { dist: number; nx: number; ny: number } {
  const vx = bx - ax;
  const vy = by - ay;
  const lenSq = vx * vx + vy * vy;
  const t = lenSq > 1e-9 ? Math.max(0, Math.min(1, ((px - ax) * vx + (py - ay) * vy) / lenSq)) : 0;
  const cx = ax + vx * t;
  const cy = ay + vy * t;
  const dx = px - cx;
  const dy = py - cy;
  const dist = Math.hypot(dx, dy);
  return {
    dist,
    nx: dist > 1e-6 ? dx / dist : 0,
    ny: dist > 1e-6 ? dy / dist : 1,
  };
}

function findTopPriorityArea(areas: ZoningArea[], x: number, y: number): ZoningArea | undefined {
  let best: ZoningArea | undefined;
  for (const area of areas) {
    if (pointInPolygon(x, y, area.polygon)) {
      if (
        !best ||
        area.priority > best.priority ||
        (area.priority === best.priority && area.id < best.id)
      ) {
        best = area;
      }
    }
  }
  return best;
}

function snapAngleTo90Deg(nx: number, ny: number): number {
  const raw = Math.atan2(-ny, -nx);
  return Math.round(raw / (Math.PI / 2)) * (Math.PI / 2);
}

/**
 * チャンク内の 10m×10m 配置ブロックを多角形ゾーニング・道路衝突マスク・決定論的PRNGで充填する
 * @param project マッププロジェクト
 * @param cx チャンク X インデックス
 * @param cy チャンク Y インデックス
 * @param blueprintPool 候補ブループリント群
 * @returns 配置結果配列
 */
export function placeChunkBlocks(
  project: MapProject,
  cx: number,
  cy: number,
  blueprintPool: BlueprintSlot[],
): BlockPlacementResult[] {
  if (blueprintPool.length === 0) {
    throw new Error('placeChunkBlocks: blueprintPool must not be empty');
  }

  const nodeMap = new Map<string, MapNode>(project.nodes.map((n) => [n.id, n]));
  const N = PLACEMENT_BLOCKS_PER_CHUNK;
  const blocked: boolean[][] = Array.from({ length: N }, () => Array(N).fill(false));
  const occupied: boolean[][] = Array.from({ length: N }, () => Array(N).fill(false));
  const nearRoad: boolean[][] = Array.from({ length: N }, () => Array(N).fill(false));
  const roadDir: Array<Array<{ nx: number; ny: number }>> = Array.from({ length: N }, () =>
    Array.from({ length: N }, () => ({ nx: 0, ny: 1 })),
  );

  for (let by = 0; by < N; by++) {
    for (let bx = 0; bx < N; bx++) {
      const wx = cx * CHUNK_METERS + (bx + 0.5) * PLACEMENT_BLOCK_METERS;
      const wy = cy * CHUNK_METERS + (by + 0.5) * PLACEMENT_BLOCK_METERS;
      let minRoadDist = Infinity;
      let minClearance = 0;
      let bestNormal = { nx: 0, ny: 1 };

      for (const edge of project.edges) {
        if (edge.elevationMode === 'tunnel') continue;
        const nA = nodeMap.get(edge.from);
        const nB = nodeMap.get(edge.to);
        if (!nA || !nB) continue;
        const pts: Array<[number, number]> = [[nA.x, nA.y], ...edge.controlPoints, [nB.x, nB.y]];
        const clearance = ROAD_CLEARANCE_HALF_METERS[edge.roadProfile];
        for (let i = 0; i < pts.length - 1; i++) {
          const hit = closestPointOnSegment(wx, wy, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]);
          if (hit.dist < clearance) {
            blocked[by][bx] = true;
          }
          if (hit.dist < minRoadDist) {
            minRoadDist = hit.dist;
            minClearance = clearance;
            bestNormal = { nx: hit.nx, ny: hit.ny };
          }
        }
      }
      if (!blocked[by][bx] && minRoadDist < minClearance + PLACEMENT_BLOCK_METERS * 1.5) {
        nearRoad[by][bx] = true;
      }
      roadDir[by][bx] = bestNormal;
    }
  }

  // 沿道優先で試行順序を決定
  const coords: Array<{ bx: number; by: number; priority: number }> = [];
  for (let by = 0; by < N; by++) {
    for (let bx = 0; bx < N; bx++) {
      if (!blocked[by][bx]) {
        coords.push({ bx, by, priority: nearRoad[by][bx] ? 0 : 1 });
      }
    }
  }
  coords.sort((a, b) => a.priority - b.priority || a.by - b.by || a.bx - b.bx);

  const primaryPool = blueprintPool.filter((b) => !b.isFallback);
  const fallbackPool = blueprintPool.filter((b) => b.isFallback && b.span[0] === 1 && b.span[1] === 1);
  const results: BlockPlacementResult[] = [];

  for (const { bx, by } of coords) {
    if (occupied[by][bx]) continue;
    const wx = cx * CHUNK_METERS + (bx + 0.5) * PLACEMENT_BLOCK_METERS;
    const wy = cy * CHUNK_METERS + (by + 0.5) * PLACEMENT_BLOCK_METERS;
    const area = findTopPriorityArea(project.zoningAreas, wx, wy);
    const areaSeed = area ? project.seed ^ area.seed : project.seed;
    const terrain = evaluateTerrainElevation(project.terrainCells, project.chunksX, wx, wy);
    if (terrain.slopeRadians > 0.45) continue;

    let chosen: BlueprintSlot | undefined;
    if (area?.fixedBlueprintId) {
      chosen = primaryPool.find((b) => b.assetId === area.fixedBlueprintId);
    }
    if (!chosen && primaryPool.length > 0) {
      chosen = selectBlueprintRendezvous(primaryPool, wx, wy, areaSeed);
    }
    if (!chosen) continue;

    const [sw, sh] = chosen.span;
    let canFit = bx + sw <= N && by + sh <= N;
    for (let dy = 0; dy < sh && canFit; dy++) {
      for (let dx = 0; dx < sw && canFit; dx++) {
        if (blocked[by + dy][bx + dx] || occupied[by + dy][bx + dx]) {
          canFit = false;
        }
      }
    }

    if (canFit) {
      for (let dy = 0; dy < sh; dy++) {
        for (let dx = 0; dx < sw; dx++) {
          occupied[by + dy][bx + dx] = true;
        }
      }
      const rot = chosen.alignToRoad ? snapAngleTo90Deg(roadDir[by][bx].nx, roadDir[by][bx].ny) : 0;
      results.push({ bx, by, assetId: chosen.assetId, rotationRad: rot, isFallback: false });
    }
  }

  // 余白ブロックへの 1x1 フォールバック補完
  if (fallbackPool.length > 0) {
    for (const { bx, by } of coords) {
      if (occupied[by][bx]) continue;
      const wx = cx * CHUNK_METERS + (bx + 0.5) * PLACEMENT_BLOCK_METERS;
      const wy = cy * CHUNK_METERS + (by + 0.5) * PLACEMENT_BLOCK_METERS;
      const fb = selectBlueprintRendezvous(fallbackPool, wx, wy, project.seed);
      occupied[by][bx] = true;
      results.push({ bx, by, assetId: fb.assetId, rotationRad: 0, isFallback: true });
    }
  }

  return results;
}
