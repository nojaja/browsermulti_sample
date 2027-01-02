import { describe, expect, it } from 'vitest';
import { VEHICLES, WANTED_LEVELS } from '../../../../../src/game-app/game/constants';
import { VEHICLE_WRECK_DURATION_SEC } from '../../../../../src/game-app/game/systems/vehicle/VehicleObbGeometry';
import type { PlayerEntity, VehicleActor } from '../../../../../src/game-app/game/WorldTypes';
import { createDriveFixture, makeDrivePlayer, makeDriveVehicle } from '../../../../helpers/game/vehicleDriveFixture';

/** パトカー盗難で加算される犯罪スコア（手配度1の閾値） */
const THEFT_SCORE = WANTED_LEVELS[0].crimeScoreThreshold;
/** 盗難対象パトカーの位置 */
const CAR_X = 100;
const CAR_Y = 50;

/**
 * 車両とプレイヤーを登録したフィクスチャを作る。
 * @param vehicles 登録する車両
 * @param players 登録するプレイヤー（先頭が操作プレイヤー）
 * @returns フィクスチャと操作プレイヤー
 */
function setup(vehicles: VehicleActor[], players: PlayerEntity[] = [makeDrivePlayer({ x: CAR_X, y: CAR_Y })]) {
  const f = createDriveFixture();
  for (const v of vehicles) f.world.vehicles.set(v.id, v);
  for (const p of players) f.world.players.set(p.id, p);
  return { ...f, p: players[0] };
}

/**
 * 無人のパトカーに乗り込んだときの犯罪スコア加算記録を返す。
 * @param arrange 乗り込み前にワールドを整える処理
 * @param over 操作プレイヤーの上書き
 * @returns addCrimeScore の記録
 */
function crimesAfterStealingPolice(arrange: (f: ReturnType<typeof setup>) => void, over: Partial<PlayerEntity> = {}) {
  const car = makeDriveVehicle({ id: 'pc', category: 'police', x: CAR_X, y: CAR_Y });
  const f = setup([car], [makeDrivePlayer({ x: CAR_X, y: CAR_Y, ...over })]);
  arrange(f);
  f.ctrl.tryEnterNearestVehicle(f.p);
  return f.log.crimes;
}

describe('VehicleDriveController.stepDriftTimer', () => {
  it('残時間を減算して保持し、0 になったら記録を消す', () => {
    const { ctrl, internals } = createDriveFixture();
    internals.driftTimers.set('car', 0.3);
    expect(ctrl.stepDriftTimer('car', 0.1)).toBeCloseTo(0.2, 10);
    expect(ctrl.stepDriftTimer('car', 0)).toBeCloseTo(0.2, 10);
    expect(ctrl.stepDriftTimer('car', 0.5)).toBe(0);
    expect(internals.driftTimers.has('car')).toBe(false);
    expect(ctrl.stepDriftTimer('unknown', 0.1)).toBe(0);
    expect(internals.driftTimers.has('unknown')).toBe(false);
  });
});

