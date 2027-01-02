import { describe, expect, it, vi } from 'vitest';
import { crashDebrisCount, debrisScatter, debrisSpeedFactor } from '../../../../../src/domain/vfx/collisionDebris';
import { CRASH_SPARK_SPREAD, crashSparkCount, crashSparkSpeed } from '../../../../../src/domain/vfx/vehicleDamageVfx';
import { CombatVfxPool } from '../../../../../src/game-app/engine/vfx/CombatVfxPool';
import { emitVehicleFire, emitFireZoneFlame } from '../../../../../src/game-app/engine/vfx/FireParticles';
import { EXPLOSION_SPECS } from '../../../../../src/game-app/game/constants';
import type { ExplosionEvent } from '../../../../../src/game-app/game/WorldState';

// CombatVfxPool の各エフェクトが、どの粒子をどの初期値（位置・速度・遅延・大きさ・色）で出すかを、
// プールへの allocate 呼び出しを捕捉して仕様式と照合する。

type Init = Parameters<CombatVfxPool['additivePool']['allocate']>[0];

/**
 * 乱数を固定し、プールへの割り当てを記録しながら処理を実行する。
 * @param fn 実行する処理
 * @param r 固定する Math.random の値
 * @param pool 使うプール（省略時は新規）
 * @returns 加算プール・通常プールへ割り当てた初期値
 */
function record(fn: (pool: CombatVfxPool) => void, r = 0.25, pool = new CombatVfxPool(512)) {
  const add: Init[] = [];
  const alpha: Init[] = [];
  const random = vi.spyOn(Math, 'random').mockReturnValue(r);
  const a = vi.spyOn(pool.additivePool, 'allocate').mockImplementation((i) => void add.push({ ...i }));
  const b = vi.spyOn(pool.alphaPool, 'allocate').mockImplementation((i) => void alpha.push({ ...i }));
  try {
    fn(pool);
  } finally {
    random.mockRestore();
    a.mockRestore();
    b.mockRestore();
  }
  return { add, alpha };
}

/**
 * 初期値の一部が一致することを確認する（数値は近似）。
 * @param actual 実際の初期値
 * @param expected 期待する部分
 * @param label 失敗時の表示
 */
function expectInit(actual: Init | undefined, expected: Partial<Init>, label = ''): void {
  expect(actual, label).toBeDefined();
  for (const [k, v] of Object.entries(expected)) {
    const got = (actual as unknown as Record<string, unknown>)[k];
    if (typeof v === 'number' && !Number.isInteger(v)) expect(got, `${label}.${k}`).toBeCloseTo(v, 9);
    else expect(got, `${label}.${k}`).toBe(v);
  }
}

/**
 * 爆発イベント。
 * @param over 上書きする値
 * @returns イベント
 */
const evt = (over: Partial<ExplosionEvent> = {}): ExplosionEvent =>
  ({
    eventId: 1,
    x: 10,
    y: 20,
    z: 3.5,
    radius: 30,
    explosionClass: 'EXPLODE_NORMAL',
    attackerId: null,
    ...over,
  }) as ExplosionEvent;

const FIREBALLS = { EXPLODE_SMALL: 4, EXPLODE_NORMAL: 8, EXPLODE_LARGE: 12, EXPLODE_NO_RING: 6 } as const;
const SPARKS = { EXPLODE_SMALL: 14, EXPLODE_NORMAL: 26, EXPLODE_LARGE: 36, EXPLODE_NO_RING: 16 } as const;
const DEBRIS = { EXPLODE_SMALL: 5, EXPLODE_NORMAL: 9, EXPLODE_LARGE: 12, EXPLODE_NO_RING: 6 } as const;

/**
 * 爆発の煙 12 本の期待値。
 * @param e 爆発イベント
 * @param zr 地面からの爆発の高さ
 * @returns 期待値
 */
function smokePlumes(e: ExplosionEvent, zr: number): Partial<Init>[] {
  return Array.from({ length: 12 }, (_, i) => {
    const a = (i / 12) * Math.PI * 2;
    return {
      kind: 'smoke_plume',
      x: e.x + Math.cos(a) * 1.4,
      y: e.y + Math.sin(a) * 1.4,
      z: zr + 0.45,
      vx: Math.cos(a) * 1.8 + 0.4,
      vy: Math.sin(a) * 1.8,
      vz: 2.6 + (i % 3) * 0.6,
      delay: 0.12 + (i % 4) * 0.03,
      rotation: a,
    } as Partial<Init>;
  });
}

