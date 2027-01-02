import { describe, expect, it } from 'vitest';
import type { PlayerActor } from '../../../../../src/game-app/game/CharacterActor';
import { WEAPONS, type WeaponId } from '../../../../../src/game-app/game/constants';
import { KillCause } from '../../../../../src/game-app/game/rules/GameRules';
import { createCombatFixture } from '../../../../helpers/world/combatStubWorld';

/**
 * 指定武器を構えさせる。
 * @param p プレイヤー
 * @param id 武器 ID
 * @param ammo 残弾
 */
function equip(p: PlayerActor, id: WeaponId, ammo: number): void {
  p.weapons.push({ id, ammo });
  p.activeWeaponIndex = p.weapons.length - 1;
}

describe('WeaponAndPickupSystem: オートエイム', () => {
  it('±0.35rad 以内で最も角度差の小さい相手へ向け、同値なら先の相手を保つ', () => {
    const { world, weapon } = createCombatFixture();
    const s = world.addPlayer('s', 10, 10, { angle: 0 });
    world.addPlayer('a', 15, 11);
    world.addPlayer('b', 15, 10.5);
    world.addPlayer('c', 15, 9.5);
    expect(weapon.findAutoAimAngle(s, 24)).toBeCloseTo(Math.atan2(0.5, 5), 12);
  });

  it('射手の向きが 0 でない場合もその向きからの差で選ぶ', () => {
    const { world, weapon } = createCombatFixture();
    const s = world.addPlayer('s', 1, 2, { angle: 1 });
    world.addPlayer('a', 1 + 5 * Math.cos(1.1), 2 + 5 * Math.sin(1.1));
    expect(weapon.findAutoAimAngle(s, 24)).toBeCloseTo(1.1, 12);
  });

  it('20 度を超える相手・死亡・射程外は無視し、射程ちょうどは対象', () => {
    const { world, weapon } = createCombatFixture();
    const s = world.addPlayer('s', 10, 10, { angle: 0.2 });
    world.addPlayer('wide', 15, 14);
    const dead = world.addPlayer('dead', 15, 10);
    dead.alive = false;
    world.addPlayer('far', 16, 10);
    expect(weapon.findAutoAimAngle(s, 5.9)).toBe(0.2);
    world.addPlayer('edge', 16, 11);
    expect(weapon.findAutoAimAngle(s, Math.hypot(6, 1))).toBeCloseTo(Math.atan2(1, 6), 12);
  });

  it('0.1m 未満の相手は無視し、0.1m ちょうどは対象', () => {
    const { world, weapon } = createCombatFixture();
    const s = world.addPlayer('s', 0, 0, { angle: 0.1 });
    const near = world.addPlayer('near', 0.05, 0);
    expect(weapon.findAutoAimAngle(s, 24)).toBe(0.1);
    near.x = 0.1;
    expect(weapon.findAutoAimAngle(s, 24)).toBe(0);
  });
});

