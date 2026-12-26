import { describe, expect, it } from 'vitest';
import type { PlayableWorldBounds } from '../src/domain/schema/mapSchema';
import { doorStandPoint } from './helpers/boarding';
import {
  board,
  finishNpcBoarding,
  finishNpcExits,
  makeHubNetwork,
  makeLane,
  makeLaneNetwork,
  makeMissionPort,
  type MissionContext,
  makePlayer,
} from './helpers/missionPortFixture';

/**
 * 目的地 (255, 5) だけが候補になる配達ミッションを始める。
 * @param ground 地面標高
 * @returns テスト文脈
 */
function startDelivery(ground?: (x: number, y: number, refZ?: number) => number): MissionContext {
  return board(makeMissionPort({ rows: [`R${'x'.repeat(24)}R`], ground }), 'compact', 5, 5);
}

/**
 * 配達車両を目的地へ運び、指定位置でプレイヤーを降車させる。
 * @param ctx テスト文脈
 * @param px 降車プレイヤーX
 * @param py 降車プレイヤーY
 * @param carX 降車時の車両X
 */
function exitAtDestination(ctx: MissionContext, px = 255, py = 5, carX = 255): void {
  ctx.car.x = carX;
  ctx.car.y = 5;
  ctx.player.x = px;
  ctx.player.y = py;
  ctx.player.vehicleId = null;
  ctx.sys.onPlayerExitVehicle(ctx.player, ctx.car);
}

/**
 * 配達を完了させ、NPC運転に切り替わった時点の車両の向きを返す。
 * @param dx 車両から見たプレイヤーの相対X
 * @param dy 車両から見たプレイヤーの相対Y
 * @param carAngle 降車時の車両の向き
 * @returns NPC運転へ切り替わったときの車両の向き
 */
function angleAfterDelivery(dx: number, dy: number, carAngle = 0): number | undefined {
  const ctx = startDelivery();
  ctx.car.angle = carAngle;
  exitAtDestination(ctx, 255 + dx, 5 + dy);
  ctx.sys.step(1);
  finishNpcBoarding(ctx);
  return ctx.assignedDrivers[0]?.angle;
}

/**
 * 乗車地点 (40, 0)、目的地 (400, 0) のタクシーを原点で乗車させる。
 * @param points 車線の点列
 * @param bounds セーフエリア境界
 * @returns テスト文脈
 */
function startTaxi(
  points: Array<[number, number]> = [
    [40, 0],
    [400, 0],
  ],
  bounds: PlayableWorldBounds | null = null,
): MissionContext {
  const fx = makeMissionPort({ laneNetwork: makeLaneNetwork([makeLane('l', points)]), bounds });
  return board(fx, 'taxi', 0, 0);
}

/**
 * タクシーを乗車地点で停車させ、乗客を乗せて目的地を表示させる。
 * @param ctx テスト文脈
 */
function pickUpPassenger(ctx: MissionContext): void {
  ctx.car.x = 40;
  ctx.car.y = 0;
  ctx.sys.step(0.05);
  ctx.sys.step(1);
  finishNpcBoarding(ctx);
}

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

/**
 * 指定 ID の歩行者を探す。
 * @param ctx テスト文脈
 * @param id NPC ID
 * @returns 歩行者
 */
function ped(ctx: MissionContext, id: string | null | undefined) {
  return ctx.port.pedestrians.find((p) => p.id === id);
}

