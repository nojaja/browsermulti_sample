/**
 * 2 階建ての高速道路で、上段を支える脚の位置（road_geometry_and_junction §9.7）
 */
import { describe, expect, it } from 'vitest';
import type { Vec2 } from '../../../src/domain/road/centerline';
import { collectDeckRefs, type DeckRef, planPortalLegs } from '../../../src/domain/road/expresswayPillars';
import { ROAD_WIDTH_METERS } from '../../../src/domain/road/profiles';
import { resolveRoadLayout } from '../../../src/domain/road/roadLayout';
import type { GroundRoadRef, PillarSite } from '../../../src/domain/road/viaductStructure';
import { gedge, gnode } from '../../helpers/world/roadGraphWorld';

/** 原点で X 方向へ進む、高さ 14m の上段 */
const SITE: PillarSite = { point: [0, 0], tangent: [1, 0], height: 14 };

/**
 * X 方向へまっすぐ延びる床版
 * @param y 床版の中心の Y
 * @param halfWidth 半幅 [m]
 * @param height 高さ [m]
 * @returns 床版
 */
function deckAt(y: number, halfWidth: number, height = 7): DeckRef {
  return { pts: [[-50, y] as Vec2, [50, y] as Vec2], halfWidth, heights: [height, height] };
}

/**
 * X 方向へまっすぐ延びる、半幅 3m・歩道 1m の道路（中心から 5m まで脚を立てられない）
 * @param y 道路の中心の Y
 * @returns 道路
 */
function roadAt(y: number): GroundRoadRef {
  return { pts: [[-50, y] as Vec2, [50, y] as Vec2], halfWidth: 3, sidewalkWidth: 1, hasMedian: false };
}

describe('上段を支える脚の位置', () => {
  it('下段の縁から 1m 空けた左右に立てる', () => {
    expect(planPortalLegs(SITE, [], [deckAt(0, 5)])).toEqual([
      [0, -6],
      [0, 6],
    ]);
    // 床版の向きに直角の左右へ離す
    const turned: PillarSite = { ...SITE, tangent: [0, 1] };
    const deck: DeckRef = { pts: [[0, -50] as Vec2, [0, 50] as Vec2], halfWidth: 5, heights: [7, 7] };
    expect(planPortalLegs(turned, [], [deck])).toEqual([
      [6, 0],
      [-6, 0],
    ]);
  });

  it('床版の中心から 1m の所から探し始める', () => {
    expect(planPortalLegs(SITE, [], [deckAt(20, 5)])).toEqual([
      [0, -1],
      [0, 1],
    ]);
  });

  it('下段とみなすのは、縁から 24m 未満で 1.5m を超えて低い床版だけにする', () => {
    expect(planPortalLegs(SITE, [], [])).toBeUndefined();
    expect(planPortalLegs(SITE, [], [deckAt(29, 5)])).toBeUndefined();
    expect(planPortalLegs(SITE, [], [deckAt(28.9, 5)])).toHaveLength(2);
    expect(planPortalLegs(SITE, [], [deckAt(0, 5, 12.5)])).toBeUndefined();
    expect(planPortalLegs(SITE, [], [deckAt(0, 5, 12.4)])).toHaveLength(2);
  });

  it('坂の床版の高さは、いちばん近い点までの長さの割合で決める', () => {
    const pts: Vec2[] = [
      [-30, 0],
      [-20, 0],
      [10, 0],
    ];
    expect(planPortalLegs(SITE, [], [{ pts, halfWidth: 5, heights: [0, 16] }])).toHaveLength(2);
    expect(planPortalLegs(SITE, [], [{ pts, halfWidth: 5, heights: [0, 17] }])).toBeUndefined();
    // 長さの無い床版は、始点の高さにする
    const dot: Vec2[] = [
      [0, 0],
      [0, 0],
    ];
    expect(planPortalLegs(SITE, [], [{ pts: dot, halfWidth: 5, heights: [7, 20] }])).toHaveLength(2);
  });

  it('縦に延びて折れ曲がる床版でも、いちばん近い区間の高さで決める', () => {
    // 南北に 40m 延びてから東へ 40m 曲がる。橋脚に近いのは最初の区間の中ほど（全長の 1/4）
    const pts: Vec2[] = [
      [0, -20],
      [0, 20],
      [40, 20],
    ];
    expect(planPortalLegs(SITE, [], [{ pts, halfWidth: 5, heights: [11, 17] }])).toBeUndefined();
    expect(planPortalLegs(SITE, [], [{ pts, halfWidth: 5, heights: [10, 19] }])).not.toBeUndefined();
  });

  it('下段の床版が 2 本あれば、両方をよけた所に立てる', () => {
    expect(planPortalLegs(SITE, [], [deckAt(0, 5), deckAt(10, 5)])).toEqual([
      [0, -6],
      [0, 16],
    ]);
  });

  it('道路は歩道の外側 1m までよけ、その先に立てる', () => {
    expect(planPortalLegs(SITE, [roadAt(10)], [deckAt(0, 5)])).toEqual([
      [0, -6],
      [0, 15],
    ]);
    expect(planPortalLegs(SITE, [roadAt(10), roadAt(-9)], [deckAt(0, 5)])).toEqual([
      [0, -14],
      [0, 15],
    ]);
  });

  it('24m 先の候補に掛かる道路もよけ、掛からない道路には影響されない', () => {
    const wide = deckAt(0, 22);
    expect(planPortalLegs(SITE, [roadAt(29)], [wide])).toEqual([
      [0, -23],
      [0, 23],
    ]);
    expect(planPortalLegs(SITE, [roadAt(27.5)], [wide])).toBeNull();
    expect(planPortalLegs(SITE, [roadAt(-27.5)], [wide])).toBeNull();
    // ちょうど 24m の所には立てられる
    expect(planPortalLegs(SITE, [], [deckAt(0, 23)])).toEqual([
      [0, -24],
      [0, 24],
    ]);
    expect(planPortalLegs(SITE, [], [deckAt(0, 23.1)])).toBeNull();
  });
});

describe('下段になり得る床版', () => {
  it('高速道路の高架と取付道路だけを数え、一般道の高架と地上の高速道路は数えない', () => {
    const nodes = [0, 100, 200, 300, 400].map((x, i) => gnode(`n${i}`, x, 100));
    const edges = [
      gedge('deck', 'n0', 'n1', {
        roadClass: 'expressway',
        elevationMode: 'viaduct',
        viaductHeightMeters: 20,
        roadProfile: 'R2_4L',
      }),
      gedge('ramp', 'n1', 'n2', { roadClass: 'expressway', elevationMode: 'ramp', viaductHeightMeters: 20 }),
      gedge('ground', 'n2', 'n3', { roadClass: 'expressway' }),
      gedge('street', 'n3', 'n4', { elevationMode: 'viaduct', viaductHeightMeters: 20 }),
    ];
    const refs = collectDeckRefs(edges, resolveRoadLayout(nodes, edges), () => [3, 17]);
    expect([...refs].map(([id, deck]) => [id, deck.heights])).toEqual([
      ['deck', [20, 20]],
      ['ramp', [3, 17]],
    ]);
    // 下段の端は、車道の縁の外の壁（35cm）まで
    expect(refs.get('deck')?.halfWidth).toBeCloseTo(ROAD_WIDTH_METERS.R2_4L / 2 + 0.35, 6);
  });
});
