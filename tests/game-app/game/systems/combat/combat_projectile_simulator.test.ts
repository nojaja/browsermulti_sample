import { describe, expect, it } from 'vitest';
import { VEHICLES, type WeaponId } from '../../../../../src/game-app/game/constants';
import { KillCause } from '../../../../../src/game-app/game/rules/GameRules';
import type { IWorldState } from '../../../../../src/game-app/game/WorldTypes';
import { type CombatStubWorld, createCombatFixture } from '../../../../helpers/world/combatStubWorld';

type Projectile = IWorldState['projectiles'][number];

/**
 * 弾丸を world に追加する。
 * @param world スタブ world
 * @param init 上書きする値
 * @returns 追加した弾丸
 */
function addProjectile(world: CombatStubWorld, init: Partial<Projectile> & { weaponId: WeaponId }): Projectile {
  const prj: Projectile = {
    id: `prj_${world.projectiles.length}`,
    ownerId: 'shooter',
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    ttl: 5,
    damage: 25,
    explosionRadius: 0,
    ...init,
  };
  world.projectiles.push(prj);
  return prj;
}

/** 斜め弾（(10,10) → 0.1 秒で (14,13)、方向 (0.8, 0.6)）。 */
const DIAGONAL = { x: 10, y: 10, vx: 40, vy: 30 } as const;

describe('ProjectileSimulator: 投擲物の放物線とバウンド', () => {
  it('高度・鉛直速度が未設定なら 0.5m・0 から重力 16m/s² で落下する', () => {
    const { world, projectile } = createCombatFixture();
    const g = addProjectile(world, { weaponId: 'grenade', isThrowable: true, fuseTimer: 2, vx: 1 });
    projectile.updateProjectiles(0.1);
    expect(g.z).toBe(0.5);
    expect(g.vz).toBeCloseTo(-1.6, 9);
    expect(g.fuseTimer).toBeCloseTo(1.9, 9);
    expect(g.vx).toBe(1);
  });

  it('ちょうど地面に着いた手榴弾は 0.45 倍で跳ね、水平速度が 0.72 倍になる', () => {
    const { world, projectile } = createCombatFixture();
    const g = addProjectile(world, {
      weaponId: 'grenade',
      isThrowable: true,
      fuseTimer: 2,
      z: 0.2,
      vz: -2,
      vx: 1,
      vy: 2,
    });
    projectile.updateProjectiles(0.1);
    expect(g.z).toBe(0);
    expect(g.vz).toBeCloseTo(3.6 * 0.45, 9);
    expect(g.vx).toBeCloseTo(0.72, 9);
    expect(g.vy).toBeCloseTo(1.44, 9);
    expect(world.projectiles).toContain(g);
  });

  it('火炎瓶は地面に着くと炸裂して消え、爆発はしない', () => {
    const { world, projectile } = createCombatFixture();
    addProjectile(world, { weaponId: 'molotov', isThrowable: true, z: 0.05, vz: -1, x: 3, y: 4, explosionRadius: 3.5 });
    projectile.updateProjectiles(0.1);
    expect(world.projectiles).toHaveLength(0);
    expect(world.recentMolotovImpacts).toEqual([{ x: 3, y: 4 }]);
    expect(world.recentExplosions).toHaveLength(0);
  });

  it('空中で寿命が尽きた火炎瓶も炸裂する', () => {
    const { world, projectile } = createCombatFixture();
    addProjectile(world, { weaponId: 'molotov', isThrowable: true, z: 5, vz: 0, ttl: 0.1, explosionRadius: 3.5 });
    projectile.updateProjectiles(0.1);
    expect(world.projectiles).toHaveLength(0);
    expect(world.recentMolotovImpacts).toHaveLength(1);
    expect(world.recentExplosions).toHaveLength(0);
  });

  it('信管がちょうど尽きた手榴弾は地面高度で爆発する', () => {
    const { world, projectile } = createCombatFixture();
    world.groundZ = 0;
    addProjectile(world, {
      weaponId: 'grenade',
      isThrowable: true,
      z: 5,
      vz: 0,
      fuseTimer: 0.5,
      ttl: 9,
      damage: 110,
      explosionRadius: 4.5,
      x: 2,
      y: 3,
    });
    projectile.updateProjectiles(0.5);
    expect(world.projectiles).toHaveLength(0);
    expect(world.recentExplosions).toEqual([
      {
        eventId: 1,
        x: 2,
        y: 3,
        z: 0,
        radius: 4.5,
        explosionClass: 'EXPLODE_NORMAL',
        attackerId: 'shooter',
        detail: 'grenade',
      },
    ]);
    expect(world.fireZones).toHaveLength(0);
  });
});

