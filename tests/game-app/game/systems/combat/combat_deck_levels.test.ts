import { beforeEach, describe, expect, it } from 'vitest';
import type { WeaponId } from '../../../../../src/game-app/game/constants';
import type { ProjectileEntity } from '../../../../../src/game-app/game/WorldTypes';
import { type CombatStubWorld, type CombatSystems, createCombatFixture } from '../../../../helpers/world/combatStubWorld';
import { gedge, gnode, makeRoadGraphWorld } from '../../../../helpers/world/roadGraphWorld';

/** 高架の床版の高さ [m] */
const DECK = 20;
/** 1 コマ [秒] */
const DT = 1 / 60;

let f: { world: CombatStubWorld } & CombatSystems;
beforeEach(() => {
  f = createCombatFixture();
  f.world.deck = { z: DECK, endX: Infinity };
});

/**
 * 武器を持って東を向いた人を置き、1 発撃たせる
 * @param weapon 武器
 * @param z 立つ高さ
 * @returns 撃った人
 */
function shoot(weapon: WeaponId, z: number) {
  const p = f.world.addPlayer('shooter', 0, 0, { z });
  p.weapons = [{ id: weapon, ammo: 10 }];
  p.activeWeaponIndex = 0;
  f.weapon.fireWeapon(p, 0);
  return p;
}

/**
 * 弾を進める
 * @param sec 時間 [秒]
 */
function fly(sec: number) {
  for (let t = 0; t < sec; t += DT) f.projectile.updateProjectiles(DT);
}

/**
 * 弾を置く
 * @param extra 項目
 * @returns 弾
 */
function put(extra: Partial<ProjectileEntity>): ProjectileEntity {
  const prj: ProjectileEntity = {
    id: 'b',
    ownerId: 'x',
    weaponId: 'pistol',
    x: 0,
    y: 0,
    vx: 30,
    vy: 0,
    ttl: 5,
    damage: 10,
    explosionRadius: 0,
    ...extra,
  };
  f.world.projectiles.push(prj);
  return prj;
}

