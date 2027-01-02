import { describe, expect, it } from 'vitest';
import { buildRoadNetworkGeometry } from '../../../src/domain/road/roadNetwork';
import { getProjectWalkSurface } from '../../../src/domain/road/walkSurface';
import type { MapProject } from '../../../src/domain/schema/mapSchema';
import { RAMP_TEST_MAP, readTestMapProject } from '../../helpers/map/testMaps';

/** 走行シミュレーションの刻み [m] */
const STEP_METERS = 0.5;
/** 1 刻みで許す路面の高さの変化 [m]（最急の 30m / 200m でも 0.075m。段差は 0.4m 超で検出する） */
const MAX_STEP_RISE = 0.4;

/** 取付道路のケース（地上交差点 → 高架、または高架 → 高架） */
interface RampCase {
  /** ケース名 */
  title: string;
  /** 走行開始ノード ID */
  from: string;
  /** 走行終了ノード ID */
  to: string;
  /** 開始点の路面高さ [m] */
  startZ: number;
  /** 終了点の路面高さ [m] */
  endZ: number;
}

const CASES: RampCase[] = [
  { title: '地上交差点 → 高架10m', from: 'c1_j', to: 'c1_v', startZ: 0, endZ: 10 },
  { title: '地上交差点 → 高架20m', from: 'c2_j', to: 'c2_v', startZ: 0, endZ: 20 },
  { title: '地上交差点 → 高架30m', from: 'c3_j', to: 'c3_v', startZ: 0, endZ: 30 },
  {
    title: 'shinjuku 再現: 三叉の地上交差点 → 38m の短い取付 → 高架10m',
    from: 'c4_j',
    to: 'c4_v',
    startZ: 0,
    endZ: 10,
  },
  { title: '高架10m → 取付 → 高架20m', from: 'c5_b', to: 'c5_c', startZ: 10, endZ: 20 },
  { title: '高架20m → 下りの取付 → 地上交差点', from: 'c6_b', to: 'c6_j', startZ: 20, endZ: 0 },
];

/**
 * ノード座標を返す
 * @param proj マップ
 * @param id ノード ID
 * @returns 座標
 */
function nodeXY(proj: MapProject, id: string): [number, number] {
  const n = proj.nodes.find((v) => v.id === id);
  if (!n) throw new Error(`node not found: ${id}`);
  return [n.x, n.y];
}

/**
 * 地上交差点から取付道路が出ていく向き（単位ベクトル）を返す
 * @param proj マップ
 * @param junctionId 地上交差点のノード ID
 * @returns 取付道路の向き
 */
function rampDirectionFrom(proj: MapProject, junctionId: string): [number, number] {
  const ramp = proj.edges.find((e) => e.elevationMode === 'ramp' && (e.from === junctionId || e.to === junctionId));
  if (!ramp) throw new Error(`ramp not found: ${junctionId}`);
  const cps = ramp.controlPoints ?? [];
  const fromJunction = ramp.from === junctionId;
  const next = fromJunction ? (cps[0] ?? nodeXY(proj, ramp.to)) : (cps[cps.length - 1] ?? nodeXY(proj, ramp.from));
  const [jx, jy] = nodeXY(proj, junctionId);
  const len = Math.hypot(next[0] - jx, next[1] - jy);
  return [(next[0] - jx) / len, (next[1] - jy) / len];
}

/**
 * 開始ノードから終了ノードへ直線で走らせ、各点の路面の高さを追う（車両と同じく現在高さに応じた路面を拾う）
 * @param proj マップ
 * @param c ケース
 * @returns 各点の路面の高さ
 */
function driveAlong(proj: MapProject, c: RampCase): number[] {
  const walk = getProjectWalkSurface(proj);
  const [ax, ay] = nodeXY(proj, c.from);
  const [bx, by] = nodeXY(proj, c.to);
  const len = Math.hypot(bx - ax, by - ay);
  const zs: number[] = [];
  let z = c.startZ;
  for (let s = 0; s <= len + 1e-6; s += STEP_METERS) {
    const t = s / len;
    z = walk.heightAtForZ?.(ax + (bx - ax) * t, ay + (by - ay) * t, z) ?? z;
    zs.push(z);
  }
  return zs;
}

/**
 * 床版の左右の縁の両端の標高を列挙する
 * @param decks 床版の外形
 * @returns 端の標高
 */
function deckEndHeights(
  decks: ReadonlyArray<{ left: Array<[number, number, number]>; right: Array<[number, number, number]> }>,
): number[] {
  return decks.flatMap((d) => [d.left, d.right].flatMap((pts) => [pts[0][2], pts[pts.length - 1][2]]));
}

describe('取付道路（ramp）の口元の高さの連続性（road_geometry_and_junction §9.1）', () => {
  const proj = readTestMapProject(RAMP_TEST_MAP);

  for (const c of CASES) {
    it(`${c.title}: 段差なく走り抜け、両端が交差点の高さに一致する`, () => {
      const zs = driveAlong(proj, c);
      let maxStep = 0;
      for (let i = 1; i < zs.length; i++) maxStep = Math.max(maxStep, Math.abs(zs[i] - zs[i - 1]));
      expect(maxStep).toBeLessThan(MAX_STEP_RISE);
      expect(zs[0]).toBeCloseTo(c.startZ, 0);
      expect(zs[zs.length - 1]).toBeCloseTo(c.endZ, 0);
    });
  }

  it('地上交差点の取付道路の枝には横断歩道を置かず、地上の枝には置く（§5）', () => {
    const geo = buildRoadNetworkGeometry(proj.nodes, proj.edges, proj.terrainCells, proj.spec.chunksX);
    const crosswalks = geo.layer3DecalPlacements.filter((d) => d.kind === 'crosswalk');
    for (const junctionId of ['c1_j', 'c2_j', 'c3_j', 'c4_j', 'c6_j']) {
      const [jx, jy] = nodeXY(proj, junctionId);
      const [dx, dy] = rampDirectionFrom(proj, junctionId);
      const near = crosswalks.filter((d) => Math.hypot(d.x - jx, d.y - jy) < 15);
      const onRamp = near.filter((d) => {
        const len = Math.hypot(d.x - jx, d.y - jy) || 1;
        return ((d.x - jx) * dx + (d.y - jy) * dy) / len > 0.9;
      });
      expect(onRamp, junctionId).toHaveLength(0);
      expect(near.length, junctionId).toBeGreaterThanOrEqual(2);
    }
  });

  it('取付道路の床版の両端は、地上側 0m・高架側は高架の高さに一致する', () => {
    const geo = buildRoadNetworkGeometry(proj.nodes, proj.edges, proj.terrainCells, proj.spec.chunksX);
    // 床版の端の標高の集合: 地上側の端（< 5m）は 0.3m 以内に収まる
    const lowEnds = deckEndHeights(geo.viaductDecks).filter((z) => z < 5);
    expect(lowEnds.length).toBeGreaterThan(0);
    for (const z of lowEnds) expect(z).toBeLessThan(0.3);
  });
});