/**
 * 爆発の火花 n 個の期待値。
 * @param e 爆発イベント
 * @param zr 地面からの爆発の高さ
 * @param n 個数
 * @returns 期待値
 */
function sparks(e: ExplosionEvent, zr: number, n: number): Partial<Init>[] {
  return Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    const spd = 7.5 + (i % 4) * 3.0;
    return {
      kind: 'spark',
      x: e.x,
      y: e.y,
      z: zr + 0.35,
      vx: Math.cos(a) * spd,
      vy: Math.sin(a) * spd,
      vz: 5.5 + (i % 3) * 2.0,
      rotation: a,
      colorHex: i % 2 === 0 ? 0xfde047 : 0xfb923c,
    } as Partial<Init>;
  });
}

/**
 * 爆発の破片 n 個の期待値。
 * @param zr 地面からの爆発の高さ
 * @param n 個数
 * @returns 期待値
 */
function debris(zr: number, n: number): Partial<Init>[] {
  return Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2 + 0.2;
    const spd = 5.5 + (i % 4) * 1.4;
    return {
      kind: 'debris',
      z: zr + 0.4,
      vx: Math.cos(a) * spd,
      vy: Math.sin(a) * spd,
      rotation: a,
    } as Partial<Init>;
  });
}

describe('爆発', () => {
  it('閃光・衝撃波・火球・煙・火花・破片を、地面からの高さと爆風半径に合わせて出す', () => {
    const e = evt();
    const { add, alpha } = record((p) => {
      p.setGroundHeightSource(() => 2);
      p.spawnExplosion(e);
    });
    const zr = 1.5; // 3.5 - 地面 2
    const rMax = 30;
    const n = FIREBALLS.EXPLODE_NORMAL;
    expect(add).toHaveLength(1 + 1 + 1 + n + SPARKS.EXPLODE_NORMAL);
    expect(alpha).toHaveLength(12 + DEBRIS.EXPLODE_NORMAL);

    expectInit(add[0], { kind: 'core_flash', x: 10, y: 20, z: zr + 0.3, endScale: rMax * 0.98 }, 'flash');
    expectInit(
      add[1],
      { kind: 'blast_ring', x: 10, y: 20, z: zr + 0.05, endScale: rMax * 2.2, horizontal: true },
      'ring',
    );
    expectInit(add[2], { kind: 'fireball', x: 10, y: 20, z: zr + 0.45, endScale: rMax * 1.15 }, 'fireball');
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + 0.3;
      const dist = rMax * (i % 2 === 0 ? 0.24 : 0.36);
      expectInit(
        add[3 + i],
        {
          kind: 'fireball',
          x: 10 + Math.cos(a) * dist,
          y: 20 + Math.sin(a) * dist,
          z: zr + 0.3 + (i % 2) * 0.25,
          vx: Math.cos(a) * 2.4,
          vy: Math.sin(a) * 2.4,
          vz: 1.5 + (i % 3) * 0.35,
          delay: 0.015 + i * 0.012,
          endScale: rMax * 0.85,
          rotation: a,
          spin: i % 2 === 0 ? 1.5 : -1.6,
          colorHex: i % 2 === 0 ? 0xfacc15 : 0xf97316,
        },
        `sub${i}`,
      );
    }
    sparks(e, zr, SPARKS.EXPLODE_NORMAL).forEach((x, i) => expectInit(add[3 + n + i], x, `spark${i}`));
    smokePlumes(e, zr).forEach((x, i) => expectInit(alpha[i], x, `smoke${i}`));
    debris(zr, DEBRIS.EXPLODE_NORMAL).forEach((x, i) => expectInit(alpha[12 + i], x, `debris${i}`));
  });

  it('爆風半径が小さければクラス既定半径の 0.8 倍を使い、各大きさに下限がある', () => {
    const { add } = record((p) => p.spawnExplosion(evt({ radius: 0, explosionClass: 'EXPLODE_SMALL', z: 0 })));
    const rMax = EXPLOSION_SPECS.EXPLODE_SMALL.radiusMeters * 0.8; // 5.2
    expectInit(add[0], { endScale: 6.8, z: 0.3 });
    expectInit(add[1], { kind: 'blast_ring', endScale: rMax * 2.2 });
    expectInit(add[2], { endScale: 6.4 });
    expectInit(add[3], { endScale: rMax * 0.85, x: 10 + Math.cos(0.3) * rMax * 0.24 }); // 4.42（下限 4.4 より大きい）
    expect(add.filter((i) => i.kind === 'fireball')).toHaveLength(1 + FIREBALLS.EXPLODE_SMALL);
    expect(add.filter((i) => i.kind === 'spark')).toHaveLength(SPARKS.EXPLODE_SMALL);
  });

  it('地面より低い爆発は地面の高さから出し、衝撃波なしのクラスはリングを出さない', () => {
    const { add, alpha } = record((p) => {
      p.setGroundHeightSource(() => 5);
      p.spawnExplosion(evt({ z: 1, explosionClass: 'EXPLODE_NO_RING' }));
    });
    expect(add.some((i) => i.kind === 'blast_ring')).toBe(false);
    expectInit(add[0], { kind: 'core_flash', z: 0.3 });
    expect(add.filter((i) => i.kind === 'fireball')).toHaveLength(1 + FIREBALLS.EXPLODE_NO_RING);
    expect(alpha.filter((i) => i.kind === 'debris')).toHaveLength(DEBRIS.EXPLODE_NO_RING);

    const large = record((p) => p.spawnExplosion(evt({ explosionClass: 'EXPLODE_LARGE' })));
    expect(large.add.filter((i) => i.kind === 'spark')).toHaveLength(SPARKS.EXPLODE_LARGE);
    expect(large.alpha.filter((i) => i.kind === 'debris')).toHaveLength(DEBRIS.EXPLODE_LARGE);
  });

  it('二次エフェクトは煙・破片と、跳ねる火花 6 個だけを出す', () => {
    const e = evt({ z: 0, explosionClass: 'EXPLODE_LARGE' });
    const { add, alpha } = record((p) => p.spawnExplosionSecondary(e));
    expect(add).toHaveLength(6);
    sparks(e, 0, 6).forEach((x, i) => expectInit(add[i], x, `spark${i}`));
    smokePlumes(e, 0).forEach((x, i) => expectInit(alpha[i], x, `smoke${i}`));
    debris(0, DEBRIS.EXPLODE_LARGE).forEach((x, i) => expectInit(alpha[12 + i], x, `debris${i}`));
  });
});