describe('WeaponAndPickupSystem: 素手の近接攻撃', () => {
  it('射程 1.8m（境界含む）の相手へ 15 ダメージとスタン 3 秒、出血ヒットを記録する', () => {
    const { world, weapon } = createCombatFixture();
    const p = world.addPlayer('p', 0, 0, { angle: 0.3 });
    p.invulnTimer = 2;
    const o = world.addPlayer('o', 0, 1.8);
    const far = world.addPlayer('far', 0, -1.81);
    weapon.fireWeapon(p, 0);
    expect(p.fireCooldown).toBe(WEAPONS.fist.fireIntervalSec);
    expect(p.invulnTimer).toBe(0);
    expect(p.punchTimer).toBe(0.24);
    expect(world.recentShots).toEqual([{ playerId: 'p', weaponId: 'fist', x: 0, y: 0, angle: 0.3, isSilenced: true }]);
    expect(o.hp).toBe(85);
    expect(o.stunTimer).toBe(3);
    expect(far.hp).toBe(100);
    expect(world.recentMeleeHits).toEqual([{ attackerId: 'p', x: 0, y: 1.8 }]);
    expect(world.recentSparks[0].vx).toBeCloseTo(0, 12);
    expect(world.recentSparks[0].vy).toBeCloseTo(4.5, 12);
    expect(world.recentBloodSparks).toEqual([{ x: 0, y: 1.8, dirX: 0, dirY: 1, isFatal: false, isCharred: false }]);
  });

  it('攻撃方向は相手への単位ベクトル（射手が原点以外でも）', () => {
    const { world, weapon } = createCombatFixture();
    const p = world.addPlayer('p', 5, 5);
    world.addPlayer('o', 5.6, 5.8);
    weapon.fireWeapon(p, 0);
    expect(world.recentBloodSparks[0].dirX).toBeCloseTo(0.6, 12);
    expect(world.recentBloodSparks[0].dirY).toBeCloseTo(0.8, 12);
  });

  it('重なった相手（0.1mm 以下）は射手の向きを攻撃方向にする', () => {
    const { world, weapon } = createCombatFixture();
    const p = world.addPlayer('p', 0, 0, { angle: Math.PI / 2 });
    world.addPlayer('o', 0.0001, 0);
    weapon.fireWeapon(p, 0);
    expect(world.recentBloodSparks[0].dirX).toBeCloseTo(0, 12);
    expect(world.recentBloodSparks[0].dirY).toBeCloseTo(1, 12);
  });

  it('倍ダメージ中は 2 倍、致命打は isFatal でスタンしない', () => {
    const { world, weapon } = createCombatFixture();
    const p = world.addPlayer('p', 0, 0);
    p.doubleDamageTimer = 1;
    const o = world.addPlayer('o', 1, 0);
    o.hp = 20;
    weapon.fireWeapon(p, 0);
    expect(o.alive).toBe(false);
    expect(o.stunTimer).toBe(0);
    expect(world.recentBloodSparks[0].isFatal).toBe(true);
  });

  it('スタン中・スタン耐性中の相手はスタンを上書きしない', () => {
    const { world, weapon } = createCombatFixture();
    const p = world.addPlayer('p', 0, 0);
    const a = world.addPlayer('a', 1, 0);
    a.stunTimer = 1;
    const b = world.addPlayer('b', -1, 0);
    b.stunCooldown = 1;
    weapon.fireWeapon(p, 0);
    expect(a.stunTimer).toBe(1);
    expect(b.stunTimer).toBe(0);
  });

  it('無敵・乗車中・死亡中の相手は殴れない', () => {
    const { world, weapon } = createCombatFixture();
    const p = world.addPlayer('p', 0, 0);
    const inv = world.addPlayer('inv', 1, 0, { invulnTimer: 1 });
    const car = world.addPlayer('car', 1, 0);
    car.vehicleId = 'v';
    const dead = world.addPlayer('dead', 1, 0);
    dead.alive = false;
    weapon.fireWeapon(p, 0);
    expect(world.recentMeleeHits).toHaveLength(0);
    expect([inv.hp, car.hp, dead.hp]).toEqual([100, 100, 100]);
  });

  it('射程内（境界含む）の歩行者を殴り、倒れた・死亡・射程外は殴らない', () => {
    const { world, weapon } = createCombatFixture();
    const p = world.addPlayer('p', 0, 0);
    const ped = world.addPed('a', 1.8, 0, 'civilian', 10);
    const down = world.addPed('b', 1, 0);
    down.downed = true;
    const dead = world.addPed('c', 1, 0);
    dead.alive = false;
    world.addPed('d', 1.81, 0);
    weapon.fireWeapon(p, 0);
    expect(world.npcManager.damagePedestrian.mock.calls).toEqual([[ped, 15, 'p']]);
    expect(world.recentBloodSparks).toEqual([{ x: 1.8, y: 0, dirX: 1, dirY: 0, isFatal: true, isCharred: false }]);
  });

  it('高速リロード中はクールダウンが半分', () => {
    const { world, weapon } = createCombatFixture();
    const p = world.addPlayer('p', 0, 0);
    p.fastReloadTimer = 1;
    weapon.fireWeapon(p, 0);
    expect(p.fireCooldown).toBe(WEAPONS.fist.fireIntervalSec * 0.5);
  });
});

