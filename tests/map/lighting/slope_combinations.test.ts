import * as THREE from 'three';
import { expect, it } from 'vitest';
import { buildRoadNetworkGeometry } from '../../../src/domain/road/roadNetwork';
import type { MapProject } from '../../../src/domain/schema/mapSchema';
import { buildTerrainSurface } from '../../../src/domain/terrain/terrainSurface';
import {
  type LightPoolVehicle,
  VehicleLightPoolRenderer,
} from '../../../src/game-app/engine/lighting/VehicleLightPoolRenderer';
import { computeVehicleGroundPose } from '../../../src/game-app/engine/sprite/VehicleGroundPose';
import { VEHICLES } from '../../../src/game-app/game/constants';
import { WorldState } from '../../../src/game-app/game/WorldState';
import { buildNightGlowMesh, collectNightGlowQuads } from '../../../src/map/lighting/NightGlowMesh';
import { buildParkTreeShadowMesh } from '../../../src/map/lighting/WorldShadowBuilder';
import { makeSlopeProject } from '../../helpers/map/slopeProjects';
import { testMatchConfig } from '../../helpers/world/testMatchConfig';

/** スロープ組み合わせパターン種別 */
type SlopePatternKind = 'checker_AB_BA' | 'step_AABB' | 'ridge_ABA' | 'double_AABC';

/** パラメータ化テストのケース定義 */
interface SlopePatternCase {
  label: string;
  kind: SlopePatternKind;
  diff: number;
}

const SLOPE_PATTERN_CASES: SlopePatternCase[] = (
  ['checker_AB_BA', 'step_AABB', 'ridge_ABA', 'double_AABC'] as const
).flatMap((kind) =>
  [
    { tag: '小', diff: 6 },
    { tag: '中', diff: 18 },
    { tag: '大', diff: 36 },
  ].map(({ tag, diff }) => ({
    label: `${kind} 標高差${tag}(${diff})`,
    kind,
    diff,
  })),
);

/**
 * パターン種別に応じたセル標高を算出する
 * @param kind パターン種別
 * @param rx Xタイルインデックス
 * @param ry Yタイルインデックス
 * @param base 基準標高 [m]
 * @param diff 標高差 [m]
 * @returns セル標高 [m]
 */
function computePatternCellZ(kind: SlopePatternKind, rx: number, ry: number, base: number, diff: number): number {
  if (kind === 'checker_AB_BA') return rx % 2 === ry % 2 ? base : base + diff;
  if (kind === 'step_AABB') return rx >= 4 ? base + diff : base;
  if (kind === 'ridge_ABA') return rx === 2 || rx === 3 ? base + diff : base;
  return computeDoubleAabcZ(rx, base, diff);
}

/**
 * double_AABC パターンのセル標高を算出する
 * @param rx Xタイルインデックス
 * @param base 基準標高 [m]
 * @param diff 標高差 [m]
 * @returns セル標高 [m]
 */
function computeDoubleAabcZ(rx: number, base: number, diff: number): number {
  if (rx >= 4) return base + diff * 2;
  return rx === 3 ? base + diff : base;
}

/**
 * テスト用の地上道路エッジ記述子を作成する
 * @param id エッジID
 * @param from 始点ノードID
 * @param to 終点ノードID
 * @returns MapEdge
 */
function makePatternRoadEdge(id: string, from: string, to: string): MapProject['edges'][number] {
  return {
    id,
    kind: 'road',
    from,
    to,
    geometryType: 'line',
    controlPoints: [],
    elevationMode: 'ground',
    roadProfile: 'R1_2L',
    medianStyle: 'none',
    sidewalkLeft: 'S1_STANDARD',
    sidewalkRight: 'S1_STANDARD',
  };
}

/**
 * パターン種別と標高差から 8x8 地形セル配列とテスト用道路付き MapProject を生成する
 * @param kind パターン種別
 * @param diff A/B/C間の標高差 [m]
 * @returns 十字路付き MapProject
 */
function makePatternProject(kind: SlopePatternKind, diff: number): MapProject {
  const base = 10;
  const terrainCells = Array.from({ length: 64 }, (_, idx) => ({
    z: computePatternCellZ(kind, idx % 8, Math.floor(idx / 8), base, diff),
    slopeEast: true,
    slopeSouth: true,
  }));
  return {
    ...makeSlopeProject([base]),
    terrainCells,
    nodes: [
      { id: 'c', x: 75, y: 75, z: base },
      { id: 'w', x: 15, y: 75, z: base },
      { id: 'e', x: 135, y: 75, z: base },
      { id: 'n', x: 75, y: 15, z: base },
      { id: 's', x: 75, y: 135, z: base },
    ],
    edges: [
      makePatternRoadEdge('ew1', 'w', 'c'),
      makePatternRoadEdge('ew2', 'c', 'e'),
      makePatternRoadEdge('ns1', 'n', 'c'),
      makePatternRoadEdge('ns2', 'c', 's'),
    ],
  };
}