describe('VehicleDriveController: パトカー盗難の目撃判定', () => {
  it.each(['cop', 'swat_trooper', 'agent', 'soldier'])(
    '警官系歩行者 %s が半径内にいれば犯罪スコアを加算する',
    (role) => {
      const crimes = crimesAfterStealingPolice((f) => {
        f.world.npcManager.pedestrians.push({ alive: true, role, x: CAR_X + 20, y: CAR_Y - 19 });
      });
      expect(crimes).toEqual([{ playerId: 'p1', amount: THEFT_SCORE }]);
    },
  );

  it('半径ちょうど 28m は目撃扱い、それより遠ければ目撃なし', () => {
    /**
     * パトカーから Y 方向に離れた警官がいるときの犯罪スコア記録を返す。
     * @param dy 警官のY方向オフセット
     * @returns addCrimeScore の記録
     */
    function at(dy: number) {
      return crimesAfterStealingPolice((f) => {
        f.world.npcManager.pedestrians.push({ alive: true, role: 'cop', x: CAR_X, y: CAR_Y + dy });
      });
    }
    expect(at(28)).toHaveLength(1);
    expect(at(28.01)).toHaveLength(0);
    expect(at(-28.01)).toHaveLength(0);
  });

  it('死亡した警官・一般歩行者は目撃者にならない', () => {
    const dead = crimesAfterStealingPolice((f) => {
      f.world.npcManager.pedestrians.push({ alive: false, role: 'cop', x: CAR_X + 1, y: CAR_Y });
    });
    const civilian = crimesAfterStealingPolice((f) => {
      f.world.npcManager.pedestrians.push({ alive: true, role: 'civilian', x: CAR_X + 1, y: CAR_Y });
    });
    expect(dead).toEqual([]);
    expect(civilian).toEqual([]);
  });

  /**
   * NPC が運転する目撃車両を置いて盗難したときの犯罪スコア記録を返す。
   * @param over 目撃車両の上書き
   * @param dx パトカーからのX方向オフセット
   * @param dy パトカーからのY方向オフセット
   * @returns addCrimeScore の記録
   */
  function withWitnessCar(over: Partial<VehicleActor>, dx = -15, dy = 20) {
    return crimesAfterStealingPolice((f) => {
      const w = makeDriveVehicle({
        id: 'w',
        category: 'police',
        x: CAR_X + dx,
        y: CAR_Y + dy,
        driverId: 'npc-w',
        isPoliceNpc: true,
        ...over,
      });
      // 目撃車両は乗車対象から外れるよう遠方に置く（判定半径 28m 以内）
      f.world.vehicles.set(w.id, w);
    });
  }

  it('NPC 警官が運転するパトカーが半径内にいれば目撃扱い', () => {
    expect(withWitnessCar({})).toHaveLength(1);
    expect(
      withWitnessCar({ isPoliceNpc: false, aiDriver: { role: 'police' } as VehicleActor['aiDriver'] }),
    ).toHaveLength(1);
    expect(withWitnessCar({}, 0, 28)).toHaveLength(1);
  });

  it('目撃車両の条件を満たさない車両は目撃者にならない', () => {
    expect(withWitnessCar({ exploded: true })).toEqual([]);
    expect(withWitnessCar({ category: 'taxi' })).toEqual([]);
    expect(withWitnessCar({ driverId: null })).toEqual([]);
    expect(
      withWitnessCar({ isPoliceNpc: false, aiDriver: { role: 'thief' } as unknown as VehicleActor['aiDriver'] }),
    ).toEqual([]);
    expect(withWitnessCar({}, 0, 28.01)).toEqual([]);
  });

  it('プレイヤーが運転するパトカーは目撃者にならない', () => {
    const crimes = crimesAfterStealingPolice((f) => {
      const w = makeDriveVehicle({
        id: 'w',
        category: 'police',
        x: CAR_X - 15,
        y: CAR_Y + 20,
        driverId: 'p2',
        isPoliceNpc: true,
      });
      f.world.vehicles.set(w.id, w);
      f.world.players.set('p2', makeDrivePlayer({ id: 'p2', vehicleId: 'w' }));
    });
    expect(crimes).toEqual([]);
  });

  it('既に手配中なら盗難の犯罪スコアを加算しない', () => {
    /**
     * パトカーの隣に警官を置く。
     * @param f フィクスチャ
     */
    function arrange(f: ReturnType<typeof setup>): void {
      f.world.npcManager.pedestrians.push({ alive: true, role: 'cop', x: CAR_X + 1, y: CAR_Y });
    }
    expect(crimesAfterStealingPolice(arrange, { wantedLevel: 1 })).toEqual([]);
    expect(crimesAfterStealingPolice(arrange, { wantedLevel: 0 })).toHaveLength(1);
  });
});

