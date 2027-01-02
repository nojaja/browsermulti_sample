import { describe, expect, it } from 'vitest';
import type { ExplosionClass } from '../../../../../src/game-app/game/constants';
import { KillCause } from '../../../../../src/game-app/game/rules/GameRules';
import { createCombatFixture } from '../../../../helpers/world/combatStubWorld';

describe('FireAndExplosionSystem: 火炎瓶の炸裂', () => {
  it('炎ゾーン・着弾記録を作り、半径 3.5m（境界含む）の車両だけを着火する', () => {
    const { world, fire } = createCombatFixture();
    const edge = world.addVehicle('edge', 'taxi', 13.5, 10);
    const outX = world.addVehicle('outX', 'taxi', 14, 10);
    const outY = world.addVehicle('outY', 'taxi', 10, 14);
    const dead = world.addVehicle('dead', 'taxi', 10, 10);
    dead.exploded = true;
    fire.detonateMolotov(10, 10, 'p1');
    expect(world.recentMolotovImpacts).toEqual([{ x: 10, y: 10 }]);
    expect(world.fireZones).toEqual([
      {
        id: 'fire_1',
        x: 10,
        y: 10,
        z: 0,
        radius: 3.5,
        ttl: 5,
        maxTtl: 5,
        ownerId: 'p1',
        isWallFire: false,
        source: 'molotov',
      },
    ]);
    expect([edge.onFire, outX.onFire, outY.onFire, dead.onFire]).toEqual([true, false, false, false]);
  });

  it('半径内（境界含む）の生存歩行者と徒歩プレイヤーへ 5 秒の延焼を付ける', () => {
    const { world, fire } = createCombatFixture();
    const pedIn = world.addPed('pin', 13.5, 10);
    const pedOutX = world.addPed('pox', 14, 10);
    const pedOutY = world.addPed('poy', 10, 14);
    const pedDead = world.addPed('pdead', 10, 10);
    pedDead.alive = false;
    const pIn = world.addPlayer('p1', 10, 13.5);
    const pOutX = world.addPlayer('p2', 14, 10);
    const pOutY = world.addPlayer('p3', 10, 14);
    const pDead = world.addPlayer('p4', 10, 10);
    pDead.alive = false;
    const pCar = world.addPlayer('p5', 10, 10);
    pCar.vehicleId = 'car';
    fire.detonateMolotov(10, 10, null);
    expect([pedIn.onFire, pedIn.fireTimer]).toEqual([true, 5]);
    expect([pIn.onFire, pIn.fireTimer]).toEqual([true, 5]);
    for (const a of [pedOutX, pedOutY, pedDead, pOutX, pOutY, pDead, pCar]) {
      expect(a.onFire, a.id).toBe(false);
    }
  });
});

describe('FireAndExplosionSystem: 炎ゾーン生成', () => {
  it('既定は壁炎ではなく source=fire', () => {
    const { world, fire } = createCombatFixture();
    const fz = fire.spawnFireZone(1, 2, 3, 4, null);
    expect(fz).toEqual({
      id: 'fire_1',
      x: 1,
      y: 2,
      z: 0,
      radius: 3,
      ttl: 4,
      maxTtl: 4,
      ownerId: null,
      isWallFire: false,
      source: 'fire',
    });
    expect(world.fireZones).toEqual([fz]);
  });
});