/**
 * 車両ローカル15グリッド点での描画高さと地面高さの最小クリアランスを計算する
 * @param groundAt 地面高さ関数
 * @param x 車両X
 * @param y 車両Y
 * @param angle 車両向き
 * @param pose 車両ポーズ
 * @param spec 車体サイズ
 * @param spec.lengthMeters 全長 [m]
 * @param spec.widthMeters 幅 [m]
 * @returns 最小クリアランス [m]
 */
function minVehiclePoseClearance(
  groundAt: (gx: number, gy: number) => number,
  x: number,
  y: number,
  angle: number,
  pose: ReturnType<typeof computeVehicleGroundPose>,
  spec: { lengthMeters: number; widthMeters: number },
): number {
  const hl = spec.lengthMeters * 0.5;
  const hw = spec.widthMeters * 0.5;
  const fx = Math.cos(angle);
  const fy = Math.sin(angle);
  const sinP = Math.sin(pose.pitch);
  const cosP = Math.cos(pose.pitch);
  const sinR = Math.sin(pose.roll);
  const cosR = Math.cos(pose.roll);
  let minClearance = Infinity;
  for (const f of [-1, -0.5, 0, 0.5, 1]) {
    for (const r of [-1, 0, 1]) {
      const lx = f * hl * cosP;
      const lz = r * hw * cosR;
      const wx = x + fx * lx - fy * lz;
      const wy = y + fy * lx + fx * lz;
      const planeY = pose.y + f * hl * sinP - r * hw * sinR * cosP;
      minClearance = Math.min(minClearance, planeY - groundAt(wx, wy));
    }
  }
  return minClearance;
}

/**
 * ヘッドライト1インスタンスの8分割カーブ頂点が地形以下に潜っていないか最小クリアランスを求める
 * @param mesh ヘッドライトInstancedMesh
 * @param idx インスタンス番号
 * @param groundAt 地面高さ関数
 * @returns 最小クリアランス [m]
 */
function minHeadlightCurveClearance(
  mesh: THREE.InstancedMesh,
  idx: number,
  groundAt: (gx: number, gy: number) => number,
): number {
  const m = new THREE.Matrix4();
  mesh.getMatrixAt(idx, m);
  const c0 = mesh.geometry.getAttribute('aCurve0') as THREE.InstancedBufferAttribute;
  const c1 = mesh.geometry.getAttribute('aCurve1') as THREE.InstancedBufferAttribute;
  const cp = mesh.geometry.getAttribute('aCurvePitchLen') as THREE.InstancedBufferAttribute;
  const sinLenInv = cp.getX(idx);
  const cosP = cp.getY(idx);
  const offsets = [
    c0.getX(idx),
    c0.getY(idx),
    c0.getZ(idx),
    c0.getW(idx),
    c1.getX(idx),
    c1.getY(idx),
    c1.getZ(idx),
    c1.getW(idx),
  ];
  const v = new THREE.Vector3();
  let minClearance = Infinity;
  for (let k = 0; k < 8; k++) {
    const lx = -0.5 + k / 7;
    const off = offsets[k];
    for (const lz of [-0.5, 0, 0.5]) {
      v.set(lx + sinLenInv * off, cosP * off, lz).applyMatrix4(m);
      minClearance = Math.min(minClearance, v.y - groundAt(v.x, v.z));
    }
  }
  return minClearance;
}

