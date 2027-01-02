import { describe, expect, it } from 'vitest';
import type { NpcPedestrian } from '../../../../../src/game-app/game/WorldTypes';
import { PARAMEDIC_REVIVE_INTERVAL_SEC } from '../../../../../src/game-app/game/config/npcConfig';
import type { NpcDriverRole, NpcPedRole } from '../../../../../src/game-app/game/npc/NpcTypes';
import { createPeds, HALF_PI } from '../../../../helpers/game/pedestrianManagerFixture';
import { addNpcVehicle } from '../../../../helpers/world/trafficStubWorld';

describe('車を取り返す運転手', () => {
  /**
   * 車を取り返そうとする人を 1 フレーム進める
   * @param role - 役割
   * @param prepare - 更新前の準備
   * @returns ハーネスと車両・歩行者
   */
  function reclaim(
    role: NpcPedRole,
    prepare?: (h: ReturnType<typeof createPeds>, car: ReturnType<typeof addNpcVehicle>) => void,
  ) {
    const h = createPeds();
    const car = addNpcVehicle(h.world, 'car', 'compact', 0, 0, 0, null);
    Object.assign(car, { driverId: null, isNpc: false });
    const ped = h.add(role, 0, { state: 'reclaim_car', sourceVehicleId: 'car', hansyaId: 'gang' });
    prepare?.(h, car);
    h.peds.updatePedestrians(0.1);
    return { ...h, car, ped };
  }

  it.each<[NpcPedRole, NpcDriverRole]>([
    ['civilian', 'civilian'],
    ['hansya_member', 'hansya'],
    ['paramedic', 'paramedic'],
    ['firefighter', 'firefighter'],
  ])('%s は空いた車両に乗り、%s として走り出す', (role, driverRole) => {
    const { car, ped, peds, world } = reclaim(role);
    expect(peds.pedestrians).toHaveLength(0);
    expect(car).toMatchObject({ driverId: ped.id, isNpc: true, doorTimer: 0.6 });
    expect(car.aiDriver).toEqual({
      role: driverRole,
      state: 'patrol',
      aggression: false,
      maxDriveSpeed: null,
      stayInCar: false,
      useCarWeapon: false,
      isAggressivePersonality: false,
      hansyaId: 'gang',
      stateTimer: 5,
      boardingDoorTimer: 0.6,
      stopLineCooldown: 0,
      lastTileKey: '',
      threatSearch: 'none',
      threatReaction: 'none',
      crewDeployed: false,
      missionOrder: null,
    });
    expect(world.forceExitVehicle).not.toHaveBeenCalled();
  });

  it('乗っているプレイヤーは 2 秒気絶させて降ろし、NPC は引きずり出す', () => {
    const byPlayer = reclaim('civilian', ({ world }, car) => {
      world.addPlayer('hero', 0, 0);
      Object.assign(car, { driverId: 'hero', doorTimer: 3 });
    });
    expect(byPlayer.world.forceExitVehicle.mock.calls).toEqual([['hero', 2]]);
    expect(byPlayer.car.doorTimer).toBe(3);
    const byNpc = reclaim('civilian', (_h, car) => {
      Object.assign(car, { driverId: 'npc_x', isNpc: true });
    });
    expect(byNpc.world.forceExitVehicle).not.toHaveBeenCalled();
    expect(byNpc.peds.pedestrians.map((p) => [p.state, p.targetId])).toEqual([['knockdown', null]]);
    expect(byNpc.car.driverId).toBe(byNpc.ped.id);
    const remote = reclaim('civilian', (_h, car) => {
      Object.assign(car, { driverId: 'left_player' });
    });
    expect(remote.peds.pedestrians).toHaveLength(0);
  });

  it('車両へ着くまでは乗らず、車両が無いか爆発していたら逃げる', () => {
    const walking = reclaim('civilian', ({ approach }) => {
      approach.mockReturnValue(false);
    });
    expect([walking.ped.state, walking.car.driverId]).toEqual(['reclaim_car', null]);
    const gone = reclaim('civilian', ({ world }) => {
      world.vehicles.clear();
    });
    const wreck = reclaim('civilian', (_h, car) => {
      car.exploded = true;
    });
    const none = reclaim('civilian', ({ peds }) => {
      peds.pedestrians[0].sourceVehicleId = undefined;
    });
    for (const { ped } of [gone, wreck, none]) expect(ped).toMatchObject({ state: 'flee', timer: 5 });
  });
});

