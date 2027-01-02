import { describe, expect, it, vi } from 'vitest';
import { NpcPedestrianActor } from '../../../src/game-app/game/CharacterActor';

/**
 * 原点に立つ Z 物理検証用の NPC を作る。
 * @param z 初期高さ
 * @param vz 初期垂直速度
 * @returns NPC アクター
 */
function actorAt(z: number, vz: number): NpcPedestrianActor {
  return new NpcPedestrianActor({ id: 'ped_z', role: 'civilian', x: 0, y: 0, z, vz });
}

/**
 * 固定の地面高度・車両上面高度で updateZPhysics を 1 回実行する。
 * @param actor 対象アクター
 * @param dt 経過時間
 * @param groundZ 地面高度
 * @param roofZ 車両上面高度（なしは null）
 * @param landOnVehicles 車両上面へ着地するか
 * @returns updateZPhysics の戻り値
 */
function stepZ(actor: NpcPedestrianActor, dt: number, groundZ: number, roofZ: number | null, landOnVehicles = false) {
  return actor.updateZPhysics(
    dt,
    () => groundZ,
    () => roofZ,
    landOnVehicles,
  );
}

describe('CharacterActor.updateZPhysics の着地・吸着・バウンド境界', () => {
  it('車両上面の判定半径は衝突半径 - 0.05 を使う', () => {
    const actor = actorAt(5, 0);
    const roof = vi.fn().mockReturnValue(null);
    actor.updateZPhysics(0.125, () => 0, roof, true);
    expect(roof).toHaveBeenCalledTimes(2);
    expect(roof.mock.calls[0][2]).toBeCloseTo(0.35, 9);
  });

  it('landOnVehicles=false では足元の車両上面を支持面にせず、落下判定でバウンドする', () => {
    const actor = actorAt(1, 0);
    expect(stepZ(actor, 0.125, 0, 1)).toBe(0);
    expect(actor).toMatchObject({ z: 1.05, vz: 4.5 });
  });

  it('landOnVehicles=true で車両上面から 0.35m 以内に静止していれば上面へ吸着する', () => {
    const actor = actorAt(1.2, 0);
    expect(stepZ(actor, 0.125, 0, 1, true)).toBe(1);
    expect(actor).toMatchObject({ z: 1, vz: 0 });
  });

  it('車両上面より 0.15m 以上低ければ車両上面を支持面にしない', () => {
    const actor = actorAt(0, 0);
    expect(stepZ(actor, 0.125, 0, 2, true)).toBe(0);
    expect(actor.z).toBe(0);
  });

  it('車両上面 - 0.15m ちょうどなら初期判定の車両上面へ吸着する', () => {
    const actor = actorAt(2 - 0.15, 0);
    const roof = vi.fn().mockReturnValueOnce(2).mockReturnValue(null);
    expect(actor.updateZPhysics(0.125, () => 0, roof, true)).toBe(2);
    expect(actor).toMatchObject({ z: 2, vz: 0 });
  });

  it('静止中は地面 + 0.35m ちょうどまで地面へ吸着し、それより上は落下を始める', () => {
    const snapped = actorAt(0.35, 0);
    expect(stepZ(snapped, 0.125, 0, null)).toBe(0);
    expect(snapped).toMatchObject({ z: 0, vz: 0 });

    const falling = actorAt(0.5, 0);
    stepZ(falling, 0.125, 0, null);
    expect(falling).toMatchObject({ z: 0.5, vz: -2.25 });
  });

  it('落下で地面高度ちょうどに達したら着地して速度を止める', () => {
    const actor = actorAt(1, -8);
    expect(stepZ(actor, 0.125, 0, null)).toBe(0);
    expect(actor).toMatchObject({ z: 0, vz: 0 });
  });

  it('落下中の車両上面バウンドは上面 -0.35m 〜 +0.05m の範囲（端を含む）で起こる', () => {
    for (const z of [2 - 0.35, 2 + 0.05]) {
      const actor = actorAt(z, 0);
      stepZ(actor, 0.125, 0, 2);
      expect(actor).toMatchObject({ z: 2.05, vz: 4.5 });
    }
    const zeroVz = actorAt(1.7, 2.25);
    stepZ(zeroVz, 0.125, 0, 2);
    expect(zeroVz).toMatchObject({ z: 2.05, vz: 4.5 });
  });

  it('上面より高い位置・上面より 0.35m 超低い空中・上昇中は車両上面でバウンドしない', () => {
    const high = actorAt(5, 0);
    stepZ(high, 0.125, 0, 2);
    expect(high).toMatchObject({ z: 5, vz: -2.25 });

    const belowRoof = actorAt(1, 0);
    stepZ(belowRoof, 0.125, 0, 2);
    expect(belowRoof).toMatchObject({ z: 1, vz: -2.25 });

    const rising = actorAt(1.7, 5);
    stepZ(rising, 0.0625, 0, 2);
    expect(rising).toMatchObject({ z: 2.0125, vz: 3.875 });
  });

  it('地面下から上昇中でも、地面以上の低い車両上面から 0.35m 以内ならバウンドする', () => {
    const cases: Array<{ roof: number; z0: number; vz0: number; dt: number; bounced: boolean }> = [
      { roof: 0.1, z0: -0.2, vz0: 5, dt: 0.01, bounced: true },
      { roof: 0, z0: -0.2, vz0: 5, dt: 0.01, bounced: true },
      { roof: 0.1, z0: -0.25, vz0: 4, dt: 0.0625, bounced: true },
      { roof: 0.35, z0: -0.25, vz0: 4, dt: 0.0625, bounced: true },
      { roof: -0.1, z0: -0.2, vz0: 5, dt: 0.01, bounced: false },
      { roof: 0.35, z0: -0.2, vz0: 5, dt: 0.01, bounced: false },
    ];
    for (const c of cases) {
      const actor = actorAt(c.z0, c.vz0);
      stepZ(actor, c.dt, 0, c.roof);
      if (c.bounced) {
        expect(actor.vz).toBe(4.5);
        expect(actor.z).toBeCloseTo(c.roof + 0.05, 9);
      } else {
        expect(actor).toMatchObject({ z: 0, vz: 0 });
      }
    }
  });
});

