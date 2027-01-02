import { describe, expect, it } from 'vitest';
import type { WorldState } from '../../../src/game-app/game/WorldState';
import {
  applyMatchEndPayload,
  applyWorldSyncPayload,
  buildMatchEndPayload,
  buildWorldSyncPayload,
  type WorldSyncPayload,
} from '../../../src/game-app/net/PeerSync';
import { createMinimalTestWorld } from '../../helpers/world/testMapProject';

/**
 * プレイヤー1名・車両なしの最小ワールドを作る。
 * @returns 同期テスト用ワールドと先頭プレイヤー
 */
function makeWorld() {
  const world = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
  world.vehicles.clear();
  const player = world.addPlayer('p1', 'Host', false, 0);
  return { world, player };
}

/**
 * 指定ワールド自身の同期ペイロードを土台に一部を差し替える。
 * @param world 土台にするワールド
 * @param patch 差し替える項目
 * @returns 差し替え済みペイロード
 */
function payloadFor(world: WorldState, patch: Partial<WorldSyncPayload>): WorldSyncPayload {
  return { ...buildWorldSyncPayload(world), ...patch };
}

describe('ワールド詳細同期ペイロードの構築', () => {
  it('弾数無限は null、有限はそのまま送り、復活待ちのピックアップと武装車両だけを載せる', () => {
    const { world, player } = makeWorld();
    player.weapons = [
      { id: 'fist', ammo: Infinity },
      { id: 'pistol', ammo: 12 },
    ];
    world.pickups.length = 0;
    world.pickups.push(
      { id: 'pk_wait', x: 0, y: 0, kind: 'weapon', weaponId: 'smg', respawnTimer: 2 },
      { id: 'pk_ready', x: 0, y: 0, kind: 'weapon', weaponId: 'smg', respawnTimer: 0 },
    );
    const armed = world.spawnVehicle('taxi', 40, 40, 0);
    world.spawnVehicle('compact', 60, 40, 0);
    armed.vehicleWeapon = 'machine_gun';
    armed.vehicleWeaponAmmo = 40;

    const payload = buildWorldSyncPayload(world);
    expect(payload.players[0].weapons).toEqual([
      { id: 'fist', ammo: null },
      { id: 'pistol', ammo: 12 },
    ]);
    expect(payload.respawningPickupIds).toEqual(['pk_wait']);
    expect(payload.vehicleWeapons).toEqual([{ id: armed.id, vehicleWeapon: 'machine_gun', vehicleWeaponAmmo: 40 }]);
    expect('activeMissions' in payload).toBe(false);
  });

  it('耐久度・凹み・炎上のいずれかがある未爆発車両だけを損傷一覧に載せる', () => {
    const { world } = makeWorld();
    const pristine = world.spawnVehicle('taxi', 10, 10, 0);
    const worn = world.spawnVehicle('taxi', 20, 10, 0);
    const dented = world.spawnVehicle('taxi', 30, 10, 0);
    const burning = world.spawnVehicle('taxi', 40, 10, 0);
    const wreck = world.spawnVehicle('taxi', 50, 10, 0);
    worn.hp = worn.maxHp - 1;
    dented.damageMask = 4;
    burning.onFire = true;
    wreck.exploded = true;
    wreck.hp = 0;
    expect(buildWorldSyncPayload(world).vehicleDamage?.map((d) => d.id)).toEqual([worn.id, dented.id, burning.id]);
    expect(pristine.hp).toBe(pristine.maxHp);
  });
});

