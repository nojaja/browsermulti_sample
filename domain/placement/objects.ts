import { pointAtDistance, polylineLength } from '../road/centerline';
import { ROAD_WIDTH_METERS } from '../road/profiles';
import { getCachedRoadLayout } from '../road/roadLayout';
import type { MapObjectPlacement, MapProject } from '../schema/mapSchema';
import { evaluateTerrainElevation } from '../terrain/terrain';

type RoadLayout = ReturnType<typeof getCachedRoadLayout>;

/**
 * 処理名: 地形標高取得
 *
 * 処理概要:
 * 地形セルがあれば指定座標の地面標高を評価し、無ければ 0 を返す
 *
 * 実装理由:
 * 自動配置オブジェクトの z を地面に合わせるため、地形の有無による分岐を一か所にまとめる
 * @param project 対象マップ
 * @param x ワールド X (m)
 * @param y ワールド Y (m)
 * @returns 地面標高 (m)
 */
function groundZAt(project: MapProject, x: number, y: number): number {
  return project.terrainCells.length > 0 ? evaluateTerrainElevation(project.terrainCells, project.chunksX, x, y).z : 0;
}

/**
 * 処理名: 信号機の自動配置
 *
 * 処理概要:
 * 信号付きノードごとに、交差点角 (+8m, +8m) へ信号機を置く
 *
 * 実装理由:
 * 3 環境で同じ信号位置を得るため、ノード定義から決定論的に生成する
 * @param project 対象マップ
 * @returns 自動生成した信号機の配置
 */
function autoTrafficLights(project: MapProject): MapObjectPlacement[] {
  return project.nodes
    .filter((n) => n.hasTrafficLight)
    .map((n) => ({
      id: `auto_tl_${n.id}`,
      kind: 'traffic_light' as const,
      x: Math.round(n.x + 8),
      y: Math.round(n.y + 8),
      z: Math.max(n.z, groundZAt(project, n.x + 8, n.y + 8)),
    }));
}

/**
 * 処理名: 沿道オブジェクト配置基準の算出
 *
 * 処理概要:
 * 地上道路エッジの中心線の弧長中点・左法線・道路端からのオフセットを求める
 *
 * 実装理由:
 * 見た目の道路と同じ中心線（単一ソース）に沿って沿道オブジェクトを置くため。
 * 高架・短すぎる区間・中心線未生成のエッジは対象外とする
 * @param edge 対象エッジ
 * @param nodeMap ノード ID からノードへの対応
 * @param layout 道路レイアウト
 * @returns 配置基準（対象外の場合は null）
 */
function roadsideAnchor(
  edge: MapProject['edges'][number],
  nodeMap: Map<string, MapProject['nodes'][number]>,
  layout: RoadLayout,
): { midX: number; midY: number; nx: number; ny: number; offset: number } | null {
  if (edge.kind !== 'road' || edge.elevationMode === 'viaduct') return null;
  const a = nodeMap.get(edge.from);
  const b = nodeMap.get(edge.to);
  if (!a || !b || Math.hypot(b.x - a.x, b.y - a.y) < 15) return null;
  const centerline = layout.edges.get(edge.id)?.centerline;
  if (!centerline) return null;
  const mid = pointAtDistance(centerline, polylineLength(centerline) * 0.5);
  return {
    midX: mid.point[0],
    midY: mid.point[1],
    nx: -mid.tangent[1],
    ny: mid.tangent[0],
    offset: ROAD_WIDTH_METERS[edge.roadProfile] * 0.5 + 2.0,
  };
}

/**
 * 処理名: 沿道オブジェクトの自動配置
 *
 * 処理概要:
 * 地上道路エッジの中点の左側に街灯・武器アイテム、右側に自販機を置く
 *
 * 実装理由:
 * 手動配置が無くても道路沿いに最低限の街並み・アイテムを用意するため
 * @param project 対象マップ
 * @returns 自動生成した沿道オブジェクトの配置
 */
function autoRoadsideObjects(project: MapProject): MapObjectPlacement[] {
  const nodeMap = new Map(project.nodes.map((n) => [n.id, n]));
  const layout = getCachedRoadLayout(project.nodes, project.edges);
  const placements: MapObjectPlacement[] = [];
  for (const edge of project.edges) {
    const anchor = roadsideAnchor(edge, nodeMap, layout);
    if (!anchor) continue;
    const { midX, midY, nx, ny, offset } = anchor;
    const lx = Math.round(midX + nx * offset);
    const ly = Math.round(midY + ny * offset);
    placements.push({ id: `auto_lamp_${edge.id}`, kind: 'lamp', x: lx, y: ly, z: groundZAt(project, lx, ly) });
    const vx = Math.round(midX - nx * offset);
    const vy = Math.round(midY - ny * offset);
    placements.push({ id: `auto_vend_${edge.id}`, kind: 'vending', x: vx, y: vy, z: groundZAt(project, vx, vy) });
    const px = Math.round(midX + nx * (offset + 2.5));
    const py = Math.round(midY + ny * (offset + 2.5));
    placements.push({ id: `auto_pk_${edge.id}`, kind: 'pickup_weapon', x: px, y: py, z: groundZAt(project, px, py) });
  }
  return placements;
}

/**
 * 2D 編集・3D 簡易プレビュー・実ゲームプレビューの 3 環境で共有する
 * 配置オブジェクト（手動配置 + 道路沿い自動生成の街灯・自販機・信号・アイテム位置）を単一ソースで解決する。
 * @param project 対象マップ
 * @returns 手動配置と、抑制されていない自動配置を合わせた全オブジェクト
 */
export function resolveWorldObjects(project: MapProject): MapObjectPlacement[] {
  const suppressed = new Set(project.suppressedObjectIds ?? []);
  const auto = [...autoTrafficLights(project), ...autoRoadsideObjects(project)].filter((o) => !suppressed.has(o.id));
  return [...(project.objects ?? []), ...auto];
}