describe('CharacterActor.stepAirborneCorpsePhysics の空中挙動', () => {
  it('車両上面の判定半径は衝突半径 - 0.05 を使う', () => {
    const actor = actorAt(0, 0);
    const roof = vi.fn().mockReturnValue(null);
    actor.stepAirborneCorpsePhysics(0.125, () => 0, roof, vi.fn());
    expect(roof.mock.calls[0][2]).toBeCloseTo(0.35, 9);
  });

  it('足元より高い車両上面は支持面にせず、地面に静止したまま停止する', () => {
    const actor = actorAt(0, 0);
    Object.assign(actor, { vx: 3, vy: 1 });
    const moveOnFoot = vi.fn();
    expect(
      actor.stepAirborneCorpsePhysics(
        0.125,
        () => 0,
        () => 2,
        moveOnFoot,
      ),
    ).toBe(false);
    expect(actor).toMatchObject({ z: 0, vx: 0, vy: 0 });
    expect(moveOnFoot).not.toHaveBeenCalled();
  });

  it('空中では水平速度で移動しつつスピンし、水平速度を保つ', () => {
    const actor = actorAt(5, 0);
    Object.assign(actor, { vx: 0, vy: 2 });
    const moveOnFoot = vi.fn();
    expect(
      actor.stepAirborneCorpsePhysics(
        0.125,
        () => 0,
        () => null,
        moveOnFoot,
      ),
    ).toBe(true);
    expect(moveOnFoot).toHaveBeenCalledExactlyOnceWith(0, 0.25);
    expect(actor.vy).toBe(2);
    expect(actor.angle).toBeCloseTo(Math.PI / 2, 9);
  });

  it('水平速度が 0 なら水平移動を呼ばない', () => {
    const actor = actorAt(5, 0);
    const moveOnFoot = vi.fn();
    actor.stepAirborneCorpsePhysics(
      0.125,
      () => 0,
      () => null,
      moveOnFoot,
    );
    expect(moveOnFoot).not.toHaveBeenCalled();
  });

  it('地面すれすれでも落下中なら水平速度を止めない', () => {
    const actor = actorAt(0.5, -3.95);
    Object.assign(actor, { vx: 1, vy: 0 });
    actor.stepAirborneCorpsePhysics(
      0.125,
      () => 0,
      () => null,
      vi.fn(),
    );
    expect(actor.z).toBeGreaterThan(0);
    expect(actor.z).toBeLessThan(0.01);
    expect(actor.vx).toBe(1);
  });
});