describe('配達ミッション: 開始', () => {
  it('初回乗車で目的地・待機NPC・開始イベント・通知を作る', () => {
    const ctx = startDelivery((x, _y, refZ) => (refZ ?? 0) + x / 100);
    const m = ctx.sys.getMissionByVehicle(ctx.car.id);
    expect(m).toMatchObject({
      id: 'mission_2',
      mode: 'delivery',
      phase: 'driving',
      hasDestination: true,
      destX: 255,
      destY: 5,
      destYaw: 0,
      destKind: 'road',
      startX: 5,
      startY: 5,
      distanceMeters: 250,
      npcId: 'mission_npc_1',
      activePlayerId: 'p1',
      ownerId: 'p1',
      rewardPlayerId: null,
    });
    expect(m?.destZ).toBeCloseTo(2.55, 9);
    const npc = ped(ctx, 'mission_npc_1');
    expect(npc?.x).toBeCloseTo(255, 9);
    expect(npc?.y).toBeCloseTo(9.7, 9);
    expect(npc?.z).toBeCloseTo(5.1, 9);
    expect(npc?.angle).toBeCloseTo(-Math.PI / 2, 9);
    expect(npc?.missionOwnerId).toBe(ctx.car.id);
    expect(ctx.sys.recentEvents).toEqual([
      expect.objectContaining({ type: 'started', ownerId: 'p1', missionId: 'mission_2', x: 255, y: 5 }),
    ]);
    expect(ctx.port.recentHudNotices).toEqual([{ playerId: 'p1', kind: 'pickup', text: '目的地へ向かえ！' }]);
  });

  it('待機NPCは目的地脇の左右・前後のうち、ふさがっていない位置に立つ', () => {
    /**
     * NPC の立ち位置だけをふさいだときの待機NPC座標を返す
     * @param blocked ふさぐ位置の判定
     * @returns 待機NPCの座標
     */
    const at = (blocked: (x: number, y: number) => boolean) => {
      const fx = makeMissionPort({ rows: [`R${'x'.repeat(24)}R`] });
      /**
       * 半径 0.5m の判定（NPCの立ち位置）だけをふさぐ
       * @param x X座標
       * @param y Y座標
       * @param r 半径
       * @returns ふさがっていれば true
       */
      fx.blocked.fn = (x, y, r) => r === 0.5 && blocked(x, y);
      const ctx = board(fx, 'compact', 5, 5);
      const npc = ped(ctx, 'mission_npc_1');
      return [npc?.x, npc?.y];
    };
    const [x1, y1] = at((_x, y) => y > 9);
    expect(x1).toBeCloseTo(255, 9);
    expect(y1).toBeCloseTo(0.3, 9);
    const [x2, y2] = at((x) => Math.abs(x - 255) < 1e-6);
    expect(x2).toBeCloseTo(259.7, 9);
    expect(y2).toBeCloseTo(5, 9);
    const [x3, y3] = at((x) => x > 250.5);
    expect(x3).toBeCloseTo(250.3, 9);
    expect(y3).toBeCloseTo(5, 9);
    expect(at(() => true)).toEqual([255, 5]);
  });

  it('目的地が無ければミッションを作らない', () => {
    const ctx = board(makeMissionPort({ rows: ['R'] }), 'compact', 5, 5);
    expect(ctx.sys.getMissionByVehicle(ctx.car.id)).toBeNull();
    expect(ctx.port.pedestrians).toHaveLength(0);
  });

  it('対象外車両ではミッションを作らない', () => {
    const ctx = board(makeMissionPort({ rows: [`R${'x'.repeat(24)}R`] }), 'police', 5, 5);
    expect(ctx.sys.getMissionByVehicle(ctx.car.id)).toBeNull();
    expect(ctx.port.recentHudNotices).toHaveLength(0);
  });

  it('既存ミッションへ別プレイヤーが乗ると乗車者だけ更新し、目的地があれば通知する', () => {
    const ctx = startDelivery();
    const p2 = makePlayer('p2');
    ctx.sys.onPlayerEnterVehicle(p2, ctx.car);
    const m = ctx.sys.getMissionByVehicle(ctx.car.id);
    expect(m).toMatchObject({ activePlayerId: 'p2', ownerId: 'p2', destX: 255, id: 'mission_2' });
    expect(ctx.port.recentHudNotices.at(-1)).toEqual({ playerId: 'p2', kind: 'pickup', text: '目的地へ向かえ！' });
    expect(ctx.port.pedestrians).toHaveLength(1);
  });

  it('目的地が無い既存ミッションへの乗車では通知しない', () => {
    const fx = makeMissionPort({ rows: ['x'] });
    const ctx = board(fx, 'taxi', 0, 0);
    const before = ctx.port.recentHudNotices.length;
    ctx.sys.onPlayerEnterVehicle(makePlayer('p2'), ctx.car);
    expect(ctx.port.recentHudNotices).toHaveLength(before);
    expect(ctx.sys.getMissionByVehicle(ctx.car.id)?.activePlayerId).toBe('p2');
  });
});