describe('VehicleDriveController.tryEnterNearestVehicle: 乗車対象の選択', () => {
  /**
   * 指定車両群の中からプレイヤーが乗り込んだ車両IDを返す。
   * @param vehicles 候補車両
   * @param px プレイヤーX
   * @param py プレイヤーY
   * @returns 乗車した車両ID（乗れなければ null）
   */
  function enteredId(vehicles: VehicleActor[], px: number, py: number): string | null {
    const f = setup(vehicles, [makeDrivePlayer({ x: px, y: py })]);
    f.ctrl.tryEnterNearestVehicle(f.p);
    return f.p.vehicleId;
  }

  it('車体表面から 2.2m 未満の車両に乗る（前後は全長、左右は全幅で判定）', () => {
    const half = VEHICLES.taxi.lengthMeters * 0.5;
    const halfW = VEHICLES.taxi.widthMeters * 0.5;
    expect(enteredId([makeDriveVehicle()], half + 2.1, 0)).toBe('car');
    expect(enteredId([makeDriveVehicle()], -(half + 2.1), 0)).toBe('car');
    expect(enteredId([makeDriveVehicle()], 0, halfW + 2.1)).toBe('car');
    expect(enteredId([makeDriveVehicle()], 0, halfW + 2.3)).toBeNull();
    expect(enteredId([makeDriveVehicle()], half + 2.3, 0)).toBeNull();
    expect(enteredId([makeDriveVehicle()], 10, -10)).toBeNull();
  });

  it('車両の向きに合わせてローカル座標で表面距離を測る', () => {
    const along = VEHICLES.taxi.lengthMeters * 0.5 + 2.0;
    const angle = Math.PI / 4;
    /**
     * 斜め向きの車両を作る。
     * @param a 車両の向き
     * @returns 車両
     */
    function car(a = angle): VehicleActor {
      return makeDriveVehicle({ x: 5, y: 7, angle: a });
    }
    expect(enteredId([car()], 5 + Math.cos(angle) * along, 7 + Math.sin(angle) * along)).toBe('car');
    // 車体の横方向に同じ距離離れると全幅基準となり届かない
    expect(enteredId([car()], 5 - Math.sin(angle) * along, 7 + Math.cos(angle) * along)).toBeNull();
    expect(enteredId([car(Math.PI / 2)], 5, 7 + along)).toBe('car');
    expect(enteredId([car(Math.PI / 2)], 5 + along, 7)).toBeNull();
  });

  it('斜め向きの車両でも、四隅の横 2.2m 未満なら乗れて、それより離れると乗れない', () => {
    const angle = 0.6;
    const half = VEHICLES.taxi.lengthMeters * 0.5;
    const halfW = VEHICLES.taxi.widthMeters * 0.5;
    /**
     * 車両ローカル座標の位置から乗車を試みる。
     * @param fwd 車両前方向の位置
     * @param right 車両右方向の位置
     * @returns 乗車した車両ID（乗れなければ null）
     */
    function enterFromLocal(fwd: number, right: number): string | null {
      const x = 5 + Math.cos(angle) * fwd - Math.sin(angle) * right;
      const y = 7 + Math.sin(angle) * fwd + Math.cos(angle) * right;
      return enteredId([makeDriveVehicle({ x: 5, y: 7, angle })], x, y);
    }
    for (const fwd of [-half, half]) {
      for (const side of [-1, 1]) {
        expect(enterFromLocal(fwd, side * (halfW + 2.1))).toBe('car');
        expect(enterFromLocal(fwd, side * (halfW + 2.3))).toBeNull();
      }
    }
  });

  it('最も近い車両を選び、同距離なら先に見つかった車両を選ぶ', () => {
    const far = makeDriveVehicle({ id: 'far', x: 4.15 });
    const near = makeDriveVehicle({ id: 'near', x: -2.65 });
    expect(enteredId([far, near], 0, 0)).toBe('near');
    const a = makeDriveVehicle({ id: 'a', x: -3.15 });
    const b = makeDriveVehicle({ id: 'b', x: 3.15 });
    expect(enteredId([a, b], 0, 0)).toBe('a');
  });

  it('爆発済みの車両と列車には乗らない', () => {
    expect(enteredId([makeDriveVehicle({ exploded: true })], 0, 0)).toBeNull();
    expect(enteredId([makeDriveVehicle({ category: 'train' })], 0, 0)).toBeNull();
  });
});