describe('WeaponAndPickupSystem: 射撃と弾薬', () => {
  it('弾切れの武器は撃てず素手へ戻る', () => {
    const { world, weapon } = createCombatFixture();
    const p = world.addPlayer('p', 0, 0);
    equip(p, 'pistol', 0);
    weapon.fireWeapon(p, 0);
    expect(p.activeWeaponIndex).toBe(0);
    expect(world.recentShots).toHaveLength(0);
    expect(world.projectiles).toHaveLength(0);
  });

  it('ピストル弾は 0.8m 先から 45m/s、寿命 = 射程/速度で生成され、弾を 1 消費する', () => {
    const { world, weapon } = createCombatFixture();
    world.randomValue = 0.75;
    const angle = 0.5;
    const p = world.addPlayer('p', 3, 4, { angle });
    equip(p, 'pistol', 5);
    weapon.fireWeapon(p, 0);
    expect(p.weapons[1].ammo).toBe(4);
    expect(p.fireCooldown).toBe(WEAPONS.pistol.fireIntervalSec);
    expect(world.recentShots).toEqual([{ playerId: 'p', weaponId: 'pistol', x: 3, y: 4, isSilenced: false }]);
    expect(world.projectiles).toHaveLength(1);
    const b = world.projectiles[0];
    expect(b.id).toBe('prj_1');
    expect(b.x).toBeCloseTo(3 + Math.cos(angle) * 0.8, 12);
    expect(b.y).toBeCloseTo(4 + Math.sin(angle) * 0.8, 12);
    expect(b.vx).toBeCloseTo(Math.cos(angle) * 45, 12);
    expect(b.vy).toBeCloseTo(Math.sin(angle) * 45, 12);
    expect(b.ttl).toBeCloseTo(WEAPONS.pistol.rangeMeters / 45, 12);
    expect(b.damage).toBe(25);
    expect(b.explosionRadius).toBe(0);
    expect(b.ownerId).toBe('p');
  });

  it('最後の 1 発を撃つとその武器を失い素手へ戻る', () => {
    const { world, weapon } = createCombatFixture();
    const p = world.addPlayer('p', 0, 0);
    equip(p, 'shotgun', 3);
    equip(p, 'pistol', 1);
    weapon.fireWeapon(p, 0);
    expect(p.weapons.map((w) => w.id)).toEqual(['fist', 'shotgun']);
    expect(p.activeWeaponIndex).toBe(0);
  });

  it('無限弾の武器は弾が減らない', () => {
    const { world, weapon } = createCombatFixture();
    const p = world.addPlayer('p', 0, 0);
    equip(p, 'pistol', Infinity);
    weapon.fireWeapon(p, 0);
    weapon.fireWeapon(p, 0);
    expect(p.weapons[1].ammo).toBe(Infinity);
    expect(p.weapons).toHaveLength(2);
  });

  it('ロケットは 28m/s、火炎放射は 16m/s', () => {
    for (const [id, speed] of [
      ['rocket', 28],
      ['flamethrower', 16],
    ] as const) {
      const { world, weapon } = createCombatFixture();
      const p = world.addPlayer('p', 0, 0, { angle: 1 });
      equip(p, id, 5);
      weapon.fireWeapon(p, 0);
      const b = world.projectiles[0];
      expect(b.vy).toBeCloseTo(Math.sin(1) * speed, 12);
      expect(b.ttl).toBeCloseTo(WEAPONS[id].rangeMeters / speed, 12);
    }
  });

  it('散弾は 6 発を 0.1rad 間隔で中心対称に撃つ', () => {
    const { world, weapon } = createCombatFixture();
    world.randomValue = 0.9;
    const p = world.addPlayer('p', 0, 0, { angle: 0.3 });
    equip(p, 'shotgun', 5);
    weapon.fireWeapon(p, 0);
    const angles = world.projectiles.map((b) => Math.atan2(b.vy, b.vx));
    const expected = [-2.5, -1.5, -0.5, 0.5, 1.5, 2.5].map((k) => 0.3 + k * 0.1);
    expect(angles).toHaveLength(6);
    angles.forEach((a, i) => expect(a).toBeCloseTo(expected[i], 12));
  });

  it('SMG 系は乱数で ±0.032rad ぶれ、他の単発武器はぶれない', () => {
    for (const id of ['smg', 'silenced_smg'] as const) {
      const { world, weapon } = createCombatFixture();
      world.randomValue = 0.75;
      const p = world.addPlayer('p', 0, 0, { angle: 0.3 });
      equip(p, id, 5);
      weapon.fireWeapon(p, 0);
      const b = world.projectiles[0];
      expect(Math.atan2(b.vy, b.vx)).toBeCloseTo(0.3 + 0.016, 12);
    }
    const { world, weapon } = createCombatFixture();
    world.randomValue = 0.75;
    const p = world.addPlayer('p', 0, 0, { angle: 0.3 });
    equip(p, 'pistol', 5);
    weapon.fireWeapon(p, 0);
    expect(Math.atan2(world.projectiles[0].vy, world.projectiles[0].vx)).toBeCloseTo(0.3, 12);
  });

  it('倍ダメージ中は弾の威力が 2 倍', () => {
    const { world, weapon } = createCombatFixture();
    const p = world.addPlayer('p', 0, 0);
    p.doubleDamageTimer = 1;
    equip(p, 'pistol', 5);
    weapon.fireWeapon(p, 0);
    expect(world.projectiles[0].damage).toBe(50);
  });

  it('警察有効時、非サイレンサー射撃で犯罪スコア 15、サイレンサーでは加算しない', () => {
    const { world, weapon } = createCombatFixture();
    world.rules.config.copsEnabled = true;
    const p = world.addPlayer('p', 0, 0);
    equip(p, 'pistol', 5);
    weapon.fireWeapon(p, 0);
    expect(p.crimeScore).toBe(15);
    equip(p, 'silenced_smg', 5);
    weapon.fireWeapon(p, 0);
    expect(p.crimeScore).toBe(15);
    expect(world.recentShots[1].isSilenced).toBe(true);
  });

  it('警察無効時は犯罪スコアを加算しない', () => {
    const { world, weapon } = createCombatFixture();
    const p = world.addPlayer('p', 0, 0);
    equip(p, 'pistol', 5);
    weapon.fireWeapon(p, 0);
    expect(p.crimeScore).toBe(0);
  });
});