describe('配達ミッション: 降車と到着判定', () => {
  it('目的地から 5.5m 以内で降車すると乗り込みフェーズへ進み、配達済み車両と耐久度を記録する', () => {
    const ctx = startDelivery();
    ctx.car.hp = ctx.car.maxHp / 2;
    exitAtDestination(ctx, 250, 7, 260.5);
    const m = ctx.sys.getMissionByVehicle(ctx.car.id);
    expect(m).toMatchObject({
      phase: 'boarding',
      phaseElapsedSec: 0,
      rewardPlayerId: 'p1',
      activePlayerId: null,
      avoidPlayerX: 250,
      avoidPlayerY: 7,
      lockedHpRatio: 0.5,
    });
    expect(ctx.player.deliveredVehicleIds?.has(ctx.car.id)).toBe(true);
  });

  it('5.5m を超えた位置で降車しても到着にならない', () => {
    const ctx = startDelivery();
    exitAtDestination(ctx, 255, 5, 260.51);
    expect(ctx.sys.getMissionByVehicle(ctx.car.id)).toMatchObject({ phase: 'driving', activePlayerId: null });
    expect(ctx.player.deliveredVehicleIds).toBeUndefined();
  });

  it.each([
    [300, 260, 1],
    [-10, 260, 0],
    [100, 0, 0],
  ])('耐久度比は 0〜1 に丸めて記録する（hp=%d, maxHp=%d）', (hp, maxHp, expected) => {
    const ctx = startDelivery();
    ctx.car.hp = hp;
    ctx.car.maxHp = maxHp;
    exitAtDestination(ctx);
    expect(ctx.sys.getMissionByVehicle(ctx.car.id)?.lockedHpRatio).toBe(expected);
  });

  it('乗車中でないプレイヤーの降車では乗車者を解除しない', () => {
    const ctx = startDelivery();
    ctx.sys.onPlayerExitVehicle(makePlayer('p2', 500, 500), ctx.car);
    expect(ctx.sys.getMissionByVehicle(ctx.car.id)?.activePlayerId).toBe('p1');
  });

  it('乗り込み中に別プレイヤーが降車しても報酬対象は変わらない', () => {
    const ctx = startDelivery();
    exitAtDestination(ctx);
    const p2 = makePlayer('p2', 255, 5);
    ctx.sys.onPlayerEnterVehicle(p2, ctx.car);
    ctx.sys.onPlayerExitVehicle(p2, ctx.car);
    expect(ctx.sys.getMissionByVehicle(ctx.car.id)).toMatchObject({ rewardPlayerId: 'p1', phase: 'boarding' });
    expect(p2.deliveredVehicleIds).toBeUndefined();
  });

  it('配達以外のミッションは降車で到着判定しない', () => {
    const ctx = startTaxi();
    pickUpPassenger(ctx);
    ctx.car.x = 400;
    ctx.player.vehicleId = null;
    ctx.sys.onPlayerExitVehicle(ctx.player, ctx.car);
    expect(ctx.sys.getMissionByVehicle(ctx.car.id)).toMatchObject({ phase: 'driving', rewardPlayerId: 'p1' });
  });
});