describe('FireAndExplosionSystem: 炎上アクターの更新', () => {
  it('炎上中の歩行者は逃走し、タイマーが減り、DoT（12/秒）を受ける', () => {
    const { world, fire } = createCombatFixture();
    const ped = world.addPed('a', 0, 0);
    ped.onFire = true;
    ped.fireTimer = 3;
    fire.updateBurningEntities(0.5);
    expect(ped.state).toBe('flee');
    expect(ped.fireTimer).toBe(2.5);
    expect(ped.hp).toBe(94);
    expect(ped.isCharred).toBeFalsy();
  });

  it('続けて更新しても、1 回につき 1 度だけ DoT とタイマーを進める', () => {
    const { world, fire } = createCombatFixture();
    const ped = world.addPed('a', 0, 0);
    ped.onFire = true;
    ped.fireTimer = 3;
    for (let i = 0; i < 3; i++) fire.updateBurningEntities(0.5);
    expect(ped.fireTimer).toBe(1.5);
    expect(ped.hp).toBe(82);
  });

  it('炎上していない歩行者は逃走しない', () => {
    const { world, fire } = createCombatFixture();
    const ped = world.addPed('a', 0, 0);
    fire.updateBurningEntities(0.5);
    expect(ped.state).toBe('walk');
    expect(ped.hp).toBe(100);
  });

  it('タイマーがちょうど尽きると消火し、その tick は DoT も延焼もない', () => {
    const { world, fire } = createCombatFixture();
    const ped = world.addPed('a', 0, 0);
    const near = world.addPed('b', 0.5, 0);
    ped.onFire = true;
    ped.fireTimer = 0.5;
    fire.updateBurningEntities(0.5);
    expect(ped.onFire).toBe(false);
    expect(ped.hp).toBe(100);
    expect(near.onFire).toBe(false);
  });

  it('タイマー 0（無期限）の炎上は消えずに DoT を受け続ける', () => {
    const { world, fire } = createCombatFixture();
    const ped = world.addPed('a', 0, 0);
    ped.onFire = true;
    ped.fireTimer = 0;
    fire.updateBurningEntities(0.5);
    expect(ped.onFire).toBe(true);
    expect(ped.fireTimer).toBe(0);
    expect(ped.hp).toBe(94);
  });

  it('1.1m 以内（境界含む）の未着火アクターへ延焼し、逃走させる', () => {
    const { world, fire } = createCombatFixture();
    const src = world.addPed('a', 0, 0);
    src.onFire = true;
    src.fireTimer = 3;
    const edge = world.addPed('b', 1.1, 0);
    const far = world.addPed('c', -1.2, 0);
    const lit = world.addPed('d', 0, 0.5);
    lit.onFire = true;
    lit.fireTimer = 2;
    const p = world.addPlayer('p1', 0, -1);
    fire.updateBurningEntities(0.1);
    expect([edge.onFire, edge.state]).toEqual([true, 'flee']);
    expect(edge.fireTimer).toBeGreaterThan(4.8);
    expect(far.onFire).toBe(false);
    expect(lit.fireTimer).toBeCloseTo(1.9, 9);
    // 同じ tick の後段で自身の燃焼タイマーも進む
    expect(p.onFire).toBe(true);
    expect(p.fireTimer).toBeCloseTo(4.9, 9);
  });

  it('炎上プレイヤーはダメージ処理経由（アーマー吸収・攻撃者記録）で焼かれる', () => {
    const { world, fire } = createCombatFixture();
    const p = world.addPlayer('p1', 0, 0);
    world.addPlayer('p2', 50, 0);
    p.armor = 50;
    p.onFire = true;
    p.fireTimer = 3;
    p.lastDamageBy = 'p2';
    fire.updateBurningEntities(0.5);
    expect(p.armor).toBe(44);
    expect(p.hp).toBe(100);
    expect(p.lastAttackedBy).toBe('p2');
  });

  it('焼死したプレイヤーは焦げて消火される', () => {
    const { world, fire } = createCombatFixture();
    const p = world.addPlayer('p1', 0, 0);
    p.hp = 1;
    p.onFire = true;
    p.fireTimer = 3;
    fire.updateBurningEntities(0.5);
    expect(p.alive).toBe(false);
    expect(p.isCharred).toBe(true);
    expect(p.onFire).toBe(false);
    expect(world.playerCorpses[0].isCharred).toBe(false);
  });

  it('生き残ったプレイヤーは焦げない', () => {
    const { world, fire } = createCombatFixture();
    const p = world.addPlayer('p1', 0, 0);
    p.onFire = true;
    p.fireTimer = 3;
    fire.updateBurningEntities(0.5);
    expect(p.hp).toBe(94);
    expect(p.isCharred).toBeFalsy();
    expect(p.onFire).toBe(true);
  });

  it('乗車中のプレイヤーは炎上更新の対象外', () => {
    const { world, fire } = createCombatFixture();
    const p = world.addPlayer('p1', 0, 0);
    const v = world.addVehicle('v', 'taxi', 0, 0);
    world.board(p, v);
    p.onFire = true;
    p.fireTimer = 3;
    fire.updateBurningEntities(0.5);
    expect(p.fireTimer).toBe(3);
    expect(v.hp).toBe(260);
  });

  it('HP がちょうど 0 になった歩行者は焦げて死亡処理へ（HP+10 のダメージ）', () => {
    const { world, fire } = createCombatFixture();
    const ped = world.addPed('a', 0, 0, 'civilian', 6);
    ped.onFire = true;
    ped.fireTimer = 3;
    fire.updateBurningEntities(0.5);
    expect(ped.isCharred).toBe(true);
    expect(ped.onFire).toBe(false);
    expect(world.npcManager.damagePedestrian).toHaveBeenCalledWith(ped, 10, null);
  });

  it('死亡済み歩行者は炎上していても更新しない', () => {
    const { world, fire } = createCombatFixture();
    const ped = world.addPed('a', 0, 0);
    ped.onFire = true;
    ped.fireTimer = 3;
    ped.alive = false;
    fire.updateBurningEntities(0.5);
    expect(ped.fireTimer).toBe(3);
    expect(ped.hp).toBe(100);
  });
});