describe('ProjectileSimulator: 壁との衝突', () => {
  it('手榴弾は X 方向の壁で vx を -0.65 倍に反射し、移動前の位置へ戻る', () => {
    const { world, projectile } = createCombatFixture();
    world.setWall('x', 5);
    const g = addProjectile(world, {
      weaponId: 'grenade',
      isThrowable: true,
      z: 2,
      vz: 0,
      fuseTimer: 2,
      x: 4.9,
      y: 1,
      vx: 10,
      vy: 2,
    });
    projectile.updateProjectiles(0.1);
    expect(g.vx).toBeCloseTo(-6.5, 9);
    expect(g.vy).toBe(2);
    expect([g.x, g.y]).toEqual([4.9, 1]);
    expect(world.projectiles).toContain(g);
    expect(world.recentSparks).toHaveLength(0);
  });

  it('手榴弾は Y 方向の壁で vy を -0.65 倍に反射する', () => {
    const { world, projectile } = createCombatFixture();
    world.setWall('y', 5);
    const g = addProjectile(world, {
      weaponId: 'grenade',
      isThrowable: true,
      z: 2,
      vz: 0,
      fuseTimer: 2,
      x: 1,
      y: 4.9,
      vx: 2,
      vy: 10,
    });
    projectile.updateProjectiles(0.1);
    expect(g.vx).toBe(2);
    expect(g.vy).toBeCloseTo(-6.5, 9);
  });

  it('弾丸は薄い壁も補間で検出し、着弾点に逆向き 0.2 倍の火花を出して消える', () => {
    const { world, projectile } = createCombatFixture();
    world.setWall('x', 5, 5.2);
    addProjectile(world, { weaponId: 'pistol', x: 4, y: 1, vx: 20, vy: 10 });
    projectile.updateProjectiles(0.1);
    expect(world.projectiles).toHaveLength(0);
    expect(world.recentSparks).toHaveLength(1);
    const s = world.recentSparks[0];
    expect(s.x).toBeCloseTo(4 + (2 * 4) / 7, 9);
    expect(s.y).toBeCloseTo(1 + 4 / 7, 9);
    expect([s.vx, s.vy, s.kind]).toEqual([-4, -2, 'bullet_spark']);
    expect(world.fireZones).toHaveLength(0);
    expect(world.recentExplosions).toHaveLength(0);
  });

  it('ロケットが壁に当たると壁炎ゾーンと爆発を出す', () => {
    const { world, projectile } = createCombatFixture();
    world.setWall('x', 5);
    addProjectile(world, { weaponId: 'rocket', x: 4.9, vx: 2, damage: 120, explosionRadius: 5, ownerId: 'p1' });
    projectile.updateProjectiles(0.1);
    expect(world.fireZones).toHaveLength(1);
    expect(world.fireZones[0]).toMatchObject({ radius: 1.8, ttl: 4, ownerId: 'p1', isWallFire: true, source: 'fire' });
    expect(world.recentExplosions[0]).toMatchObject({ radius: 5, attackerId: 'p1', detail: 'rocket' });
  });
});