describe('配達ミッション: NPCの乗り込みと報酬', () => {
  it('NPCが車に着くと報酬を付与し、ミッションを終えてNPC運転に切り替える', () => {
    const ctx = startDelivery(() => 2);
    exitAtDestination(ctx);
    ctx.sys.clearTickEvents();
    ctx.sys.step(1);
    expect(ctx.sys.getMissionByVehicle(ctx.car.id)?.phase).toBe('boarding');
    finishNpcBoarding(ctx);
    expect(ctx.sys.getMissionByVehicle(ctx.car.id)).toBeNull();
    expect(ped(ctx, 'mission_npc_1')).toBeUndefined();
    expect(ctx.scores.get('p1')).toBe(750);
    expect(ctx.assignedDrivers).toEqual([{ vehicleId: 'car1', npcId: 'mission_npc_1', angle: expect.any(Number) }]);
    expect(ctx.port.recentScorePopups).toEqual([{ x: 255, y: 5, z: 3.2, amount: 750, category: 'mission_complete' }]);
    expect(ctx.port.recentHudNotices.at(-1)?.text).toMatch(/^ミッションクリア！ \+\$750$/);
    expect(ctx.sys.recentEvents).toEqual([
      {
        ownerId: 'p1',
        vehicleId: 'car1',
        missionId: 'mission_2',
        type: 'completed',
        x: 255,
        y: 5,
        z: 2,
        yaw: 0,
        reward: 750,
      },
    ]);
  });

  it('報酬は降車時に固定した耐久度で計算し、届けたプレイヤーへ付与する', () => {
    const ctx = startDelivery();
    ctx.car.hp = ctx.car.maxHp / 2;
    exitAtDestination(ctx);
    ctx.car.hp = ctx.car.maxHp;
    ctx.sys.onPlayerEnterVehicle(makePlayer('p2'), ctx.car);
    ctx.sys.step(1);
    finishNpcBoarding(ctx);
    expect(ctx.scores.get('p1')).toBe(470);
    expect(ctx.scores.has('p2')).toBe(false);
  });

  it('NPCは歩行速度で車へ向かい、着かなくても 4.5 秒で乗り込む', () => {
    const ctx = startDelivery((x) => x / 1000);
    exitAtDestination(ctx);
    ctx.car.x = 355;
    ctx.sys.step(1);
    const npc = ped(ctx, 'mission_npc_1');
    const dist = Math.hypot(100, -4.7);
    expect(npc?.x).toBeCloseTo(255 + (4.2 * 100) / dist, 9);
    expect(npc?.y).toBeCloseTo(9.7 - (4.2 * 4.7) / dist, 9);
    expect(npc?.z).toBeCloseTo((npc?.x ?? 0) / 1000, 9);
    expect(npc?.angle).toBeCloseTo(Math.atan2(-4.7, 100), 9);
    expect(npc?.vx).toBeCloseTo((4.2 * 100) / dist, 9);
    expect(npc?.vy).toBeCloseTo((-4.2 * 4.7) / dist, 9);
    expect(ctx.sys.getMissionByVehicle(ctx.car.id)?.phaseElapsedSec).toBe(1);
    ctx.sys.step(1);
    ctx.sys.step(1);
    ctx.sys.step(1);
    expect(ctx.sys.getMissionByVehicle(ctx.car.id)?.phase).toBe('boarding');
    ctx.sys.step(0.5);
    expect(ctx.sys.getMissionByVehicle(ctx.car.id)).toBeNull();
    expect(ctx.assignedDrivers).toHaveLength(1);
  });

  it('到着判定距離ちょうどで止まる歩行は到着とみなす', () => {
    const ctx = startDelivery();
    exitAtDestination(ctx);
    const npc = ped(ctx, 'mission_npc_1');
    const d = 1.8 + 4.2 * 0.25;
    expect(d - 4.2 * 0.25).toBe(1.8);
    Object.assign(npc ?? {}, { x: 255, y: 0 });
    ctx.car.y = -d;
    ctx.sys.step(0.25);
    expect(npc?.boarding).toMatchObject({ kind: 'enter', vehicleId: 'car1', side: 1, asPassenger: false });
  });

  it('到着判定距離より遠い位置で止まる歩行は到着としない', () => {
    const ctx = startDelivery();
    exitAtDestination(ctx);
    ctx.car.y = 5 + 4.7 - 1.9 - 4.2 * 0.5;
    ctx.sys.step(0.5);
    expect(ctx.sys.getMissionByVehicle(ctx.car.id)?.phase).toBe('boarding');
    const npc = ped(ctx, 'mission_npc_1');
    expect(npc?.y).toBeCloseTo(9.7 - 2.1, 9);
    expect(npc?.boarding).toBeNull();
  });

  it('既に到着判定距離内のNPCは歩かずに乗り込み始める', () => {
    const ctx = startDelivery();
    exitAtDestination(ctx);
    ctx.car.y = 9.7 - 1.8;
    ctx.sys.step(0.01);
    expect(ped(ctx, 'mission_npc_1')?.boarding).toMatchObject({ phase: 'moveToDoor', clock: 0 });
  });

  it('乗り込みフェーズ前は時間が経ってもNPCは歩かない', () => {
    const ctx = startDelivery();
    ctx.sys.step(10);
    expect(ped(ctx, 'mission_npc_1')?.y).toBeCloseTo(9.7, 9);
    expect(ctx.sys.getMissionByVehicle(ctx.car.id)?.phase).toBe('driving');
  });
});