describe('FireAndExplosionSystem: 炎ゾーンの寿命と接触着火', () => {
  it('寿命を減らし、ちょうど尽きたゾーンを取り除く', () => {
    const { world, fire } = createCombatFixture();
    fire.spawnFireZone(100, 100, 1, 0.5, null);
    fire.spawnFireZone(200, 200, 1, 2, null);
    fire.updateFireZones(0.5);
    expect(world.fireZones.map((z) => z.ttl)).toEqual([1.5]);
  });

  it('半径内（境界含む）のアクターへ着火し、所有者と逃走を付ける', () => {
    const { world, fire } = createCombatFixture();
    fire.spawnFireZone(10, 10, 2, 3, 'p9');
    const edge = world.addPed('a', 12, 10);
    const far = world.addPed('b', 12.1, 10);
    const longFire = world.addPed('c', 10, 10);
    longFire.fireTimer = 7;
    const dead = world.addPed('d', 10, 10);
    dead.alive = false;
    const p = world.addPlayer('p1', 10, 11);
    fire.updateFireZones(0.1);
    expect([edge.onFire, edge.fireTimer, edge.lastDamageBy, edge.state]).toEqual([true, 5, 'p9', 'flee']);
    expect(far.onFire).toBe(false);
    expect(longFire.fireTimer).toBe(7);
    expect(dead.onFire).toBe(false);
    expect([p.onFire, p.lastDamageBy]).toEqual([true, 'p9']);
  });

  it('所有者なしのゾーンは既存の lastDamageBy を残す', () => {
    const { world, fire } = createCombatFixture();
    fire.spawnFireZone(0, 0, 2, 3, null);
    const ped = world.addPed('a', 0, 0);
    ped.lastDamageBy = 'old';
    fire.updateFireZones(0.1);
    expect(ped.lastDamageBy).toBe('old');
  });

  it('乗車中のプレイヤーはゾーンで着火しない', () => {
    const { world, fire } = createCombatFixture();
    fire.spawnFireZone(0, 0, 2, 3, null);
    const p = world.addPlayer('p1', 0, 0);
    p.vehicleId = 'v';
    fire.updateFireZones(0.1);
    expect(p.onFire).toBe(false);
  });

  it('半径内（境界含む）の未着火・未爆発車両へ着火し、所有者を未設定時のみ付ける', () => {
    const { world, fire } = createCombatFixture();
    fire.spawnFireZone(10, 10, 2, 3, 'p9');
    const edge = world.addVehicle('edge', 'taxi', 10, 12);
    const far = world.addVehicle('far', 'taxi', 12.1, 10);
    const credited = world.addVehicle('cr', 'taxi', 10, 10);
    credited.lastDamageBy = 'old';
    const burning = world.addVehicle('burn', 'taxi', 10, 10);
    burning.onFire = true;
    const wreck = world.addVehicle('wreck', 'taxi', 10, 10);
    wreck.exploded = true;
    fire.updateFireZones(0.1);
    expect([edge.onFire, edge.lastDamageBy]).toEqual([true, 'p9']);
    expect(far.onFire).toBe(false);
    expect([credited.onFire, credited.lastDamageBy]).toEqual([true, 'old']);
    expect(burning.lastDamageBy).toBeNull();
    expect(wreck.onFire).toBe(false);
  });

  it('所有者なしゾーンは車両の lastDamageBy を付けない', () => {
    const { world, fire } = createCombatFixture();
    fire.spawnFireZone(0, 0, 2, 3, null);
    const v = world.addVehicle('v', 'taxi', 0, 0);
    fire.updateFireZones(0.1);
    expect([v.onFire, v.lastDamageBy]).toEqual([true, null]);
  });
});