describe('武器・射撃', () => {
  const angle = 0.6;
  const c = Math.cos(angle);
  const s = Math.sin(angle);

  it('パンチは拳の先に、向きへ流れる閃きを出す', () => {
    const { add } = record((p) => p.spawnPunchSwing(1, 2, angle));
    expect(add).toHaveLength(1);
    expectInit(add[0], { kind: 'spark', x: 1 + c * 0.75, y: 2 + s * 0.75, vx: c * 2.5, vy: s * 2.5, rotation: angle });
  });

  it('マズルフラッシュは消音で小さく薄く、大口径（倍率 1.2 超）は橙色', () => {
    const r = record((p) => {
      p.spawnMuzzleFlash(1, 2, angle);
      p.spawnMuzzleFlash(1, 2, angle, true, 2);
      p.spawnMuzzleFlash(1, 2, angle, false, 1.2);
      p.spawnMuzzleFlash(1, 2, angle, false, 1.3);
    });
    expectInit(r.add[0], {
      kind: 'muzzle_flash',
      x: 1 + c * 0.7,
      y: 2 + s * 0.7,
      startScale: 0.75,
      endScale: 0.35,
      startAlpha: 0.95,
      rotation: angle,
      colorHex: 0xfef08a,
    });
    expectInit(r.add[1], { startScale: 0.56, endScale: 0.3, startAlpha: 0.25, colorHex: 0xfb923c });
    expectInit(r.add[2], { startScale: 0.9, colorHex: 0xfef08a });
    expectInit(r.add[3], { colorHex: 0xfb923c });
  });

  it('ロケットのバックブラストは後方へ扇状の煙 5・閃光 1・火花 5 を出す', () => {
    const { add, alpha } = record((p) => p.spawnRocketBackblast(1, 2, angle));
    const back = angle + Math.PI;
    expect(alpha).toHaveLength(5);
    expect(add).toHaveLength(6);
    for (let i = -2; i <= 2; i++) {
      const sa = back + i * 0.22;
      const sp = 4.2 + Math.abs(i) * 0.6;
      expectInit(
        alpha[i + 2],
        {
          kind: 'smoke_plume',
          x: 1 + Math.cos(back) * 0.65,
          y: 2 + Math.sin(back) * 0.65,
          vx: Math.cos(sa) * sp,
          vy: Math.sin(sa) * sp,
          rotation: sa,
          spin: i * 1.4,
        },
        `smoke${i}`,
      );
      const ka = back + i * 0.16;
      const ks = 6.5 + Math.abs(i) * 0.8;
      expectInit(
        add[i + 3],
        {
          kind: 'spark',
          x: 1 + Math.cos(back) * 0.45,
          y: 2 + Math.sin(back) * 0.45,
          vx: Math.cos(ka) * ks,
          vy: Math.sin(ka) * ks,
          rotation: ka,
          colorHex: i === 0 ? 0xfef08a : 0xf97316,
        },
        `spark${i}`,
      );
    }
    expectInit(add[0], {
      kind: 'core_flash',
      x: 1 + Math.cos(back) * 0.5,
      y: 2 + Math.sin(back) * 0.5,
      vx: Math.cos(back) * 1.5,
      vy: Math.sin(back) * 1.5,
      rotation: back,
    });
  });

  it('ロケットの軌跡は尾部から後ろ向きの煙と火花を出し、停止中でも向き 0 として扱う', () => {
    const R = 0.25;
    const { add, alpha } = record((p) => p.spawnRocketTrail(5, 6, 1.2, 3, 4), R);
    const dx = 0.6;
    const dy = 0.8;
    expectInit(alpha[0], {
      kind: 'smoke_plume',
      x: 5 - dx * 0.35,
      y: 6 - dy * 0.35,
      z: 1.2,
      vx: -dx * 1.2 + (R - 0.5) * 0.5,
      vy: -dy * 1.2 + (R - 0.5) * 0.5,
      rotation: R * Math.PI * 2,
    });
    expectInit(add[0], {
      kind: 'spark',
      x: 5 - dx * 0.35,
      y: 6 - dy * 0.35,
      z: 1.2,
      vx: -dx * 2.5,
      vy: -dy * 2.5,
      rotation: Math.atan2(dy, dx),
    });
    const still = record((p) => p.spawnRocketTrail(5, 6, 1.2, 0, 0), R);
    expectInit(still.add[0], { x: 5, y: 6, vx: -0, vy: -0, rotation: 0 });
  });
});