describe('VehicleDriveController.tryEnterNearestVehicle: 乗車後の状態', () => {
  it('乗車状態・HUD通知を設定し、カージャックのポイント・ポップアップは付与しない', () => {
    const car = makeDriveVehicle({
      category: 'swat',
      x: 3,
      y: 4,
      z: 1.5,
      isPoliceNpc: true,
      policeTargetId: 'p9',
      doorTimer: 0,
    });
    const f = setup([car], [makeDrivePlayer({ x: 3.5, y: 4.2, pendingExit: true })]);
    f.ctrl.tryEnterNearestVehicle(f.p);
    expect(car).toMatchObject({ isPoliceNpc: false, policeTargetId: null, driverId: 'p1', doorTimer: 0.4 });
    expect(f.p).toMatchObject({ vehicleId: 'car', pendingExit: false, x: 3, y: 4 });
    expect(f.log.points).toEqual([]);
    expect(f.world.recentScorePopups).toEqual([]);
    expect(f.world.recentHudNotices).toEqual([
      { playerId: 'p1', kind: 'vehicle', text: VEHICLES.swat.name.toUpperCase() },
    ]);
    expect(VEHICLES.swat.name.toUpperCase()).not.toBe(VEHICLES.swat.name.toLowerCase());
    expect(f.log.crimes).toEqual([]);
  });

  it('近くに車両がなければ何もしない', () => {
    const f = setup([], [makeDrivePlayer({ pendingExit: true })]);
    f.ctrl.tryEnterNearestVehicle(f.p);
    expect(f.p.pendingExit).toBe(true);
    expect(f.log.points).toEqual([]);
  });

  /**
   * NPC が運転する車両を奪ったときのカージャック・犯罪スコア記録を返す。
   * @param over 車両の上書き
   * @returns 呼び出し記録
   */
  function stealNpcCar(over: Partial<VehicleActor>) {
    const car = makeDriveVehicle({ category: 'police', driverId: 'npc-1', ...over });
    const f = setup([car], [makeDrivePlayer()]);
    f.ctrl.tryEnterNearestVehicle(f.p);
    return f.log;
  }

  it('NPC 警官が乗ったパトカーを奪うと目撃者なしでも手配がかかる', () => {
    expect(stealNpcCar({ isPoliceNpc: true }).crimes).toEqual([{ playerId: 'p1', amount: THEFT_SCORE }]);
    expect(stealNpcCar({ aiDriver: { role: 'police' } as VehicleActor['aiDriver'] }).crimes).toHaveLength(1);
    expect(stealNpcCar({ aiDriver: { role: 'thief' } as unknown as VehicleActor['aiDriver'] }).crimes).toEqual([]);
    expect(stealNpcCar({ category: 'taxi', isPoliceNpc: true }).crimes).toEqual([]);
    // 警官が降りた後の無人パトカーは、目撃者がいなければ手配がかからない
    expect(stealNpcCar({ isPoliceNpc: true, driverId: null }).crimes).toEqual([]);
  });

  it('NPC ドライバーはカージャック処理に回し、プレイヤーを降ろさない', () => {
    const log = stealNpcCar({ category: 'taxi' });
    expect(log.carjacks).toEqual([{ vehicleId: 'car', thiefId: 'p1' }]);
    const flagged = stealNpcCar({ category: 'taxi', isNpc: true, driverId: null });
    expect(flagged.carjacks).toEqual([]);
  });

  it('他プレイヤーの運転者は降ろして 2 秒以上スタンさせる', () => {
    const victim = makeDrivePlayer({ id: 'p2', vehicleId: 'car', stunTimer: 0.5 });
    const car = makeDriveVehicle({ driverId: 'p2' });
    const f = setup([car], [makeDrivePlayer(), victim]);
    f.ctrl.tryEnterNearestVehicle(f.p);
    expect(f.log.carjacks).toEqual([]);
    expect(victim.vehicleId).toBeNull();
    expect(victim.stunTimer).toBe(2);
    expect(car.driverId).toBe('p1');

    const tough = makeDrivePlayer({ id: 'p3', vehicleId: 'car', stunTimer: 3 });
    const car2 = makeDriveVehicle({ driverId: 'p3' });
    const g = setup([car2], [makeDrivePlayer(), tough]);
    g.ctrl.tryEnterNearestVehicle(g.p);
    expect(tough.stunTimer).toBe(3);
  });

  it('自分が運転者として記録された車両に乗り直してもスタンしない', () => {
    const car = makeDriveVehicle({ driverId: 'p1' });
    const f = setup([car], [makeDrivePlayer({ vehicleId: 'car' })]);
    f.ctrl.tryEnterNearestVehicle(f.p);
    expect(f.p.stunTimer).toBe(0);
    expect(f.p.vehicleId).toBe('car');
  });
});