describe('FireAndExplosionSystem: 爆発イベント', () => {
  it('イベントを記録・返却し、NPC へ危険通知する', () => {
    const { world, fire } = createCombatFixture();
    const evt = fire.dispatchExplosion({ x: 1, y: 2, explosionClass: 'EXPLODE_LARGE', maxDamage: 50, ownerId: 'p1' });
    expect(evt).toEqual({
      eventId: 1,
      x: 1,
      y: 2,
      z: 0,
      radius: 18,
      explosionClass: 'EXPLODE_LARGE',
      attackerId: 'p1',
      detail: undefined,
    });
    expect(world.recentExplosions).toEqual([evt]);
    expect(world.npcManager.notifyDangerEvent).toHaveBeenCalledWith(1, 2, 'explosion', 'p1', false);
  });

  it('triggerExplosion は半径指定・z=0・既定 NORMAL で発火する', () => {
    const { world, fire } = createCombatFixture();
    fire.triggerExplosion(3, 4, 5.5, 110, 'p1', KillCause.WEAPON);
    fire.triggerExplosion(3, 4, 5.5, 110, 'p1', KillCause.WEAPON, 'EXPLODE_SMALL', 'mine');
    expect(world.recentExplosions[0]).toMatchObject({ radius: 5.5, z: 0, explosionClass: 'EXPLODE_NORMAL' });
    expect(world.recentExplosions[1]).toMatchObject({ explosionClass: 'EXPLODE_SMALL', detail: 'mine' });
  });

  const impulses: Array<[ExplosionClass, number]> = [
    ['EXPLODE_LARGE', 16],
    ['EXPLODE_SMALL', 8],
    ['EXPLODE_NORMAL', 12],
    ['EXPLODE_NO_RING', 12],
  ];
  for (const [cls, impulse] of impulses) {
    it(`${cls} の吹き飛び基準速度は ${impulse}`, () => {
      const { world, fire } = createCombatFixture();
      const v = world.addVehicle('v', 'taxi', 3, 0);
      fire.dispatchExplosion({ x: 0, y: 0, explosionClass: cls, maxDamage: 0, ownerId: null, overrideRadius: 9.5 });
      expect(v.vx).toBeCloseTo(impulse * (1 - 3 / 10), 9);
    });
  }
});

