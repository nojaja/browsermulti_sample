import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { KNOCKABLE_SHAPES, type KnockableKind } from '../../../src/domain/props/knockableProps';
import {
  CONE_SPACING,
  CONSTRUCTION_END_MARGIN,
  CONSTRUCTION_MAX_SITES,
  CONSTRUCTION_TAPER_LENGTH,
  CONSTRUCTION_WORK_LENGTH,
  closureAheadStart,
  constructionSiteProps,
  getConstructionSites,
  isLaneRangeClosed,
  type LaneClosure,
  planConstructionSites,
} from '../../../src/domain/road/constructionSites';
import { getProjectLaneNetwork, lanePointAt, projectOnLane } from '../../../src/domain/road/laneNetwork';
import { getPlayableWorldBounds } from '../../../src/domain/schema/mapSchema';
import { BARRICADE_BOARD_TOP, CONE_HEIGHT, createKnockableGeometry } from '../../../src/map/roads/ConstructionSiteMesh';
import { populateV3SceneGroup } from '../../../src/map/V3SceneBuilder';
import { sliceProjectToChunks } from '../../helpers/world/testMapProject';
import { readTestMapProject } from '../../helpers/map/testMaps';

const shibuya = readTestMapProject('shibuya');
const net = getProjectLaneNetwork(shibuya);
const playable = getPlayableWorldBounds(
  shibuya.spec.chunksX,
  shibuya.spec.chunksY,
  Boolean(shibuya.spec.hasBorderPadding),
);

describe('工事現場の場所（§9.2）', () => {
  const sites = planConstructionSites(net);

  it('プレイ可能範囲を渡すと、作業区間が範囲内に収まる工事現場だけを選ぶ', () => {
    expect(playable.hasBorder).toBe(true);
    const inside = planConstructionSites(net, playable);
    expect(inside).not.toEqual(sites);
    expect(inside.length).toBeGreaterThan(0);
    for (const s of inside) {
      const p = net.paths.get(s.pathId);
      if (!p) throw new Error('no path');
      for (const at of [s.s0, s.s1]) {
        const q = lanePointAt(p, at);
        expect(q.x).toBeGreaterThanOrEqual(playable.minX);
        expect(q.x).toBeLessThanOrEqual(playable.maxX);
        expect(q.y).toBeGreaterThanOrEqual(playable.minY);
        expect(q.y).toBeLessThanOrEqual(playable.maxY);
      }
    }
  });

  it('片側 2 車線以上の路肩側の車線の中ほどを塞ぎ、マップ全体の上限を超えない', () => {
    expect(sites.length).toBeGreaterThan(0);
    expect(sites.length).toBeLessThanOrEqual(CONSTRUCTION_MAX_SITES);
    for (const s of sites) {
      const p = net.paths.get(s.pathId);
      expect(p?.kind).toBe('lane');
      expect(p?.laneIndex).toBe(0);
      expect(p?.laneCount).toBeGreaterThanOrEqual(2);
      expect(p?.rightId).not.toBeNull();
      expect(s.s1 - s.s0).toBeCloseTo(CONSTRUCTION_WORK_LENGTH);
      expect(s.s0 - s.closureStart).toBeCloseTo(CONSTRUCTION_TAPER_LENGTH);
      expect(s.closureStart).toBeGreaterThanOrEqual(CONSTRUCTION_END_MARGIN);
      expect(s.s1).toBeLessThanOrEqual(Math.min(p?.length ?? 0, p?.stopS ?? Infinity) - CONSTRUCTION_END_MARGIN);
      expect(s.laneWidth).toBeGreaterThan(2.5);
      expect(s.laneWidth).toBeLessThan(4.5);
    }
  });

  it('1 つのエッジに 1 か所まで・決定論的で、キャッシュは同じ結果を返す', () => {
    const edges = sites.map((s) => net.paths.get(s.pathId)?.edgeId);
    expect(new Set(edges).size).toBe(edges.length);
    expect(planConstructionSites(net)).toEqual(sites);
    const cached = getConstructionSites(net);
    expect(cached.sites).toEqual(sites);
    expect(getConstructionSites(net)).toBe(cached);
    for (const s of sites) expect(cached.closures.get(s.pathId)).toContainEqual({ start: s.closureStart, end: s.s1 });
  });

  it('小物: テーパーのコーンは路肩側から車道側へ寄り、作業帯の車道側にコーン列、両端にバリケード（仮囲いは置かない）', () => {
    const site = sites[0];
    const path = net.paths.get(site.pathId);
    if (!path) throw new Error('no path');
    const props = constructionSiteProps(path, site);
    const cones = props.filter((p) => p.kind === 'cone');
    expect(cones).toHaveLength(
      Math.round(CONSTRUCTION_TAPER_LENGTH / CONE_SPACING) + Math.floor(CONSTRUCTION_WORK_LENGTH / CONE_SPACING) + 1,
    );
    expect(props.filter((p) => p.kind === 'barricade')).toHaveLength(2);
    expect(props).toHaveLength(cones.length + 2);
    // 小物はすべて塞ぐ車線の中（中心から車線の半幅以内）に収まる
    for (const p of props) expect(projectOnLane(path, p.x, p.y).dist).toBeLessThanOrEqual(site.laneWidth / 2);
    // テーパーの最初のコーンは最後のコーンより路肩側（右隣の車線から遠い）
    const right = net.paths.get(path.rightId ?? '');
    if (!right) throw new Error('no right lane');
    const first = projectOnLane(right, cones[0].x, cones[0].y).dist;
    const lastTaper = projectOnLane(right, cones[3].x, cones[3].y).dist;
    expect(first).toBeGreaterThan(lastTaper);
  });
});