/**
 * 位置に応じて高さが変わる接地面（基準高さに加算）。
 * @param x X座標
 * @param y Y座標
 * @param z 基準高さ
 * @returns 接地高さ
 */
function slopedGround(x: number, y: number, z: number): number {
  return z + x * 0.01 + y * 0.001;
}

describe('VehicleDriveController.placePlayerOutsideVehicle', () => {
  const angle = 0.3;
  const side = { x: 10 - Math.sin(angle) * 2, y: 20 + Math.cos(angle) * 2 };
  const alt = { x: 10 + Math.sin(angle) * 2, y: 20 - Math.cos(angle) * 2 };

  /**
   * 指定の壁判定で降車位置を求める。
   * @param blocked 壁判定
   * @returns 降車後のプレイヤーと呼び出し記録
   */
  function place(blocked: (x: number, y: number) => boolean) {
    const f = createDriveFixture({ pointBlocked: blocked, ground: slopedGround });
    const p = makeDrivePlayer({ x: -5, y: -5, z: 9, vz: 3, radius: 0.45 });
    f.ctrl.placePlayerOutsideVehicle(p, makeDriveVehicle({ x: 10, y: 20, z: 2, angle }));
    return { p, log: f.log };
  }

  it('運転席側ドアの外が空いていればそこへ降ろし、接地させる', () => {
    const { p, log } = place(() => false);
    expect(p.x).toBeCloseTo(side.x, 10);
    expect(p.y).toBeCloseTo(side.y, 10);
    expect(p.z).toBeCloseTo(2 + side.x * 0.01 + side.y * 0.001, 10);
    expect(p.vz).toBe(0);
    expect(log.blockedQueries).toHaveLength(1);
    expect(log.blockedQueries[0].radius).toBeCloseTo(0.45, 10);
    expect(log.groundQueries[0].z).toBe(2);
  });

  it('運転席側が塞がれていれば反対側ドアへ回り込む', () => {
    const { p } = place((x) => x < 10);
    expect(p.x).toBeCloseTo(alt.x, 10);
    expect(p.y).toBeCloseTo(alt.y, 10);
  });

  it('両側とも塞がれていれば位置を変えない', () => {
    const { p } = place(() => true);
    expect(p.x).toBe(-5);
    expect(p.y).toBe(-5);
    expect(p.z).toBeCloseTo(2 - 0.05 - 0.005, 10);
  });
});

