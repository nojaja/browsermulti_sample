import { describe, expect, it, vi } from 'vitest';
import { NpcPedestrianActor, PlayerActor } from '../src/game-app/game/CharacterActor';
import { VEHICLES, WEAPONS } from '../src/game-app/game/constants';
import { StandardVehicle, type VehicleActor } from '../src/game-app/game/VehicleActor';
import { VehiclePool } from '../src/game-app/game/VehiclePool';
import type { WorldState } from '../src/game-app/game/WorldState';
import type { ProjectileEntity } from '../src/game-app/game/WorldTypes';
import type { SnapshotEntity } from '../src/game-app/net/BinaryProtocol';
import {
  applyInterpolatedSnapshot,
  applyRadarPositions,
  buildHostSnapshotEntities,
  SnapshotInterpolator,
} from '../src/game-app/net/PeerSync';

/** taxi のスナップショット種別（10 + 車種データでの並び順。先頭車種だけは 1） */
const TAXI_KIND = 10 + Object.keys(VEHICLES).indexOf('taxi');

/**
 * 受信状態の同期に使う実エンティティを持つ軽量ワールド。
 * @returns スナップショット同期に必要なワールド状態
 */
function makeSnapshotWorld() {
  const player = new PlayerActor({ id: 'guest', name: 'Guest', isBot: false, colorIndex: 0, x: 7, y: 9 });
  const players = new Map([[player.id, player]]);
  const pedestrians: NpcPedestrianActor[] = [];
  const vehicles = new Map<string, VehicleActor>();
  const projectiles: ProjectileEntity[] = [];
  const vehiclePool = new VehiclePool({ maxTotalVehicles: 2 });
  const despawnVehicle = vi.fn((id: string) => vehicles.delete(id));
  const ground = vi.fn().mockReturnValue(4.5);
  const world = {
    players,
    vehicles,
    projectiles,
    npcManager: { pedestrians },
    vehiclePool,
    despawnVehicle,
    getGroundElevationAt: ground,
  } as unknown as WorldState;
  return { world, player, pedestrians, vehicles, projectiles, despawnVehicle, ground };
}

/**
 * 描画・物理フラグを含むスナップショットサンプル。
 * @param values 指定する識別子・位置・フラグ
 * @returns 補完したスナップショットエンティティ
 */
function entity(values: Pick<SnapshotEntity, 'numericId' | 'kind'> & Partial<SnapshotEntity>): SnapshotEntity {
  return { x: 7, y: 9, z: 2, angle: 0.35, vx: 2, vy: -3, flags: 1, ...values };
}

