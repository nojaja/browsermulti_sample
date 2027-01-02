import { describe, expect, it } from 'vitest';
import { mulberry32 } from '../../../src/domain/math/prng';
import { VEHICLES, type VehicleCategory } from '../../../src/game-app/game/constants';
import { hasClearVehicleSpawnSpace } from '../../../src/game-app/game/npc/traffic/spawning/VehicleSpawnClearance';
import type { IWorldState } from '../../../src/game-app/game/WorldTypes';

type Point = [number, number];

/** 車両の位置と向き */
interface Pose {
  category: VehicleCategory;
  x: number;
  y: number;
  angle: number;
  exploded?: boolean;
}

/**
 * 車両だけを置いたワールド
 * @param vehicles 車両
 * @returns ワールド
 */
function worldOf(...vehicles: Pose[]): IWorldState {
  return { vehicles: new Map(vehicles.map((v, i) => [String(i), v])) } as unknown as IWorldState;
}

/**
 * 長方形の 4 隅
 * @param p 中心と向き
 * @param halfL 半長 [m]
 * @param halfW 半幅 [m]
 * @returns 頂点
 */
function corners(p: Pose, halfL: number, halfW: number): Point[] {
  const [c, s] = [Math.cos(p.angle), Math.sin(p.angle)];
  return [
    [1, 1],
    [1, -1],
    [-1, -1],
    [-1, 1],
  ].map(([l, w]) => [p.x + c * l * halfL - s * w * halfW, p.y + s * l * halfL + c * w * halfW]);
}

/**
 * 凸多角形を半平面で順に切り、残りがあるかで重なりを調べる（判定の実装とは別の方法）
 * @param a 多角形
 * @param b 多角形
 * @returns 重なるか
 */
function polygonsOverlap(a: Point[], b: Point[]): boolean {
  let rest = a;
  b.forEach((p, i) => {
    const q = b[(i + 1) % b.length];
    /**
     * 辺の内側なら正になる値
     * @param v 点
     * @returns 符号付きの大きさ
     */
    const inside = (v: Point): number => (v[0] - p[0]) * (q[1] - p[1]) - (v[1] - p[1]) * (q[0] - p[0]);
    rest = rest.flatMap((v, k) => {
      const w = rest[(k + 1) % rest.length];
      const [dv, dw] = [inside(v), inside(w)];
      const t = dv / (dv - dw);
      const cut: Point[] = dv > 0 !== dw > 0 ? [[v[0] + (w[0] - v[0]) * t, v[1] + (w[1] - v[1]) * t]] : [];
      return dv > 0 ? [v, ...cut] : cut;
    });
  });
  return rest.length > 0;
}

describe('車両を出現させる位置の空き判定', () => {
  it('どの向きの 2 台でも、前後 1.2m・左右 0.6m の余裕を付けた車体の重なりと一致する', () => {
    const rand = mulberry32(5);
    const wrong: string[] = [];
    const counts = [0, 0];
    for (let i = 0; i < 1500; i++) {
      const spawn: Pose = { category: 'compact', x: 300, y: 500, angle: rand() * Math.PI * 2 };
      const at = rand() * Math.PI * 2;
      const r = 1.5 + rand() * 9;
      const other: Pose = {
        category: 'bus',
        x: 300 + Math.cos(at) * r,
        y: 500 + Math.sin(at) * r,
        angle: rand() * Math.PI * 2,
      };
      const overlaps = polygonsOverlap(
        corners(spawn, VEHICLES.compact.lengthMeters / 2 + 1.2, VEHICLES.compact.widthMeters / 2 + 0.6),
        corners(other, VEHICLES.bus.lengthMeters / 2, VEHICLES.bus.widthMeters / 2),
      );
      counts[Number(overlaps)]++;
      const clear = hasClearVehicleSpawnSpace(worldOf(other), 'compact', spawn.x, spawn.y, spawn.angle);
      if (clear === overlaps) wrong.push(JSON.stringify({ spawn, other, overlaps }));
    }
    expect(wrong).toEqual([]);
    expect(Math.min(...counts)).toBeGreaterThan(300);
  });

  it('斜めを向いた連結トレーラの、後ろの端まで空きを確かめる', () => {
    const { trailer, lengthMeters } = VEHICLES.truck;
    const spec = VEHICLES[trailer!.category];
    const shift = trailer!.couplerOffsetMeters - spec.kingpinOffsetMeters!;
    const rear = shift - spec.lengthMeters / 2 - 1.2;
    const half = VEHICLES.compact.lengthMeters / 2;
    const angle = 0.7;
    /**
     * 連結車の中心線上で、前後へ離した所に小型車がいるときに空いているか
     * @param along 前後の距離 [m]
     * @returns 空いているか
     */
    const clearAt = (along: number): boolean => {
      const other: Pose = {
        category: 'compact',
        x: 40 + Math.cos(angle) * along,
        y: 90 + Math.sin(angle) * along,
        angle,
      };
      return hasClearVehicleSpawnSpace(worldOf(other), 'truck', 40, 90, angle);
    };
    const front = lengthMeters / 2 + 1.2;
    expect([rear - half - 0.05, rear - half + 0.05, front + half - 0.05, front + half + 0.05].map(clearAt)).toEqual([
      true,
      false,
      false,
      true,
    ]);
  });

  it('連結トレーラの横は、左右 0.6m の余裕まで空きを確かめる', () => {
    const { trailer } = VEHICLES.truck;
    const spec = VEHICLES[trailer!.category];
    const y = trailer!.couplerOffsetMeters - spec.kingpinOffsetMeters! - 4;
    const side = spec.widthMeters / 2 + 0.6 + VEHICLES.compact.widthMeters / 2;
    /**
     * 上向きの連結車のトレーラの横に、同じ向きの小型車がいるときに空いているか
     * @param x 横の距離 [m]
     * @returns 空いているか
     */
    const clearAt = (x: number): boolean => {
      const angle = Math.PI / 2;
      return hasClearVehicleSpawnSpace(worldOf({ category: 'compact', x, y, angle }), 'truck', 0, 0, angle);
    };
    expect([-side - 0.05, 0.05 - side, side - 0.05, side + 0.05].map(clearAt)).toEqual([true, false, false, true]);
  });

  it('壊れた車・電車・未知の車両は無視して、残りの車両を調べる', () => {
    const at = { x: 0, y: 0, angle: 0 };
    const ignored: Pose[] = [
      { ...at, category: 'compact', exploded: true },
      { ...at, category: 'train' },
      { ...at, category: 'unknown' as VehicleCategory },
    ];
    expect(hasClearVehicleSpawnSpace(worldOf(...ignored), 'compact', 0, 0, 0)).toBe(true);
    expect(hasClearVehicleSpawnSpace(worldOf(...ignored, { ...at, category: 'compact' }), 'compact', 0, 0, 0)).toBe(
      false,
    );
  });
});
