import type { MapEdge, MapNode, RoadProfileId, SidewalkPatternId } from '../schema/mapSchema';

export interface ProceduralRoadMeshData {
  layer1RoadVertices: Float32Array;
  layer2LineVertices: Float32Array;
  layer3DecalPlacements: Array<{ kind: string; x: number; y: number; z: number; angle: number }>;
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

function sampleEdgePoints(
  edge: MapEdge,
  fromNode: MapNode,
  toNode: MapNode,
): Array<[number, number, number]> {
  if (edge.geometryType === 'spline' && edge.controlPoints.length > 0) {
    const ctrl = edge.controlPoints[0];
    const pts: Array<[number, number, number]> = [];
    const steps = 8;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const inv = 1 - t;
      const x = inv * inv * fromNode.x + 2 * inv * t * ctrl[0] + t * t * toNode.x;
      const y = inv * inv * fromNode.y + 2 * inv * t * ctrl[1] + t * t * toNode.y;
      const z = fromNode.z + (toNode.z - fromNode.z) * t;
      pts.push([x, y, z]);
    }
    return pts;
  }
  const pts: Array<[number, number, number]> = [[fromNode.x, fromNode.y, fromNode.z]];
  for (let i = 0; i < edge.controlPoints.length; i++) {
    const t = (i + 1) / (edge.controlPoints.length + 1);
    const z = fromNode.z + (toNode.z - fromNode.z) * t;
    pts.push([edge.controlPoints[i][0], edge.controlPoints[i][1], z]);
  }
  pts.push([toNode.x, toNode.y, toNode.z]);
  return pts;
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
): void {
  const dx = bx - ax;
  const dy = by - ay;
  const len = Math.hypot(dx, dy) || 1;
  const nx = (-dy / len) * halfW;
  const ny = (dx / len) * halfW;

  arr.push(ax + nx, az, ay + ny, ax - nx, az, ay - ny, bx + nx, bz, by + ny);
  arr.push(ax - nx, az, ay - ny, bx - nx, bz, by - ny, bx + nx, bz, by + ny);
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
  const lineVerts: number[] = [];
  const decals: ProceduralRoadMeshData['layer3DecalPlacements'] = [];
  const props: ProceduralRoadMeshData['layer4PropPlacements'] = [];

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

    const pts = sampleEdgePoints(edge, a, b);
    const totalHalfW =
      ROAD_WIDTH_METERS[edge.roadProfile] * 0.5 +
      Math.max(SIDEWALK_WIDTH_METERS[edge.sidewalkLeft], SIDEWALK_WIDTH_METERS[edge.sidewalkRight]);

    for (let i = 0; i < pts.length - 1; i++) {
      const [ax, ay, az] = pts[i];
      const [bx, by, bz] = pts[i + 1];
      pushQuad(roadVerts, ax, ay, az + 0.08, bx, by, bz + 0.08, totalHalfW);
      pushQuad(lineVerts, ax, ay, az + 0.14, bx, by, bz + 0.14, 0.18);
    }

    const startAngle = Math.atan2(pts[1][1] - pts[0][1], pts[1][0] - pts[0][0]);
    if (a.override !== 'no_crosswalk') {
      decals.push({
        kind: 'crosswalk',
        x: a.x + Math.cos(startAngle) * (ROAD_WIDTH_METERS[edge.roadProfile] * 0.5 + 2.0),
        y: a.y + Math.sin(startAngle) * (ROAD_WIDTH_METERS[edge.roadProfile] * 0.5 + 2.0),
        z: a.z + 0.03,
        angle: startAngle,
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
    layer2LineVertices: new Float32Array(lineVerts),
    layer3DecalPlacements: decals,
    layer4PropPlacements: props,
    intersectionCores,
    warnings,
  };
}
