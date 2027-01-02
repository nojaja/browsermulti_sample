import { describe, expect, it } from 'vitest';
import { doorStandPoint } from '../../../../helpers/game/boarding';
import {
  board,
  finishNpcBoarding,
  finishNpcExits,
  makeHubNetwork,
  makeMissionPort,
  makePlayer,
  type MissionContext,
} from '../../../../helpers/game/missionPortFixture';
import { ped, pickUpPassenger, startTaxi } from '../../../../helpers/game/vehicleMissionFlowFixture';

/**
 * 目的地で停車させて乗客の降車を始める。
 * @param ctx テスト文脈
 * @param x 停車X
 * @param y 停車Y
 */
function stopAtDropoff(ctx: MissionContext, x = 400, y = 0): void {
  ctx.car.x = x;
  ctx.car.y = y;
  ctx.sys.step(0.05);
}

/**
 * 目的地が消え、2 秒経ってから次の乗客の乗車地点が出ることを確かめる。
 * @param ctx テスト文脈（乗客が居なくなった直後）
 */
function expectNewPickupAfterTwoSeconds(ctx: MissionContext): void {
  const idle = { phase: 'idle_taxi', hasDestination: false, npcId: null };
  expect(ctx.sys.getMissionByVehicle(ctx.car.id)).toMatchObject(idle);
  ctx.sys.step(1.9);
  ctx.sys.step(0.05);
  expect(ctx.sys.getMissionByVehicle(ctx.car.id)).toMatchObject(idle);
  ctx.sys.step(0.1);
  ctx.sys.step(0.05);
  expect(ctx.sys.getMissionByVehicle(ctx.car.id)).toMatchObject({
    phase: 'pickup',
    hasDestination: true,
    npcId: 'taxi_passenger_3',
  });
}

/** タクシーの左の後席の扉の番号 */
const TAXI_REAR_LEFT = 3;

/** タクシーの右の後席の扉の番号 */
const TAXI_REAR_RIGHT = 2;

