import { describe, expect, it, vi } from 'vitest';
import {
  buildParkingLotDescriptor,
  computeBuildingHeightAboveBase,
  computeParkingLocalSize,
  hasSufficientParkingSpace,
  isReplaceableByParking,
  type ParkingLotDescriptor,
  parkingLocalToWorld,
  parkingRectsOverlap,
  resolveParkingRoadFacing,
  shouldReplaceBuildingWithParking,
} from '../../../src/domain/placement/parkingLots';

const UP = Math.PI / 2;

/**
 * 道路が +Y 側にある駐車場を作る
 * @param w 幅
 * @param d 奥行
 * @param hash 変化を決める値
 * @returns 駐車場
 */
function lotOf(w: number, d: number, hash = 0): ParkingLotDescriptor {
  return buildParkingLotDescriptor({ cx: 1, cy: 2, bx: 3, by: 4, x: 50, y: 60, w, d, baseZ: 7, facingRad: UP, hash });
}

describe('駐車枠と設備の位置', () => {
  it('両端 60cm を除いた幅に 2.5m 以上の枠を並べ、奥の端に寄せる', () => {
    // 使える幅 11.2-1.2=10m → 4 枠。奥行は標準の 4.6m、中心は -5+0.6+2.3
    const { stalls } = lotOf(11.2, 10, 0b0101);
    expect(stalls.map((s) => s.index)).toEqual([1, 2, 3, 4]);
    expect(stalls.map((s) => s.flapRaised)).toEqual([true, false, true, false]);
    stalls.forEach((s, i) => {
      expect(s.localX).toBeCloseTo(-3.75 + i * 2.5, 9);
      expect(s.localY).toBeCloseTo(-2.1, 9);
      expect([s.width, s.depth]).toEqual([expect.closeTo(2.5, 9), 4.6]);
    });
  });

  it('枠が割り切れない幅では枠を広げ、浅い敷地では進入路 1.6m を残して枠を短くする', () => {
    // 使える幅 6.8m → 2 枠で 3.4m ずつ。奥行 5.5-1.6=3.9m
    const { stalls } = lotOf(8, 5.5);
    expect(stalls.map((s) => s.width)).toEqual([expect.closeTo(3.4, 9), expect.closeTo(3.4, 9)]);
    expect(stalls[0].depth).toBeCloseTo(3.9, 9);
    expect(stalls[0].localY).toBeCloseTo(-2.75 + 0.6 + 1.95, 9);
    // 最小の敷地より小さくても、1 枠・奥行 3.2m は確保する
    const tiny = lotOf(3, 4).stalls;
    expect(tiny.map((s) => [s.width, s.depth])).toEqual([[2.5, 3.2]]);
  });

  it('17 枠目からは、ロック板の状態を最初の枠から繰り返す', () => {
    const { stalls } = lotOf(46.2, 10, 1);
    expect(stalls).toHaveLength(18);
    expect(stalls.filter((s) => s.flapRaised).map((s) => s.index)).toEqual([1, 17]);
  });

  it('看板と精算機は道路側の片隅、照明は奥の反対側に置く', () => {
    const left = lotOf(10, 10, 0);
    expect(left.signPos).toEqual({ localX: -4.45, localY: 4.45 });
    expect(left.payMachinePos).toEqual({ localX: -4.35, localY: expect.closeTo(2.9, 9) });
    expect(left.lightPositions).toEqual([{ localX: 4.5, localY: -4.5 }]);
    const right = lotOf(10, 6, 2);
    expect(right.signPos).toEqual({ localX: 4.45, localY: 2.45 });
    expect(right.payMachinePos).toEqual({ localX: 4.35, localY: expect.closeTo(1.2, 9) });
    expect(right.lightPositions).toEqual([{ localX: -4.5, localY: -2.5 }]);
  });

  it('幅 12m 以上では、照明を奥の両端に置く', () => {
    expect(lotOf(11.9, 10).lightPositions).toHaveLength(1);
    expect(lotOf(12, 10).lightPositions).toEqual([
      { localX: 5.5, localY: -4.5 },
      { localX: -5.5, localY: -4.5 },
    ]);
  });

  it('敷地の情報と満空の状態を引き継ぐ', () => {
    expect(lotOf(10, 10, 4.7)).toMatchObject({
      cx: 1,
      cy: 2,
      bx: 3,
      by: 4,
      x: 50,
      y: 60,
      w: 10,
      d: 10,
      baseZ: 7,
      facingRad: UP,
      isVacant: false,
      variantHash: 4,
    });
    expect(lotOf(10, 10, 3).isVacant).toBe(true);
    expect(lotOf(10, 10, -8).variantHash).toBe(8);
  });

  it('道路が東西にあるときは、幅と奥行を入れ替えて扱う', () => {
    expect(computeParkingLocalSize(12, 6, Math.PI)).toEqual({ localW: 6, localD: 12 });
    expect(computeParkingLocalSize(12, 6, 0)).toEqual({ localW: 6, localD: 12 });
    expect(computeParkingLocalSize(12, 6, -UP)).toEqual({ localW: 12, localD: 6 });
  });

  it('駐車場内の右方向と道路方向を、マップの座標へ直す', () => {
    // 道路が +Y のとき右は +X、道路が +X のとき右は -Y
    expect(parkingLocalToWorld(10, 20, UP, 3, 4)).toEqual([expect.closeTo(13, 9), expect.closeTo(24, 9)]);
    expect(parkingLocalToWorld(10, 20, 0, 3, 4)).toEqual([14, 17]);
  });
});