describe('鞍点スロープの道路メッシュ', () => {
  it('15. [[60,66],[66,60]] の鞍点スロープ交差付近で道路メッシュがスパイク状に破綻しない', () => {
    const terrainCells = Array.from({ length: 64 }, (_, idx) => {
      const rx = idx % 8;
      const ry = Math.floor(idx / 8);
      // [[60, 66], [66, 60]] の 4 セル交点 (25, 25) および (50, 50) 付近の鞍点地形
      const z = (rx % 2 === 0) !== (ry % 2 === 0) ? 66 : 60;
      return { z, slopeEast: true, slopeSouth: true };
    });
    const project: MapProject = {
      ...makeSlopeProject([60]),
      terrainCells,
      nodes: [
        { id: 'c', x: 25, y: 25, z: 60 },
        { id: 'w', x: 5, y: 25, z: 60 },
        { id: 'e', x: 75, y: 25, z: 60 },
        { id: 'n', x: 25, y: 5, z: 60 },
        { id: 's', x: 25, y: 75, z: 60 },
      ],
      edges: [
        {
          id: 'ew1',
          kind: 'road',
          from: 'w',
          to: 'c',
          geometryType: 'line',
          controlPoints: [],
          elevationMode: 'ground',
          roadProfile: 'R1_2L',
          medianStyle: 'none',
          sidewalkLeft: 'S1_STANDARD',
          sidewalkRight: 'S1_STANDARD',
        },
        {
          id: 'ew2',
          kind: 'road',
          from: 'c',
          to: 'e',
          geometryType: 'line',
          controlPoints: [],
          elevationMode: 'ground',
          roadProfile: 'R1_2L',
          medianStyle: 'none',
          sidewalkLeft: 'S1_STANDARD',
          sidewalkRight: 'S1_STANDARD',
        },
        {
          id: 'ns1',
          kind: 'road',
          from: 'n',
          to: 'c',
          geometryType: 'line',
          controlPoints: [],
          elevationMode: 'ground',
          roadProfile: 'R1_2L',
          medianStyle: 'none',
          sidewalkLeft: 'S1_STANDARD',
          sidewalkRight: 'S1_STANDARD',
        },
        {
          id: 'ns2',
          kind: 'road',
          from: 'c',
          to: 's',
          geometryType: 'line',
          controlPoints: [],
          elevationMode: 'ground',
          roadProfile: 'R1_2L',
          medianStyle: 'none',
          sidewalkLeft: 'S1_STANDARD',
          sidewalkRight: 'S1_STANDARD',
        },
      ],
    };
    const geo = buildRoadNetworkGeometry(project.nodes, project.edges, project.terrainCells, 1);
    let minY = Infinity;
    let maxY = -Infinity;
    for (let i = 1; i < geo.layer1RoadVertices.length; i += 3) {
      minY = Math.min(minY, geo.layer1RoadVertices[i]);
      maxY = Math.max(maxY, geo.layer1RoadVertices[i]);
    }
    // 標高 60..66 の地形上なので、道路面の高さが異常なスパイク (67m超や59m未満) にならないこと
    expect(minY).toBeGreaterThanOrEqual(59.9);
    expect(maxY).toBeLessThanOrEqual(66.5);
  });
});