describe('塞いだ区間の判定（§9.2）', () => {
  const closures = new Map<string, LaneClosure[]>([['L', [{ start: 50, end: 74 }]]]);

  it('前方で最も近い区間の始まりを返し、通り過ぎた・中にいる区間は見ない', () => {
    expect(closureAheadStart(closures, 'L', 10)).toBe(50);
    expect(closureAheadStart(closures, 'L', 60)).toBeNull();
    expect(closureAheadStart(closures, 'X', 10)).toBeNull();
  });

  it('範囲が区間に掛かるかを返す', () => {
    expect(isLaneRangeClosed(closures, 'L', 40, 52)).toBe(true);
    expect(isLaneRangeClosed(closures, 'L', 70, 90)).toBe(true);
    expect(isLaneRangeClosed(closures, 'L', 75, 90)).toBe(false);
    expect(isLaneRangeClosed(closures, 'L', 0, 49)).toBe(false);
  });
});

describe('工事現場の描画（§9.2）', () => {
  const site = planConstructionSites(net)[0];
  const path = net.paths.get(site.pathId);
  if (!path) throw new Error('no path');

  it('吹き飛ばせる配置物の形は足元が原点で、種類ごとの高さ・大きさに収まる', () => {
    const tops: Record<KnockableKind, number> = {
      cone: CONE_HEIGHT,
      barricade: BARRICADE_BOARD_TOP,
      standSign: KNOCKABLE_SHAPES.standSign.height,
    };
    for (const kind of Object.keys(tops) as KnockableKind[]) {
      const geo = createKnockableGeometry(kind);
      geo.computeBoundingBox();
      const box = geo.boundingBox;
      if (!box) throw new Error('no box');
      const shape = KNOCKABLE_SHAPES[kind];
      expect(box.min.y).toBeCloseTo(0);
      expect(box.max.y).toBeCloseTo(tops[kind]);
      // Three.js の X = 向き（長さ）、Z = 横（幅）
      expect(box.max.x - box.min.x).toBeLessThanOrEqual(shape.length + 1e-6);
      expect(box.max.z - box.min.z).toBeLessThanOrEqual(shape.width + 1e-6);
      expect(geo.getAttribute('color').count).toBe(geo.getAttribute('position').count);
    }
  });

  it('シーン構築: 工事現場の静的メッシュは置かない（コーン・バリケードは吹き飛ばせる配置物として別に描く）', async () => {
    const group = new THREE.Group();
    await populateV3SceneGroup(group, sliceProjectToChunks(readTestMapProject('shibuya'), 2, 2, 1, 1), {});
    let n = 0;
    group.traverse((o) => {
      if (o.name === 'constructionSite') n++;
    });
    expect(n).toBe(0);
  });
});
