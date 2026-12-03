import { pointAtDistance, polylineLength } from '../road/centerline';
import { ROAD_WIDTH_METERS } from '../road/profiles';
import { getProjectTerrainSurface } from '../road/roadCorridor';
import { getCachedRoadLayout } from '../road/roadLayout';
import type { MapObjectPlacement, MapProject } from '../schema/mapSchema';

type RoadLayout = ReturnType<typeof getCachedRoadLayout>;

/**
 * 処理名: 地形標高取得
 *
 * 処理概要:
 * 地形セルがあれば指定座標の地面標高を評価し、無ければ 0 を返す
 *
 * 実装理由:
 * エディタ一括配置オブジェクトの z を地面に合わせるため
 * @param project 対象マップ
 * @param x ワールド X (m)
 * @param y ワールド Y (m)
 * @returns 地面標高 (m)
 */
function groundZAt(project: MapProject, x: number, y: number): number {
  return project.terrainCells.length > 0 ? getProjectTerrainSurface(project).evaluate(x, y).z : 0;
}

/**
 * 処理名: 沿道オブジェクト配置基準の算出
 *
 * 処理概要:
 * 地上道路エッジの中心線の弧長中点・左法線・道路端からのオフセットを求める
 *
 * 実装理由:
 * エディタの一括配置ボタンで道路沿いに街灯・自販機・武器アイテムを並べるため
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
 * 処理名: 手動オブジェクト一括配置テンプレート生成
 *
 * 処理概要:
 * 信号付きノードへの信号機と、地上道路エッジ中点左右への街灯・自販機・武器アイテム配置案を生成する
 *
 * 実装理由:
 * ゲーム本体での自動生成を廃止し、エディタの Object レイヤーから手動オブジェクトとして一括配置できるようにするため
 * @param project 対象マップ
 * @returns 一括配置するオブジェクト一覧
 */
export function generateDefaultWorldObjects(project: MapProject): MapObjectPlacement[] {
  const placements: MapObjectPlacement[] = [];
  for (const n of project.nodes) {
    if (!n.hasTrafficLight) continue;
    const x = Math.round(n.x + 8);
    const y = Math.round(n.y + 8);
    placements.push({
      id: `bulk_tl_${n.id}`,
      kind: 'traffic_light',
      x,
      y,
      z: Math.max(n.z, groundZAt(project, x, y)),
      rotationRad: 0,
      heightMode: 'terrain',
    });
  }
  const nodeMap = new Map(project.nodes.map((n) => [n.id, n]));
  const layout = getCachedRoadLayout(project.nodes, project.edges);
  for (const edge of project.edges) {
    const anchor = roadsideAnchor(edge, nodeMap, layout);
    if (!anchor) continue;
    const { midX, midY, nx, ny, offset } = anchor;
    const lx = Math.round(midX + nx * offset);
    const ly = Math.round(midY + ny * offset);
    placements.push({
      id: `bulk_lamp_${edge.id}`,
      kind: 'lamp',
      x: lx,
      y: ly,
      z: groundZAt(project, lx, ly),
      rotationRad: Math.atan2(-ny, -nx),
      heightMode: 'terrain',
    });
    const vx = Math.round(midX - nx * offset);
    const vy = Math.round(midY - ny * offset);
    placements.push({
      id: `bulk_vend_${edge.id}`,
      kind: 'vending',
      x: vx,
      y: vy,
      z: groundZAt(project, vx, vy),
      rotationRad: Math.atan2(ny, nx),
      heightMode: 'terrain',
    });
    const px = Math.round(midX + nx * (offset + 2.5));
    const py = Math.round(midY + ny * (offset + 2.5));
    placements.push({
      id: `bulk_pk_${edge.id}`,
      kind: 'pickup_weapon',
      x: px,
      y: py,
      z: groundZAt(project, px, py),
      rotationRad: 0,
      heightMode: 'terrain',
      weaponId: 'pistol',
    });
  }
  return placements;
}

/**
 * 処理名: ワールド配置オブジェクト解決
 *
 * 処理概要:
 * マッププロジェクトに定義された手動配置オブジェクト一覧を返す
 *
 * 実装理由:
 * 自動生成オブジェクトを廃止し、2D 編集・3D 簡易プレビュー・実ゲームプレビューの 3 環境で
 * 同一の配置オブジェクト一覧を単一ソースとして参照するため
 * @param project 対象マップ
 * @returns 配置オブジェクト一覧
 */
export function resolveWorldObjects(project: MapProject): MapObjectPlacement[] {
  return [...(project.objects ?? [])];
}
