import type { MapEdge, MapNode, RoadProfileId, SidewalkPatternId, TerrainCell } from '../schema/mapSchema';
import { evaluateTerrainElevation } from '../terrain/terrain';

export interface ProceduralRoadMeshData {
  layer1RoadVertices: Float32Array;
  layer1SidewalkVertices: Float32Array;
  layer2LineVertices: Float32Array;
  layer3DecalPlacements: Array<{ kind: string; x: number; y: number; z: number; angle: number; width?: number }>;
  layer4PropPlacements: Array<{ assetId: string; x: number; y: number; z: number; angle: number }>;
  intersectionCores: Array<{ nodeId: string; polygon: Array<[number, number]> }>;
  warnings: Array<{ code: string; nodeId?: string; edgeId?: string; x: number; y: number }>;
}

const ROAD_WIDTH_METERS: Record<RoadProfileId, number> = {
  R1_2L: 6.5,
  R2_4L: 13.0,
  R3_4L_MED: 16.0,
  R4_6L_MED: 22.5,
};

const SIDEWALK_WIDTH_METERS: Record<SidewalkPatternId, number> = {
  S1_STANDARD: 2.5,
  S2_BOULEVARD: 4.5,
  S3_COMMERCIAL: 4.5,
  S4_ARCADE: 3.5,
  S5_WATERFRONT: 3.0,
};

export const VIADUCT_HEIGHT_OFFSET_METERS = 10.0;

/**
 * エッジの標高モードと各地点のタイル標高から実効モード（ground / viaduct / tunnel / cliff）を判定する
 */
export function resolveEdgeEffectiveMode(
  edge: Pick<MapEdge, 'elevationMode' | 'customHeightMeters'>,
  groundZ: number,
): 'ground' | 'viaduct' | 'tunnel' | 'cliff' {
  if (edge.elevationMode === 'viaduct') return 'viaduct';
  if (edge.elevationMode === 'custom') {
    const diff = (edge.customHeightMeters ?? 0) - groundZ;
    if (diff <= -2.0) return 'tunnel';
    if (diff >= 2.0) return 'cliff';
    return 'ground';
  }
  return 'ground';
}

function sampleEdgePoints(
  edge: MapEdge,
  fromNode: MapNode,
  toNode: MapNode,
  terrainCells?: TerrainCell[],
  chunksX?: number,
): Array<[number, number, number]> {
  const resolveZ = (x: number, y: number, fallbackZ: number) => {
    const groundZ = terrainCells && chunksX ? evaluateTerrainElevation(terrainCells, chunksX, x, y).z : fallbackZ;
    if (edge.elevationMode === 'viaduct') return groundZ + VIADUCT_HEIGHT_OFFSET_METERS;
    if (edge.elevationMode === 'custom') return edge.customHeightMeters ?? fallbackZ;
    return groundZ;
  };

  if (edge.geometryType === 'spline' && edge.controlPoints.length > 0) {
    const ctrl = edge.controlPoints[0];
    const pts: Array<[number, number, number]> = [];
    const steps = 16;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const inv = 1 - t;
      const x = inv * inv * fromNode.x + 2 * inv * t * ctrl[0] + t * t * toNode.x;
      const y = inv * inv * fromNode.y + 2 * inv * t * ctrl[1] + t * t * toNode.y;
      const z = resolveZ(x, y, fromNode.z + (toNode.z - fromNode.z) * t);
      pts.push([x, y, z]);
    }
    return pts;
  }

  const rawWaypoints: Array<[number, number, number]> = [[fromNode.x, fromNode.y, fromNode.z]];
  for (let i = 0; i < edge.controlPoints.length; i++) {
    const t = (i + 1) / (edge.controlPoints.length + 1);
    const [cx, cy] = edge.controlPoints[i];
    rawWaypoints.push([cx, cy, fromNode.z + (toNode.z - fromNode.z) * t]);
  }
  rawWaypoints.push([toNode.x, toNode.y, toNode.z]);

  // 直線・折れ線でも途中の地形標高に追従するよう 10m 間隔で細分化サンプリングする
  const pts: Array<[number, number, number]> = [];
  for (let w = 0; w < rawWaypoints.length - 1; w++) {
    const [ax, ay, az] = rawWaypoints[w];
    const [bx, by, bz] = rawWaypoints[w + 1];
    const segLen = Math.hypot(bx - ax, by - ay);
    const steps = Math.max(2, Math.ceil(segLen / 6));
    const startIdx = w === 0 ? 0 : 1;
    for (let s = startIdx; s <= steps; s++) {
      const t = s / steps;
      const x = ax + (bx - ax) * t;
      const y = ay + (by - ay) * t;
      const z = resolveZ(x, y, az + (bz - az) * t);
      pts.push([x, y, z]);
    }
  }
  return pts;
}