describe('WeaponAndPickupSystem: 投擲', () => {
  it('手榴弾はチャージに応じた初速・上向き速度、移動速度 0.65 倍の慣性、信管 2.2 秒', () => {
    const { world, weapon } = createCombatFixture();
    const angle = 0.7;
    const p = world.addPlayer('p', 1, 2, { angle });
    p.vx = 2;
    p.vy = 3;
    equip(p, 'grenade', 3);
    weapon.fireWeapon(p, 0.5);
    const speed = 8 + 0.5 * 12;
    const g = world.projectiles[0];
    expect(g.id).toBe('prj_1');
    expect(g.x).toBeCloseTo(1 + Math.cos(angle) * 0.6, 12);
    expect(g.y).toBeCloseTo(2 + Math.sin(angle) * 0.6, 12);
    expect(g.z).toBe(0.6);
    expect(g.vx).toBeCloseTo(Math.cos(angle) * speed + 2 * 0.65, 12);
    expect(g.vy).toBeCloseTo(Math.sin(angle) * speed + 3 * 0.65, 12);
    expect(g.vz).toBeCloseTo(4.2 + 0.5 * 3, 12);
    expect(g.ttl).toBe(2.2);
    expect(g.fuseTimer).toBe(2.2);
    expect(g.damage).toBe(110);
    expect(g.explosionRadius).toBe(4.5);
    expect(g.isThrowable).toBe(true);
    expect(p.weapons[1].ammo).toBe(2);
  });

  it('火炎瓶は寿命 3 秒・信管なし、倍ダメージ中は威力 2 倍', () => {
    const { world, weapon } = createCombatFixture();
    const p = world.addPlayer('p', 0, 0);
    p.doubleDamageTimer = 1;
    equip(p, 'molotov', 3);
    weapon.fireWeapon(p, 0);
    const m = world.projectiles[0];
    expect(m.ttl).toBe(3);
    expect(m.fuseTimer).toBeUndefined();
    expect(m.damage).toBe(100);
  });
});