describe('ProjectileSimulator: 対プレイヤー命中', () => {
  it('移動線分の最近接点で命中し、ダメージ・流血（進行方向）を記録して消える', () => {
    const { world, projectile } = createCombatFixture();
    const p = world.addPlayer('p1', 12, 12);
    const prj = addProjectile(world, { weaponId: 'pistol', ...DIAGONAL, damage: 25 });
    projectile.updateProjectiles(0.1);
    expect(world.projectiles).toHaveLength(0);
    expect(prj.x).toBeCloseTo(12.24, 9);
    expect(prj.y).toBeCloseTo(11.68, 9);
    expect(p.hp).toBe(75);
    expect(world.recentBloodSparks).toHaveLength(1);
    const b = world.recentBloodSparks[0];
    expect(b.dirX).toBeCloseTo(0.8, 9);
    expect(b.dirY).toBeCloseTo(0.6, 9);
    expect([b.x, b.y, b.isFatal, b.isCharred]).toEqual([12, 12, false, false]);
    expect(world.recentExplosions).toHaveLength(0);
  });

  it('致命弾は isFatal、キル要因と武器 ID を撃破に渡す', () => {
    const { world, projectile } = createCombatFixture();
    const p = world.addPlayer('p1', 12, 12);
    p.hp = 10;
    addProjectile(world, { weaponId: 'pistol', ...DIAGONAL, ownerId: 'npc', killCause: KillCause.SUICIDE_OR_COP });
    projectile.updateProjectiles(0.1);
    expect(world.recentBloodSparks[0].isFatal).toBe(true);
    expect(world.rules.recordKill).toHaveBeenCalledWith('npc', 'p1', KillCause.SUICIDE_OR_COP, 'pistol', 0);
  });

  it('キル要因が未設定なら WEAPON', () => {
    const { world, projectile } = createCombatFixture();
    const p = world.addPlayer('p1', 12, 12);
    p.hp = 10;
    addProjectile(world, { weaponId: 'pistol', ...DIAGONAL });
    projectile.updateProjectiles(0.1);
    expect(world.rules.recordKill).toHaveBeenCalledWith('shooter', 'p1', KillCause.WEAPON, 'pistol', 0);
  });

  it('距離ちょうど 1.0m は外れ、0.99m は当たる', () => {
    const miss = createCombatFixture();
    miss.world.addPlayer('p1', 2, 1);
    addProjectile(miss.world, { weaponId: 'pistol', vx: 45 });
    miss.projectile.updateProjectiles(0.1);
    expect(miss.world.projectiles).toHaveLength(1);

    const hit = createCombatFixture();
    hit.world.addPlayer('p1', 2, 0.99);
    addProjectile(hit.world, { weaponId: 'pistol', vx: 45 });
    hit.projectile.updateProjectiles(0.1);
    expect(hit.world.projectiles).toHaveLength(0);
  });

  it.each([
    {
      name: '投擲物は人に当たらず素通りする',
      px: 0.5,
      init: { weaponId: 'grenade', isThrowable: true, z: 5, vz: 0, fuseTimer: 2, vx: 10 },
    },
    { name: '静止弾は自分の位置からの距離で判定する（2m 先には当たらない）', px: 2, init: { weaponId: 'pistol' } },
  ] as const)('$name', ({ px, init }) => {
    const { world, projectile } = createCombatFixture();
    const p = world.addPlayer('p1', px, 0);
    addProjectile(world, { ...init });
    projectile.updateProjectiles(0.1);
    expect(p.hp).toBe(100);
    expect(world.projectiles).toHaveLength(1);
  });

  it('発射者本人・乗車中・死亡・跳躍中（高度超過や上昇中）は当たらない', () => {
    const { world, projectile } = createCombatFixture();
    world.addPlayer('shooter', 2, 0);
    const inCar = world.addPlayer('car', 2, 0);
    inCar.vehicleId = 'v';
    const dead = world.addPlayer('dead', 2, 0);
    dead.alive = false;
    const high = world.addPlayer('high', 2, 0, { z: 0.11 });
    const rising = world.addPlayer('rise', 2, 0);
    rising.vz = 1;
    addProjectile(world, { weaponId: 'pistol', vx: 45 });
    projectile.updateProjectiles(0.1);
    expect(world.projectiles).toHaveLength(1);
    for (const p of [inCar, dead, high, rising]) expect(p.hp, p.id).toBe(100);
  });

  it('高度 0.1m までは地上扱いで当たる（縁石から車道へ降りた直後など）', () => {
    const { world, projectile } = createCombatFixture();
    const p = world.addPlayer('p1', 2, 0, { z: 0.1 });
    addProjectile(world, { weaponId: 'pistol', vx: 45 });
    projectile.updateProjectiles(0.1);
    expect(p.hp).toBe(75);
  });

  it('火炎放射の弾はプレイヤーを 5 秒着火させ、終端で小さな炎ゾーンを残す', () => {
    const { world, projectile } = createCombatFixture();
    const p = world.addPlayer('p1', 2, 0);
    addProjectile(world, { weaponId: 'flamethrower', vx: 45, damage: 8, ownerId: 'p9' });
    projectile.updateProjectiles(0.1);
    expect([p.onFire, p.fireTimer]).toEqual([true, 5]);
    expect(p.hp).toBe(92);
    expect(world.fireZones).toHaveLength(1);
    expect(world.fireZones[0]).toMatchObject({ x: 2, y: 0, radius: 1.2, ttl: 2.5, ownerId: 'p9', isWallFire: false });
  });

  it('通常弾ではプレイヤーを着火しない', () => {
    const { world, projectile } = createCombatFixture();
    const p = world.addPlayer('p1', 2, 0);
    addProjectile(world, { weaponId: 'pistol', vx: 45 });
    projectile.updateProjectiles(0.1);
    expect(p.onFire).toBe(false);
    expect(world.fireZones).toHaveLength(0);
  });

  it('爆発弾は直撃ダメージ・流血を出さず爆発に任せる（壁炎は出さない）', () => {
    const { world, projectile } = createCombatFixture();
    const p = world.addPlayer('p1', 20, 0);
    p.armor = 100;
    addProjectile(world, { weaponId: 'rocket', x: 18, vx: 28, damage: 120, explosionRadius: 5 });
    projectile.updateProjectiles(0.1);
    expect(world.recentBloodSparks).toHaveLength(0);
    expect(world.recentExplosions).toHaveLength(1);
    expect(world.fireZones).toHaveLength(0);
  });
});

