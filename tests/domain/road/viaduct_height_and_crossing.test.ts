// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { buildRoadNetworkGeometry } from '../../../src/domain/road/roadNetwork';
import {
  computeViaductCrossingRaises,
  normalizeViaductHeight,
  viaductCrossingRaiseAt,
} from '../../../src/domain/road/viaductHeight';
import { getProjectWalkSurface } from '../../../src/domain/road/walkSurface';
import type { MapEdge, MapNode, MapProject } from '../../../src/domain/schema/mapSchema';
import { EditorLayerController } from '../../../src/editor/EditorLayerController';
import { MapEditorStore } from '../../../src/editor/MapEditorStore';
import { renderSelectionDetail } from '../../../src/editor/SelectionDetailPanel';

/**
 * 高架橋テスト用ベースプロジェクトを作成する
 * @param nodes ノード
 * @param edges エッジ
 * @returns MapProject
 */
function createViaductProject(nodes: MapNode[], edges: MapEdge[]): MapProject {
  return {
    version: '3.0',
    spec: {
      id: 'viaduct_test',
      name: '高架テスト',
      description: '',
      chunksX: 2,
      chunksY: 2,
      seed: 1,
      hasCircularTrain: false,
      biomes: [{ id: 'shibuya_neon', name: '渋谷', color: '#ec4899', carDensity: 0, civilianCount: 0 }],
    },
    nodes,
    edges,
    zoningAreas: [],
    terrainCells: Array.from({ length: 2 * 2 * 64 }, () => ({ z: 0, slopeEast: true, slopeSouth: true })),
    objects: [],
  };
}

/**
 * テスト用エッジ生成
 * @param id ID
 * @param kind 種別
 * @param from 始点
 * @param to 終点
 * @param extra 追加プロパティ
 * @returns MapEdge
 */
function vEdge(id: string, kind: MapEdge['kind'], from: string, to: string, extra: Partial<MapEdge> = {}): MapEdge {
  return {
    id,
    kind,
    from,
    to,
    geometryType: 'line',
    controlPoints: [],
    elevationMode: 'viaduct',
    roadProfile: 'R2_4L',
    medianStyle: 'none',
    sidewalkLeft: 'S1_STANDARD',
    sidewalkRight: 'S1_STANDARD',
    ...extra,
  };
}

