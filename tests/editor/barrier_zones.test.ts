import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import { runLintMap } from '../../scripts/cli_pipeline';
import { isWorldPointBlockedByGraph } from '../../src/domain/placement/placement';
import { barrierRings, buildBarrierZones, findOpenBarrierNodes } from '../../src/domain/road/barrierZones';
import { resolveRoadLayout } from '../../src/domain/road/roadLayout';
import type { AssetManifest, MapEdge, MapNode, MapProject } from '../../src/domain/schema/mapSchema';
import { EditorLayerController } from '../../src/editor/EditorLayerController';
import { collectLinterIssues } from '../../src/editor/GraphEditOps';
import { MapEditorStore } from '../../src/editor/MapEditorStore';
import { MapCollisionQuery } from '../../src/game-app/game/systems/collision/MapCollisionQuery';
import { buildAnchors } from '../../src/map/runtime/RoadTopologyBuilder';
import { addWorldBorderWalls } from '../../src/map/scene/WorldBorder';
import { compileV3ProjectToCityMap } from '../../src/map/V3RuntimeBridge';
import { createTestMapProject } from '../helpers/world/testMapProject';

/** 四角い囲いの角（北西から時計回り） */
const CORNERS: MapNode[] = [
  { id: 'a', x: 40, y: 40, z: 0 },
  { id: 'b', x: 120, y: 40, z: 0 },
  { id: 'c', x: 120, y: 120, z: 0 },
  { id: 'd', x: 40, y: 120, z: 0 },
];

/**
 * 立入禁止の柵
 * @param from 始点
 * @param to 終点
 * @param patch 上書きする値
 * @returns 線
 */
function barrier(from: string, to: string, patch: Partial<MapEdge> = {}): MapEdge {
  return {
    id: `${from}${to}`,
    kind: 'barrier',
    from,
    to,
    geometryType: 'line',
    controlPoints: [],
    elevationMode: 'ground',
    roadProfile: 'R1_2L',
    medianStyle: 'none',
    sidewalkLeft: 'S1_STANDARD',
    sidewalkRight: 'S1_STANDARD',
    ...patch,
  };
}

/** 南の辺が南へ膨らむ曲線の、囲い終えた柵 */
const CLOSED = [
  barrier('a', 'b'),
  barrier('b', 'c'),
  barrier('c', 'd', { geometryType: 'spline', controlPoints: [[80, 160]] }),
  barrier('d', 'a'),
];

/**
 * 柵のあるマップ
 * @param edges 線
 * @returns マップ
 */
function projectWith(edges: MapEdge[]): MapProject {
  return { ...createTestMapProject({ nodes: CORNERS, edges }), tileRoles: {} };
}

/**
 * 囲いの柵（無ければ失敗させる）
 * @param edges 線
 * @returns 柵
 */
function zonesOf(edges: MapEdge[]) {
  const zones = buildBarrierZones(CORNERS, edges);
  if (!zones) throw new Error('柵がない');
  return zones;
}

describe('立入禁止の柵の範囲', () => {
  it('囲った内側と柵の線は通れず、外は通れる。曲線の膨らみも内側になる', () => {
    const zones = zonesOf(CLOSED);
    expect(zones.blocks(80, 80, 0.5)).toBe(true);
    expect(zones.blocks(80, 135, 0.5)).toBe(true);
    expect(zones.blocks(80, 145, 0.5)).toBe(false);
    expect(zones.blocks(39.6, 80, 0.5)).toBe(true);
    expect(zones.blocks(39, 80, 0.5)).toBe(false);
  });

  it('囲い終えていない柵は、線だけが通れない', () => {
    const zones = zonesOf(CLOSED.slice(0, 3));
    expect(zones.blocks(80, 80, 0.5)).toBe(false);
    expect(zones.blocks(80, 40.2, 0.5)).toBe(true);
    expect(buildBarrierZones(CORNERS, [])).toBeNull();
  });

  it('内側に入った物は、最も近い柵の外側へ半径だけ離して押し戻す', () => {
    const zones = zonesOf(CLOSED);
    expect(zones.pushOut(45, 80, 1)).toMatchObject({ x: 39, y: 80, nx: -1 });
    expect(zones.pushOut(39.5, 80, 1)).toMatchObject({ x: 39, y: 80, nx: -1 });
    expect(zones.pushOut(40, 80, 1)?.x).toBeLessThan(40);
    expect(zones.pushOut(30, 80, 1)).toBeNull();
  });
});