describe('衝突・損傷', () => {
  it('火花は速度の向きへ、塗装色があれば（0 でも）塗装片も出す', () => {
    const r = record((p) => {
      p.spawnSpark(1, 2, 3, -4);
      p.spawnSpark(1, 2, 3, -4, 0);
    });
    expect(r.add).toHaveLength(2);
    expect(r.alpha).toHaveLength(1);
    expectInit(r.add[0], { kind: 'spark', x: 1, y: 2, vx: 3, vy: -4, rotation: Math.atan2(-4, 3) });
    expectInit(r.alpha[0], { kind: 'debris', vx: 3 * 0.7, vy: -4 * 0.7, colorHex: 0 });
  });

  it('衝突火花は衝突の強さで数が決まり、向きの周り ±75° に散る（向きなしは全方向）', () => {
    const R = 0.25;
    const impact = 12;
    const n = crashSparkCount(impact);
    expect(n).toBeGreaterThan(3);
    let count = 0;
    const r = record((p) => {
      count = p.spawnImpactSparks(1, 2, 0, 3, impact, 0xabcdef);
    }, R);
    expect(count).toBe(n);
    expect(r.add).toHaveLength(n + 1); // + 塗装片に付く火花
    expect(r.alpha).toHaveLength(1);
    const ang = Math.PI / 2 + (R * 2 - 1) * CRASH_SPARK_SPREAD;
    const speed = crashSparkSpeed(impact, R);
    for (let i = 0; i < n; i++) {
      expectInit(
        r.add[i],
        {
          kind: 'spark',
          x: 1,
          y: 2,
          z: 0.3 + R * 0.4,
          vx: Math.cos(ang) * speed,
          vy: Math.sin(ang) * speed,
          vz: 1.5 + R * 3,
          ttl: 0.3 + R * 0.3,
          startScale: 0.5 + R * 0.3,
          rotation: ang,
          colorHex: i % 3 === 0 ? 0xfff3c4 : 0xffa53d,
        },
        `spark${i}`,
      );
    }
    expectInit(r.add[n], { vx: 0, vy: 3 * 0.3 });
    expectInit(r.alpha[0], { kind: 'debris', colorHex: 0xabcdef });

    const omni = record((p) => p.spawnImpactSparks(1, 2, 0, 0, impact), R);
    expect(omni.add).toHaveLength(n);
    expect(omni.alpha).toHaveLength(0);
    expectInit(omni.add[0], { rotation: (R * 2 - 1) * Math.PI });
    const xOnly = record((p) => p.spawnImpactSparks(1, 2, -2, 0, impact), R);
    expectInit(xOnly.add[0], { rotation: Math.PI + (R * 2 - 1) * CRASH_SPARK_SPREAD });

    const weak = record((p) => {
      count = p.spawnImpactSparks(1, 2, 1, 0, 0.5, 0xabcdef);
    });
    expect(count).toBe(0);
    expect(weak.add).toHaveLength(0);
    expect(weak.alpha).toHaveLength(0);
  });

  it('タイヤ火花は外向きに飛び、車両の速度の 1/4 だけ後ろへ流れる', () => {
    const R = 0.25;
    const { add } = record((p) => p.spawnTireSpark(1, 2, 8, -4, 0, 1), R);
    const ang = Math.PI / 2 + (R - 0.5) * 1.6;
    const side = 1.5 + R * 2;
    expectInit(add[0], {
      kind: 'spark',
      vx: -8 * 0.25 + Math.cos(ang) * side,
      vy: 4 * 0.25 + Math.sin(ang) * side,
      vz: 1 + R * 1.6,
      ttl: 0.22 + R * 0.18,
      startScale: 0.42 + R * 0.2,
      rotation: ang,
    });
  });

  it('血しぶきは被弾方向を中心に左右へ 3 本', () => {
    const { alpha } = record((p) => p.spawnBloodSpark(1, 2, 0.6, 0.8));
    expect(alpha).toHaveLength(3);
    for (let k = -1; k <= 1; k++) {
      expectInit(alpha[k + 1], {
        kind: 'blood_spark',
        vx: 0.6 * 4 + k * 1.4,
        vy: 0.8 * 4 - k * 1.4,
        rotation: Math.atan2(0.8, 0.6),
      });
    }
  });

  it('煙は黒煙のほうが濃く、ゆっくり漂う', () => {
    const R = 0.25;
    const { alpha } = record((p) => {
      p.spawnSmoke(1, 2);
      p.spawnSmoke(1, 2, true);
    }, R);
    expectInit(alpha[0], {
      kind: 'smoke_plume',
      vx: (R - 0.5) * 0.6,
      vy: (R - 0.5) * 0.6,
      rotation: R * Math.PI * 2,
      startAlpha: 1.7,
      colorHex: 0x5f646b,
    });
    expectInit(alpha[1], { startAlpha: 2, colorHex: 0x1f1f23 });
  });

  it('衝突破片は衝突の強さで数・速さが決まり、扇状に散る', () => {
    const impact = 20;
    const n = crashDebrisCount(impact);
    expect(n).toBeGreaterThan(1);
    let count = 0;
    const { alpha } = record((p) => {
      count = p.spawnCrashDebris(1.5, 2.25, 1, 0, impact, 0x123456);
    });
    expect(count).toBe(n);
    const speed = Math.min(7, 2.5 + impact * 0.18);
    const seed = Math.floor(1.5 * 7 + 2.25 * 13);
    const dir = { x: 0, y: 0 };
    for (let i = 0; i < n; i++) {
      debrisScatter(i, n, 1, 0, seed, dir);
      const k = debrisSpeedFactor(i, seed);
      expectInit(
        alpha[i],
        {
          kind: 'debris',
          vx: dir.x * speed * k,
          vy: dir.y * speed * k,
          vz: 2.4 + (i % 3) * 0.5,
          rotation: i * 1.7,
          spin: i % 2 === 0 ? 9 : -9,
          colorHex: 0x123456,
        },
        `debris${i}`,
      );
    }
    // 速さは 7 m/秒で頭打ち
    const fast = record((p) => p.spawnCrashDebris(0, 0, 1, 0, 40, 0));
    debrisScatter(0, crashDebrisCount(40), 1, 0, 0, dir);
    expectInit(fast.alpha[0], { vx: dir.x * 7 * debrisSpeedFactor(0, 0) });
  });

  it('放水は筒先の 2.5m 先から 14 m/秒で飛ぶ', () => {
    const { alpha } = record((p) => p.spawnWaterSplash(1, 2, 0.6));
    expectInit(alpha[0], {
      kind: 'water_splash',
      x: 1 + Math.cos(0.6) * 2.5,
      y: 2 + Math.sin(0.6) * 2.5,
      vx: Math.cos(0.6) * 14,
      vy: Math.sin(0.6) * 14,
      rotation: 0.6,
    });
  });
});