describe('FireAndExplosionSystem: 爆風のプレイヤーへの影響', () => {
  it('距離減衰ダメージと吹き飛び（方向・鉛直）を与える', () => {
    const { world, fire } = createCombatFixture();
    const p = world.addPlayer('p1', 13, 24);
    world.addPlayer('p2', 100, 100);
    fire.dispatchExplosion({
      x: 10,
      y: 20,
      explosionClass: 'EXPLODE_NORMAL',
      maxDamage: 84,
      ownerId: 'p2',
      overrideRadius: 9.5,
      detail: 'rocket',
    });
    const falloff = 1 - 5 / 10;
    expect(p.hp).toBeCloseTo(100 - 84 * falloff, 9);
    expect(p.lastAttackedBy).toBe('p2');
    expect(p.vx).toBeCloseTo(0.6 * 12 * falloff, 9);
    expect(p.vy).toBeCloseTo(0.8 * 12 * falloff, 9);
    expect(p.vz).toBeCloseTo(4 + 4.5 * falloff, 9);
  });

  it('半径ちょうどの位置まで影響し、半径外・乗車中・死亡中は影響しない', () => {
    const { world, fire } = createCombatFixture();
    const edge = world.addPlayer('edge', 3, 4);
    const out = world.addPlayer('out', 3.1, 4);
    const inCar = world.addPlayer('car', 3, 0);
    inCar.vehicleId = 'missing';
    const dead = world.addPlayer('dead', 3, 0);
    dead.alive = false;
    fire.dispatchExplosion({
      x: 0,
      y: 0,
      explosionClass: 'EXPLODE_NORMAL',
      maxDamage: 55,
      ownerId: null,
      overrideRadius: 5,
    });
    expect(edge.hp).toBeCloseTo(100 - 55 * (1 - 5 / 5.5), 9);
    expect(out.hp).toBe(100);
    expect(out.vz).toBe(0);
    expect(inCar.hp).toBe(100);
    expect(dead.hp).toBe(100);
  });

  it('既存の上向き速度が大きければ維持する', () => {
    const { world, fire } = createCombatFixture();
    const p = world.addPlayer('p1', 4, 0);
    p.vz = 20;
    fire.dispatchExplosion({
      x: 0,
      y: 0,
      explosionClass: 'EXPLODE_NORMAL',
      maxDamage: 1,
      ownerId: null,
      overrideRadius: 9.5,
    });
    expect(p.vz).toBe(20);
  });

  it('爆心半径ちょうど（min(1.5, r×0.3)）は即死・真上へ吹き飛ぶ', () => {
    const { world, fire } = createCombatFixture();
    const p = world.addPlayer('p1', 1.5, 0);
    world.addPlayer('p2', 100, 100);
    p.armor = 40;
    p.vx = 3;
    p.vy = 3;
    fire.dispatchExplosion({
      x: 0,
      y: 0,
      explosionClass: 'EXPLODE_NORMAL',
      maxDamage: 10,
      ownerId: 'p2',
      cause: KillCause.CAR_BOMB,
      detail: 'car_bomb',
    });
    expect([p.armor, p.hp, p.downed, p.lastDamageBy]).toEqual([0, 0, true, 'p2']);
    expect(p.pendingExplosionKill).toEqual({ attackerId: 'p2', cause: KillCause.CAR_BOMB, detail: 'car_bomb' });
    expect([p.vx, p.vy, p.vz]).toEqual([0, 0, 25.5]);
    expect(p.alive).toBe(true);
  });

  it('小さな爆発では爆心半径が r×0.3 に縮む', () => {
    const { world, fire } = createCombatFixture();
    const p = world.addPlayer('p1', 1, 0);
    fire.dispatchExplosion({
      x: 0,
      y: 0,
      explosionClass: 'EXPLODE_SMALL',
      maxDamage: 10,
      ownerId: null,
      overrideRadius: 2,
    });
    expect(p.pendingExplosionKill).toBeNull();
    expect(p.hp).toBeCloseTo(100 - 10 * (1 - 1 / 2.5), 9);
  });

  it('無敵中・吹き飛び保留中の爆心直撃は何も変えない', () => {
    const { world, fire } = createCombatFixture();
    const inv = world.addPlayer('inv', 0, 0, { invulnTimer: 1 });
    const pend = world.addPlayer('pend', 0, 0);
    pend.pendingExplosionKill = { attackerId: 'old', cause: KillCause.WEAPON };
    fire.dispatchExplosion({ x: 0, y: 0, explosionClass: 'EXPLODE_NORMAL', maxDamage: 10, ownerId: 'p2' });
    expect([inv.hp, inv.downed, inv.pendingExplosionKill]).toEqual([100, false, null]);
    expect(pend.pendingExplosionKill).toEqual({ attackerId: 'old', cause: KillCause.WEAPON });
    expect(pend.vz).toBe(0);
  });

  it('爆心半径の外側でも 1mm 未満なら吹き飛び方向は +X に固定する', () => {
    const { world, fire } = createCombatFixture();
    const p = world.addPlayer('p1', 0, 0.0008);
    fire.dispatchExplosion({
      x: 0,
      y: 0,
      explosionClass: 'EXPLODE_NORMAL',
      maxDamage: 0,
      ownerId: null,
      overrideRadius: 0.002,
    });
    const falloff = 1 - 0.0008 / 0.502;
    expect(p.vx).toBeCloseTo(12 * falloff, 9);
    expect(p.vy).toBe(0);
  });
});