describe('高架の上と下を分ける戦闘（npc_vehicle_ai.md §7.7）', () => {
  it.each([
    ['高架で撃つと高架の人だけ', DECK, [90, 100]],
    ['街で撃つと街の人だけ', 0, [100, 90]],
  ])('%sに当たり、血は当たった人の段に出る', (_name, z, hp) => {
    const upper = f.world.addPed('upper', 5, 0);
    upper.z = DECK;
    const lower = f.world.addPed('lower', 5, 0);
    put({ deckZ: z === DECK ? DECK : undefined });
    fly(0.5);
    expect([upper.hp, lower.hp]).toEqual(hp);
    expect(f.world.recentBloodSparks.map((b) => b.deckZ)).toEqual([z === DECK ? DECK : undefined]);
  });

  it('高架のプレイヤーにも弾が当たる', () => {
    const target = f.world.addPlayer('t', 5, 0, { z: DECK });
    const below = f.world.addPlayer('u', 5, 0);
    put({ deckZ: DECK });
    fly(0.5);
    expect([target.hp < target.maxHp, below.hp]).toEqual([true, below.maxHp]);
  });

  it('発砲の光と弾は撃った人の段を持ち、街では持たない', () => {
    shoot('pistol', DECK);
    expect(f.world.recentShots[0].deckZ).toBe(DECK);
    expect(f.world.projectiles[0].deckZ).toBe(DECK);
    f.world.players.clear();
    shoot('pistol', 0);
    expect(f.world.recentShots[1].deckZ).toBeUndefined();
    expect(f.world.projectiles[1].deckZ).toBeUndefined();
  });

  it('高架の弾は、その高さの壁にだけ当たる', () => {
    f.world.setWall('x', 5, 6, 0);
    put({ deckZ: DECK });
    fly(0.5);
    expect(f.world.projectiles).toHaveLength(1);
    f.world.projectiles.length = 0;
    f.world.setWall('x', 5, 6, DECK);
    put({ deckZ: DECK });
    fly(0.5);
    expect(f.world.projectiles).toHaveLength(0);
    expect(f.world.recentSparks[0].z).toBe(DECK);
  });

  it('床版の外へ出た弾は同じ高さを飛び続け、投げた物は街へ落ちる', () => {
    f.world.deck = { z: DECK, endX: 3 };
    const bullet = put({ deckZ: DECK });
    const grenade = put({
      id: 'g',
      weaponId: 'grenade',
      deckZ: DECK,
      z: 1,
      vz: 0,
      vx: 10,
      isThrowable: true,
      fuseTimer: 9,
    });
    fly(0.4);
    expect(bullet.deckZ).toBe(DECK);
    expect(grenade.deckZ).toBe(0);
    expect(grenade.z).toBeGreaterThan(DECK - 2);
    fly(2);
    expect(grenade.z).toBeLessThan(6);
  });

  it('落ちている途中で時限が切れた手りゅう弾は、着地してから爆発する', () => {
    f.world.deck = { z: DECK, endX: 1 };
    put({
      weaponId: 'grenade',
      deckZ: DECK,
      z: 1,
      vz: 0,
      vx: 10,
      isThrowable: true,
      fuseTimer: 0.5,
      explosionRadius: 5,
    });
    fly(1);
    expect(f.world.recentExplosions).toHaveLength(0);
    fly(1);
    expect(f.world.recentExplosions.map((e) => e.z)).toEqual([0]);
  });

  it('高架に落ちた火炎瓶は高架で燃え、街の人と車には燃え移らない', () => {
    const upper = f.world.addPed('upper', 1, 0);
    upper.z = DECK;
    const lower = f.world.addPed('lower', 1, 0);
    const car = f.world.addVehicle('car', 'taxi', 1, 0);
    f.fire.detonateMolotov(0, 0, null, DECK);
    f.fire.updateFireZones(DT);
    expect(f.world.fireZones[0].deckZ).toBe(DECK);
    expect([upper.onFire, lower.onFire, car.onFire]).toEqual([true, false, false]);
  });

  it('街の火炎瓶は高架の人に燃え移らない', () => {
    const upper = f.world.addPed('upper', 1, 0);
    upper.z = DECK;
    const lower = f.world.addPed('lower', 1, 0);
    f.fire.detonateMolotov(0, 0, null);
    f.fire.updateFireZones(DT);
    expect([upper.onFire, lower.onFire]).toEqual([false, true]);
  });

  it('燃えている人の火は、別の段の人へ移らない', () => {
    const burning = f.world.addPed('a', 0, 0);
    Object.assign(burning, { onFire: true, fireTimer: 5, z: DECK });
    const lower = f.world.addPed('b', 0.5, 0);
    f.fire.updateBurningEntities(DT);
    expect(lower.onFire).toBe(false);
  });

  it('殴る・電撃・放水は別の段の人に届かない', () => {
    const lower = f.world.addPed('lower', 1, 0);
    lower.onFire = true;
    const other = f.world.addPlayer('other', 1, 0);
    shoot('fist', DECK);
    f.weapon.fireElectroGun(f.world.players.get('shooter') as never, 0, 10);
    const truck = f.world.addVehicle('fire', 'firetruck', -2, 0);
    truck.z = DECK;
    f.weapon.fireWaterCannon(truck, DT);
    expect([lower.hp, other.hp, lower.onFire]).toEqual([100, other.maxHp, true]);
    expect(f.world.activeLightningArcs).toHaveLength(0);
    expect(f.world.recentWaterJets[0].deckZ).toBe(DECK);
  });

  it('自動照準は別の段の人へ向かない', () => {
    f.world.addPlayer('other', 10, 1);
    const p = f.world.addPlayer('shooter', 0, 0, { z: DECK });
    expect(f.weapon.findAutoAimAngle(p, 30)).toBe(0);
  });

  it('高架に置いた地雷は高架の車で爆発し、街の車では爆発しない', () => {
    const mine = { id: 'm', kind: 'mine' as const, ownerId: 'x', x: 0, y: 0, z: DECK, armTimer: 0, ttl: 9 };
    f.world.hazards.push(mine);
    const lower = f.world.addVehicle('lower', 'taxi', 0, 0);
    f.weapon.updateHazards(DT);
    expect(f.world.recentExplosions).toHaveLength(0);
    const upper = f.world.addVehicle('upper', 'taxi', 0, 0);
    upper.z = DECK;
    f.weapon.updateHazards(DT);
    expect(f.world.recentExplosions.map((e) => e.z)).toEqual([DECK]);
    expect([lower.hp === lower.maxHp, upper.hp < upper.maxHp]).toEqual([true, true]);
  });

  it('護衛は持ち主と同じ段から撃つ', () => {
    f.world.addPlayer('owner', 0, 0, { z: DECK });
    f.world.addPlayer('enemy', 8, 0, { z: DECK });
    f.weapon.summonHansya('owner');
    f.weapon.updateGuards(DT);
    expect(f.world.projectiles.map((b) => b.deckZ)).toEqual([DECK, DECK, DECK, DECK]);
  });
});

