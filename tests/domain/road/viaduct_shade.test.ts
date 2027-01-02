import { describe, expect, it } from 'vitest';
import {
  computeProjectedShadowPolygon,
  SHADOW_DIR,
  SHADOW_LENGTH_PER_METER,
} from '../../../src/domain/placement/projectedShadow';
import { buildRoadNetworkGeometry } from '../../../src/domain/road/roadNetwork';
import {
  computeDeckShadeColors,
  createUnderDeckField,
  isShadedByDeck,
  UNDER_DECK_CLEARANCE,
  UNDER_DECK_STRUCTURE_BRIGHTNESS,
  UNDER_VIADUCT_BRIGHTNESS,
  viaductPillarShadowCasters,
} from '../../../src/domain/road/viaductShade';
import { PORTAL_BEAM_HALF_THICK, type ViaductDeckOutline } from '../../../src/domain/road/viaductStructure';
import type { MapEdge, MapNode } from '../../../src/domain/schema/mapSchema';

/**
 * X 方向にまっすぐな床版（幅 10m・高さ h）
 * @param xs 中心線の X の列
 * @param h 路面の高さ [m]
 * @returns 床版の外形
 */
function straightDeck(xs: number[], h: number): ViaductDeckOutline {
  return {
    left: xs.map((x): [number, number, number] => [x, 105, h]),
    right: xs.map((x): [number, number, number] => [x, 95, h]),
  };
}

