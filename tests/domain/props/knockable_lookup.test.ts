import { describe, expect, it } from 'vitest';
import { createKnockableProp } from '../../../src/domain/props/knockableProps';
import { KnockablePropSystem, type KnockingVehicle } from '../../../src/game-app/game/KnockablePropSystem';

/**
 * 配置物に当てる車両
 * @param over 上書きする値
 * @returns 長さ 4m・幅 2m で東へ 10m/s で走る車両
 */
function knocker(over: Partial<KnockingVehicle> = {}): KnockingVehicle {
  return {
    x: 0,
    y: 0,
    z: 0,
    angle: 0,
    vx: 10,
    vy: 0,
    isAlive: true,
    spec: { lengthMeters: 4, widthMeters: 2 },
    /**
     * 軌道車両か
     * @returns 常に false
     */
    isRailVehicle: () => false,
    ...over,
  };
}

/**
 * どこも見えていない
 * @returns 常に true
 */
const hidden = (): boolean => true;

/**
 * コーンを並べ、車両を 1 回当てる
 * @param at コーンの位置
 * @param v 車両
 * @param ground 地面の高さ
 * @returns 飛んだコーンの番号
 */
function hitCones(at: [number, number][], v: KnockingVehicle, ground = 0): number[] {
  const sys = new KnockablePropSystem(
    at.map(([x, y], i) => createKnockableProp(i, 'cone', x, y, 0)),
    () => ground,
  );
  sys.step(0, [v], hidden);
  return sys.props.filter((p) => p.state !== 'home').map((p) => p.index);
}

describe('吹き飛ばせる配置物の探し方', () => {
  it('格子の境目や負の座標でも、触れているものだけを飛ばす', () => {
    for (const cx of [-8, 0, 8, 100]) {
      for (const cy of [-16, 0, 24]) {
        for (const angle of [0, Math.PI / 2]) {
          const [dx, dy] = angle === 0 ? [2, 1] : [1, 2];
          const at: [number, number][] = [
            [cx + dx, cy],
            [cx - dx, cy],
            [cx, cy + dy],
            [cx, cy - dy],
            [cx + dx + 1, cy],
            [cx, cy - dy - 1],
            [cx + 64, cy],
            [cx, cy + 64],
          ];
          expect(hitCones(at, knocker({ x: cx, y: cy, angle }))).toEqual([0, 1, 2, 3]);
        }
      }
    }
  });

  it('壊れた車・軌道車両・1m/s 未満の車では飛ばず、縦横どちらの速さでも飛ぶ', () => {
    const cone: [number, number][] = [[2, 0]];
    expect(hitCones(cone, knocker({ isAlive: false }))).toEqual([]);
    expect(hitCones(cone, knocker({ isRailVehicle: hidden }))).toEqual([]);
    expect(hitCones(cone, knocker({ vx: 0.99 }))).toEqual([]);
    expect(hitCones(cone, knocker({ vx: 1 }))).toEqual([0]);
    expect(hitCones(cone, knocker({ vx: 0.9, vy: -0.9 }))).toEqual([0]);
  });

  it('地面との高さの差が 2m ちょうどまでなら当たる', () => {
    const cone: [number, number][] = [[2, 0]];
    expect([9, 7, 5, 9.1, 4.9].map((z) => hitCones(cone, knocker({ z }), 7).length)).toEqual([1, 1, 1, 0, 0]);
  });

  it('1.5m より高く浮いた配置物には当たらず、動いた先のものには当たる', () => {
    const sys = new KnockablePropSystem([createKnockableProp(0, 'cone', 2, 0, 0)], () => 0);
    const [cone] = sys.props;
    sys.step(0, [knocker()], hidden);
    for (const [lift, moved] of [
      [1.51, false],
      [1.5, true],
    ] as const) {
      Object.assign(cone, { x: 300, y: 300, lift, vx: 0, vy: 0, vz: 0, cooldown: 0, state: 'moving' });
      sys.step(0, [knocker({ x: 299, y: 300 })], hidden);
      expect(cone.vx > 0).toBe(moved);
    }
  });

  it('1 回に進めるのは 0.05 秒までで、地形の無いマップには何も置かない', () => {
    const sys = new KnockablePropSystem([createKnockableProp(0, 'cone', 2, 0, 0)], () => 0);
    sys.step(0, [knocker()], hidden);
    const { x, vx } = sys.props[0];
    sys.step(10, [], hidden);
    expect(sys.props[0].x).toBeCloseTo(x + vx * 0.05, 9);
    const empty = { terrainCells: [] } as unknown as Parameters<typeof KnockablePropSystem.fromProject>[0];
    for (const project of [null, undefined, empty]) {
      const none = KnockablePropSystem.fromProject(project);
      expect(none.props).toEqual([]);
      expect(() => none.step(1, [knocker()], hidden)).not.toThrow();
    }
  });
});