describe('タクシーミッション: 乗車地点', () => {
  it('乗車時に乗車地点へ乗客を待たせ、マーカーと通知を出す', () => {
    const ctx = startTaxi();
    const m = ctx.sys.getMissionByVehicle(ctx.car.id);
    expect(m).toMatchObject({
      id: 'mission_1',
      mode: 'taxi',
      phase: 'pickup',
      hasDestination: true,
      destX: 40,
      destY: 0,
      distanceMeters: 40,
      npcId: 'taxi_passenger_2',
    });
    expect(m?.passengerNpcIds).toBeUndefined();
    expect(m?.recentBusStopKeys).toBeUndefined();
    const npc = ped(ctx, 'taxi_passenger_2');
    expect(npc?.x).toBeCloseTo(40, 9);
    expect(npc?.y).toBeCloseTo(4.7, 9);
    expect(npc?.angle).toBeCloseTo(-Math.PI / 2, 9);
    expect(npc?.missionOwnerId).toBe(ctx.car.id);
    expect(ctx.sys.recentEvents).toEqual([expect.objectContaining({ type: 'started', x: 40, y: 0 })]);
    expect(ctx.port.recentHudNotices).toEqual([{ playerId: 'p1', kind: 'pickup', text: '乗客を迎えに行け！' }]);
  });

  it('乗車マーカーから 6.5m 以内に停車すると乗客待ちになる', () => {
    const ctx = startTaxi();
    ctx.car.x = 46.5;
    ctx.sys.step(0.05);
    expect(ctx.sys.getMissionByVehicle(ctx.car.id)).toMatchObject({ phase: 'waiting_passenger', phaseElapsedSec: 0 });
  });

  it('乗車マーカーから遠い・走行中・運転者不在では乗客待ちにならない', () => {
    const far = startTaxi();
    far.car.x = 46.51;
    far.sys.step(0.05);
    expect(far.sys.getMissionByVehicle(far.car.id)?.phase).toBe('pickup');

    const moving = startTaxi();
    moving.car.x = 40;
    moving.car.vx = 1.21;
    moving.sys.step(0.05);
    expect(moving.sys.getMissionByVehicle(moving.car.id)?.phase).toBe('pickup');

    const slow = startTaxi();
    slow.car.x = 40;
    slow.car.vx = 1.2;
    slow.sys.step(0.05);
    expect(slow.sys.getMissionByVehicle(slow.car.id)?.phase).toBe('waiting_passenger');

    const empty = startTaxi();
    empty.sys.onPlayerExitVehicle(empty.player, empty.car);
    empty.car.x = 40;
    empty.sys.step(0.05);
    expect(empty.sys.getMissionByVehicle(empty.car.id)?.phase).toBe('pickup');
  });

  it('待っている乗客が死亡したら乗車地点を選び直す', () => {
    const ctx = startTaxi();
    const first = ped(ctx, 'taxi_passenger_2');
    if (first) first.state = 'dead';
    ctx.sys.step(0.05);
    expectNewPickupAfterTwoSeconds(ctx);
  });

  it('待っている乗客が居なくなった（消えた）ときも乗車地点を選び直す', () => {
    const ctx = startTaxi();
    ctx.port.pedestrians.length = 0;
    ctx.sys.step(0.05);
    expectNewPickupAfterTwoSeconds(ctx);
  });

  it('乗車地点が見つからなければ目的地なしで 1 秒後に選び直す', () => {
    const ctx = board(makeMissionPort({ rows: ['x'] }), 'taxi', 0, 0);
    expect(ctx.sys.getMissionByVehicle(ctx.car.id)).toMatchObject({
      phase: 'idle_taxi',
      hasDestination: false,
      npcId: null,
      passengerCooldownSec: 1,
    });
    expect(ctx.sys.getMission('p1')).toBeNull();
    expect(ctx.sys.recentEvents).toHaveLength(0);
  });

  it('乗客の死亡から 2 秒後に乗車地点が無ければ、目的地なしのまま 1 秒ごとに選び直す', () => {
    const ctx = startTaxi();
    const first = ped(ctx, 'taxi_passenger_2');
    if (first) first.alive = false;
    /** @returns 常にふさがっている */
    ctx.blocked.fn = () => true;
    ctx.sys.step(0.05);
    ctx.sys.step(2);
    ctx.sys.step(0.05);
    expect(ctx.sys.getMissionByVehicle(ctx.car.id)).toMatchObject({
      phase: 'idle_taxi',
      hasDestination: false,
      npcId: null,
      passengerCooldownSec: 1,
    });
  });
});