describe('高架橋の標高10m区切りと異種高架の立体交差 (+10m)', () => {
  it('normalizeViaductHeight は最小 10m・10m 区切り（10〜60m）へ正規化する', () => {
    expect(normalizeViaductHeight(undefined)).toBe(10);
    expect(normalizeViaductHeight(0)).toBe(10);
    expect(normalizeViaductHeight(5)).toBe(10);
    expect(normalizeViaductHeight(14)).toBe(10);
    expect(normalizeViaductHeight(15)).toBe(20);
    expect(normalizeViaductHeight(30)).toBe(30);
    expect(normalizeViaductHeight(100)).toBe(60);
  });

  it('viaductHeightMeters を 20m / 30m に設定すると路面・床版・取付道路がその高さになる', () => {
    const nodes: MapNode[] = [
      { id: 'n1', x: 0, y: 100, z: 0 },
      { id: 'n2', x: 100, y: 100, z: 0 },
      { id: 'n3', x: 200, y: 100, z: 0 },
    ];
    const edges: MapEdge[] = [
      vEdge('e_viaduct', 'road', 'n1', 'n2', { viaductHeightMeters: 20 }),
      vEdge('e_ramp', 'road', 'n2', 'n3', { elevationMode: 'ramp' }),
    ];
    const proj = createViaductProject(nodes, edges);
    const walk = getProjectWalkSurface(proj);

    // 高架中心 (50, 100) は 20m (+路面オフセット 0.05m) 付近
    const hViaduct = walk.heightAtForZ!(50, 100, 20);
    expect(hViaduct).not.toBeNull();
    expect(hViaduct!).toBeCloseTo(20.05, 1);

    // 取付道路はトリム後の区間（n2 の口元 102 〜 n3 = 200。度数 2 の継ぎ目で 2m トリム）で 20m → 0m。中点 (151, 100) は 10m 付近（road_geometry_and_junction §9.1）
    const hRamp = walk.heightAtForZ!(151, 100, 10);
    expect(hRamp).not.toBeNull();
    expect(hRamp!).toBeCloseTo(10.05, 1);
  });

  it('エディタで高架橋を選択すると最小10m・10m区切りの高さ変更 UI が表示され、変更できる', () => {
    const nodes: MapNode[] = [
      { id: 'n1', x: 0, y: 100, z: 0 },
      { id: 'n2', x: 200, y: 100, z: 0 },
    ];
    const edges: MapEdge[] = [vEdge('e1', 'road', 'n1', 'n2')];
    const proj = createViaductProject(nodes, edges);
    const store = new MapEditorStore(proj);
    const ctrl = new EditorLayerController(store);
    ctrl.selection.setActiveLayer('graph');
    ctrl.selection.selectGraphItemById({ kind: 'edge', id: 'e1' });

    const panel = document.createElement('div');
    document.body.appendChild(panel);
    renderSelectionDetail(panel, ctrl.selection.getSelectedItem(), ctrl, () => {});

    const sel = panel.querySelector<HTMLSelectElement>('#detail-edge-viaduct-height');
    expect(sel).not.toBeNull();
    expect(sel!.value).toBe('10');
    expect(Array.from(sel!.options).map((o) => o.value)).toEqual(['10', '20', '30', '40', '50', '60']);

    sel!.value = '30';
    sel!.dispatchEvent(new Event('change'));
    expect(store.getProject().edges[0].viaductHeightMeters).toBe(30);
    panel.remove();
  });

  it('グラフ線の種類 (kind) が異なる高架橋同士が交差するとき、片方を更に +10m 嵩上げして立体交差する', () => {
    const nodes: MapNode[] = [
      { id: 'r1', x: 0, y: 150, z: 0 },
      { id: 'r2', x: 300, y: 150, z: 0 },
      { id: 't1', x: 150, y: 0, z: 0 },
      { id: 't2', x: 150, y: 300, z: 0 },
    ];
    const edges: MapEdge[] = [
      vEdge('e_road', 'road', 'r1', 'r2', { viaductHeightMeters: 10 }),
      vEdge('e_rail', 'rail', 't1', 't2', { viaductHeightMeters: 10 }),
    ];
    const raises = computeViaductCrossingRaises(nodes, edges);
    // road (優先度 2) > rail (優先度 0) なので e_road 側が (150, 150) で +10m 嵩上げされる
    expect(raises.get('e_road')?.length).toBe(1);
    expect(raises.get('e_rail')).toBeUndefined();
    expect(viaductCrossingRaiseAt(raises.get('e_road'), [150, 150])).toBeCloseTo(10, 5);

    const proj = createViaductProject(nodes, edges);
    const geom = buildRoadNetworkGeometry(nodes, edges, proj.terrainCells, 2);
    // 道路メッシュと鉄道の立体交差が実際に +10m 離れているか walkSurface で確認
    const walk = getProjectWalkSurface(proj);
    const roadZAtCross = walk.heightAtForZ!(150, 150, 20);
    expect(roadZAtCross).not.toBeNull();
    expect(roadZAtCross!).toBeCloseTo(20.05, 1);
    expect(geom.viaductStructureVertices.length).toBeGreaterThan(0);
  });

  it('既に高さが 10m 以上異なる異種高架交差では追加の嵩上げを行わない', () => {
    const nodes: MapNode[] = [
      { id: 'r1', x: 0, y: 150, z: 0 },
      { id: 'r2', x: 300, y: 150, z: 0 },
      { id: 't1', x: 150, y: 0, z: 0 },
      { id: 't2', x: 150, y: 300, z: 0 },
    ];
    const edges: MapEdge[] = [
      vEdge('e_road', 'road', 'r1', 'r2', { viaductHeightMeters: 10 }),
      vEdge('e_rail', 'rail', 't1', 't2', { viaductHeightMeters: 20 }),
    ];
    const raises = computeViaductCrossingRaises(nodes, edges);
    expect(raises.size).toBe(0);
  });
});