describe('ホスト・ゲストのスナップショット同期', () => {
  it.each([
    ['alpha', 1000, 20000, 30000],
    ['actor0', 1000, 20000, 30000],
    ['actor9', 1009, 20009, 30009],
    ['007', 1007, 20007, 30007],
    ['npc_59001', 60001, 39001, 31001],
    ['id:12', 1012, 20012, 30012],
    ['npc１２', 1000, 20000, 30000],
  ] as const)('文字列ID %s からエンティティ種別ごとの数値IDを生成する', (id, vehicleId, projectileId, pedId) => {
    const { world, vehicles, projectiles, pedestrians } = makeSnapshotWorld();
    vehicles.set(id, new StandardVehicle('taxi', id, undefined, 4, 6, 0));
    projectiles.push({
      id,
      ownerId: 'guest',
      weaponId: 'pistol',
      x: 8,
      y: 11,
      vx: 1,
      vy: 3,
      ttl: 1,
      damage: 1,
      explosionRadius: 0,
    });
    pedestrians.push(
      new NpcPedestrianActor({ id, role: 'cop', x: 3, y: 8, angle: 1.1, vx: -2, vy: 3, weaponId: 'pistol' }),
    );
    const snapshot = buildHostSnapshotEntities(world);
    expect(snapshot.map(({ numericId, kind }) => [kind, numericId])).toEqual([
      [0, 1],
      [TAXI_KIND, vehicleId],
      [2, projectileId],
      [3, pedId],
    ]);
    expect(snapshot[2]).toMatchObject({ x: 8, y: 11, z: 0.9, vx: 1, vy: 3, flags: 1 });
    expect(snapshot[3]).toMatchObject({ x: 3, y: 8, z: 0, vx: -2, vy: 3, angle: 1.1, flags: 89 });
  });

  it('乗車状態を最寄りの未爆発車両と結び、距離の境界で元の参照を維持する', () => {
    const { world, vehicles, player } = makeSnapshotWorld();
    const playerSnapshot = entity({ kind: 0, numericId: 1, flags: 23 });
    const wreck = entity({ kind: 1, numericId: 1002, x: 7, y: 9, flags: 0 });
    const near = entity({ kind: 1, numericId: 1003, x: 9, y: 11 });
    const far = entity({ kind: 1, numericId: 1004, x: 12, y: 11 });
    applyInterpolatedSnapshot(world, [playerSnapshot, wreck, near, far]);
    expect(player).toMatchObject({
      x: 7,
      y: 9,
      z: 2,
      vx: 2,
      vy: -3,
      angle: 0.35,
      alive: true,
      loading: true,
      stunTimer: 0.1,
      vehicleId: 'veh_3',
    });
    expect(vehicles.get('veh_2')?.exploded).toBe(true);
    expect(vehicles.get('veh_3')).toMatchObject({ numericId: 1003, category: 'compact', x: 9, y: 11 });

    player.stunTimer = 0.8;
    applyInterpolatedSnapshot(world, [playerSnapshot, { ...near, x: 13, y: 9 }, { ...far, x: 7, y: 15 }]);
    expect(player.vehicleId).toBe('veh_3');
    expect(player.stunTimer).toBeCloseTo(0.8);
    applyInterpolatedSnapshot(world, [{ ...playerSnapshot, flags: 8 }, far]);
    expect(player).toMatchObject({ vehicleId: null, alive: false, loading: false, respawnTimer: 0.1, stunTimer: 0 });
  });

  it('数値IDが同じ車両は同系統なら再利用し、クラスが変われば置き換える', () => {
    const { world, vehicles, despawnVehicle } = makeSnapshotWorld();
    const host = makeSnapshotWorld();
    const received = entity({ kind: 1, numericId: 1039 });
    applyInterpolatedSnapshot(world, [received]);
    const original = vehicles.get('veh_39');
    host.vehicles.set('same', new StandardVehicle('sports', 'same', 1039, 7, 9, 0));
    applyInterpolatedSnapshot(world, buildHostSnapshotEntities(host.world));
    expect(vehicles.get('veh_39')).toBe(original);
    expect(original?.category).toBe('sports');
    host.vehicles.set('same', new StandardVehicle('police', 'same', 1039, 10, 11, 0));
    applyInterpolatedSnapshot(world, buildHostSnapshotEntities(host.world));
    expect(despawnVehicle).toHaveBeenCalledExactlyOnceWith('veh_39');
    expect(vehicles.get('veh_39')).not.toBe(original);
    expect(vehicles.get('veh_39')).toMatchObject({ category: 'police', numericId: 1039, x: 10, y: 11 });
  });

  it('歩行者のダウン・死亡を初回から反映し、同じIDの復帰と退場を同期する', () => {
    const { world, pedestrians, ground } = makeSnapshotWorld();
    const standing = entity({ kind: 3, numericId: 30003, flags: 1 });
    const downed = entity({ kind: 3, numericId: 30001, flags: 91 });
    const dead = entity({ kind: 3, numericId: 30002, flags: 2, x: 11, y: 12 });
    applyInterpolatedSnapshot(world, [standing, downed, dead]);
    expect(pedestrians[1]).toMatchObject({
      id: 'ped_30001',
      numericId: 30001,
      role: 'cop',
      alive: true,
      downed: true,
      state: 'knockdown',
      timer: 0,
      weaponId: 'pistol',
      hp: 60,
      maxHp: 60,
      z: 4.5,
      vx: 2,
      vy: -3,
      angle: 0.35,
    });
    expect(pedestrians[2]).toMatchObject({
      alive: false,
      downed: true,
      hp: 0,
      timer: 1,
      state: 'dead',
      weaponId: 'fist',
    });
    expect(ground).toHaveBeenLastCalledWith(11, 12);
    const survivor = pedestrians[1];
    applyInterpolatedSnapshot(world, [{ ...downed, flags: 61, x: 18, y: 7, vx: -5, vy: 6, angle: 1.1 }]);
    expect(pedestrians).toEqual([survivor]);
    expect(survivor).toMatchObject({
      x: 18,
      y: 7,
      vx: -5,
      vy: 6,
      angle: 1.1,
      role: 'civilian',
      alive: true,
      downed: false,
      state: 'walk',
      timer: 0,
      weaponId: 'fist',
    });
    expect(ground).toHaveBeenCalledTimes(3);
  });

  it('死亡演出の残り時間がある歩行者だけをホストから送る', () => {
    const { world, pedestrians } = makeSnapshotWorld();
    pedestrians.push(
      new NpcPedestrianActor({ id: 'dead1', role: 'civilian', x: 2, y: 3, alive: false, state: 'dead', timer: 0.5 }),
      new NpcPedestrianActor({ id: 'dead2', role: 'civilian', x: 2, y: 3, alive: false, state: 'dead', timer: 0 }),
      new NpcPedestrianActor({
        id: 'inactive3',
        role: 'civilian',
        x: 2,
        y: 3,
        alive: false,
        state: 'walk',
        timer: 0.5,
      }),
    );
    const sent = buildHostSnapshotEntities(world).filter((row) => row.kind === 3);
    expect(sent).toEqual([expect.objectContaining({ numericId: 30001, flags: 2 })]);
  });

  it('プレイヤー・車両の状態フラグをビットごとに組み立てる', () => {
    const { world, player, vehicles } = makeSnapshotWorld();
    const car = new StandardVehicle('taxi', 'veh_1', 1001, 0, 0, 0);
    vehicles.set(car.id, car);
    /**
     * 送信スナップショットのフラグ一覧
     * @returns 種別順のフラグ
     */
    const flagsOf = () => buildHostSnapshotEntities(world).map((row) => row.flags);

    expect(flagsOf()).toEqual([1, 1]);
    Object.assign(player, { vehicleId: car.id, respawnTimer: 3 });
    Object.assign(car, { sirenActive: true, skidding: true });
    expect(flagsOf()).toEqual([1 | 2, 1 | 2 | 4]);
    Object.assign(player, { vehicleId: null, alive: false, respawnTimer: 0 });
    Object.assign(car, { exploded: true, sirenActive: false, skidding: false });
    expect(flagsOf()).toEqual([0, 0]);
    player.respawnTimer = 2;
    expect(flagsOf()[0]).toBe(8);
  });

  it('車両の爆発・サイレン・スリップを受信フラグから復元する', () => {
    const { world, vehicles } = makeSnapshotWorld();
    applyInterpolatedSnapshot(world, [entity({ kind: 1, numericId: 1005, flags: 0 })]);
    expect(vehicles.get('veh_5')).toMatchObject({ exploded: true, sirenActive: false, skidding: false });
    applyInterpolatedSnapshot(world, [entity({ kind: 1, numericId: 1005, flags: 1 | 2 | 4 })]);
    expect(vehicles.get('veh_5')).toMatchObject({ exploded: false, sirenActive: true, skidding: true });
  });

  it('車両種別コードの範囲（10..10+カテゴリ数-1）だけを車両として受け入れる', () => {
    const { world, vehicles } = makeSnapshotWorld();
    const categoryCount = Object.keys(VEHICLES).length;
    applyInterpolatedSnapshot(world, [
      entity({ kind: 10, numericId: 1010 }),
      entity({ kind: 10 + categoryCount, numericId: 1011 }),
      entity({ kind: 99, numericId: 1012 }),
    ]);
    expect([...vehicles.keys()]).toEqual(['veh_10']);
    expect(vehicles.get('veh_10')?.category).toBe(Object.keys(VEHICLES)[0]);
  });

  it('同じ数値IDの車両が同一スナップショットに重複しても1台だけ確保する', () => {
    const { world, vehicles } = makeSnapshotWorld();
    const acquire = vi.spyOn(world.vehiclePool, 'acquire');
    applyInterpolatedSnapshot(world, [entity({ kind: 1, numericId: 1020 }), entity({ kind: 1, numericId: 1020 })]);
    expect(acquire).toHaveBeenCalledTimes(1);
    const policeKind = 10 + Object.keys(VEHICLES).indexOf('police');
    applyInterpolatedSnapshot(world, [
      entity({ kind: policeKind, numericId: 1020 }),
      entity({ kind: policeKind, numericId: 1020 }),
    ]);
    expect(acquire).toHaveBeenCalledTimes(2);
    expect(vehicles.get('veh_20')?.category).toBe('police');
  });

  it('最寄り車両は同距離なら先に見つけた車両、ちょうど6mや遠方は元の参照を使う', () => {
    const { world, player } = makeSnapshotWorld();
    const ride = entity({ kind: 0, numericId: 1, flags: 1 | 2, x: 0, y: 0 });
    applyInterpolatedSnapshot(world, [
      ride,
      entity({ kind: 1, numericId: 1001, x: 3, y: 0 }),
      entity({ kind: 1, numericId: 1002, x: -3, y: 0 }),
    ]);
    expect(player.vehicleId).toBe('veh_1');
    applyInterpolatedSnapshot(world, [ride, entity({ kind: 1, numericId: 1002, x: 6, y: 0 })]);
    expect(player.vehicleId).toBe('veh_1');
    player.vehicleId = null;
    applyInterpolatedSnapshot(world, [ride, entity({ kind: 1, numericId: 1002, x: 40, y: 0 })]);
    expect(player.vehicleId).toBeNull();
  });

  it('復活待ちタイマーは死亡中かつ復活待ちフラグがあるときだけ立てる', () => {
    const { world, player } = makeSnapshotWorld();
    applyInterpolatedSnapshot(world, [entity({ kind: 0, numericId: 1, flags: 0 })]);
    expect(player.respawnTimer).toBe(0);
    applyInterpolatedSnapshot(world, [entity({ kind: 0, numericId: 1, flags: 1 | 8 })]);
    expect(player.respawnTimer).toBe(0);
  });

  it('プレイヤー以外の種別や存在しない番号のプレイヤーは無視する', () => {
    const { world, player } = makeSnapshotWorld();
    expect(() =>
      applyInterpolatedSnapshot(world, [
        entity({ kind: 2, numericId: 1, x: 99, y: 98 }),
        entity({ kind: 0, numericId: 5, x: 50, y: 51 }),
      ]),
    ).not.toThrow();
    expect([player.x, player.y]).toEqual([7, 9]);
  });

  it('受信弾丸の ID・所有者・武器性能を復元し、範囲外の武器番号は pistol に丸める', () => {
    const { world, projectiles } = makeSnapshotWorld();
    applyInterpolatedSnapshot(world, [
      entity({ kind: 2, numericId: 20007, flags: 1 }),
      entity({ kind: 2, numericId: 20008, flags: 12 }),
    ]);
    expect(projectiles[0]).toEqual({
      id: 'prj_7',
      ownerId: 'p1',
      weaponId: 'pistol',
      x: 7,
      y: 9,
      z: 2,
      vx: 2,
      vy: -3,
      ttl: 1,
      damage: WEAPONS.pistol.damage,
      explosionRadius: WEAPONS.pistol.explosionRadius ?? 0,
    });
    expect('isThrowable' in projectiles[0]).toBe(false);
    expect(projectiles[1]).toMatchObject({ id: 'prj_8', weaponId: 'pistol' });
  });

  it('ID末尾の数字の前の記号は数値に含め、数字の手前で止める', () => {
    const { world, projectiles } = makeSnapshotWorld();
    projectiles.push({
      id: 'prj-5',
      ownerId: 'guest',
      weaponId: 'pistol',
      x: 1,
      y: 2,
      vx: 1,
      vy: 0,
      ttl: 1,
      damage: 1,
      explosionRadius: 0,
    });
    expect(buildHostSnapshotEntities(world).find((row) => row.kind === 2)?.numericId).toBe(20005);
  });

  it('同じ数値IDの歩行者が重複しても1人だけ生成し、更新時は死亡演出タイマーを反映する', () => {
    const { world, pedestrians } = makeSnapshotWorld();
    const ped = entity({ kind: 3, numericId: 30004, flags: 1 });
    applyInterpolatedSnapshot(world, [ped, ped]);
    expect(pedestrians).toHaveLength(1);
    applyInterpolatedSnapshot(world, [{ ...ped, flags: 0 }]);
    expect(pedestrians[0]).toMatchObject({ alive: false, state: 'dead', timer: 1 });
    applyInterpolatedSnapshot(world, [ped]);
    expect(pedestrians[0]).toMatchObject({ alive: true, timer: 0 });
  });

  it('レーダーは座標が対応するプレイヤーだけを配列順に更新する', () => {
    const { world, player } = makeSnapshotWorld();
    const second = new PlayerActor({ id: 'second', name: 'Second', isBot: false, colorIndex: 1, x: 3, y: 4 });
    world.players.set(second.id, second);
    applyRadarPositions(world, [{ x: 12, y: 13 }]);
    expect([player.x, player.y, second.x, second.y]).toEqual([12, 13, 3, 4]);
    applyRadarPositions(world, [
      { x: 1, y: 2 },
      { x: 5, y: 6 },
      { x: 20, y: 40 },
    ]);
    expect([player.x, player.y, second.x, second.y]).toEqual([1, 2, 5, 6]);
  });
});