describe('ProjectileSimulator: 対歩行者命中', () => {
  it('0.9m 未満で命中しダメージと流血を記録、0.9m ちょうどは外れる', () => {
    const { world, projectile } = createCombatFixture();
    const ped = world.addPed('a', 12, 12);
    addProjectile(world, { weaponId: 'pistol', ...DIAGONAL, damage: 30 });
    projectile.updateProjectiles(0.1);
    expect(world.npcManager.damagePedestrian).toHaveBeenCalledWith(ped, 30, 'shooter');
    expect(world.recentBloodSparks[0]).toMatchObject({ x: 12, y: 12, isFatal: false, isCharred: false });

    const edge = createCombatFixture();
    edge.world.addPed('a', 2, 0.9);
    addProjectile(edge.world, { weaponId: 'pistol', vx: 45 });
    edge.projectile.updateProjectiles(0.1);
    expect(edge.world.projectiles).toHaveLength(1);
  });

  it('倒れた歩行者は通常弾では当たらず、爆発弾では当たる', () => {
    const normal = createCombatFixture();
    const ped = normal.world.addPed('a', 2, 0);
    ped.downed = true;
    addProjectile(normal.world, { weaponId: 'pistol', vx: 45 });
    normal.projectile.updateProjectiles(0.1);
    expect(normal.world.projectiles).toHaveLength(1);

    const boom = createCombatFixture();
    const ped2 = boom.world.addPed('a', 22, 0);
    ped2.downed = true;
    addProjectile(boom.world, { weaponId: 'rocket', x: 20, vx: 28, explosionRadius: 5 });
    boom.projectile.updateProjectiles(0.1);
    expect(boom.world.projectiles).toHaveLength(0);
  });

  it('発射者本人・死亡・上昇中の歩行者は当たらない', () => {
    const { world, projectile } = createCombatFixture();
    world.addPed('shooter', 2, 0);
    const dead = world.addPed('dead', 2, 0);
    dead.alive = false;
    const rising = world.addPed('rise', 2, 0);
    rising.vz = 1;
    addProjectile(world, { weaponId: 'pistol', vx: 45 });
    projectile.updateProjectiles(0.1);
    expect(world.projectiles).toHaveLength(1);
  });

  it('火炎放射の弾は歩行者を着火する', () => {
    const { world, projectile } = createCombatFixture();
    const ped = world.addPed('a', 2, 0);
    addProjectile(world, { weaponId: 'flamethrower', vx: 45 });
    projectile.updateProjectiles(0.1);
    expect([ped.onFire, ped.fireTimer]).toEqual([true, 5]);
  });

  it('通常弾は歩行者を着火せず、致命弾は isFatal', () => {
    const { world, projectile } = createCombatFixture();
    const ped = world.addPed('a', 2, 0, 'civilian', 10);
    addProjectile(world, { weaponId: 'pistol', vx: 45 });
    projectile.updateProjectiles(0.1);
    expect(ped.onFire).toBe(false);
    expect(world.recentBloodSparks[0].isFatal).toBe(true);
  });
});