describe('駐車場にできる場所', () => {
  const clearanceHalf = 8;

  it('5.5m 四方以上の広さが要る', () => {
    expect(hasSufficientParkingSpace(5.5, 5.5, UP)).toBe(true);
    expect(hasSufficientParkingSpace(5.4, 9, UP)).toBe(false);
    expect(hasSufficientParkingSpace(9, 5.4, UP)).toBe(false);
  });

  it('最も近い道路のある側を入口にする', () => {
    const facing = vi.fn((x0: number, y0: number, x1: number, y1: number): number | null =>
      resolveParkingRoadFacing({ x: 0, y: 0, w: 10, d: 10 }, [{ x0, y0, x1, y1, clearanceHalf }]),
    );
    expect(facing(14, -50, 14, 50)).toBe(0);
    expect(facing(-14, -50, -14, 50)).toBe(Math.PI);
    expect(facing(-50, 14, 50, 14)).toBe(UP);
    expect(facing(-50, -14, 50, -14)).toBe(-UP);
    // 斜め 45 度の先に端がある道路は、東西を優先する
    expect(facing(14, 14, 14, 50)).toBe(0);
    const near = { x0: -50, y0: 14, x1: 50, y1: 14, clearanceHalf };
    const far = { x0: 16, y0: -50, x1: 16, y1: 50, clearanceHalf };
    expect(resolveParkingRoadFacing({ x: 0, y: 0, w: 10, d: 10 }, [near, far])).toBe(UP);
    expect(resolveParkingRoadFacing({ x: 0, y: 0, w: 10, d: 10 }, [far, near])).toBe(UP);
  });

  it('道路の端から 5m を超えて離れるか、1.5m を超えて食い込む場所は使わない', () => {
    const facing = vi.fn((roadY: number): number | null =>
      resolveParkingRoadFacing({ x: 0, y: 0, w: 10, d: 10 }, [
        { x0: -50, y0: roadY, x1: 50, y1: roadY, clearanceHalf },
      ]),
    );
    // 敷地の端は y=5。道路の端は中心線から 8m
    expect(facing(18)).toBe(UP);
    expect(facing(18.1)).toBeNull();
    expect(facing(11.5)).toBe(UP);
    expect(facing(11.4)).toBeNull();
    expect(resolveParkingRoadFacing({ x: 0, y: 0, w: 10, d: 10 }, [])).toBeNull();
  });

  it('四隅のどれかが道路に食い込むか、中央を道路が通る場所は使わない', () => {
    const corners = [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ];
    for (const [sx, sy] of corners) {
      const seg = { x0: sx * 12, y0: sy * 7, x1: sx * 12.1, y1: sy * 7, clearanceHalf: 4.5 };
      expect(resolveParkingRoadFacing({ x: 0, y: 0, w: 20, d: 10 }, [seg])).toBeNull();
    }
    const crossing = { x0: -1, y0: 0.5, x1: 1, y1: 0.5, clearanceHalf: 4 };
    expect(resolveParkingRoadFacing({ x: 0, y: 0, w: 40, d: 40 }, [crossing])).toBeNull();
  });

  it('矩形どうしは、余白を足した範囲が触れるだけなら重ならない', () => {
    const a = { x: 0, y: 0, w: 10, d: 6 };
    expect(parkingRectsOverlap(a, { x: 9, y: 0, w: 8, d: 4 })).toBe(false);
    expect(parkingRectsOverlap(a, { x: 8.9, y: 0, w: 8, d: 4 })).toBe(true);
    expect(parkingRectsOverlap(a, { x: 0, y: -5, w: 8, d: 4 })).toBe(false);
    expect(parkingRectsOverlap(a, { x: 0, y: -4.9, w: 8, d: 4 })).toBe(true);
    expect(parkingRectsOverlap(a, { x: 9.5, y: 5.5, w: 8, d: 4 }, 1)).toBe(true);
    expect(parkingRectsOverlap(a, { x: 10, y: 0, w: 8, d: 4 }, 1)).toBe(false);
    expect(parkingRectsOverlap(a, { x: 0, y: 6, w: 8, d: 4 }, 1)).toBe(false);
  });
});

describe('駐車場に置き換える建物', () => {
  const low = { kind: 'commercial_building', baseZ: 3, layers: [{ zBottom: 3, height: 10 }] };

  it('高さは最も高い層で測り、地面より下の層だけなら 0 とする', () => {
    const layers = [
      { zBottom: 3, height: 12 },
      { zBottom: 3, height: 4 },
    ];
    expect(computeBuildingHeightAboveBase({ ...low, layers })).toBe(12);
    expect(computeBuildingHeightAboveBase({ ...low, layers: [{ zBottom: -5, height: 2 }] })).toBe(0);
  });

  it('16 棟に 1 棟の割合で、箱形の低い建物だけを選ぶ', () => {
    expect(isReplaceableByParking({ ...low, footprintShape: 'box', footprintPolygon: [] })).toBe(true);
    expect(isReplaceableByParking({ ...low, footprintPolygon: [[0, 0]] })).toBe(false);
    const chosen = Array.from({ length: 40 }, (_, i) => i).filter((h) =>
      shouldReplaceBuildingWithParking(low, h + 0.5),
    );
    expect(chosen).toEqual([0, 16, 32]);
  });
});
