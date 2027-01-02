import * as THREE from 'three';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { planExpresswayMarkings, planExpresswaySigns } from '../../../src/domain/road/expressway';
import { buildRoadNetworkGeometry } from '../../../src/domain/road/roadNetwork';
import { buildExpresswaySignsGroup } from '../../../src/map/roads/ExpresswaySignMesh';
import { populateV3SceneGroup, type V3ChunkRenderEntry } from '../../../src/map/V3SceneBuilder';
import { gedge, gnode } from '../../helpers/world/roadGraphWorld';
import { buildParkTileRoles, createTestMapProject } from '../../helpers/world/testMapProject';

const DECK = { elevationMode: 'viaduct', roadClass: 'expressway' } as const;
const RAMP = { elevationMode: 'ramp', roadClass: 'expressway', roadProfile: 'R1_2L', interchangeName: '試験' } as const;
/** 片道 2 車線の一方通行 */
const ONEWAY = { ...DECK, roadProfile: 'R1_2L', onewayDirection: 'forward' } as const;
const PLAIN = { hasGroundRoad: false, exitName: undefined };

afterEach(() => vi.restoreAllMocks());

/** 地上の道から出入口で上がり、東西の高速道路へ合流する道（本線は東向き） */
const GRAPH = {
  nodes: [
    gnode('w', 20, 100),
    gnode('jct', 380, 100),
    gnode('e', 780, 100),
    gnode('street', 380, 300),
    gnode('s1', 280, 300),
    gnode('s2', 480, 300),
  ],
  edges: [
    gedge('west', 'w', 'jct', DECK),
    gedge('east', 'jct', 'e', DECK),
    gedge('ramp', 'jct', 'street', RAMP),
    gedge('street1', 's1', 'street'),
    gedge('street2', 'street', 's2'),
  ],
};

/**
 * 頂点の x と y の範囲
 * @param v 三角形の頂点
 * @returns x と y の値
 */
const pointsOf = (v: ArrayLike<number>): Array<[number, number]> =>
  Array.from({ length: v.length / 3 }, (_, i) => [v[i * 3], v[i * 3 + 2]]);

describe('高速道路の標示', () => {
  it('最高速度の数字は、路面に書かない', () => {
    for (const setting of [DECK, RAMP, ONEWAY]) {
      expect(planExpresswayMarkings(gedge('d', 'a', 'b', setting), 300, [PLAIN, PLAIN]).shapes).toEqual([]);
    }
  });

  it('対面通行の出入口には黄色の中央線と、地上へ下る車線だけの減速帯を引く', () => {
    const ends = [PLAIN, { hasGroundRoad: true, exitName: undefined }] as const;
    const plan = planExpresswayMarkings(gedge('r', 'a', 'b', RAMP), 150, [...ends]);
    expect(plan.strips).toMatchObject([{ kind: 'yellow_lane_line', s0: 0, s1: 150, o0: -0.1, o1: 0.1 }]);
    const bars = plan.shapes.filter((s) => s.kind === 'slow_bars');
    // 曲がった出入口でも路面から外れないよう、1 本ずつ線に沿って置く
    expect(bars).toHaveLength(8);
    expect(new Set(bars.map((b) => b.s)).size).toBe(8);
    for (const b of bars) {
      expect(b).toMatchObject({ dir: 1 });
      expect(b.s).toBeGreaterThan(130);
      expect(b.s).toBeLessThan(150);
      expect(b.offset).toBeLessThan(0);
      expect(Math.max(...b.polys.flat().map(([, y]) => Math.abs(y)))).toBeLessThan(0.5);
    }
  });

  it('一方通行の 2 車線は、両方の車線に同じ向きで置き、黄色の中央線を引かない', () => {
    const street = { hasGroundRoad: true, exitName: undefined };
    const exit = gedge('r', 'a', 'b', { ...RAMP, onewayDirection: 'backward' });
    const { shapes, strips } = planExpresswayMarkings(exit, 150, [street, PLAIN]);
    expect(strips).toEqual([]);
    expect(shapes).toHaveLength(16);
    expect(new Set(shapes.map((s) => s.dir))).toEqual(new Set([-1]));
    expect(new Set(shapes.map((s) => Math.sign(s.offset)))).toEqual(new Set([-1, 1]));
    expect(shapes.every((s) => s.s < 20)).toBe(true);
    // 上っていく側と、短い線には置かない
    expect(planExpresswayMarkings(exit, 150, [PLAIN, street]).shapes).toEqual([]);
    expect(planExpresswayMarkings(exit, 59, [street, PLAIN]).shapes).toEqual([]);
  });

  it('一方通行の 2 車線の間は、白い破線で分ける', () => {
    const { nodes } = GRAPH;
    const data = buildRoadNetworkGeometry(nodes, [gedge('d', 'w', 'e', ONEWAY)]);
    const center = pointsOf(data.layer2LineVertices).filter(([, y]) => Math.abs(y - 100) < 0.2);
    const xs = [...new Set(center.map(([x]) => Math.round(x)))].sort((a, b) => a - b);
    expect(xs.slice(0, 4).every((x) => x >= 20 && x <= 48)).toBe(true);
    expect(xs.some((x) => x > 29 && x < 39)).toBe(false);
    expect(data.expresswaySigns?.every((s) => Math.cos(s.facing) < 0)).toBe(true);
  });

  it('車線の破線を長くし、中央を二重線にする', () => {
    /**
     * 本線の区画線のうち、中央付近にある頂点の y
     * @param roadClass 道路の種類
     * @returns y
     */
    const lines = (roadClass?: 'expressway') => {
      const edges = [gedge('d', 'w', 'e', { ...DECK, roadClass })];
      return pointsOf(buildRoadNetworkGeometry(GRAPH.nodes, edges).layer2LineVertices);
    };
    const center = lines('expressway').filter(([, y]) => Math.abs(y - 100) < 1);
    expect(new Set(center.map(([, y]) => Math.round((y - 100) * 100) / 100))).toEqual(
      new Set([-0.35, -0.15, 0.15, 0.35]),
    );
    /**
     * 車線の破線の始まりの間隔
     * @param points 頂点
     * @returns 間隔 [m]
     */
    const period = (points: Array<[number, number]>): number => {
      const xs = [...new Set(points.filter(([, y]) => Math.abs(y - 103.25) < 0.1).map(([x]) => Math.round(x)))].sort(
        (a, b) => a - b,
      );
      const starts = xs.filter((x, i) => i === 0 || x - xs[i - 1] > (xs.includes(xs[0] + 8) ? 9 : 2));
      return starts[1] - starts[0];
    };
    expect(period(lines('expressway'))).toBe(20);
  });
});

