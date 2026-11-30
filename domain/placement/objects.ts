import type { MapObjectPlacement, MapProject, RoadProfileId } from '../schema/mapSchema';
import { evaluateTerrainElevation } from '../terrain/terrain';

const ROAD_WIDTH_METERS: Record<RoadProfileId, number> = {
  R1_2L: 6.5,
  R2_4L: 13.0,
  R3_4L_MED: 16.0,
  R4_6L_MED: 22.5,
};

/**
 * 2D 編集・3D 簡易プレビュー・実ゲームプレビューの 3 環境で共有する
 * 配置オブジェクト（手動配置 + 道路沿い自動生成の街灯・自販機・信号・アイテム位置）を単一ソースで解決する。
 */
export function resolveWorldObjects(project: MapProject): MapObjectPlacement[] {
  const suppressed = new Set(project.suppressedObjectIds ?? []);
  const results: MapObjectPlacement[] = [...(project.objects ?? [])];
  const nodeMap = new Map(project.nodes.map((n) => [n.id, n]));

  const pushAuto = (obj: MapObjectPlacement) => {
    if (!suppressed.has(obj.id)) {
      results.push(obj);
    }
  };

  const getGroundZ = (x: number, y: number) =>
    project.terrainCells.length > 0
      ? evaluateTerrainElevation(project.terrainCells, project.chunksX, x, y).z
      : 0;

  for (const n of project.nodes) {
    if (n.hasTrafficLight) {
      pushAuto({
        id: `auto_tl_${n.id}`,
        kind: 'traffic_light',
        x: Math.round(n.x + 8),
        y: Math.round(n.y + 8),
        z: Math.max(n.z, getGroundZ(n.x + 8, n.y + 8)),
      });
    }
  }

  for (const edge of project.edges) {
    if (edge.kind !== 'road' || edge.elevationMode === 'viaduct') continue;
    const a = nodeMap.get(edge.from);
    const b = nodeMap.get(edge.to);
    if (!a || !b) continue;
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len = Math.hypot(dx, dy);
    if (len < 15) continue;

    const nx = -dy / len;
    const ny = dx / len;
    const midX =
      edge.geometryType === 'spline' && edge.controlPoints.length > 0
        ? 0.25 * a.x + 0.5 * edge.controlPoints[0][0] + 0.25 * b.x
        : (a.x + b.x) * 0.5;
    const midY =
      edge.geometryType === 'spline' && edge.controlPoints.length > 0
        ? 0.25 * a.y + 0.5 * edge.controlPoints[0][1] + 0.25 * b.y
        : (a.y + b.y) * 0.5;
    const offset = ROAD_WIDTH_METERS[edge.roadProfile] * 0.5 + 2.0;

    const lx = Math.round(midX + nx * offset);
    const ly = Math.round(midY + ny * offset);
    pushAuto({ id: `auto_lamp_${edge.id}`, kind: 'lamp', x: lx, y: ly, z: getGroundZ(lx, ly) });

    const vx = Math.round(midX - nx * offset);
    const vy = Math.round(midY - ny * offset);
    pushAuto({ id: `auto_vend_${edge.id}`, kind: 'vending', x: vx, y: vy, z: getGroundZ(vx, vy) });

    const px = Math.round(midX + nx * (offset + 2.5));
    const py = Math.round(midY + ny * (offset + 2.5));
    pushAuto({ id: `auto_pk_${edge.id}`, kind: 'pickup_weapon', x: px, y: py, z: getGroundZ(px, py) });
  }

  return results;
}