describe('タクシーミッション: 乗客の乗車', () => {
  it('乗客が乗ると目的地を設定し、開始イベントと通知を出す', () => {
    const ctx = startTaxi();
    pickUpPassenger(ctx);
    const m = ctx.sys.getMissionByVehicle(ctx.car.id);
    expect(m).toMatchObject({
      phase: 'driving',
      hasDestination: true,
      destX: 400,
      destY: 0,
      startX: 40,
      distanceMeters: 360,
      npcId: null,
      rewardPlayerId: 'p1',
      phaseElapsedSec: 0,
    });
    expect(ped(ctx, 'taxi_passenger_2')).toBeUndefined();
    expect(ctx.sys.recentEvents.at(-1)).toMatchObject({ type: 'started', x: 400 });
    expect(ctx.port.recentHudNotices.at(-1)).toEqual({
      playerId: 'p1',
      kind: 'pickup',
      text: '乗客を目的地まで運べ！',
    });
  });

  it('乗客は 4.5 秒経てば車まで歩き着かなくても乗る', () => {
    const ctx = startTaxi();
    ctx.car.x = 40;
    ctx.sys.step(0.05);
    ctx.car.x = 200;
    ctx.sys.step(1);
    ctx.sys.step(3);
    expect(ctx.sys.getMissionByVehicle(ctx.car.id)?.phase).toBe('waiting_passenger');
    ctx.sys.step(0.5);
    expect(ctx.sys.getMissionByVehicle(ctx.car.id)?.phase).toBe('driving');
  });

  it('乗客待ち中に乗客が死亡したら乗車地点を選び直す', () => {
    const ctx = startTaxi();
    ctx.car.x = 40;
    ctx.sys.step(0.05);
    const npc = ped(ctx, 'taxi_passenger_2');
    if (npc) npc.state = 'dead';
    ctx.car.x = 0;
    ctx.sys.step(0.05);
    expectNewPickupAfterTwoSeconds(ctx);
  });

  it('目的地が見つからなければ目的地なしの待機へ戻る', () => {
    const ctx = startTaxi([
      [40, 0],
      [41, 0],
    ]);
    pickUpPassenger(ctx);
    expect(ctx.sys.getMissionByVehicle(ctx.car.id)).toMatchObject({ phase: 'idle_taxi', hasDestination: false });
  });

  it('運転者不在で乗客が乗っても通知しない', () => {
    const ctx = startTaxi();
    ctx.car.x = 40;
    ctx.sys.step(0.05);
    ctx.sys.onPlayerExitVehicle(ctx.player, ctx.car);
    const notices = ctx.port.recentHudNotices.length;
    ctx.sys.step(1);
    finishNpcBoarding(ctx);
    expect(ctx.sys.getMissionByVehicle(ctx.car.id)).toMatchObject({ phase: 'driving', rewardPlayerId: null });
    expect(ctx.port.recentHudNotices).toHaveLength(notices);
  });
});