describe('斜めの柵で囲った範囲', () => {
  /** 三角形の囲い（画面上で時計回り） */
  const TRIANGLE: Array<[number, number]> = [
    [100, 100],
    [200, 150],
    [120, 260],
  ];
  const nodes = TRIANGLE.map(([x, y], i): MapNode => ({ id: `t${i}`, x, y, z: 0 }));
  const zones = buildBarrierZones(nodes, [barrier('t0', 't1'), barrier('t1', 't2'), barrier('t2', 't0')])!;
  const RADIUS = 9;

  /**
   * 三角形の内外と、辺の上で最も近い点を、辺ごとの式から求める
   * @param x X
   * @param y Y
   * @returns 内側か・最も近い点・距離
   */
  function nearestOf(x: number, y: number): { inside: boolean; hx: number; hy: number; dist: number } {
    const sides = TRIANGLE.map(([ax, ay], i) => {
      const [bx, by] = TRIANGLE[(i + 1) % 3];
      const [dx, dy] = [bx - ax, by - ay];
      const t = Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)));
      const [hx, hy] = [ax + dx * t, ay + dy * t];
      return { left: dx * (y - ay) - dy * (x - ax) > 0, hx, hy, dist: Math.hypot(x - hx, y - hy) };
    });
    const [near] = [...sides].sort((p, q) => p.dist - q.dist);
    return { ...near, inside: sides.every((s) => s.left) };
  }

  it('どの位置でも、内側か柵に触れる円だけを塞ぎ、最も近い柵の外側へ半径だけ離す', () => {
    const points = Array.from({ length: 35 * 50 }, (_, i) => ({
      x: 83 + (i % 35) * 4,
      y: 83 + Math.floor(i / 35) * 4,
    }));
    const near = points.map((p) => ({ ...p, ...nearestOf(p.x, p.y) }));
    const hits = near.filter((p) => p.inside || p.dist < RADIUS);
    const clear = near.filter((p) => !hits.includes(p));
    expect(hits.length).toBeGreaterThan(300);
    expect(clear.length).toBeGreaterThan(300);
    for (const { x, y } of clear) {
      expect(zones.blocks(x, y, RADIUS)).toBe(false);
      expect(zones.pushOut(x, y, RADIUS)).toBeNull();
    }
    for (const { x, y, inside, hx, hy, dist } of hits) {
      expect(zones.blocks(x, y, RADIUS)).toBe(true);
      const away = inside ? -1 : 1;
      const [nx, ny] = [((x - hx) / dist) * away, ((y - hy) / dist) * away];
      const push = zones.pushOut(x, y, RADIUS);
      expect(push?.nx).toBeCloseTo(nx, 6);
      expect(push?.ny).toBeCloseTo(ny, 6);
      expect(push?.x).toBeCloseTo(hx + nx * RADIUS, 6);
      expect(push?.y).toBeCloseTo(hy + ny * RADIUS, 6);
    }
  });

  it('柵の真上にいるときは、囲いの外接矩形の中心から離れる向きへ押し戻す', () => {
    const square = zonesOf([barrier('a', 'b'), barrier('b', 'c'), barrier('c', 'd'), barrier('d', 'a')]);
    // 中心は (80, 80)。(40, 50) からは (-4, -3) / 5 の向き
    const push = square.pushOut(40, 50, 5)!;
    expect([push.nx, push.ny]).toEqual([expect.closeTo(-0.8, 6), expect.closeTo(-0.6, 6)]);
    expect([push.x, push.y]).toEqual([expect.closeTo(36, 6), expect.closeTo(47, 6)]);
  });

  it('離れた囲いが 2 つあれば、それぞれの内側を塞ぎ、間は通れる', () => {
    const square = [barrier('a', 'b'), barrier('b', 'c'), barrier('c', 'd'), barrier('d', 'a')];
    const triangle = [barrier('t0', 't1'), barrier('t1', 't2'), barrier('t2', 't0')];
    const moved = nodes.map((n) => ({ ...n, x: n.x + 200 }));
    const both = buildBarrierZones([...CORNERS, ...moved], [...square, ...triangle])!;
    expect(both.blocks(80, 80, 1)).toBe(true);
    expect(both.blocks(340, 160, 1)).toBe(true);
    expect(both.blocks(200, 100, 1)).toBe(false);
    expect(both.pushOut(42, 80, 1)).toMatchObject({ x: 39, y: 80 });
    expect(both.pushOut(200, 100, 1)).toBeNull();
  });

  it('片方の端のノードが無い柵は、無いものとして扱う', () => {
    const broken = [barrier('a', 'missing'), barrier('missing', 'b')];
    expect(buildBarrierZones(CORNERS, broken)).toBeNull();
    expect(barrierRings(CORNERS, broken)).toEqual([]);
  });

  it('道路だけで囲った輪は、立入禁止の範囲にしない', () => {
    const roads = CLOSED.map((e): MapEdge => ({ ...e, kind: 'road' }));
    expect(buildBarrierZones(CORNERS, roads)).toBeNull();
    expect(barrierRings(CORNERS, roads)).toEqual([]);
  });
});