describe('描画スナップショットの履歴補間', () => {
  it('中間の2フレーム間で位置・標高・速度を補間し、新規と消滅を区別する', () => {
    const interpolator = new SnapshotInterpolator();
    expect(interpolator.sample(0)).toEqual([]);
    const first = entity({ numericId: 1, kind: 0, x: -8, y: 18 });
    const prior = { ...first, x: 10, y: 21, z: 2, vx: -4, vy: 6 };
    const next = { ...prior, x: 30, y: 13, z: 6, angle: 0.75, vx: 8, vy: -2, flags: 17 };
    const arriving = entity({ numericId: 3, kind: 3, x: 70 });
    interpolator.pushSnapshot(100, [first]);
    interpolator.pushSnapshot(200, [prior, entity({ numericId: 2, kind: 3 })]);
    interpolator.pushSnapshot(300, [next, arriving]);
    expect(interpolator.sample(180)).toEqual([first]);
    expect(interpolator.sample(305)).toEqual([
      { ...next, x: 15, y: 19, z: 3, angle: expect.closeTo(0.45, 8), vx: -1, vy: 4 },
      arriving,
    ]);
    expect(interpolator.sample(380)).toEqual([next, arriving]);
    expect(interpolator.sample(999)).toEqual([next, arriving]);
  });

  it('遅延0の履歴に最大20件を保持し、古い時刻を先頭に丸める', () => {
    const interpolator = new SnapshotInterpolator(0);
    for (let i = 0; i < 22; i++) interpolator.pushSnapshot(i * 10, [entity({ numericId: 1, kind: 0, x: i })]);
    expect(interpolator.sample(-100)[0].x).toBe(2);
    expect(interpolator.sample(25)[0].x).toBeCloseTo(2.5);
    expect(interpolator.sample(215)[0].x).toBe(21);
  });

  it('最新時刻以降は最新スナップショットの受信オブジェクトをそのまま返す', () => {
    const interpolator = new SnapshotInterpolator(0);
    const older = entity({ numericId: 1, kind: 0, x: 0.1, angle: 0.3 });
    const latest = entity({ numericId: 1, kind: 0, x: 0.3, angle: 2.9 });
    interpolator.pushSnapshot(100, [older]);
    interpolator.pushSnapshot(200, [latest]);
    expect(interpolator.sample(200)[0]).toBe(latest);
    expect(interpolator.sample(250)[0]).toBe(latest);
  });

  it('描画時刻が中間フレームと一致するときはそのフレームまでの区間を使う', () => {
    const interpolator = new SnapshotInterpolator(0);
    const onlyMiddle = entity({ numericId: 2, kind: 3 });
    const onlyLast = entity({ numericId: 3, kind: 3 });
    interpolator.pushSnapshot(100, [entity({ numericId: 1, kind: 0 })]);
    interpolator.pushSnapshot(200, [onlyMiddle]);
    interpolator.pushSnapshot(300, [onlyLast]);
    expect(interpolator.sample(200)).toEqual([onlyMiddle]);
  });

  it('clear で履歴を空にすると何も返さない', () => {
    const interpolator = new SnapshotInterpolator(0);
    interpolator.pushSnapshot(100, [entity({ numericId: 1, kind: 0 })]);
    interpolator.clear();
    expect(interpolator.sample(100)).toEqual([]);
  });
});