describe('ワールド詳細同期ペイロードの適用', () => {
  it('素手は常に無限弾、武器なしは素手を補い、装備番号を所持数の範囲に収める', () => {
    const { world, player } = makeWorld();
    const base = buildWorldSyncPayload(world).players[0];
    applyWorldSyncPayload(
      world,
      payloadFor(world, {
        players: [
          {
            ...base,
            weapons: [
              { id: 'fist', ammo: 3 },
              { id: 'pistol', ammo: 9 },
            ],
            activeWeaponIndex: 7,
          },
        ],
      }),
    );
    expect(player.weapons).toEqual([
      { id: 'fist', ammo: Infinity },
      { id: 'pistol', ammo: 9 },
    ]);
    expect(player.activeWeaponIndex).toBe(1);

    applyWorldSyncPayload(world, payloadFor(world, { players: [{ ...base, weapons: [], activeWeaponIndex: 2 }] }));
    expect(player.weapons).toEqual([{ id: 'fist', ammo: Infinity }]);
    expect(player.activeWeaponIndex).toBe(0);
  });

  it('車両武装は載っている車両へ反映し、載っていない車両は非武装に戻す', () => {
    const { world } = makeWorld();
    const car = world.spawnVehicle('taxi', 40, 40, 0);
    applyWorldSyncPayload(
      world,
      payloadFor(world, { vehicleWeapons: [{ id: car.id, vehicleWeapon: 'mine', vehicleWeaponAmmo: 3 }] }),
    );
    expect([car.vehicleWeapon, car.vehicleWeaponAmmo]).toEqual(['mine', 3]);
    applyWorldSyncPayload(world, payloadFor(world, { vehicleWeapons: [] }));
    expect([car.vehicleWeapon, car.vehicleWeaponAmmo]).toEqual([null, 0]);
  });

  it('損傷演出は煙を耐久度1/4未満、炎上を発火か耐久度0で判定し、爆発済み車両は触らない', () => {
    const { world } = makeWorld();
    const car = world.spawnVehicle('taxi', 40, 40, 0);
    const wreck = world.spawnVehicle('taxi', 60, 40, 0);
    wreck.exploded = true;
    wreck.hp = 0;
    /**
     * 指定耐久度の損傷同期データ
     * @param hp 耐久度
     * @returns 損傷同期データ
     */
    const damage = (hp: number) => ({ id: car.id, hp, maxHp: 100, onFire: false, damageMask: 0, burnGraceTimer: 0 });

    applyWorldSyncPayload(world, payloadFor(world, { vehicleDamage: [damage(25)] }));
    expect(car).toMatchObject({ hp: 25, isSmoking: false, isBurning: false });
    expect(wreck.hp).toBe(0);
    applyWorldSyncPayload(world, payloadFor(world, { vehicleDamage: [damage(0)] }));
    expect(car).toMatchObject({ isSmoking: true, isBurning: true });
  });

  it('死体の高度は送られたときだけ複製する', () => {
    const { world } = makeWorld();
    const corpse = { id: 'c1', playerId: 'p1', x: 1, y: 2, angle: 0, colorIndex: 0, isCharred: false, timer: 3 };
    applyWorldSyncPayload(world, payloadFor(world, { playerCorpses: [corpse, { ...corpse, id: 'c2', z: 4 }] }));
    expect('z' in world.playerCorpses[0]).toBe(false);
    expect(world.playerCorpses[1].z).toBe(4);
  });

  it('戦績を反映し、戦績にいないプレイヤーを取り除く', () => {
    const { world } = makeWorld();
    world.addPlayer('guest_1', 'Guest', false, 1);
    const [host] = buildWorldSyncPayload(world).combatants;
    applyWorldSyncPayload(world, payloadFor(world, { combatants: [{ ...host, score: 777, kills: 4 }] }));
    expect([...world.players.keys()]).toEqual(['p1']);
    expect(world.rules.combatants.find((c) => c.id === 'p1')).toMatchObject({ score: 777, kills: 4 });
  });
});

describe('試合終了ペイロードの適用', () => {
  it('撃破マトリクスをゲストへ複製する', () => {
    const { world } = makeWorld();
    const payload = { ...buildMatchEndPayload(world), killsMatrix: { p1: { bot_1: 2 } } };
    applyMatchEndPayload(world, payload);
    expect(world.rules.killsMatrix.p1).toEqual({ bot_1: 2 });
  });
});