describe('ProjectileSimulator: 対車両命中', () => {
  const halfL = VEHICLES.taxi.lengthMeters / 2;

  it('高速弾が車両を貫通する移動でも補間で命中し、手前側に着弾する', () => {
    const { world, projectile } = createCombatFixture();
    const v = world.addVehicle('v', 'taxi', 25, 0);
    v.driverId = 'npc';
    const prj = addProjectile(world, { weaponId: 'pistol', x: 20, vx: 100, damage: 25, ownerId: 'p1' });
    projectile.updateProjectiles(0.1);
    expect(world.projectiles).toHaveLength(0);
    expect(v.hp).toBe(260 - 25);
    expect(v.lastDamageBy).toBe('p1');
    expect(prj.x).toBeGreaterThan(25 - halfL - 0.5);
    expect(prj.x).toBeLessThan(25 - halfL + 0.2);
    expect(world.vehiclePhysics.applyVehicleQuadrantDamage).toHaveBeenCalledWith(v, prj.x, prj.y);
    expect(world.recentSparks[0]).toEqual({ x: prj.x, y: prj.y, vx: -20, vy: -0, kind: 'bullet_spark' });
  });

  it('斜めに貫通する弾も補間位置（Y 方向込み）で命中する', () => {
    const { world, projectile } = createCombatFixture();
    const v = world.addVehicle('v', 'taxi', 15, 15, Math.PI / 4);
    v.driverId = 'npc';
    const prj = addProjectile(world, { weaponId: 'pistol', x: 10, y: 10, vx: 100, vy: 100 });
    projectile.updateProjectiles(0.1);
    expect(v.hp).toBe(235);
    expect(Math.abs(prj.x - prj.y)).toBeLessThan(1e-9);
    expect(prj.x).toBeLessThan(15);
    expect(world.recentSparks[0].vy).toBe(-20);
  });

  it('1 ステップ（0.4m 未満）の移動では終点で判定する', () => {
    const { world, projectile } = createCombatFixture();
    const v = world.addVehicle('v', 'taxi', 10, 0);
    v.driverId = 'npc';
    addProjectile(world, { weaponId: 'pistol', x: 10 - halfL - 0.35, vx: 3 });
    projectile.updateProjectiles(0.1);
    expect(v.hp).toBe(235);
  });

  it('爆発済み車両は火花だけでダメージを受けない', () => {
    const { world, projectile } = createCombatFixture();
    const v = world.addVehicle('v', 'taxi', 3, 0);
    v.exploded = true;
    v.driverId = 'npc';
    addProjectile(world, { weaponId: 'pistol', vx: 45 });
    projectile.updateProjectiles(0.1);
    expect(world.projectiles).toHaveLength(0);
    expect(v.hp).toBe(260);
    expect(world.recentSparks).toHaveLength(1);
    expect(world.vehiclePhysics.applyVehicleQuadrantDamage).not.toHaveBeenCalled();
  });

  it('火炎放射の弾は車両を着火し、通常弾は着火しない', () => {
    const flame = createCombatFixture();
    const v = flame.world.addVehicle('v', 'taxi', 3, 0);
    v.driverId = 'npc';
    addProjectile(flame.world, { weaponId: 'flamethrower', vx: 45 });
    flame.projectile.updateProjectiles(0.1);
    expect(v.onFire).toBe(true);

    const gun = createCombatFixture();
    const v2 = gun.world.addVehicle('v', 'taxi', 3, 0);
    v2.driverId = 'npc';
    addProjectile(gun.world, { weaponId: 'pistol', vx: 45 });
    gun.projectile.updateProjectiles(0.1);
    expect(v2.onFire).toBe(false);
  });

  it('発射者なしの弾は lastDamageBy を変えない', () => {
    const { world, projectile } = createCombatFixture();
    const v = world.addVehicle('v', 'taxi', 3, 0);
    v.driverId = 'npc';
    v.lastDamageBy = 'old';
    addProjectile(world, { weaponId: 'pistol', vx: 45, ownerId: null as unknown as string });
    projectile.updateProjectiles(0.1);
    expect(v.hp).toBe(235);
    expect(v.lastDamageBy).toBe('old');
  });

  it('列車と発射者が運転する車両には当たらない', () => {
    const { world, projectile } = createCombatFixture();
    const train = world.addVehicle('t', 'train', 3, 0);
    train.driverId = 'npc';
    const own = world.addVehicle('own', 'taxi', 3, 0);
    own.driverId = 'shooter';
    addProjectile(world, { weaponId: 'pistol', vx: 45 });
    projectile.updateProjectiles(0.1);
    expect(world.projectiles).toHaveLength(1);
    expect(own.hp).toBe(260);
  });

  it('法執行車両を撃つと手配度が上がる', () => {
    const { world, projectile } = createCombatFixture();
    world.rules.config.copsEnabled = true;
    const p = world.addPlayer('shooter', -50, 0);
    const v = world.addVehicle('v', 'police', 3, 0);
    v.driverId = 'cop';
    v.isPoliceNpc = true;
    addProjectile(world, { weaponId: 'pistol', vx: 45 });
    projectile.updateProjectiles(0.1);
    expect(p.wantedLevel).toBe(1);
  });
});