describe('首都高の高架下（visual_update_daytime_tokyo_spec §7.5）', () => {
  it('高架下は暗くするだけで、床版の影に明暗の縞は入れない（床版は光を通さない）', () => {
    expect(UNDER_VIADUCT_BRIGHTNESS).toBeCloseTo(0.58, 6);
  });

  it('高架下の判定: 床版の真下で路面より 1.5m 以上低い点だけ', () => {
    const field = createUnderDeckField([straightDeck([0, 20, 40], 10)]);
    expect(field.segmentCount).toBe(2);
    expect(field.isUnderDeckAt(10, 100, 0)).toBe(true);
    expect(field.isUnderDeckAt(30, 98, 3)).toBe(true);
    // 床版の上（高架を走る車両）は高架下ではない
    expect(field.isUnderDeckAt(10, 100, 10)).toBe(false);
    expect(field.isUnderDeckAt(10, 100, 10 - UNDER_DECK_CLEARANCE + 0.1)).toBe(false);
    // 床版の外
    expect(field.isUnderDeckAt(10, 120, 0)).toBe(false);
    expect(field.isUnderDeckAt(50, 100, 0)).toBe(false);
  });

  it('道路網は高架の床版の外形（中心線の点ごとの左右の縁と路面の高さ）を出力する', () => {
    const nodes: MapNode[] = [
      { id: 'n1', x: 0, y: 100, z: 0 },
      { id: 'n2', x: 200, y: 100, z: 0 },
    ];
    const edges: MapEdge[] = [
      {
        id: 'e1',
        kind: 'road',
        from: 'n1',
        to: 'n2',
        geometryType: 'line',
        controlPoints: [],
        elevationMode: 'viaduct',
        roadProfile: 'R2_4L',
        medianStyle: 'none',
        sidewalkLeft: 'S1_STANDARD',
        sidewalkRight: 'S1_STANDARD',
      },
    ];
    const terrain = Array.from({ length: 2 * 2 * 64 }, () => ({ z: 0, slopeEast: true, slopeSouth: true }));
    const geom = buildRoadNetworkGeometry(nodes, edges, terrain, 2);
    expect(geom.viaductDecks).toHaveLength(1);
    const deck = geom.viaductDecks[0];
    expect(deck.left).toHaveLength(deck.right.length);
    expect(deck.left.length).toBeGreaterThanOrEqual(2);
    const mid = deck.left[Math.floor(deck.left.length / 2)];
    expect(mid[2]).toBeGreaterThan(9);
    const width = Math.abs(deck.left[0][1] - deck.right[0][1]);
    expect(width).toBeGreaterThan(5);
    const field = createUnderDeckField(geom.viaductDecks);
    expect(field.isUnderDeckAt(100, 100, 0)).toBe(true);
  });

  it('橋脚の影を落とす物体: 足元の矩形と、地面から天端までの高さ（高さの無い橋脚は除く）', () => {
    const casters = viaductPillarShadowCasters([
      { x: 20, y: 100, w: 1.8, d: 1.2, zBottom: 1, zTop: 9.2, kind: 'column' },
      { x: 40, y: 100, w: 1.8, d: 1.8, zBottom: 3, zTop: 3, kind: 'column' },
    ]);
    expect(casters).toHaveLength(1);
    expect(casters[0].height).toBeCloseTo(8.2, 6);
    expect(casters[0].polygon).toEqual([
      [19.1, 99.4],
      [20.9, 99.4],
      [20.9, 100.6],
      [19.1, 100.6],
    ]);
  });

  it('真上の床版の路面の高さ: 重なった床版は点より上で最も低いもの', () => {
    const field = createUnderDeckField([straightDeck([0, 40], 10), straightDeck([0, 40], 20)]);
    expect(field.deckAbove(20, 100, 0)).toBe(10);
    expect(field.deckAbove(20, 100, 12)).toBe(20);
    expect(field.deckAbove(20, 100, 21)).toBeNull();
    expect(field.deckAbove(20, 90, 0)).toBeNull();
  });

  it.each([
    ['床版の中ほどの真下の橋脚の足元', 20, 100, 0, true],
    ['橋脚の天端（床版の下面に接する）', 20, 100, 9.2, true],
    ['床版の北西側の縁の下面', 20, 95.1, 9.2, true],
    ['床版の太陽側（南東）の縁の近くの低い点（縁の外から日が差す）', 20, 104, 0, false],
    ['床版の太陽側の縁の下面（側面は日なた）', 20, 104.9, 9.2, false],
    ['床版の上', 20, 100, 11, false],
    ['床版の外', 20, 90, 0, false],
  ])('床版の陰か: %s', (_, x, y, z, expected) => {
    const field = createUnderDeckField([straightDeck([0, 40], 10)]);
    expect(isShadedByDeck(field, x, y, z)).toBe(expected);
  });

  it('坂の床版は、区間の中でいちばん低い路面の高さで判定する', () => {
    const deck: ViaductDeckOutline = {
      left: [
        [0, 105, 10],
        [20, 105, 20],
      ],
      right: [
        [0, 95, 12],
        [20, 95, 22],
      ],
    };
    const field = createUnderDeckField([deck]);
    expect(field.deckAbove(10, 100, 0)).toBe(10);
    expect(field.isUnderDeckAt(10, 100, 8.4)).toBe(true);
    // 路面からちょうど 1.5m 下は、まだ高架下とみなさない
    expect(field.isUnderDeckAt(10, 100, 10 - UNDER_DECK_CLEARANCE)).toBe(false);
  });

  it('床版の厚みの中にいる点の真上に、その床版は無い。重なる順番は結果に影響しない', () => {
    const field = createUnderDeckField([straightDeck([0, 40], 20), straightDeck([0, 40], 10)]);
    expect(field.deckAbove(20, 100, 0)).toBe(10);
    expect(field.deckAbove(20, 100, 9.2)).toBe(10);
    expect(field.deckAbove(20, 100, 9.5)).toBe(20);
  });

  it('床版の端では、太陽のある東側の端だけに日が差す', () => {
    const field = createUnderDeckField([straightDeck([0, 40], 10)]);
    expect(isShadedByDeck(field, 39.5, 100, 0)).toBe(false);
    expect(isShadedByDeck(field, 0.5, 100, 0)).toBe(true);
  });

  it('太陽側に床版があるかは、真上の床版の高さで見る（隣の低い床版は数えない）', () => {
    const low: ViaductDeckOutline = {
      left: [
        [0, 125, 10],
        [40, 125, 10],
      ],
      right: [
        [0, 105.1, 10],
        [40, 105.1, 10],
      ],
    };
    const field = createUnderDeckField([straightDeck([0, 40], 20), low]);
    expect(isShadedByDeck(field, 10, 104, 0)).toBe(false);
  });

  it('高架の構造物の頂点の明るさ: 床版の陰は建物の影の中と同じ暗さ、それ以外は 1', () => {
    const field = createUnderDeckField([straightDeck([0, 40], 10)]);
    const colors = computeDeckShadeColors(new Float32Array([20, 0, 100, 20, 0, 104, 20, 11, 100]), field);
    const s = Math.fround(UNDER_DECK_STRUCTURE_BRIGHTNESS);
    expect([...colors]).toEqual([s, s, s, 1, 1, 1, 1, 1, 1]);
    expect(UNDER_DECK_STRUCTURE_BRIGHTNESS).toBeLessThan(1);
  });

  it('ラーメン橋脚の梁: 脚から脚へ渡した宙に浮いた箱として、下端から上端までの高さで影を落とす', () => {
    const casters = viaductPillarShadowCasters([
      {
        x: 0,
        y: 100,
        w: 1.2,
        d: 1.2,
        zBottom: 2,
        zTop: 12,
        kind: 'portal',
        beam: { toX: 20, toY: 100, zBottom: 10.8, halfThick: 0.7 },
      },
      { x: 20, y: 100, w: 1.2, d: 1.2, zBottom: 2, zTop: 12, kind: 'portal' },
    ]);
    // 脚 2 本 + 梁 1 本
    expect(casters).toHaveLength(3);
    const beam = casters.find((c) => c.baseHeight !== undefined)!;
    expect(beam.height).toBeCloseTo(10, 6);
    expect(beam.baseHeight).toBeCloseTo(8.8, 6);
    expect(beam.polygon).toEqual([
      [0, 100.7],
      [20, 100.7],
      [20, 99.3],
      [0, 99.3],
    ]);
  });

  it('斜めに渡した梁の影は、脚どうしを結ぶ向きに直交して厚みを持つ', () => {
    const leg = { x: 10, y: 100, w: 1, d: 1, zBottom: 0, zTop: 10, kind: 'portal' as const };
    // 脚から脚への向きは (0.6, 0.8)、左右の法線は (-0.8, 0.6)
    const [beam] = viaductPillarShadowCasters([{ ...leg, beam: { toX: 16, toY: 108, zBottom: 9, halfThick: 2 } }]);
    const expected = [
      [8.4, 101.2],
      [14.4, 109.2],
      [17.6, 106.8],
      [11.6, 98.8],
    ];
    expect(beam.polygon).toHaveLength(4);
    beam.polygon.forEach(([x, y], i) => {
      expect(x).toBeCloseTo(expected[i][0], 9);
      expect(y).toBeCloseTo(expected[i][1], 9);
    });
  });

  it('宙に浮いた物体の影は下端の高さの分だけ離れて落ちる（足元には影が無い）', () => {
    const square: Array<[number, number]> = [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 1],
    ];
    const grounded = computeProjectedShadowPolygon(square, 10);
    const floating = computeProjectedShadowPolygon(square, 10, 8);
    const near = 8 * SHADOW_LENGTH_PER_METER;
    // 浮いた物体の影は足元を含まず、下端の投影から上端の投影まで
    expect(Math.max(...floating.map((p) => p[0]))).toBeCloseTo(1 + SHADOW_DIR.x * near, 6);
    expect(Math.max(...grounded.map((p) => p[0]))).toBeCloseTo(1, 6);
    expect(Math.min(...floating.map((p) => p[0]))).toBeCloseTo(Math.min(...grounded.map((p) => p[0])), 6);
  });

  it('道路網: 地上道路をまたぐラーメン橋脚は、片方の脚に梁を持たせて出力する', () => {
    const nodes: MapNode[] = [
      { id: 'a', x: 0, y: 100, z: 0 },
      { id: 'b', x: 200, y: 100, z: 0 },
      { id: 'c', x: 100, y: 0, z: 0 },
      { id: 'd', x: 100, y: 200, z: 0 },
    ];
    /**
     * テスト用の道路
     * @param id ID
     * @param from 始点
     * @param to 終点
     * @param elevationMode 高さの種類
     * @returns 道路
     */
    const road = (id: string, from: string, to: string, elevationMode: MapEdge['elevationMode']): MapEdge => ({
      id,
      kind: 'road',
      from,
      to,
      geometryType: 'line',
      controlPoints: [],
      elevationMode,
      roadProfile: 'R2_4L',
      medianStyle: 'none',
      sidewalkLeft: 'S1_STANDARD',
      sidewalkRight: 'S1_STANDARD',
    });
    const terrain = Array.from({ length: 2 * 2 * 64 }, () => ({ z: 0, slopeEast: true, slopeSouth: true }));
    const geom = buildRoadNetworkGeometry(
      nodes,
      [road('v', 'a', 'b', 'viaduct'), road('g', 'c', 'd', 'ground')],
      terrain,
      2,
    );
    const withBeam = geom.viaductPillars.filter((p) => p.beam);
    expect(withBeam.length).toBeGreaterThan(0);
    for (const p of withBeam) {
      expect(p.kind).toBe('portal');
      expect(p.beam!.halfThick).toBe(PORTAL_BEAM_HALF_THICK);
      expect(p.beam!.zBottom).toBeGreaterThan(p.zBottom);
      expect(p.beam!.zBottom).toBeLessThan(p.zTop);
      // 梁の先にもう一方の脚がある
      expect(geom.viaductPillars.some((q) => q.x === p.beam!.toX && q.y === p.beam!.toY)).toBe(true);
    }
  });
});