describe('WeaponAndPickupSystem: エレクトロガン', () => {
  it('射撃で弾を 1/6 消費し、クールダウン 0 で照射する', () => {
    const { world, weapon } = createCombatFixture();
    const p = world.addPlayer('p', 0, 0);
    equip(p, 'electro_gun', 1);
    world.addPed('a', 3, 0);
    weapon.fireWeapon(p, 0);
    expect(p.weapons[1].ammo).toBeCloseTo(1 - 10 / 60, 12);
    expect(p.fireCooldown).toBe(0);
    expect(world.activeLightningArcs).toHaveLength(1);
    expect(world.projectiles).toHaveLength(0);
  });

  it('コーン内の歩行者を感電させ、減速とアークを記録する', () => {
    const { world, weapon } = createCombatFixture();
    const s = world.addPlayer('s', 0, 0, { z: 1 });
    const ped = world.addPed('a', 0, 5);
    ped.vx = 1;
    ped.vy = 2;
    weapon.fireElectroGun(s, Math.PI / 2, 14);
    expect(ped.isShockedThisTick).toBe(true);
    expect(ped.shockProgress).toBeCloseTo(1 / 60, 12);
    expect(ped.vx).toBeCloseTo(0.2, 12);
    expect(ped.vy).toBeCloseTo(0.4, 12);
    expect(world.activeLightningArcs).toEqual([{ startX: 0, startY: 0, startZ: 1.6, endX: 0, endY: 5, endZ: 0.6 }]);
    expect(ped.isCharred).toBeFalsy();
  });

  it('コーン半角 45 度・射程ちょうどまで含み、それ以外は外れる', () => {
    const { world, weapon } = createCombatFixture();
    const s = world.addPlayer('s', 0, 0);
    const edgeAngle = world.addPed('a', 5, 5);
    const wide = world.addPed('b', 5 * Math.cos(1), 5 * Math.sin(1));
    const edgeRange = world.addPed('c', 0, -0.1);
    const beyond = world.addPed('d', 7.1, 0);
    weapon.fireElectroGun(s, 0, Math.hypot(5, 5));
    expect(edgeAngle.isShockedThisTick).toBe(true);
    expect(wide.isShockedThisTick).toBeFalsy();
    expect(edgeRange.isShockedThisTick).toBeFalsy();
    expect(beyond.isShockedThisTick).toBeFalsy();
  });

  it('感電蓄積がちょうど 2 秒に達した歩行者は焦げて死亡処理される', () => {
    const { world, weapon } = createCombatFixture();
    const s = world.addPlayer('s', 0, 0);
    const ped = world.addPed('a', 3, 0, 'civilian', 40);
    const before = 2 - 1 / 60;
    expect(before + 1 / 60).toBe(2);
    ped.shockProgress = before;
    weapon.fireElectroGun(s, 0, 14);
    expect(ped.isCharred).toBe(true);
    expect(world.npcManager.damagePedestrian).toHaveBeenCalledWith(ped, 1039, 's');
  });

  it('同時に繋がるのは最大 4 体（歩行者 → プレイヤー → 車両の順）', () => {
    const { world, weapon } = createCombatFixture();
    const s = world.addPlayer('s', 0, 0);
    const peds = [1, 2, 3].map((i) => world.addPed(`p${i}`, i, 0));
    const deadPed = world.addPed('dead', 1.5, 0);
    deadPed.alive = false;
    const o1 = world.addPlayer('o1', 4, 0);
    const o2 = world.addPlayer('o2', 5, 0);
    const v = world.addVehicle('v', 'taxi', 6, 0);
    weapon.fireElectroGun(s, 0, 14);
    expect(peds.every((p) => p.isShockedThisTick)).toBe(true);
    expect(deadPed.isShockedThisTick).toBeFalsy();
    expect(o1.isShockedThisTick).toBe(true);
    expect(o2.isShockedThisTick).toBeFalsy();
    expect(v.hp).toBe(260);
    expect(world.activeLightningArcs).toHaveLength(4);
  });

  it('5 体目の歩行者には繋がらない', () => {
    const { world, weapon } = createCombatFixture();
    const s = world.addPlayer('s', 0, 0);
    const peds = [1, 2, 3, 4, 5].map((i) => world.addPed(`p${i}`, i, 0));
    weapon.fireElectroGun(s, 0, 14);
    expect(peds.map((p) => Boolean(p.isShockedThisTick))).toEqual([true, true, true, true, false]);
  });

  it('他プレイヤーを感電させ（アーク終点は相手の高さ +0.6）、2 秒で焼死させる', () => {
    const { world, weapon } = createCombatFixture();
    const s = world.addPlayer('s', 0, 0);
    const o = world.addPlayer('o', 3, 0, { z: 2 });
    world.addPlayer('self_far', -3, 0);
    weapon.fireElectroGun(s, 0, 14);
    expect(o.isShockedThisTick).toBe(true);
    expect(world.activeLightningArcs[0].endZ).toBeCloseTo(2.6, 12);
    o.shockProgress = 2 - 1 / 60;
    weapon.fireElectroGun(s, 0, 14);
    expect(o.isCharred).toBe(true);
    expect(o.alive).toBe(false);
    expect(world.rules.recordKill).toHaveBeenCalledWith('s', 'o', KillCause.WEAPON, 'electro_gun', 0);
  });

  it('射手自身・乗車中・死亡中のプレイヤーは感電しない', () => {
    const { world, weapon } = createCombatFixture();
    const s = world.addPlayer('s', 0, 0);
    const car = world.addPlayer('car', 3, 0);
    car.vehicleId = 'v';
    const dead = world.addPlayer('dead', 3, 0);
    dead.alive = false;
    weapon.fireElectroGun(s, 0, 14);
    expect(s.isShockedThisTick).toBeFalsy();
    expect(car.isShockedThisTick).toBeFalsy();
    expect(dead.isShockedThisTick).toBeFalsy();
    expect(world.activeLightningArcs).toHaveLength(0);
  });

  it('5 人目のプレイヤーには繋がらない', () => {
    const { world, weapon } = createCombatFixture();
    const s = world.addPlayer('s', 0, 0);
    const others = [1, 2, 3, 4, 5].map((i) => world.addPlayer(`o${i}`, i, 0));
    weapon.fireElectroGun(s, 0, 14);
    expect(others.map((p) => Boolean(p.isShockedThisTick))).toEqual([true, true, true, true, false]);
  });

  it('コーン内の車両の HP を 3/秒 削り（最低 1）、アークを繋ぐ', () => {
    const { world, weapon } = createCombatFixture();
    const s = world.addPlayer('s', 0, 0, { z: 1 });
    const v = world.addVehicle('v', 'taxi', 0, 5);
    v.z = 2;
    const low = world.addVehicle('low', 'taxi', 0, 6);
    low.hp = 1;
    const wreck = world.addVehicle('wreck', 'taxi', 0, 4);
    wreck.exploded = true;
    const side = world.addVehicle('side', 'taxi', 5, 0);
    weapon.fireElectroGun(s, Math.PI / 2, 14);
    expect(v.hp).toBeCloseTo(260 - 3 / 60, 12);
    expect(low.hp).toBe(1);
    expect(wreck.hp).toBe(260);
    expect(side.hp).toBe(260);
    expect(world.activeLightningArcs[0]).toEqual({ startX: 0, startY: 0, startZ: 1.6, endX: 0, endY: 5, endZ: 2.5 });
    expect(world.activeLightningArcs).toHaveLength(2);
  });

  it('5 台目の車両には繋がらない', () => {
    const { world, weapon } = createCombatFixture();
    const s = world.addPlayer('s', 0, 0);
    const vs = [1, 2, 3, 4, 5].map((i) => world.addVehicle(`v${i}`, 'taxi', i * 2, 0));
    weapon.fireElectroGun(s, 0, 14);
    expect(vs.map((v) => v.hp < 260)).toEqual([true, true, true, true, false]);
  });
});