describe('ProjectileSimulator: 寿命', () => {
  it('寿命を減らし、ちょうど尽きた弾を消す（通常弾は爆発・炎を出さない）', () => {
    const { world, projectile } = createCombatFixture();
    const a = addProjectile(world, { weaponId: 'pistol', ttl: 0.5 });
    const b = addProjectile(world, { weaponId: 'pistol', ttl: 2, x: 100 });
    projectile.updateProjectiles(0.5);
    expect(world.projectiles).toEqual([b]);
    expect(a.ttl).toBe(0);
    expect(b.ttl).toBe(1.5);
    expect(world.recentExplosions).toHaveLength(0);
    expect(world.fireZones).toHaveLength(0);
  });

  it('寿命で消えたロケットは壁炎を出さずに爆発する', () => {
    const { world, projectile } = createCombatFixture();
    addProjectile(world, { weaponId: 'rocket', ttl: 0.1, damage: 120, explosionRadius: 5 });
    projectile.updateProjectiles(0.1);
    expect(world.recentExplosions).toHaveLength(1);
    expect(world.fireZones).toHaveLength(0);
  });

  it('寿命で消えた火炎放射の弾は炎ゾーンを残す', () => {
    const { world, projectile } = createCombatFixture();
    addProjectile(world, { weaponId: 'flamethrower', ttl: 0.1, x: 4, y: 5 });
    projectile.updateProjectiles(0.1);
    expect(world.fireZones).toHaveLength(1);
    expect(world.fireZones[0]).toMatchObject({ x: 4, y: 5, radius: 1.2, isWallFire: false });
  });
});