describe('立入禁止の柵の検査', () => {
  it('柵の端が開いていれば、エディタと lint:map の両方でエラーにする', () => {
    const open = projectWith(CLOSED.slice(0, 3));
    expect(findOpenBarrierNodes(open.nodes, open.edges).map((n) => n.id)).toEqual(['a', 'd']);
    const editorIssues = collectLinterIssues(open).filter((i) => i.code === 'BARRIER_NOT_CLOSED');
    expect(editorIssues).toMatchObject([
      { severity: 'error', x: 40, y: 40, target: { kind: 'node', id: 'a' } },
      { severity: 'error', x: 40, y: 120, target: { kind: 'node', id: 'd' } },
    ]);
    const cliIssues = runLintMap(open, {} as AssetManifest).filter((i) => i.severity === 'error');
    expect(cliIssues.map((i) => i.code)).toEqual(['BARRIER_NOT_CLOSED', 'BARRIER_NOT_CLOSED']);
  });

  it('囲い終えた柵は指摘しない', () => {
    const closed = projectWith(CLOSED);
    expect(collectLinterIssues(closed)).toEqual([]);
    expect(runLintMap(closed, {} as AssetManifest).filter((i) => i.severity === 'error')).toEqual([]);
  });
});

describe('立入禁止の柵のあるマップ', () => {
  const project = projectWith(CLOSED);

  it('道路の帯・交差点・建物の空きを作らない', () => {
    expect(resolveRoadLayout(project.nodes, project.edges).edges.size).toBe(0);
    const nodeMap = new Map(project.nodes.map((n) => [n.id, n]));
    expect(isWorldPointBlockedByGraph(project, nodeMap, 80, 40).blocked).toBe(false);
    expect(buildAnchors(project, { ts: 4, width: 64, height: 64 })).toEqual([]);
  });

  it('歩行者・Bot の通行判定で内側を塞ぎ、出現地点も置かない', () => {
    const map = compileV3ProjectToCityMap(project, 'shibuya');
    const query = new MapCollisionQuery(map, () => [], { terrain: null, random: vi.fn(() => 0) });
    expect(query.isPointBlocked(80, 80, 0.5, 0)).toBe(true);
    expect(query.isPointBlocked(41, 80, 0.5, 0)).toBe(true);
    expect(query.isPointBlocked(20, 80, 0.5, 0)).toBe(false);
    expect(map.spawnPoints.filter((p) => map.barriers?.blocks(p.x, p.y, 1))).toEqual([]);
  });

  it('エリア外の柵と同じ材質の帯を、地面の高さに沿って 1 メッシュで描く', () => {
    const world = new THREE.Group();
    addWorldBorderWalls(world, project, () => 3);
    const [wall] = world.children.filter((c) => c.name === 'barrierWall') as THREE.Mesh[];
    wall.geometry.computeBoundingBox();
    expect(wall.geometry.boundingBox?.min.toArray()).toEqual([40, -1, 40]);
    expect(wall.geometry.boundingBox?.max.y).toBe(35);
    expect(wall.geometry.boundingBox?.max.z).toBeCloseTo(140, 0);
    expect(wall.material).toMatchObject({ transparent: true, opacity: 0.48, side: THREE.DoubleSide });
    expect(wall.userData.noOcclusion).toBe(true);
  });
});