describe('配達ミッション: NPC運転へ切り替える際のプレイヤー回避', () => {
  it('前方左にいるプレイヤーからは右へ、前方右からは左へ向きを逃がす', () => {
    const left = Math.atan2(1, 3);
    expect(angleAfterDelivery(3, 1)).toBeCloseTo(left - Math.PI * 0.65, 9);
    expect(angleAfterDelivery(3, -1)).toBeCloseTo(-left + Math.PI * 0.65, 9);
    expect(angleAfterDelivery(3, 0)).toBeCloseTo(-Math.PI * 0.65, 9);
  });

  it('車両の向きに対する相対角で前方 65 度以内かを判定する', () => {
    const toPlayer = 1.2;
    expect(angleAfterDelivery(3 * Math.cos(toPlayer), 3 * Math.sin(toPlayer), 1)).toBeCloseTo(
      toPlayer - Math.PI * 0.65,
      9,
    );
    expect(angleAfterDelivery(3 * Math.cos(0.8), 3 * Math.sin(0.8), 1)).toBeCloseTo(0.8 + Math.PI * 0.65, 9);
    const deg64 = (64 * Math.PI) / 180;
    const deg66 = (66 * Math.PI) / 180;
    expect(angleAfterDelivery(3 * Math.cos(deg64), 3 * Math.sin(deg64))).toBeCloseTo(deg64 - Math.PI * 0.65, 9);
    expect(angleAfterDelivery(3 * Math.cos(deg66), 3 * Math.sin(deg66))).toBe(0);
    expect(angleAfterDelivery(-3, 0)).toBe(0);
  });

  it('0.01m 未満と 8m 超のプレイヤーは避けない', () => {
    expect(angleAfterDelivery(8, 0)).toBeCloseTo(-Math.PI * 0.65, 9);
    expect(angleAfterDelivery(8.01, 0)).toBe(0);
    expect(angleAfterDelivery(0.02, 0)).toBeCloseTo(-Math.PI * 0.65, 9);
    expect(angleAfterDelivery(0.005, 0)).toBe(0);
  });

  it('ちょうど 0.01m 離れたプレイヤーは避ける', () => {
    const ctx = startDelivery();
    exitAtDestination(ctx, 0.01, 5);
    ctx.car.x = 0;
    for (let i = 0; i < 9; i++) ctx.sys.step(0.5);
    expect(ctx.assignedDrivers[0]?.angle).toBeCloseTo(-Math.PI * 0.65, 9);
  });
});