describe('FireAndExplosionSystem: 爆風の歩行者への影響', () => {
  it('爆心半径ちょうどは即死・吹き飛び、外側は距離減衰ダメージ', () => {
    const { world, fire } = createCombatFixture();
    const core = world.addPed('core', 1.5, 0);
    core.armor = 10;
    world.addPed('mid', 0, 4);
    world.addPed('edge', 11, 0);
    const out = world.addPed('out', 11.1, 0);
    const dead = world.addPed('dead', 3, 0);
    dead.alive = false;
    fire.dispatchExplosion({ x: 0, y: 0, explosionClass: 'EXPLODE_NORMAL', maxDamage: 46, ownerId: 'p1' });
    expect([core.armor, core.hp, core.downed, core.lastDamageBy]).toEqual([0, 0, true, 'p1']);
    expect(core.pendingExplosionKill).toEqual({ attackerId: 'p1', cause: KillCause.WEAPON });
    expect(core.vz).toBe(25.5);
    const calls = world.npcManager.damagePedestrian.mock.calls;
    expect(calls.map((c) => c[0].id)).toEqual(['mid', 'edge']);
    expect(calls[0][1]).toBeCloseTo(46 * (1 - 4 / 11.5), 9);
    expect(calls[0][2]).toBe('p1');
    expect(calls[1][1]).toBeCloseTo(46 * (1 - 11 / 11.5), 9);
    expect(out.hp).toBe(100);
  });

  it('吹き飛び保留中の歩行者は上書きしない', () => {
    const { world, fire } = createCombatFixture();
    const ped = world.addPed('a', 0, 0);
    ped.pendingExplosionKill = { attackerId: 'old', cause: KillCause.WEAPON };
    fire.dispatchExplosion({ x: 0, y: 0, explosionClass: 'EXPLODE_NORMAL', maxDamage: 46, ownerId: 'p1' });
    expect(ped.pendingExplosionKill).toEqual({ attackerId: 'old', cause: KillCause.WEAPON });
    expect(ped.hp).toBe(100);
  });
});