describe('エディタの立入禁止の柵', () => {
  it('直線・曲線で配置でき、始点へ戻すと囲い終わる。道路の線にはつながない', () => {
    // 線とノードの ID は時刻から作るので、1 本ごとに時刻を進める
    let now = 1000;
    vi.spyOn(Date, 'now').mockImplementation(() => ++now);
    const store = new MapEditorStore(createTestMapProject({ nodes: [], edges: [] }));
    const editor = new EditorLayerController(store);
    editor.selection.setActiveLayer('graph');
    editor.selection.setGraphEdgeKind('road');
    editor.selection.dragCreateEdge(10, 40, 40, 40);
    editor.selection.setGraphEdgeKind('barrier');
    editor.selection.setGraphConnectorType('line');
    expect(editor.selection.dragCreateEdge(40, 40, 120, 40)?.kind).toBe('barrier');
    editor.selection.dragCreateEdge(120, 40, 120, 120);
    editor.selection.setGraphConnectorType('spline');
    editor.selection.dragCreateEdge(120, 120, 40, 40);
    const { nodes, edges } = store.getProject();
    const barriers = edges.filter((e) => e.kind === 'barrier');
    expect(barriers.map((e) => e.geometryType)).toEqual(['line', 'line', 'spline']);
    expect(findOpenBarrierNodes(nodes, edges)).toEqual([]);
    const [road] = edges.filter((e) => e.kind === 'road');
    expect(barriers.flatMap((e) => [e.from, e.to])).not.toContain(road.to);
  });
});

describe('barrierRings', () => {
  it('線の並びと向きがばらばらでも 1 周の輪郭にし、囲い終えていない柵は含めない', () => {
    const edges = [barrier('a', 'b'), barrier('d', 'c'), barrier('c', 'b'), barrier('a', 'd')];
    const [ring, ...others] = barrierRings(CORNERS, edges);
    expect(others).toEqual([]);
    const distinct = ring.filter((p, i) => i === 0 || p.join() !== ring[i - 1].join());
    expect(distinct).toEqual([
      [40, 40],
      [120, 40],
      [120, 120],
      [40, 120],
      [40, 40],
    ]);
    expect(barrierRings(CORNERS, edges.slice(1))).toEqual([]);
    expect(barrierRings(CORNERS, [])).toEqual([]);
  });

  it('離れた囲いは別々の輪郭にする', () => {
    const triangle = (['e', 'f', 'g'] as const).map((id, i) => ({ id, x: 300 + i * 20, y: 300 + (i % 2) * 20, z: 0 }));
    const rings = barrierRings(
      [...CORNERS, ...triangle],
      [...['ab', 'bc', 'cd', 'da', 'ef', 'fg', 'ge'].map(([from, to]) => barrier(from, to))],
    );
    expect(rings).toHaveLength(2);
    expect(rings[1][0]).toEqual([300, 300]);
  });
});