describe('配達ミッション: 失敗とキャンセル', () => {
  it.each([
    ['死亡状態', { state: 'dead' as const }],
    ['生存フラグなし', { alive: false }],
  ])('待機NPCが%sならミッション失敗となり、NPCは専用フラグを外して残す', (_label, patch) => {
    const ctx = startDelivery();
    const npc = ped(ctx, 'mission_npc_1');
    Object.assign(npc ?? {}, patch);
    ctx.sys.clearTickEvents();
    ctx.sys.step(0.1);
    expect(ctx.sys.getMissionByVehicle(ctx.car.id)).toBeNull();
    expect(ctx.sys.recentEvents).toEqual([expect.objectContaining({ type: 'failed', ownerId: 'p1' })]);
    expect(ctx.port.recentHudNotices.at(-1)).toEqual({ playerId: 'p1', kind: 'busted', text: 'ミッション失敗！' });
    expect(npc?.missionOwnerId).toBeNull();
    expect(ctx.port.pedestrians).toContain(npc);
  });

  it('待機NPCが居なくなったらミッション失敗', () => {
    const ctx = startDelivery();
    ctx.port.pedestrians.length = 0;
    ctx.sys.step(0.1);
    expect(ctx.sys.getMissionByVehicle(ctx.car.id)).toBeNull();
    expect(ctx.port.recentHudNotices.at(-1)?.kind).toBe('busted');
  });

  it('キャンセルではNPCを消し、失敗通知を出さずにキャンセルイベントを積む', () => {
    const ctx = startDelivery();
    ctx.sys.clearTickEvents();
    const notices = ctx.port.recentHudNotices.length;
    ctx.sys.cancelMission(ctx.car.id, 'cancelled');
    expect(ctx.sys.getMissionByVehicle(ctx.car.id)).toBeNull();
    expect(ctx.port.pedestrians).toHaveLength(0);
    expect(ctx.port.recentHudNotices).toHaveLength(notices);
    expect(ctx.sys.recentEvents).toEqual([
      { ownerId: 'p1', vehicleId: 'car1', missionId: 'mission_2', type: 'cancelled', x: 255, y: 5, z: 0, yaw: 0 },
    ]);
  });

  it('キャンセル時に該当NPCが居なければ他の歩行者は消さない', () => {
    const ctx = startDelivery();
    const npc = ped(ctx, 'mission_npc_1');
    ctx.port.pedestrians.length = 0;
    const other = { ...npc, id: 'other' } as NonNullable<typeof npc>;
    ctx.port.pedestrians.push(other);
    ctx.sys.cancelMission(ctx.car.id, 'cancelled');
    expect(ctx.port.pedestrians).toEqual([other]);
  });

  it('プレイヤーIDでも乗車中・所有者のミッションをキャンセルできる', () => {
    const active = startDelivery();
    active.sys.cancelMission('p1', 'cancelled');
    expect(active.sys.getMissionByVehicle(active.car.id)).toBeNull();

    const owner = startDelivery();
    owner.sys.onPlayerExitVehicle(owner.player, owner.car);
    owner.sys.cancelMission('p1', 'npc_dead');
    expect(owner.sys.getMissionByVehicle(owner.car.id)).toBeNull();
    expect(owner.sys.recentEvents.at(-1)).toMatchObject({ type: 'failed', ownerId: 'p1' });

    const none = startDelivery();
    none.sys.cancelMission('nobody', 'cancelled');
    expect(none.sys.getMissionByVehicle(none.car.id)).not.toBeNull();
  });

  it('キャンセルイベントは報酬対象 → 乗車中 → 所有者の順で宛先を決める', () => {
    const ctx = startDelivery();
    exitAtDestination(ctx);
    ctx.sys.onPlayerEnterVehicle(makePlayer('p2'), ctx.car);
    ctx.sys.cancelMission(ctx.car.id, 'cancelled');
    expect(ctx.sys.recentEvents.at(-1)?.ownerId).toBe('p1');
  });

  it('車両が消えるか爆発するとミッションをキャンセルする', () => {
    const gone = startDelivery();
    gone.port.vehicles.delete(gone.car.id);
    gone.sys.step(0.1);
    expect(gone.sys.getMissionByVehicle(gone.car.id)).toBeNull();
    expect(gone.sys.recentEvents.at(-1)?.type).toBe('cancelled');

    const exploded = startDelivery();
    exploded.car.exploded = true;
    exploded.sys.step(0.1);
    expect(exploded.sys.getMissionByVehicle(exploded.car.id)).toBeNull();
    expect(exploded.port.pedestrians).toHaveLength(0);
  });

  it('ティック冒頭でミッションイベントを消す', () => {
    const ctx = startDelivery();
    expect(ctx.sys.recentEvents).toHaveLength(1);
    ctx.sys.clearTickEvents();
    expect(ctx.sys.recentEvents).toHaveLength(0);
  });
});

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

/** タクシーの左の後席の扉の番号 */
const TAXI_REAR_LEFT = 3;
/** タクシーの右の後席の扉の番号 */
const TAXI_REAR_RIGHT = 2;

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