describe('タクシーミッション: 降車と運賃', () => {
  it('目的地から 6.5m 以内に停車すると左（歩道側）の後席の扉から乗客を降ろす', () => {
    const ctx = startTaxi();
    pickUpPassenger(ctx);
    ctx.car.angle = Math.PI / 4;
    stopAtDropoff(ctx, 403, 4);
    const m = ctx.sys.getMissionByVehicle(ctx.car.id);
    expect(m).toMatchObject({ phase: 'alighting', phaseElapsedSec: 0, rewardPlayerId: 'p1', lockedHpRatio: 1 });
    const npc = ped(ctx, m?.npcId);
    // 乗せた本人が降りる
    expect(m?.npcId).toBe('taxi_passenger_2');
    expect(npc?.boarding).toMatchObject({ kind: 'exit', side: -1, hurried: true });
    finishNpcExits(ctx);
    const stand = doorStandPoint(ctx.car, TAXI_REAR_LEFT);
    expect(npc?.x).toBeCloseTo(stand.x, 9);
    expect(npc?.y).toBeCloseTo(stand.y, 9);
    expect(npc?.angle).toBeCloseTo(-Math.PI / 4, 9);
    expect(npc?.noTaxiBoarding).toBe(true);
    expect(ctx.sys.alightedTaxiNpcIds.has('taxi_passenger_2')).toBe(true);
  });

  it('目的地からちょうど 6.5m で停車しても降車を始める', () => {
    const ctx = startTaxi();
    pickUpPassenger(ctx);
    stopAtDropoff(ctx, 406.5);
    expect(ctx.sys.getMissionByVehicle(ctx.car.id)?.phase).toBe('alighting');
  });

  it('目的地までの距離は乗車した位置から測る', () => {
    const ctx = startTaxi([
      [40, 0],
      [400, 13],
    ]);
    ctx.car.x = 40;
    ctx.car.y = 2;
    ctx.sys.step(0.05);
    ctx.sys.step(1);
    finishNpcBoarding(ctx);
    expect(ctx.sys.getMissionByVehicle(ctx.car.id)).toMatchObject({ phase: 'driving', destX: 400, startY: 2 });
    expect(ctx.sys.getMissionByVehicle(ctx.car.id)?.distanceMeters).toBeCloseTo(Math.hypot(360, 11), 9);
  });

  it('目的地から遠い・走行中・運転者不在では降車しない', () => {
    const far = startTaxi();
    pickUpPassenger(far);
    stopAtDropoff(far, 406.51);
    expect(far.sys.getMissionByVehicle(far.car.id)?.phase).toBe('driving');

    const moving = startTaxi();
    pickUpPassenger(moving);
    moving.car.vx = 1.21;
    stopAtDropoff(moving);
    expect(moving.sys.getMissionByVehicle(moving.car.id)?.phase).toBe('driving');

    const empty = startTaxi();
    pickUpPassenger(empty);
    empty.sys.onPlayerExitVehicle(empty.player, empty.car);
    stopAtDropoff(empty);
    expect(empty.sys.getMissionByVehicle(empty.car.id)?.phase).toBe('driving');
  });

  it('左側がセーフエリアの境界に近ければ右の扉から降ろす', () => {
    const bounds = { minX: -100, maxX: 1000, minY: -20, maxY: 100, hasBorder: true };
    const ctx = startTaxi(
      [
        [40, 0],
        [400, -13],
      ],
      bounds,
    );
    pickUpPassenger(ctx);
    stopAtDropoff(ctx, 400, -17);
    const npc = ped(ctx, ctx.sys.getMissionByVehicle(ctx.car.id)?.npcId);
    expect(npc?.boarding?.side).toBe(1);
    finishNpcExits(ctx);
    expect(npc?.y).toBeCloseTo(doorStandPoint(ctx.car, TAXI_REAR_RIGHT).y, 9);

    const open = startTaxi(
      [
        [40, 0],
        [400, -13],
      ],
      { ...bounds, hasBorder: false },
    );
    pickUpPassenger(open);
    stopAtDropoff(open, 400, -17);
    expect(ped(open, open.sys.getMissionByVehicle(open.car.id)?.npcId)?.boarding?.side).toBe(-1);
  });

  it.each([
    [130, 260, 0.5],
    [300, 260, 1],
    [-5, 260, 0],
    [100, 0, 0],
  ])('降車開始時の耐久度比を固定する（hp=%d, maxHp=%d）', (hp, maxHp, expected) => {
    const ctx = startTaxi();
    pickUpPassenger(ctx);
    ctx.car.hp = hp;
    ctx.car.maxHp = maxHp;
    stopAtDropoff(ctx);
    expect(ctx.sys.getMissionByVehicle(ctx.car.id)?.lockedHpRatio).toBe(expected);
  });

  it('降車した乗客は向いた方へ歩き、1.2 秒で降車完了・運賃付与・次の乗客待ちになる', () => {
    const ctx = startTaxi();
    pickUpPassenger(ctx);
    ctx.car.angle = Math.PI / 4;
    stopAtDropoff(ctx);
    const npcId = ctx.sys.getMissionByVehicle(ctx.car.id)?.npcId;
    finishNpcExits(ctx);
    ctx.sys.step(0.6);
    const npc = ped(ctx, npcId);
    const a = -Math.PI / 4;
    const stand = doorStandPoint(ctx.car, TAXI_REAR_LEFT);
    expect(npc?.x).toBeCloseTo(stand.x + Math.cos(a) * 4.2 * 0.6, 9);
    expect(npc?.y).toBeCloseTo(stand.y + Math.sin(a) * 4.2 * 0.6, 9);
    expect(ctx.sys.getMissionByVehicle(ctx.car.id)?.phase).toBe('alighting');
    expect(ctx.scores.has('p1')).toBe(false);

    ctx.sys.step(0.6);
    expect(ctx.scores.get('p1')).toBe(1370);
    expect(ctx.port.recentHudNotices.at(-1)?.text).toMatch(/^降車完了！ \+\$1,370$/);
    expect(ctx.sys.getMissionByVehicle(ctx.car.id)).toMatchObject({
      phase: 'idle_taxi',
      hasDestination: false,
      npcId: null,
      phaseElapsedSec: 0,
      lockedHpRatio: null,
      passengerCooldownSec: 3,
    });
    expect(npc?.missionOwnerId).toBeNull();
    expect(ctx.port.pedestrians).toContain(npc);
  });

  it('1.2 秒を過ぎても、乗客が降り終えるまでは降車を完了しない', () => {
    const ctx = startTaxi();
    pickUpPassenger(ctx);
    stopAtDropoff(ctx);
    ctx.sys.step(1.3);
    expect(ctx.sys.getMissionByVehicle(ctx.car.id)?.phase).toBe('alighting');
    finishNpcExits(ctx);
    ctx.sys.step(0.01);
    expect(ctx.sys.getMissionByVehicle(ctx.car.id)?.phase).toBe('idle_taxi');
  });

  it('降車中に乗り換えたプレイヤーではなく、運んだプレイヤーに運賃を払う', () => {
    const ctx = startTaxi();
    pickUpPassenger(ctx);
    stopAtDropoff(ctx);
    ctx.sys.onPlayerExitVehicle(ctx.player, ctx.car);
    ctx.sys.onPlayerEnterVehicle(makePlayer('p2'), ctx.car);
    finishNpcExits(ctx);
    ctx.sys.step(1.2);
    expect(ctx.scores.get('p1')).toBe(1370);
    expect(ctx.scores.has('p2')).toBe(false);
  });

  it('降車中の乗客が死亡したら失敗通知を出して次の乗客待ちへ戻る', () => {
    const ctx = startTaxi();
    pickUpPassenger(ctx);
    stopAtDropoff(ctx);
    const npc = ped(ctx, ctx.sys.getMissionByVehicle(ctx.car.id)?.npcId);
    if (npc) npc.state = 'dead';
    ctx.sys.step(0.1);
    expect(ctx.sys.getMissionByVehicle(ctx.car.id)).toMatchObject({
      phase: 'idle_taxi',
      hasDestination: false,
      npcId: null,
    });
    expect(ctx.port.recentHudNotices.at(-1)).toEqual({ playerId: 'p1', kind: 'busted', text: 'ミッション失敗！' });
    expect(ctx.scores.has('p1')).toBe(false);
  });

  it('次の乗客待ちのクールダウンを経過時間だけ減らし、明けたら乗車地点を選ぶ', () => {
    const ctx = startTaxi();
    pickUpPassenger(ctx);
    stopAtDropoff(ctx);
    finishNpcExits(ctx);
    ctx.sys.step(1.2);
    ctx.car.x = 0;
    ctx.sys.step(1);
    expect(ctx.sys.getMissionByVehicle(ctx.car.id)).toMatchObject({ phase: 'idle_taxi', passengerCooldownSec: 2 });
    ctx.sys.step(2.5);
    expect(ctx.sys.getMissionByVehicle(ctx.car.id)).toMatchObject({ phase: 'idle_taxi', passengerCooldownSec: 0 });
    ctx.sys.step(0.1);
    expect(ctx.sys.getMissionByVehicle(ctx.car.id)?.phase).toBe('pickup');
  });

  it('運転者がいなければクールダウン明けでも乗車地点を選ばない', () => {
    const ctx = startTaxi();
    pickUpPassenger(ctx);
    stopAtDropoff(ctx);
    finishNpcExits(ctx);
    ctx.sys.step(1.2);
    ctx.sys.onPlayerExitVehicle(ctx.player, ctx.car);
    ctx.car.x = 0;
    ctx.sys.step(3);
    ctx.sys.step(0.1);
    expect(ctx.sys.getMissionByVehicle(ctx.car.id)?.phase).toBe('idle_taxi');
  });
});