describe('スロープの組み合わせパターン', () => {
  it.each(SLOPE_PATTERN_CASES)('16. 道路破綻なし ($label)', ({ kind, diff }) => {
    const project = makePatternProject(kind, diff);
    const surface = buildTerrainSurface({ cells: project.terrainCells, chunksX: 1, corridors: [] });
    const geo = buildRoadNetworkGeometry(project.nodes, project.edges, project.terrainCells, 1, surface);
    expect(geo.layer1RoadVertices.length).toBeGreaterThan(0);
    let maxSink = 0;
    let maxFloat = -Infinity;
    for (let i = 0; i < geo.layer1RoadVertices.length; i += 3) {
      const vx = geo.layer1RoadVertices[i];
      const vy = geo.layer1RoadVertices[i + 1];
      const vz = geo.layer1RoadVertices[i + 2];
      expect(Number.isFinite(vy)).toBe(true);
      const gz = surface.heightAt(vx, vz);
      maxSink = Math.max(maxSink, gz - vy);
      maxFloat = Math.max(maxFloat, vy - gz);
    }
    // 路面は地形の低い方と高い方の平均に置くので、掘り下げも浮き上がりも、片側に寄せたとき（diff=36で23.8m等）より小さい
    const limit = Math.max(3.3, diff * 0.3);
    expect(maxSink).toBeLessThanOrEqual(limit);
    expect(maxFloat).toBeLessThanOrEqual(limit);
  });

  it.each(SLOPE_PATTERN_CASES)('17. スロープ通過時の車両埋没・ジャンプ破綻なし ($label)', ({ kind, diff }) => {
    const project = makePatternProject(kind, diff);
    const world = new WorldState(testMatchConfig({ targetValue: 10000 }), { project });
    const p1 = world.addPlayer('p1', 'Driver', false);
    const car = world.spawnVehicle('taxi', 20, 75, 0, false);
    car.z = world.getGroundElevationAt(car.x, car.y);
    car.driverId = p1.id;
    p1.vehicleId = car.id;
    const spec = VEHICLES[car.category];

    let minClearance = Infinity;
    for (let step = 0; step < 120; step++) {
      world.applyInput('p1', { seq: step + 1, moveX: 0, moveY: -1, aimAngle: 0, actions: 0 });
      world.step(1 / 60);
      // 坂を登り切って下りに転じる形（市松・尾根）では、頂上から飛び出してよい
      if (kind !== 'checker_AB_BA' && kind !== 'ridge_ABA') expect(car.vz).toBe(0);
      /**
       * 車両現在高さ付近の地面高さを返す
       * @param gx X座標
       * @param gy Y座標
       * @returns 地面高さ [m]
       */
      const groundAt = (gx: number, gy: number) => world.getGroundElevationAt(gx, gy, car.z);
      const pose = computeVehicleGroundPose(groundAt, car.x, car.y, car.angle, spec, car.z);
      minClearance = Math.min(minClearance, minVehiclePoseClearance(groundAt, car.x, car.y, car.angle, pose, spec));
    }
    expect(car.x).toBeGreaterThan(35);
    expect(minClearance).toBeGreaterThanOrEqual(-0.02);
  });

  it.each(SLOPE_PATTERN_CASES)('18. 街灯の光・草木の影・ヘッドライトの光が欠けない ($label)', ({ kind, diff }) => {
    const project = makePatternProject(kind, diff);
    const surface = buildTerrainSurface({ cells: project.terrainCells, chunksX: 1, corridors: [] });
    /**
     * 地形表面の地面高さを返す
     * @param gx X座標
     * @param gy Y座標
     * @returns 地面高さ [m]
     */
    const groundAt = (gx: number, gy: number) => surface.heightAt(gx, gy);

    // 街灯の光だまり：セル境界(x=50, 75, 100)をまたぐ位置で全頂点が地形以上
    const glowQuads = collectNightGlowQuads(project, [], groundAt, null, {
      streetLights: [
        {
          edgeId: 'ew1',
          side: 'left',
          along: 35,
          x: 50,
          y: 75,
          z: groundAt(50, 75),
          angle: 0,
          height: 8,
          headX: 50,
          headY: 75,
        },
        {
          edgeId: 'ew2',
          side: 'left',
          along: 10,
          x: 75,
          y: 75,
          z: groundAt(75, 75),
          angle: 0,
          height: 8,
          headX: 75,
          headY: 75,
        },
      ],
    });
    const glowMesh = buildNightGlowMesh(glowQuads, groundAt);
    expect(glowMesh).not.toBeNull();
    const glowPos = glowMesh!.geometry.getAttribute('position');
    for (let i = 0; i < glowPos.count; i++) {
      expect(glowPos.getY(i)).toBeGreaterThanOrEqual(groundAt(glowPos.getX(i), glowPos.getZ(i)) - 0.001);
    }

    // 草木の影：セル境界をまたぐ位置でディスク四隅が地面以上
    const treeMesh = buildParkTreeShadowMesh(
      [
        { x: 50, y: 75, z: groundAt(50, 75), height: 6, canopyRadius: 2.5, rotationRad: 0, tint: 0 },
        { x: 75, y: 75, z: groundAt(75, 75), height: 6, canopyRadius: 2.5, rotationRad: 0, tint: 0 },
      ],
      groundAt,
    );
    expect(treeMesh).not.toBeNull();
    const m = new THREE.Matrix4();
    const corner = new THREE.Vector3();
    for (let idx = 0; idx < treeMesh!.count; idx++) {
      treeMesh!.getMatrixAt(idx, m);
      for (const [lx, lz] of [
        [0, 0],
        [-0.5, -0.5],
        [0.5, -0.5],
        [-0.5, 0.5],
        [0.5, 0.5],
      ]) {
        corner.set(lx, 0, lz).applyMatrix4(m);
        expect(corner.y).toBeGreaterThanOrEqual(groundAt(corner.x, corner.z) - 0.001);
      }
    }

    // ヘッドライトの光：セル境界をまたぐ車両のカーブオフセット適用後全頂点が地面以上
    const renderer = new VehicleLightPoolRenderer(4);
    const cars: LightPoolVehicle[] = [
      {
        x: 70,
        y: 75,
        z: groundAt(70, 75),
        angle: 0,
        isAlive: true,
        driverId: 'p1',
        honking: false,
        spec: { lengthMeters: 4.5, widthMeters: 1.8 },
      },
    ];
    renderer.update(cars, 1, 70, 75, 22, 0, (gx, gy) => groundAt(gx, gy));
    expect(renderer.headMesh.count).toBe(2);
    expect(minHeadlightCurveClearance(renderer.headMesh, 0, groundAt)).toBeGreaterThanOrEqual(-0.001);
    expect(minHeadlightCurveClearance(renderer.headMesh, 1, groundAt)).toBeGreaterThanOrEqual(-0.001);
  });
});