type VertexZResolver = (wx: number, wy: number, fallbackZ: number) => number;

function pushOffsetQuad(
  arr: number[],
  ax: number,
  ay: number,
  az: number,
  bx: number,
  by: number,
  bz: number,
  offsetCenter: number,
  halfW: number,
  zOffset = 0,
  resolveZ?: VertexZResolver,
): void {
  const dx = bx - ax;
  const dy = by - ay;
  const len = Math.hypot(dx, dy) || 1;
  const ux = -dy / len;
  const uy = dx / len;
  const ox = ux * offsetCenter;
  const oy = uy * offsetCenter;
  const nx = ux * halfW;
  const ny = uy * halfW;

  const axL = ax + ox + nx;
  const ayL = ay + oy + ny;
  const axR = ax + ox - nx;
  const ayR = ay + oy - ny;
  const bxL = bx + ox + nx;
  const byL = by + oy + ny;
  const bxR = bx + ox - nx;
  const byR = by + oy - ny;

  const zAL = (resolveZ ? resolveZ(axL, ayL, az) : az) + zOffset;
  const zAR = (resolveZ ? resolveZ(axR, ayR, az) : az) + zOffset;
  const zBL = (resolveZ ? resolveZ(bxL, byL, bz) : bz) + zOffset;
  const zBR = (resolveZ ? resolveZ(bxR, byR, bz) : bz) + zOffset;

  arr.push(axL, zAL, ayL, axR, zAR, ayR, bxL, zBL, byL);
  arr.push(axR, zAR, ayR, bxR, zBR, byR, bxL, zBL, byL);
}

function pushQuad(
  arr: number[],
  ax: number,
  ay: number,
  az: number,
  bx: number,
  by: number,
  bz: number,
  halfW: number,
  zOffset = 0,
  resolveZ?: VertexZResolver,
): void {
  pushOffsetQuad(arr, ax, ay, az, bx, by, bz, 0, halfW, zOffset, resolveZ);
}

function pushDashedLine(
  arr: number[],
  pts: Array<[number, number, number]>,
  offsetCenter: number,
  halfW: number,
  zOffset: number,
  dashLen = 3.0,
  gapLen = 3.0,
  resolveZ?: VertexZResolver,
): void {
  const cycle = dashLen + gapLen;
  let distAcc = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, ay, az] = pts[i];
    const [bx, by, bz] = pts[i + 1];
    const segLen = Math.hypot(bx - ax, by - ay);
    if (segLen < 0.05) continue;
    let cursor = 0;
    while (cursor < segLen) {
      const phase = (distAcc + cursor) % cycle;
      const stepEnd = Math.min(segLen, cursor + (phase < dashLen ? dashLen - phase : cycle - phase));
      if (phase < dashLen && stepEnd > cursor + 0.05) {
        const t0 = cursor / segLen;
        const t1 = stepEnd / segLen;
        pushOffsetQuad(
          arr,
          ax + (bx - ax) * t0,
          ay + (by - ay) * t0,
          az + (bz - az) * t0,
          ax + (bx - ax) * t1,
          ay + (by - ay) * t1,
          az + (bz - az) * t1,
          offsetCenter,
          halfW,
          zOffset,
          resolveZ,
        );
      }
      cursor = stepEnd;
    }
    distAcc += segLen;
  }
}

/**
 * ベクター道路グラフから 4 レイヤープロシージャル道路メッシュと交差点コアを生成する
 * @param nodes 交差点ノード配列
 * @param edges 道路エッジ配列
 * @returns 4レイヤーメッシュ・デカール・プロップ・交差点コア・警告一覧
 */