describe('救急救命士', () => {
  /**
   * 患者のいる救急救命士
   * @param distance - 患者までの距離
   * @param extra - 救急救命士の上書き
   * @returns ハーネスと救急救命士・患者
   */
  function medicScene(distance: number, extra: Partial<NpcPedestrian> = {}) {
    const h = createPeds();
    const patient = h.add('civilian', 10 + distance);
    h.peds.killPedestrian(patient);
    const medic = h.add('paramedic', 10, { state: 'reviving', timer: 0, ...extra });
    h.findNearestRevivablePatient.mockReturnValue(patient);
    return { ...h, patient, medic };
  }

  it('患者へ秒速 5m で近づき、着くまで処置の時間を数えない', () => {
    const { peds, steer, medic, patient, findNearestRevivablePatient } = medicScene(1.51);
    peds.updatePedestrians(0.1);
    expect(findNearestRevivablePatient.mock.calls[0]).toEqual([10, 0, 24]);
    expect(steer.mock.calls[0]).toEqual([medic, patient.x, 0, null, patient.id]);
    expect(medic.x).toBeCloseTo(10.5, 9);
    expect(medic).toMatchObject({ y: 0, angle: 0, timer: PARAMEDIC_REVIVE_INTERVAL_SEC });
    peds.updatePedestrians(0.1);
    expect(medic.x).toBeCloseTo(10.5, 9);
    expect(patient.state).toBe('dead');
  });

  it('斜めの患者へは、回避した向きへ進む', () => {
    const { world, peds, steer, medic, patient } = medicScene(3);
    patient.y = 4;
    steer.mockReturnValue(1);
    peds.updatePedestrians(0.1);
    expect(medic.angle).toBe(1);
    expect(world.moveActorOnFoot.mock.lastCall?.slice(1)).toEqual([
      expect.closeTo(Math.cos(1) * 0.5, 9),
      expect.closeTo(Math.sin(1) * 0.5, 9),
      false,
    ]);
  });

  it('1.5m ちょうどで処置を始め、成功すれば患者が歩き出し、次の患者がいなければ車両へ戻る', () => {
    const { peds, medic, patient, findNearestRevivablePatient } = medicScene(1.5);
    findNearestRevivablePatient.mockReturnValueOnce(patient).mockReturnValue(undefined);
    peds.updatePedestrians(0.1);
    expect(patient).toMatchObject({ alive: true, downed: false, state: 'walk', hp: patient.maxHp });
    expect(medic.state).toBe('returning_to_vehicle');
    expect(findNearestRevivablePatient.mock.calls[1]).toEqual([10, 0, 24]);
  });

  it('次の患者がいれば、そのまま処置を続ける', () => {
    const { peds, medic, patient } = medicScene(1);
    peds.updatePedestrians(0.1);
    expect(patient.alive).toBe(true);
    expect(medic).toMatchObject({ state: 'reviving', timer: PARAMEDIC_REVIVE_INTERVAL_SEC });
  });

  it('6 割の確率で成功し、失敗したら時間を置いて試し直す', () => {
    const { world, peds, medic, patient } = medicScene(1);
    world.random.next.mockReturnValue(0.6);
    peds.updatePedestrians(0.1);
    expect([patient.alive, medic.timer]).toEqual([false, PARAMEDIC_REVIVE_INTERVAL_SEC]);
    medic.timer = 0;
    world.random.next.mockReturnValue(0.59);
    peds.updatePedestrians(0.1);
    expect(patient.alive).toBe(true);
  });

  it('患者がいなければ車両へ戻り始め、救急救命士以外は処置しない', () => {
    const { peds, medic, findNearestRevivablePatient, add } = medicScene(1);
    findNearestRevivablePatient.mockReturnValue(undefined);
    const other = add('civilian', 0, { state: 'reviving' });
    peds.updatePedestrians(0.1);
    expect([medic.state, other.state]).toEqual(['returning_to_vehicle', 'reviving']);
  });
});