describe('VehicleDriveController.exitVehicle', () => {
  /**
   * 運転中のプレイヤーを降車させる。
   * @param over 車両の上書き
   * @param crushers カークラッシャー
   * @returns 降車後の車両・プレイヤー・呼び出し記録
   */
  function exit(over: Partial<VehicleActor> = {}, crushers: Array<{ x: number; y: number }> = []) {
    const f = createDriveFixture({ crushers });
    const v = makeDriveVehicle({ x: 10, y: 20, driverId: 'p1', honking: true, maxHp: 123.45, ...over });
    f.world.vehicles.set(v.id, v);
    const p = makeDrivePlayer({ vehicleId: v.id, pendingExit: true });
    f.ctrl.exitVehicle(p);
    return { v, p, log: f.log };
  }

  it('運転状態を解除してドアを開ける', () => {
    const { v, p } = exit({ doorTimer: 0.2 });
    expect(v).toMatchObject({ driverId: null, honking: false, doorTimer: 0.6, exploded: false });
    expect(p).toMatchObject({ vehicleId: null, pendingExit: false });
    expect(p.y).toBeCloseTo(22, 10);
    expect(exit({ doorTimer: 1.0 }).v.doorTimer).toBe(1);
  });

  it('カークラッシャー範囲内で降りると車両を解体して報酬を得る', () => {
    const { v, log } = exit({}, [
      { x: 13, y: 16.8 },
      { x: 12, y: 21 },
    ]);
    expect(v).toMatchObject({ exploded: true, wreckTimer: VEHICLE_WRECK_DURATION_SEC, hp: 0 });
    expect(log.points).toEqual([{ playerId: 'p1', amount: 1235 }]);
  });

  it('範囲外・爆発済みの車両は解体しない', () => {
    const outside = exit({}, [{ x: 14.5, y: 20 }]);
    expect(outside.v.exploded).toBe(false);
    expect(outside.log.points).toEqual([]);
    const wrecked = exit({ exploded: true, hp: 50 }, [{ x: 10, y: 20 }]);
    expect(wrecked.v.hp).toBe(50);
    expect(wrecked.log.points).toEqual([]);
  });

  it('乗車中の車両が存在しなくても乗車状態を解除する', () => {
    const f = createDriveFixture();
    const p = makeDrivePlayer({ vehicleId: 'gone', pendingExit: true, x: 1, y: 2 });
    f.ctrl.exitVehicle(p);
    expect(p).toMatchObject({ vehicleId: null, pendingExit: false, x: 1, y: 2 });
  });
});

describe('VehicleDriveController.forceExitVehicle', () => {
  /**
   * 運転中プレイヤーを登録したフィクスチャで強制降車する。
   * @param player プレイヤーの上書き
   * @param stunSec スタン秒数
   * @param playerId 対象ID
   * @returns 戻り値とプレイヤー
   */
  function force(player: Partial<PlayerEntity>, stunSec?: number, playerId = 'p1') {
    const f = createDriveFixture();
    const v = makeDriveVehicle({ driverId: 'p1' });
    f.world.vehicles.set(v.id, v);
    const p = makeDrivePlayer({ vehicleId: 'car', stunTimer: 1, ...player });
    f.world.players.set(p.id, p);
    const result =
      stunSec === undefined ? f.ctrl.forceExitVehicle(playerId) : f.ctrl.forceExitVehicle(playerId, stunSec);
    return { result, p, v };
  }

  it('乗車中の生存プレイヤーを降ろし、スタンを延長する', () => {
    const r = force({}, 3);
    expect(r.result).toBe(true);
    expect(r.p.vehicleId).toBeNull();
    expect(r.v.driverId).toBeNull();
    expect(r.p.stunTimer).toBe(3);
    expect(force({ stunTimer: 5 }, 3).p.stunTimer).toBe(5);
  });

  it('スタン秒数を省略・0 ならスタンを変えない', () => {
    const r = force({});
    expect(r.result).toBe(true);
    expect(r.p.stunTimer).toBe(1);
    expect(force({}, 0).p.stunTimer).toBe(1);
  });

  it('死亡・徒歩・未登録のプレイヤーは降ろさない', () => {
    const dead = force({ alive: false }, 3);
    expect(dead.result).toBe(false);
    expect(dead.p.vehicleId).toBe('car');
    expect(dead.p.stunTimer).toBe(1);
    expect(force({ vehicleId: null }, 3).result).toBe(false);
    expect(force({}, 3, 'nobody').result).toBe(false);
  });
});