export function buildRoadNetworkGeometry(
  nodes: MapNode[],
  edges: MapEdge[],
  terrainCells?: TerrainCell[],
  chunksX?: number,
): ProceduralRoadMeshData {
  const nodeMap = new Map<string, MapNode>(nodes.map((n) => [n.id, n]));
  const adj = new Map<string, Array<{ edge: MapEdge; angle: number }>>();
  for (const node of nodes) {
    adj.set(node.id, []);
  }

  for (const edge of edges) {
    const a = nodeMap.get(edge.from);
    const b = nodeMap.get(edge.to);
    if (!a || !b) continue;
    adj.get(a.id)?.push({ edge, angle: Math.atan2(b.y - a.y, b.x - a.x) });
    adj.get(b.id)?.push({ edge, angle: Math.atan2(a.y - b.y, a.x - b.x) });
  }

  const warnings: ProceduralRoadMeshData['warnings'] = [];
  const intersectionCores: ProceduralRoadMeshData['intersectionCores'] = [];

  for (const node of nodes) {
    const list = adj.get(node.id) ?? [];
    if (list.length < 2) continue;
    list.sort((a, b) => a.angle - b.angle);

    let maxHalf = 0;
    for (let i = 0; i < list.length; i++) {
      const cur = list[i];
      const next = list[(i + 1) % list.length];
      let diff = next.angle - cur.angle;
      if (diff <= 0) diff += Math.PI * 2;
      if (diff < Math.PI / 6) {
        warnings.push({
          code: 'ACUTE_INTERSECTION',
          nodeId: node.id,
          x: node.x,
          y: node.y,
        });
      }
      const w = ROAD_WIDTH_METERS[cur.edge.roadProfile] * 0.5 + SIDEWALK_WIDTH_METERS[cur.edge.sidewalkLeft];
      if (w > maxHalf) maxHalf = w;
    }

    const poly: Array<[number, number]> = [];
    for (const item of list) {
      poly.push([
        node.x + Math.cos(item.angle) * maxHalf,
        node.y + Math.sin(item.angle) * maxHalf,
      ]);
    }
    intersectionCores.push({ nodeId: node.id, polygon: poly });
  }

  const roadVerts: number[] = [];
  const sidewalkVerts: number[] = [];
  const lineVerts: number[] = [];
  const decals: ProceduralRoadMeshData['layer3DecalPlacements'] = [];
  const props: ProceduralRoadMeshData['layer4PropPlacements'] = [];

  // 交差点コアポリゴンを三角形分割して Layer 1 へ追加（交差点でのメッシュ破綻を防止）
  for (const core of intersectionCores) {
    const centerNode = nodeMap.get(core.nodeId);
    if (!centerNode || core.polygon.length < 3) continue;
    const connectedEdges = adj.get(centerNode.id) ?? [];
    const allViaduct = connectedEdges.length > 0 && connectedEdges.every((c) => c.edge.elevationMode === 'viaduct');
    const groundZ =
      terrainCells && chunksX ? evaluateTerrainElevation(terrainCells, chunksX, centerNode.x, centerNode.y).z : centerNode.z;
    const cz = groundZ + (allViaduct ? VIADUCT_HEIGHT_OFFSET_METERS : 0) + 0.26;
    for (let i = 0; i < core.polygon.length; i++) {
      const p1 = core.polygon[i];
      const p2 = core.polygon[(i + 1) % core.polygon.length];
      roadVerts.push(centerNode.x, cz, centerNode.y, p1[0], cz, p1[1], p2[0], cz, p2[1]);
    }
  }

  for (const node of nodes) {
    if (node.override === 'scramble') {
      decals.push({
        kind: 'scramble_crosswalk',
        x: node.x,
        y: node.y,
        z: node.z + 0.03,
        angle: 0,
      });
    }
  }

  for (const edge of edges) {
    const a = nodeMap.get(edge.from);
    const b = nodeMap.get(edge.to);
    if (!a || !b) continue;

    if (edge.from === edge.to) {
      warnings.push({
        code: 'SELF_LOOP_EDGE',
        edgeId: edge.id,
        x: a.x,
        y: a.y,
      });
      continue;
    }

    const chordLen = Math.hypot(b.x - a.x, b.y - a.y);
    if (
      (edge.roadProfile === 'R3_4L_MED' || edge.roadProfile === 'R4_6L_MED') &&
      edge.medianStyle !== 'none' &&
      chordLen < 20
    ) {
      warnings.push({
        code: 'SHORT_MEDIAN_FALLBACK',
        edgeId: edge.id,
        x: (a.x + b.x) * 0.5,
        y: (a.y + b.y) * 0.5,
      });
    }

    if (edge.geometryType === 'spline' && edge.controlPoints.length > 0) {
      const ctrl = edge.controlPoints[0];
      const v1x = ctrl[0] - a.x;
      const v1y = ctrl[1] - a.y;
      const v2x = b.x - ctrl[0];
      const v2y = b.y - ctrl[1];
      const l1 = Math.hypot(v1x, v1y);
      const l2 = Math.hypot(v2x, v2y);
      const minRadius = ROAD_WIDTH_METERS[edge.roadProfile] * 0.5 + 3.0;
      if (l1 < minRadius || l2 < minRadius) {
        warnings.push({
          code: 'SHARP_CURVE',
          edgeId: edge.id,
          x: ctrl[0],
          y: ctrl[1],
        });
      }
    }

    const pts = sampleEdgePoints(edge, a, b, terrainCells, chunksX);
    const roadHalfW = ROAD_WIDTH_METERS[edge.roadProfile] * 0.5;
    const swLeftW = SIDEWALK_WIDTH_METERS[edge.sidewalkLeft];
    const swRightW = SIDEWALK_WIDTH_METERS[edge.sidewalkRight];
    const totalHalfW = roadHalfW + Math.max(swLeftW, swRightW);

    const resolveSurfaceZ: VertexZResolver = (wx, wy, fallbackZ) => {
      const groundZ = terrainCells && chunksX ? evaluateTerrainElevation(terrainCells, chunksX, wx, wy).z : fallbackZ;
      if (edge.elevationMode === 'viaduct') return groundZ + VIADUCT_HEIGHT_OFFSET_METERS;
      if (edge.elevationMode === 'custom') return edge.customHeightMeters ?? fallbackZ;
      return groundZ;
    };

    for (let i = 0; i < pts.length - 1; i++) {
      const [ax, ay, az] = pts[i];
      const [bx, by, bz] = pts[i + 1];
      // Layer 1: 車道本体 (4頂点それぞれが斜面標高に追従し +0.25m で地形埋没を防止)
      pushQuad(roadVerts, ax, ay, az, bx, by, bz, roadHalfW, 0.25, resolveSurfaceZ);
      // Layer 1b: 左右歩道（縁石段差 +0.32m）
      pushOffsetQuad(
        sidewalkVerts,
        ax,
        ay,
        az,
        bx,
        by,
        bz,
        roadHalfW + swLeftW * 0.5,
        swLeftW * 0.5,
        0.32,
        resolveSurfaceZ,
      );
      pushOffsetQuad(
        sidewalkVerts,
        ax,
        ay,
        az,
        bx,
        by,
        bz,
        -(roadHalfW + swRightW * 0.5),
        swRightW * 0.5,
        0.32,
        resolveSurfaceZ,
      );

      // Layer 2: 左右路肩実線 (+0.35m)
      const edgeLineOffset = Math.max(1.2, roadHalfW - 0.35);
      pushOffsetQuad(lineVerts, ax, ay, az, bx, by, bz, edgeLineOffset, 0.09, 0.35, resolveSurfaceZ);
      pushOffsetQuad(lineVerts, ax, ay, az, bx, by, bz, -edgeLineOffset, 0.09, 0.35, resolveSurfaceZ);

      // R3/R4 中央分離帯付きの場合は中央に複線実線
      if (edge.roadProfile === 'R3_4L_MED' || edge.roadProfile === 'R4_6L_MED') {
        pushOffsetQuad(lineVerts, ax, ay, az, bx, by, bz, 0.55, 0.1, 0.35, resolveSurfaceZ);
        pushOffsetQuad(lineVerts, ax, ay, az, bx, by, bz, -0.55, 0.1, 0.35, resolveSurfaceZ);
      }
    }

    // Layer 2: 中央車線破線・複数車線破線
    if (edge.roadProfile === 'R1_2L' || edge.roadProfile === 'R2_4L') {
      pushDashedLine(lineVerts, pts, 0, 0.1, 0.35, 3.0, 3.0, resolveSurfaceZ);
    }
    if (edge.roadProfile === 'R2_4L' || edge.roadProfile === 'R3_4L_MED' || edge.roadProfile === 'R4_6L_MED') {
      const laneOff = roadHalfW * 0.5;
      pushDashedLine(lineVerts, pts, laneOff, 0.08, 0.35, 3.0, 3.0, resolveSurfaceZ);
      pushDashedLine(lineVerts, pts, -laneOff, 0.08, 0.35, 3.0, 3.0, resolveSurfaceZ);
    }

    const startAngle = Math.atan2(pts[1][1] - pts[0][1], pts[1][0] - pts[0][0]);
    const endIdx = pts.length - 1;
    const endAngle = Math.atan2(pts[endIdx - 1][1] - pts[endIdx][1], pts[endIdx - 1][0] - pts[endIdx][0]);
    const edgeLen = Math.hypot(b.x - a.x, b.y - a.y);

    if (a.override !== 'no_crosswalk' && edgeLen > roadHalfW * 2 + 8) {
      const cwDist = roadHalfW + 2.2;
      const cwX = a.x + Math.cos(startAngle) * cwDist;
      const cwY = a.y + Math.sin(startAngle) * cwDist;
      decals.push({
        kind: 'crosswalk',
        x: cwX,
        y: cwY,
        z: resolveSurfaceZ(cwX, cwY, a.z),
        angle: startAngle,
        width: roadHalfW * 1.9,
      });
      const slDist = cwDist + 3.2;
      const leftOffset = roadHalfW * 0.48;
      const slX = a.x + Math.cos(startAngle) * slDist + Math.cos(startAngle - Math.PI / 2) * leftOffset;
      const slY = a.y + Math.sin(startAngle) * slDist + Math.sin(startAngle - Math.PI / 2) * leftOffset;
      decals.push({
        kind: 'stop_line',
        x: slX,
        y: slY,
        z: resolveSurfaceZ(slX, slY, a.z),
        angle: startAngle,
        width: roadHalfW * 0.85,
      });
    }

    if (b.override !== 'no_crosswalk' && edgeLen > roadHalfW * 2 + 8) {
      const cwDist = roadHalfW + 2.2;
      const cwX = b.x + Math.cos(endAngle) * cwDist;
      const cwY = b.y + Math.sin(endAngle) * cwDist;
      decals.push({
        kind: 'crosswalk',
        x: cwX,
        y: cwY,
        z: resolveSurfaceZ(cwX, cwY, b.z),
        angle: endAngle,
        width: roadHalfW * 1.9,
      });
      const slDist = cwDist + 3.2;
      const leftOffset = roadHalfW * 0.48;
      const slX = b.x + Math.cos(endAngle) * slDist + Math.cos(endAngle - Math.PI / 2) * leftOffset;
      const slY = b.y + Math.sin(endAngle) * slDist + Math.sin(endAngle - Math.PI / 2) * leftOffset;
      decals.push({
        kind: 'stop_line',
        x: slX,
        y: slY,
        z: resolveSurfaceZ(slX, slY, b.z),
        angle: endAngle,
        width: roadHalfW * 0.85,
      });
    }

    if (a.hasTrafficLight) {
      props.push({
        assetId: 'traffic_light_standard',
        x: a.x + Math.cos(startAngle + Math.PI / 2) * totalHalfW,
        y: a.y + Math.sin(startAngle + Math.PI / 2) * totalHalfW,
        z: a.z,
        angle: startAngle,
      });
    }
  }

  return {
    layer1RoadVertices: new Float32Array(roadVerts),
    layer1SidewalkVertices: new Float32Array(sidewalkVerts),
    layer2LineVertices: new Float32Array(lineVerts),
    layer3DecalPlacements: decals,
    layer4PropPlacements: props,
    intersectionCores,
    warnings,
  };
}