describe('車両へ戻る隊員', () => {
  /**
   * 救急車へ戻る隊員を 1 フレーム進める
   * @param distance - 車両の中心までの距離
   * @param prepare - 更新前の準備
   * @param role - 役割
   * @returns ハーネスと隊員
   */
  function goBack(
    distance: number,
    prepare?: (h: ReturnType<typeof createPeds>, car: ReturnType<typeof addNpcVehicle>) => void,
    role: NpcPedRole = 'firefighter',
  ) {
    const h = createPeds();
    // 車体は進行方向（Y 軸）に長いので、X 方向は車幅の側から近づく
    const car = addNpcVehicle(h.world, 'car', 'ambulance', 40, 0, HALF_PI);
    const ped = h.add(role, 40 - distance, { state: 'returning_to_vehicle', sourceVehicleId: 'car' });
    prepare?.(h, car);
    h.peds.updatePedestrians(0.1);
    return { ...h, car, ped };
  }

  it('離れていれば、車両を避けずに秒速 5.5m で戻る', () => {
    const { ped, car, steer } = goBack(10);
    expect(steer.mock.calls).toEqual([[ped, 40, 0, car.id]]);
    expect(ped.x).toBeCloseTo(30.55, 9);
    expect(ped.angle).toBe(0);
    const turned = goBack(10, (h) => {
      h.steer.mockReturnValue(1);
    });
    expect(turned.ped.angle).toBe(1);
    expect(turned.world.moveActorOnFoot.mock.lastCall?.slice(1)).toEqual([
      expect.closeTo(Math.cos(1) * 0.55, 9),
      expect.closeTo(Math.sin(1) * 0.55, 9),
      false,
    ]);
  });

  it('中心まで 2.5m か、車体まで 1m になったら乗り込む', () => {
    const near = goBack(2.5);
    expect(near.ped.boarding).toMatchObject({ kind: 'enter', vehicleId: 'car', asPassenger: true });
    for (let i = 0; i < 20; i++) near.peds.updatePedestrians(0.1);
    expect(near.peds.pedestrians).toHaveLength(0);
    // 車体の前後では、中心から遠くても車体に近ければ乗り込む
    /**
     * 車体の前方から戻る隊員が乗り込み始めるか
     * @param y - 車両の中心までの距離
     * @returns 乗り込み始めれば true
     */
    const inFront = (y: number): boolean =>
      goBack(0, (h) => {
        Object.assign(h.peds.pedestrians[0], { x: 40, y: -y });
      }).ped.boarding !== null;
    expect([inFront(3.6), inFront(3.7)]).toEqual([true, false]);
    expect(goBack(5).ped.boarding).toBeNull();
  });

  it('救急救命士は、新しい患者がいれば処置に向かう', () => {
    /**
     * 患者がいることにする
     * @param h - ハーネス
     */
    const patient = (h: ReturnType<typeof createPeds>): void => {
      h.findNearestRevivablePatient.mockReturnValue(h.peds.pedestrians[0]);
    };
    const medic = goBack(10, patient, 'paramedic');
    expect(medic.ped).toMatchObject({ state: 'reviving', timer: PARAMEDIC_REVIVE_INTERVAL_SEC, x: 30 });
    expect(medic.findNearestRevivablePatient.mock.calls).toEqual([[30, 0, 24]]);
    expect(goBack(10, undefined, 'paramedic').ped.state).toBe('returning_to_vehicle');
    expect(goBack(10, patient).ped.state).toBe('returning_to_vehicle');
  });

  it('車両が無い・爆発した・奪われたなら、歩いて去る', () => {
    const scenes = [
      goBack(10, ({ world }) => {
        world.vehicles.clear();
      }),
      goBack(10, (_h, car) => {
        car.exploded = true;
      }),
      goBack(10, (_h, car) => {
        car.isNpc = false;
      }),
    ];
    for (const { ped } of scenes) {
      expect(ped.state).toBe('walk');
      expect(ped.sourceVehicleId).toBeUndefined();
    }
  });
});