describe('炎', () => {
  it('炎パフは 1 粒', () => {
    const { add } = record((p) => p.spawnFirePuff(1, 2));
    expect(add).toHaveLength(1);
    expectInit(add[0], { kind: 'fire_puff', x: 1, y: 2 });
  });

  it('車両火災はコア・主炎柱・副炎柱・火の粉 2・（指定時）黒煙を、車速と逆向きに流す', () => {
    const R = 0.25;
    const j = (R - 0.5) * 0.45;
    const h = R - 0.5;
    const vx = 6;
    const vy = -2;
    const { add, alpha } = record((p) => emitVehicleFire(p, 1, 2, vx, vy, true), R);
    expect(add).toHaveLength(5);
    expect(alpha).toHaveLength(1);
    expectInit(add[0], {
      kind: 'fire_puff',
      x: 1 + j * 0.4,
      y: 2 + j * 0.4,
      vx: vx * 0.25,
      vy: vy * 0.25,
      rotation: h * 0.5,
    });
    expectInit(add[1], {
      kind: 'fire_plume',
      x: 1 + j,
      y: 2 + j,
      vx: -vx * 0.16 + h * 0.9,
      vy: -vy * 0.16 + h * 0.9,
      vz: 4.2 + R * 1.2,
      rotation: h * 0.3,
      spin: h * 0.5,
    });
    expectInit(add[2], {
      kind: 'fire_plume',
      x: 1 - j * 0.8 + h * 0.4,
      y: 2 - j * 0.8 + h * 0.4,
      vx: -vx * 0.18 + h * 1.1,
      vy: -vy * 0.18 + h * 1.1,
      vz: 3.5 + R * 1.0,
      rotation: h * 0.42,
      spin: h * 0.6,
    });
    for (const i of [3, 4]) {
      expectInit(add[i], {
        kind: 'spark',
        x: 1 + h * 0.6,
        y: 2 + h * 0.6,
        vx: -vx * 0.22 + h * 2.8,
        vy: -vy * 0.22 + h * 2.8,
        vz: 3.8 + R * 2.0,
        rotation: R * Math.PI,
      });
    }
    expectInit(alpha[0], {
      kind: 'smoke_plume',
      x: 1 + j,
      y: 2 + j,
      vx: -vx * 0.24 + h * 0.8,
      vy: -vy * 0.24 + h * 0.8,
      rotation: R * Math.PI * 2,
    });
  });

  it('車両火災の火の粉は 7 割の確率で出て、黒煙は指定しなければ出さない', () => {
    const none = record((p) => p.spawnVehicleFire(1, 2), 0.7);
    expect(none.add.map((i) => i.kind)).toEqual(['fire_puff', 'fire_plume', 'fire_plume']);
    expect(none.alpha).toHaveLength(0);
    expectInit(none.add[0], { vx: 0, vy: 0 });
    const some = record((p) => p.spawnVehicleFire(1, 2), 0.69);
    expect(some.add).toHaveLength(5);
  });

  it('延焼の炎は半径の 0.65 倍（最低 0.4m）の範囲から 2 か所立ち上り、火の粉は 6 割、黒煙は指定時', () => {
    const R = 0.25;
    const h = R - 0.5;
    const radius = 4;
    const spread = radius * 0.65;
    const { add, alpha } = record((p) => emitFireZoneFlame(p, 10, 20, radius, true), R);
    const ang = R * Math.PI * 2;
    const dist = R * spread;
    const fx = 10 + Math.cos(ang) * dist;
    const fy = 20 + Math.sin(ang) * dist;
    expect(add).toHaveLength(5);
    for (const i of [0, 2]) {
      expectInit(add[i], { kind: 'fire_puff', x: fx, y: fy, rotation: h * 0.5 });
      expectInit(add[i + 1], {
        kind: 'fire_plume',
        x: fx,
        y: fy,
        vx: h * 0.8,
        vy: h * 0.8,
        vz: 3.6 + R * 1.1,
        rotation: h * 0.32,
        spin: h * 0.5,
      });
    }
    expectInit(add[4], {
      kind: 'spark',
      x: 10 + h * spread,
      y: 20 + h * spread,
      vx: h * 2.4,
      vy: h * 2.4,
      vz: 3.4 + R * 1.6,
      rotation: R * Math.PI,
    });
    expectInit(alpha[0], {
      kind: 'smoke_plume',
      x: 10 + h * spread,
      y: 20 + h * spread,
      vx: h * 0.6,
      vy: h * 0.6,
      rotation: R * Math.PI * 2,
    });

    const tiny = record((p) => p.spawnFireZoneFlame(10, 20, 0.1), 0.6);
    expect(tiny.add).toHaveLength(4);
    expect(tiny.alpha).toHaveLength(0);
    expectInit(tiny.add[0], { x: 10 + Math.cos(0.6 * Math.PI * 2) * 0.6 * 0.4 });
    expect(record((p) => p.spawnFireZoneFlame(10, 20, 1), 0.59).add).toHaveLength(5);
  });
});