describe('ADトラックミッション', () => {
  /**
   * 指定候補点で ADトラックに乗車させる。
   * @param points 候補点
   * @param ground 地面標高
   * @returns テスト文脈
   */
  function startAdTruck(
    points: Array<[number, number]> = [
      [200, 0],
      [400, 0],
    ],
    ground?: (x: number, y: number) => number,
  ): MissionContext {
    return board(makeMissionPort({ laneNetwork: makeHubNetwork(points), ground }), 'adtruck', 0, 0);
  }

  it('乗車時に進行方向の道路へチェックポイントを置き、通知する', () => {
    const ctx = startAdTruck();
    expect(ctx.sys.getMissionByVehicle(ctx.car.id)).toMatchObject({
      mode: 'adtruck',
      phase: 'driving',
      destX: 200,
      distanceMeters: 200,
      rewardPlayerId: 'p1',
      npcId: null,
      checkpointsCleared: 0,
    });
    expect(ctx.sys.recentEvents).toEqual([expect.objectContaining({ type: 'started', x: 200 })]);
    expect(ctx.port.recentHudNotices).toEqual([
      { playerId: 'p1', kind: 'pickup', text: '進行方向のチェックポイントを通過しろ！' },
    ]);
  });

  it('チェックポイントが無ければミッションを作らない', () => {
    const ctx = startAdTruck([]);
    expect(ctx.sys.getMissionByVehicle(ctx.car.id)).toBeNull();
  });

  it('7.5m 以内を通過すると報酬を付与して次のチェックポイントを出す', () => {
    const ctx = startAdTruck(undefined, (x) => x / 100);
    ctx.sys.clearTickEvents();
    ctx.car.x = 207.5;
    ctx.sys.step(0.1);
    expect(ctx.scores.get('p1')).toBe(740);
    expect(ctx.port.recentScorePopups).toEqual([{ x: 200, y: 0, z: 3.2, amount: 740, category: 'mission_complete' }]);
    expect(ctx.port.recentHudNotices.at(-1)?.text).toMatch(/^宣伝通過！ \+\$740$/);
    expect(ctx.sys.getMissionByVehicle(ctx.car.id)).toMatchObject({
      id: 'mission_2',
      checkpointsCleared: 1,
      startX: 207.5,
      destX: 400,
      destZ: 4,
      distanceMeters: 192.5,
    });
    expect(ctx.sys.recentEvents.map((e) => [e.type, e.missionId])).toEqual([
      ['completed', 'mission_1'],
      ['started', 'mission_2'],
    ]);
  });

  it('7.5m を超えた位置や運転者不在では通過にならない', () => {
    const far = startAdTruck();
    far.car.x = 207.51;
    far.sys.step(0.1);
    expect(far.scores.has('p1')).toBe(false);

    const empty = startAdTruck();
    empty.sys.onPlayerExitVehicle(empty.player, empty.car);
    empty.car.x = 200;
    empty.sys.step(0.1);
    expect(empty.scores.has('p1')).toBe(false);
  });

  it('次のチェックポイントまでの距離は通過位置から測る', () => {
    const ctx = startAdTruck([
      [200, 10],
      [400, 30],
    ]);
    ctx.car.x = 200;
    ctx.car.y = 12;
    ctx.sys.step(0.1);
    expect(ctx.sys.getMissionByVehicle(ctx.car.id)?.destX).toBe(400);
    expect(ctx.sys.getMissionByVehicle(ctx.car.id)?.distanceMeters).toBeCloseTo(Math.hypot(200, 18), 9);
  });

  it('次のチェックポイントが無ければ報酬付与後にミッションを終える', () => {
    const ctx = startAdTruck([[200, 0]]);
    ctx.car.x = 200;
    ctx.sys.step(0.1);
    expect(ctx.scores.get('p1')).toBe(740);
    expect(ctx.sys.getMissionByVehicle(ctx.car.id)).toBeNull();
  });

  it.each([
    [200, 400, 460],
    [500, 400, 740],
    [-5, 400, 190],
    [100, 0, 190],
  ])('通過時点の耐久度で報酬を計算する（hp=%d, maxHp=%d）', (hp, maxHp, expected) => {
    const ctx = startAdTruck();
    ctx.car.hp = hp;
    ctx.car.maxHp = maxHp;
    ctx.car.x = 200;
    ctx.sys.step(0.1);
    expect(ctx.scores.get('p1')).toBe(expected);
  });
});