describe('高速道路の標識', () => {
  const { expresswaySigns: signs = [] } = buildRoadNetworkGeometry(GRAPH.nodes, GRAPH.edges);

  it('出口の案内を、分かれる所の手前に、進んでくる車へ向けて立てる', () => {
    const exits = signs.filter((s) => s.kind === 'exit');
    expect(exits.map((s) => s.name)).toEqual(['試験', '試験']);
    const [fromWest, fromEast] = exits;
    // 左側通行: 東へ進む車の左は北（y が小さい側）
    expect(fromWest.x).toBeGreaterThan(290);
    expect(fromWest.x).toBeLessThan(325);
    expect(fromWest.y).toBeLessThan(100 - 6.5);
    expect(Math.cos(fromWest.facing)).toBeCloseTo(-1, 6);
    expect(fromEast.x).toBeGreaterThan(435);
    expect(fromEast.x).toBeLessThan(470);
    expect(fromEast.y).toBeGreaterThan(100 + 6.5);
    expect(Math.cos(fromEast.facing)).toBeCloseTo(1, 6);
    expect(fromWest.z).toBeCloseTo(10, 6);
  });

  it('入口の案内と自動車専用を、地上側の口元に、上る車へ向けて立てる', () => {
    const entry = signs.filter((s) => s.kind === 'entrance' || s.kind === 'motor_only');
    expect(entry.map((s) => [s.kind, s.name])).toEqual([
      ['entrance', '試験'],
      ['motor_only', ''],
    ]);
    for (const s of entry) {
      expect(s.y).toBeGreaterThan(260);
      // 北へ上る車の左は西
      expect(s.x).toBeLessThan(380 - 3.25);
      expect(Math.sin(s.facing)).toBeCloseTo(1, 6);
      expect(s.z).toBeLessThan(2);
    }
  });

  it('最高速度を本線の両側に置き、一般道と短い線には置かない', () => {
    const limits = signs.filter((s) => s.kind === 'speed_limit');
    expect(limits.length).toBeGreaterThanOrEqual(4);
    expect(new Set(limits.map((s) => Math.sign(s.y - 100)))).toEqual(new Set([-1, 1]));
    const plain = GRAPH.edges.map((e) => ({ ...e, roadClass: undefined }));
    expect(buildRoadNetworkGeometry(GRAPH.nodes, plain).expresswaySigns).toEqual([]);
    const line: Array<[number, number]> = [
      [0, 0],
      [70, 0],
    ];
    const exit = { hasGroundRoad: false, exitName: '試験' };
    expect(
      planExpresswaySigns(gedge('d', 'a', 'b', DECK), line, [10, 10], [exit, exit]).map((s) => s.kind),
    ).not.toContain('exit');
  });
});

describe('標識の表示', () => {
  const sign = { kind: 'exit', x: 10, y: 20, z: 12, facing: 0, name: '試験' } as const;

  it('案内板は柱から車線の上へ張り出し、正面だけに面を向ける', () => {
    const group = buildExpresswaySignsGroup([sign, { ...sign, x: 50 }, { ...sign, name: '別' }]) as THREE.Group;
    const faces = group.children.filter((c) => c instanceof THREE.InstancedMesh);
    expect(faces.map((f) => f.count).sort()).toEqual([1, 2]);
    const matrix = new THREE.Matrix4();
    faces.find((f) => f.count === 2)?.getMatrixAt(0, matrix);
    const at = new THREE.Vector3().setFromMatrixPosition(matrix);
    const normal = new THREE.Vector3(0, 0, 1).transformDirection(matrix);
    // 正面が東なら、車は西へ進む。車線は柱の北側（y が小さい側）にある
    expect(at.z).toBeLessThan(20 - 1.5);
    expect(at.y).toBeGreaterThan(12 + 4.5);
    expect(normal.x).toBeCloseTo(1, 6);
    expect(buildExpresswaySignsGroup([])).toBeNull();
  });

  it('同じ内容の面は、形と材質を使い回す', () => {
    const [a, b] = [1, 2].map(() => buildExpresswaySignsGroup([sign])?.children.at(-1) as THREE.InstancedMesh);
    expect(b.material).toBe(a.material);
    expect(b.geometry).toBe(a.geometry);
  });

  it('シーンでは、立っているチャンクに入る', async () => {
    const project = createTestMapProject({ chunksX: 4, chunksY: 2, tileRoles: buildParkTileRoles(4, 2), ...GRAPH });
    const world = new THREE.Group();
    await populateV3SceneGroup(world, project, {});
    const entries = world.userData.v3ChunkEntries as V3ChunkRenderEntry[];
    const holders = entries.filter((e) => e.group.getObjectByName('expresswaySigns')).map((e) => `${e.cx},${e.cy}`);
    expect(holders).toEqual(expect.arrayContaining(['1,0', '2,0', '1,1']));
  });
});