describe('FireAndExplosionSystem: 爆風の車両への影響', () => {
  it('距離減衰ダメージ・質量で割った吹き飛び・攻撃者記録を適用する', () => {
    const { world, fire } = createCombatFixture();
    const v = world.addVehicle('v', 'ev_delivery_truck', 3, 4);
    fire.dispatchExplosion({
      x: 0,
      y: 0,
      explosionClass: 'EXPLODE_NORMAL',
      maxDamage: 100,
      ownerId: 'p1',
      overrideRadius: 9.5,
    });
    const falloff = 0.5;
    expect(v.hp).toBeCloseTo(400 - 100 * falloff, 9);
    expect(v.lastDamageBy).toBe('p1');
    expect(v.vx).toBeCloseTo((0.6 * 12 * falloff) / 2.4, 9);
    expect(v.vy).toBeCloseTo((0.8 * 12 * falloff) / 2.4, 9);
    expect(v.vz).toBeCloseTo((3.2 + 4 * falloff) / 2.4, 9);
    expect(v.chainExplosionTimer).toBe(0);
  });

  it('半径ちょうどまで影響し、外側と爆発済みは影響しない', () => {
    const { world, fire } = createCombatFixture();
    const edge = world.addVehicle('edge', 'taxi', 0, 5);
    const out = world.addVehicle('out', 'taxi', 0, 5.1);
    const wreck = world.addVehicle('wreck', 'taxi', 0, 1);
    wreck.exploded = true;
    fire.dispatchExplosion({
      x: 0,
      y: 0,
      explosionClass: 'EXPLODE_NORMAL',
      maxDamage: 55,
      ownerId: null,
      overrideRadius: 5,
    });
    expect(edge.hp).toBeCloseTo(260 - 55 * (1 - 5 / 5.5), 9);
    expect(edge.lastDamageBy).toBeNull();
    expect(out.hp).toBe(260);
    expect(wreck.hp).toBe(260);
  });

  it('爆心ちょうど 1mm の車両は +X 方向へ飛ぶ', () => {
    const { world, fire } = createCombatFixture();
    const v = world.addVehicle('v', 'taxi', 0, 0.001);
    fire.dispatchExplosion({
      x: 0,
      y: 0,
      explosionClass: 'EXPLODE_NORMAL',
      maxDamage: 0,
      ownerId: null,
      overrideRadius: 9.5,
    });
    expect(v.vx).toBeCloseTo(12 * (1 - 0.001 / 10), 9);
    expect(v.vy).toBe(0);
  });

  it('既存の上向き速度が大きければ維持する', () => {
    const { world, fire } = createCombatFixture();
    const v = world.addVehicle('v', 'taxi', 1, 0);
    v.vz = 30;
    fire.dispatchExplosion({ x: 0, y: 0, explosionClass: 'EXPLODE_NORMAL', maxDamage: 0, ownerId: null });
    expect(v.vz).toBe(30);
  });

  it('HP がちょうど 0 で連鎖爆発タイマー（0.12 + (seq%23)×0.01）を設定する', () => {
    const { world, fire } = createCombatFixture();
    const v = world.addVehicle('v', 'taxi', 0, 0);
    fire.dispatchExplosion({ x: 0, y: 0, explosionClass: 'EXPLODE_NORMAL', maxDamage: 260, ownerId: null });
    expect(v.hp).toBe(0);
    expect(v.chainExplosionTimer).toBeCloseTo(0.14, 9);
  });

  it('既に連鎖タイマーが動いていれば上書きしない', () => {
    const { world, fire } = createCombatFixture();
    const v = world.addVehicle('v', 'taxi', 0, 0);
    v.chainExplosionTimer = 0.3;
    fire.dispatchExplosion({ x: 0, y: 0, explosionClass: 'EXPLODE_NORMAL', maxDamage: 999, ownerId: null });
    expect(v.chainExplosionTimer).toBe(0.3);
  });

  it('法執行車両を爆破すると攻撃者の手配度が上がる', () => {
    const { world, fire } = createCombatFixture();
    world.rules.config.copsEnabled = true;
    const attacker = world.addPlayer('p1', 100, 100);
    const v = world.addVehicle('v', 'police', 2, 0);
    v.driverId = 'cop';
    v.isPoliceNpc = true;
    fire.dispatchExplosion({ x: 0, y: 0, explosionClass: 'EXPLODE_NORMAL', maxDamage: 10, ownerId: 'p1' });
    expect(attacker.wantedLevel).toBe(1);
  });
});