describe('板の向き', () => {
  it('地面に寝かせるのは衝撃波・パンチ・マズルフラッシュ・バックブラストの閃光だけ', () => {
    const { add, alpha } = record((p) => {
      p.spawnExplosion(evt());
      p.spawnExplosionSecondary(evt());
      p.spawnPunchSwing(0, 0, 0);
      p.spawnMuzzleFlash(0, 0, 0);
      p.spawnRocketBackblast(0, 0, 0);
      p.spawnRocketTrail(0, 0, 1, 1, 0);
      p.spawnSpark(0, 0, 1, 0, 0x123456);
      p.spawnImpactSparks(0, 0, 1, 0, 12);
      p.spawnTireSpark(0, 0, 1, 0, 0, 1);
      p.spawnBloodSpark(0, 0, 1, 0);
      p.spawnSmoke(0, 0);
      p.spawnFirePuff(0, 0);
      p.spawnVehicleFire(0, 0, 0, 0, true);
      p.spawnFireZoneFlame(0, 0, 2, true);
      p.spawnCrashDebris(0, 0, 1, 0, 20, 0);
      p.spawnWaterSplash(0, 0, 0);
    });
    const flat = [...add, ...alpha].filter((i) => i.horizontal);
    expect(flat.map((i) => i.kind).sort()).toEqual(['blast_ring', 'core_flash', 'muzzle_flash', 'spark']);
    expect(add.find((i) => i.kind === 'core_flash' && i.horizontal)?.vx).toBeCloseTo(-1.5, 9); // バックブラスト
    expect(add.find((i) => i.kind === 'spark' && i.horizontal)?.vx).toBeCloseTo(2.5, 9); // パンチ
  });

  it('二次エフェクトも地面からの高さで出し、衝突火花の塗装片は向きの 3 割の速さ', () => {
    const { add } = record((p) => {
      p.setGroundHeightSource(() => 2);
      p.spawnExplosionSecondary(evt({ z: 3.5 }));
    });
    expectInit(add[0], { z: 1.5 + 0.35 });
    const r = record((p) => p.spawnImpactSparks(1, 2, 2, 1, 12, 0xabcdef));
    expectInit(r.alpha[0], { vx: 2 * 0.3 * 0.7, vy: 1 * 0.3 * 0.7 });
    expectInit(r.add[0], { rotation: Math.atan2(1, 2) + (0.25 * 2 - 1) * CRASH_SPARK_SPREAD });
    const v = record((p) => p.spawnVehicleFire(0, 0), 0.5);
    expectInit(v.add[2], { vz: 4.0 });
  });
});