describe('WeaponAndPickupSystem: 消防車の放水', () => {
  it('放水を記録し、コーン内の歩行者を消火して放水方向へ押す', () => {
    const { world, weapon } = createCombatFixture();
    const angle = Math.PI / 3;
    const truck = world.addVehicle('t', 'firetruck', 1, 2, angle);
    const ped = world.addPed('a', 1 + 5 * Math.cos(angle), 2 + 5 * Math.sin(angle));
    ped.onFire = true;
    ped.fireTimer = 3;
    const x0 = ped.x;
    const y0 = ped.y;
    const dead = world.addPed('dead', ped.x, ped.y);
    dead.alive = false;
    dead.onFire = true;
    weapon.fireWaterCannon(truck, 0.5);
    expect(world.recentWaterJets).toEqual([{ x: 1, y: 2, angle, rangeMeters: 14 }]);
    expect([ped.onFire, ped.fireTimer]).toEqual([false, 0]);
    expect(ped.x).toBeCloseTo(x0 + Math.cos(angle) * 6, 12);
    expect(ped.y).toBeCloseTo(y0 + Math.sin(angle) * 6, 12);
    expect(dead.onFire).toBe(true);
  });

  it('歩行者は 0.5m ちょうどから対象、それより近い・コーン外・射程外は対象外', () => {
    const { world, weapon } = createCombatFixture();
    const truck = world.addVehicle('t', 'firetruck', 0, 0, 0);
    const edge = world.addPed('a', 0.5, 0);
    const near = world.addPed('b', 0.4, 0);
    const side = world.addPed('c', 3, 3);
    const far = world.addPed('d', 14.1, 0);
    const rangeEdge = world.addPed('e', 14, 0);
    for (const p of [edge, near, side, far, rangeEdge]) p.onFire = true;
    weapon.fireWaterCannon(truck, 0.1);
    expect([edge.onFire, near.onFire, side.onFire, far.onFire, rangeEdge.onFire]).toEqual([
      false,
      true,
      true,
      true,
      false,
    ]);
  });

  it('コーン半角 0.4rad ちょうどまで含む', () => {
    const { world, weapon } = createCombatFixture();
    const truck = world.addVehicle('t', 'firetruck', 0, 0, 0);
    const ped = world.addPed('a', 5 * Math.cos(0.4), 5 * Math.sin(0.4));
    const outside = world.addPed('b', 5 * Math.cos(0.41), 5 * Math.sin(0.41));
    ped.onFire = true;
    outside.onFire = true;
    weapon.fireWaterCannon(truck, 0.1);
    expect(ped.onFire).toBe(false);
    expect(outside.onFire).toBe(true);
  });

  it('コーン内の他車両を消火し、HP 2 割以下（境界含む）なら 25% まで回復する', () => {
    const { world, weapon } = createCombatFixture();
    const truck = world.addVehicle('t', 'firetruck', 0, 0, 0);
    truck.onFire = true;
    const a = world.addVehicle('a', 'taxi', 5, 0);
    Object.assign(a, { onFire: true, isBurning: true, burnGraceTimer: 2, hp: 52 });
    const b = world.addVehicle('b', 'taxi', 8, 0);
    b.hp = 53;
    const wreck = world.addVehicle('w', 'taxi', 10, 0);
    wreck.exploded = true;
    wreck.onFire = true;
    const side = world.addVehicle('s', 'taxi', 0, 8);
    side.onFire = true;
    weapon.fireWaterCannon(truck, 0.1);
    expect([a.onFire, a.isBurning, a.burnGraceTimer, a.hp]).toEqual([false, false, 0, 65]);
    expect(b.hp).toBe(53);
    expect(truck.onFire).toBe(true);
    expect(wreck.onFire).toBe(true);
    expect(side.onFire).toBe(true);
  });

  it('コーン内の炎ゾーンを消し、外は残す', () => {
    const { world, weapon, fire } = createCombatFixture();
    const truck = world.addVehicle('t', 'firetruck', 0, 0, 0);
    fire.spawnFireZone(5, 0, 1, 3, null);
    const keep = fire.spawnFireZone(0, 5, 1, 3, null);
    fire.spawnFireZone(7, 0.5, 1, 3, null);
    weapon.fireWaterCannon(truck, 0.1);
    expect(world.fireZones).toEqual([keep]);
  });
});