describe('本物の高架道路から投げ落とす（壁高欄は高さ 1m）', () => {
  /**
   * 高架の端に外を向いて立ち、投げる。真下には投げた物が落ちるあたりに人と車を置く
   * @param weapon 投げる物
   * @param height 高架の高さ [m]
   * @param charge 溜めた時間 [秒]
   * @param back 床版の端から立つ位置までの距離 [m]
   * @param soundWall 高さ 3m の防音壁を付けるか（道が狭いので、壁まで距離を取れるよう斜めに投げる）
   * @returns 街の人・街の車・高架の人と、爆発・炎の床の高さ
   */
  function drop(weapon: 'grenade' | 'molotov', height: number, charge: number, back: number, soundWall = false) {
    const edges = [
      gedge('m', 'A', 'B', {
        roadClass: 'expressway',
        roadProfile: 'R1_2L',
        elevationMode: 'viaduct',
        viaductHeightMeters: height,
        deckProfile: 'smooth',
        ...(soundWall ? { soundWall } : {}),
      }),
    ];
    const { world } = makeRoadGraphWorld({ nodes: [gnode('A', 30, 300), gnode('B', 760, 300)], edges });
    /**
     * 高架の路面の高さ
     * @param y Y 座標
     * @returns 高さ [m]
     */
    const deckAt = (y: number) => world.getGroundElevationAt(400, y, height + 1);
    let edge = 300;
    while (deckAt(edge) > height - 1) edge += 0.25;
    const z = deckAt(edge - 2);
    const p = world.addPlayer('p', 'P', false);
    Object.assign(p, { x: 400, y: edge - back, z, angle: soundWall ? Math.PI / 4 : Math.PI / 2 });
    p.weapons = [{ id: weapon, ammo: 1 }];
    p.activeWeaponIndex = 0;
    world.combat.fireWeapon(p, charge);
    const prj = world.projectiles[0];
    const onDeck = world.npcManager.spawnPedestrian('civilian', 401, edge - 1, undefined, 'fist');
    Object.assign(onDeck, { z, onDeck: true });
    const below = world.npcManager.spawnPedestrian('civilian', 0, 0, undefined, 'fist');
    const car = world.spawnVehicle('compact', 0, 0, 0);
    for (let i = 0; i < 300 && world.projectiles.length > 0; i++) {
      // 落ちる場所は溜め方で変わるので、着地まで真下へ付いて行かせる
      Object.assign(below, { x: prj.x + 2, y: prj.y, z: world.getGroundElevationAt(prj.x + 2, prj.y) });
      Object.assign(car, { x: prj.x - 2, y: prj.y, z: world.getGroundElevationAt(prj.x - 2, prj.y) });
      world.combat.updateProjectiles(1 / 60);
    }
    const levels = [...world.recentExplosions.map((e) => e.z), ...world.fireZones.map((fz) => fz.deckZ)];
    return { below, car, onDeck, levels, beyond: prj.y > edge, street: world.getGroundElevationAt(prj.x, prj.y) };
  }

  it.each([
    ['grenade', 10, 0.3, 2],
    ['grenade', 20, 0, 0.8],
    ['grenade', 20, 1.5, 3],
    ['molotov', 10, 0, 0.8],
    ['molotov', 20, 0.3, 2],
    ['molotov', 20, 1.5, 3],
  ] as const)(
    '%s を高さ %d m から %d 秒溜めて、端から %d m で投げると、街の人と車だけに被害が出る',
    (weapon, height, charge, back) => {
      const r = drop(weapon, height, charge, back);
      expect(r.beyond).toBe(true);
      expect(r.levels).toEqual([r.street]);
      expect(r.below.onFire || r.below.hp < r.below.maxHp).toBe(true);
      expect(r.car.onFire || r.car.hp < r.car.maxHp).toBe(true);
      expect([r.onDeck.onFire, r.onDeck.hp]).toEqual([false, r.onDeck.maxHp]);
    },
  );

  it.each(['grenade', 'molotov'] as const)('%s は、最後まで溜めれば防音壁も越え、軽く投げると高架に残る', (weapon) => {
    const far = drop(weapon, 20, 1.5, 6.4, true);
    expect([far.beyond, far.levels]).toEqual([true, [far.street]]);
    expect(far.below.onFire || far.below.hp < far.below.maxHp).toBe(true);
    const near = drop(weapon, 20, 0.3, 6.4, true);
    expect(near.levels[0]).toBeGreaterThan(19);
    expect([near.below.onFire, near.below.hp]).toEqual([false, near.below.maxHp]);
  });
});
