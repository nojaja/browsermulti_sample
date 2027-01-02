import { beforeEach, describe, expect, it, vi } from 'vitest';
import { VEHICLES } from '../../../../../src/game-app/game/constants';
import { angleDiff } from '../../../../../src/game-app/game/npc/RoadNavigation';
import type { TrafficAvoidance } from '../../../../../src/game-app/game/npc/traffic/driving/TrafficAvoidance';
import {
  isStaticRoadBlockedAt,
  steerTowards,
  type TrafficFrameCaches,
} from '../../../../../src/game-app/game/npc/traffic/driving/TrafficSteering';
import { createVehicleActor, type VehicleActor } from '../../../../../src/game-app/game/VehicleActor';
import { ROAD_ARROW_DOWN, ROAD_ARROW_RIGHT, ROAD_ARROW_UP, TileType } from '../../../../../src/map/MapTypes';
import {
  addNpcVehicle,
  addPed,
  createAvoidance,
  createStubNpcManager,
  TrafficStubWorld,
} from '../../../../helpers/world/trafficStubWorld';

const DT = 0.1;
/** 5.5m/s の後退で前輪の最大舵角 60° まで切ったときの 1 フレームの旋回角 */
const REVERSE_TURN_STEP = (5.5 * Math.sqrt(3) * DT) / (VEHICLES.taxi.lengthMeters * 0.66);
/** 自車の位置（タイル 10,10 の中心） */
const HOME = { x: 42, y: 42 };

let world: TrafficStubWorld;
let avoidance: TrafficAvoidance;
let caches: TrafficFrameCaches;

beforeEach(() => {
  world = new TrafficStubWorld(24, 24);
  ({ avoidance, caches } = createAvoidance(world));
});

/**
 * 自車（東向きのセダン）を置く。
 * @param angle 向き
 * @returns 車両
 */
function placeCar(angle = 0): VehicleActor {
  return addNpcVehicle(world, 'me', 'taxi', HOME.x, HOME.y, angle);
}

/**
 * 自車から見た方位（自車基準の相対角）の点を障害物にする。
 * @param v 自車
 * @param relAngles 塞ぐ相対角の一覧
 */
function blockBearings(v: VehicleActor, relAngles: number[]): void {
  const ox = v.x;
  const oy = v.y;
  const base = v.angle;
  world.blockedAt = vi.fn((x, y) => {
    if (Math.hypot(x - ox, y - oy) < 1) return false;
    const bearing = Math.atan2(y - oy, x - ox);
    return relAngles.some((a) => Math.abs(angleDiff(bearing, base + a)) < 0.02);
  });
}

/**
 * 同じ状態の複製車両に steerTowards を適用し、期待される姿勢を得る。
 * @param v 元の車両（操舵前）
 * @param target 目標角
 * @param speed 速度
 * @param boost 旋回倍率
 * @returns 操舵後の複製
 */
function steeredTwin(v: VehicleActor, target: number, speed: number, boost?: number): VehicleActor {
  const twin = createVehicleActor(v.category, 'twin', undefined, v.x, v.y, v.angle);
  steerTowards(twin, target, speed, DT, boost);
  return twin;
}

describe('前方の歩行者検知と救急車の先読み距離', () => {
  it.each([
    { speed: 0, forward: 9.3, detected: true },
    { speed: 0, forward: 9.7, detected: false },
    { speed: 20, forward: 10.8, detected: true },
    { speed: 20, forward: 11.2, detected: false },
    { speed: 40, forward: 11.8, detected: true },
    { speed: 40, forward: 12.2, detected: false },
  ])('救急車（速度 $speed）は前方 $forward m の歩行者を検知: $detected', ({ speed, forward, detected }) => {
    const v = addNpcVehicle(world, 'amb', 'ambulance', HOME.x, HOME.y, 0);
    v.vx = speed;
    const m = createStubNpcManager();
    caches.sortedPedsBuf.push(addPed(m, 'p', HOME.x + forward, HOME.y));
    expect(avoidance.hasActorAhead(v)).toBe(detected);
  });

  it('通常車両は前方 5.8m の歩行者を検知する（X 範囲は先読み距離 + 0.5m）', () => {
    const v = placeCar();
    const m = createStubNpcManager();
    caches.sortedPedsBuf.push(addPed(m, 'p', HOME.x + 5.8, HOME.y));
    expect(avoidance.hasActorAhead(v)).toBe(true);
  });
});

describe('近傍車両の探索 (findBlockingVehicleNear)', () => {
  it.each([false, true])('ちょうど判定距離にいる車両は接触扱いしない（キャッシュ %s）', (cached) => {
    const v = placeCar();
    const other = addNpcVehicle(world, 'o', 'taxi', 52, 40, 0);
    caches.frameCachesReady = cached;
    if (cached) caches.sortedVehiclesBuf.push(v, other);
    expect(avoidance.findBlockingVehicleNear(v, 50, 40, 2)).toBeNull();
    expect(avoidance.findBlockingVehicleNear(v, 50.01, 40, 2)).toBe(other);
  });

  it('キャッシュ準備済みならソート済み配列だけを探索する', () => {
    const v = placeCar();
    const ghost = createVehicleActor('taxi', 'ghost', undefined, 50, 40, 0);
    caches.sortedVehiclesBuf.push(ghost);
    expect(avoidance.findBlockingVehicleNear(v, 50, 40, 2)).toBeNull();
    caches.frameCachesReady = true;
    expect(avoidance.findBlockingVehicleNear(v, 50, 40, 2)).toBe(ghost);
  });
});

describe('合流先車線の安全確認 (isLaneClearForMerge)', () => {
  it('東向きでは車線中心から東へ 0・2.5・5.5m を確認し、西側は見ない', () => {
    const v = placeCar();
    const lane = { x: 42, y: 38 };
    expect(avoidance.isLaneClearForMerge(v, lane, 0)).toBe(true);
    world.blockedAt = vi.fn((x, y) => Math.abs(x - 47.5) < 0.1 && Math.abs(y - 38) < 0.1);
    expect(avoidance.isLaneClearForMerge(v, lane, 0)).toBe(false);
    world.blockedAt = vi.fn((x, y) => Math.abs(x - 36.5) < 0.1 && Math.abs(y - 38) < 0.1);
    expect(avoidance.isLaneClearForMerge(v, lane, 0)).toBe(true);
  });

  it('合流先に他車がいれば合流しない（除外車両は無視）', () => {
    const v = placeCar();
    addNpcVehicle(world, 'o', 'taxi', 44.5, 38, 0);
    expect(avoidance.isLaneClearForMerge(v, { x: 42, y: 38 }, 0)).toBe(false);
    expect(avoidance.isLaneClearForMerge(v, { x: 42, y: 38 }, 0, 'o')).toBe(true);
  });
});

describe('経路障害物判定 (isPathBlocked)', () => {
  it('何もなければ全項目 false の結果を返す', () => {
    const v = placeCar();
    expect(avoidance.isPathBlocked(v, 0, 5.5)).toEqual({
      blocked: false,
      staticOnly: false,
      occupiedVehicleAhead: false,
      oppositeOccupiedVehicleAhead: false,
      oppositeVehicle: null,
    });
  });

  it('静的障害物は staticOnly として返し、車両関連は false', () => {
    const v = placeCar();
    blockBearings(v, [0]);
    expect(avoidance.isPathBlocked(v, 0, 5.5)).toEqual({
      blocked: true,
      staticOnly: true,
      occupiedVehicleAhead: false,
      oppositeOccupiedVehicleAhead: false,
      oppositeVehicle: null,
    });
  });

  it('maxDist より手前の固定距離 2.4m の障害物も検知する', () => {
    const v = placeCar();
    world.blockedAt = vi.fn((x) => Math.abs(x - (HOME.x + 2.4)) < 0.05);
    expect(avoidance.isPathBlocked(v, 0, 5.5).blocked).toBe(true);
  });
});

describe('新規の障害物検知（迂回方向の選択）', () => {
  it.each([
    { blocked: [0, 0.55], side: -1, target: -0.55 },
    { blocked: [0, -0.55], side: 1, target: 0.55 },
    { blocked: [0, 0.55, -0.55, 0.95], side: -1, target: -0.95 },
    { blocked: [0, 0.55, -0.55, -0.95], side: 1, target: 0.95 },
  ])('塞がれた方向 $blocked を避けて $target へ迂回する', ({ blocked, side, target }) => {
    const v = placeCar();
    // 前回の回避方向を逆にしておき、片側だけ空いているときはそちらを優先することを確かめる
    v.aiDriver!.avoidanceDir = side === 1 ? -1 : 1;
    blockBearings(v, blocked);
    expect(avoidance.tryObstacleAvoidance(v, DT, 20, null, false)).toBe(true);
    const ai = v.aiDriver!;
    expect(ai).toMatchObject({
      avoidanceMode: 'detour',
      avoidanceDir: side,
      avoidanceBaseAngle: 0,
      avoidanceTimer: 1.15,
    });
    expect(ai.avoidanceTargetAngle).toBeCloseTo(target, 9);
    expect(ai.avoidanceLaneX).toBeUndefined();
  });

  it('バック切り返しの開始で状態を変えるのはクラクション待機中だけ', () => {
    const v = placeCar();
    v.aiDriver!.state = 'pursuing';
    blockBearings(v, [0, 0.55, -0.55, 0.95, -0.95, 1.3, -1.3]);
    avoidance.tryObstacleAvoidance(v, DT, 20, null, false);
    expect(v.aiDriver).toMatchObject({ avoidanceMode: 'reverse', state: 'pursuing' });
  });

  it('迂回開始で状態を変えるのはクラクション待機中だけ', () => {
    const v = placeCar();
    v.aiDriver!.state = 'pursuing';
    blockBearings(v, [0, 0.55]);
    avoidance.tryObstacleAvoidance(v, DT, 20, null, false);
    expect(v.aiDriver).toMatchObject({ avoidanceMode: 'detour', state: 'pursuing' });
  });

  it.each([
    { label: '左の同方向車線', leftRow: true, rightRow: false, side: -1, laneY: 38 },
    { label: '右の同方向車線', leftRow: false, rightRow: true, side: 1, laneY: 46 },
  ])('通常交通は静的障害物を$labelへの車線変更で避ける', ({ leftRow, rightRow, side, laneY }) => {
    world.setRoadRow(10, 6, 16, ROAD_ARROW_RIGHT);
    if (leftRow) world.setRoadRow(9, 6, 16, ROAD_ARROW_RIGHT);
    if (rightRow) world.setRoadRow(11, 6, 16, ROAD_ARROW_RIGHT);
    const v = placeCar();
    blockBearings(v, [0]);
    avoidance.tryObstacleAvoidance(v, DT, 20, null, true);
    expect(v.aiDriver).toMatchObject({
      avoidanceMode: 'detour',
      avoidanceDir: side,
      avoidanceLaneX: 42,
      avoidanceLaneY: laneY,
    });
    expect(v.aiDriver!.avoidanceTargetAngle).toBeCloseTo(side * 0.55, 9);
  });

  it('同方向車線の外にいるときは右車線へは移らず、斜め前方へ迂回する', () => {
    world.setRoadRow(11, 6, 16, ROAD_ARROW_RIGHT);
    const v = placeCar();
    blockBearings(v, [0]);
    avoidance.tryObstacleAvoidance(v, DT, 20, null, true);
    expect(v.aiDriver).toMatchObject({ avoidanceMode: 'detour', avoidanceLaneX: undefined, avoidanceLaneY: undefined });
  });

  it.each([-1, 1] as const)('両側が空いていれば前回の回避方向 %s を使う', (dir) => {
    const v = placeCar();
    v.aiDriver!.avoidanceDir = dir;
    blockBearings(v, [0]);
    avoidance.tryObstacleAvoidance(v, DT, 20, null, false);
    expect(v.aiDriver!.avoidanceDir).toBe(dir);
    expect(v.aiDriver!.avoidanceTargetAngle).toBeCloseTo(dir * 0.55, 9);
  });

  it('迂回開始時にクラクション待機状態を巡回へ戻し、迂回角へ速度 10 で操舵する', () => {
    const v = placeCar();
    v.aiDriver!.state = 'blocked_honking';
    blockBearings(v, [0, 0.55]);
    const twin = steeredTwin(v, -0.55, 10, 2.2);
    avoidance.tryObstacleAvoidance(v, DT, 20, null, false);
    expect(v.aiDriver!.state).toBe('patrol');
    expect(v.angle).toBeCloseTo(twin.angle, 9);
    expect(v.vx).toBeCloseTo(twin.vx, 9);
  });

  it.each([
    { label: '左後方だけ空いている', blockedBack: [Math.PI + 0.6], dir: -1 },
    { label: '右後方だけ空いている', blockedBack: [Math.PI - 0.6], dir: 1 },
    { label: '両方空いている', blockedBack: [], dir: 1 },
  ])('全方向が塞がればバック切り返しを始める（$label → $dir）', ({ blockedBack, dir }) => {
    const v = placeCar();
    v.aiDriver!.state = 'blocked_honking';
    v.braking = true;
    v.throttleActive = true;
    blockBearings(v, [0, 0.55, -0.55, 0.95, -0.95, 1.3, -1.3, ...blockedBack]);
    expect(avoidance.tryObstacleAvoidance(v, DT, 10, null, false)).toBe(true);
    const ai = v.aiDriver!;
    expect(ai).toMatchObject({ avoidanceMode: 'reverse', avoidanceDir: dir, avoidanceTimer: 0.9, state: 'patrol' });
    const angle = dir * REVERSE_TURN_STEP;
    expect(v.angle).toBeCloseTo(angle, 9);
    expect(v.vx).toBeCloseTo(-Math.cos(angle) * 5.5, 9);
    expect(v.vy).toBeCloseTo(-Math.sin(angle) * 5.5, 9);
    expect(v.braking).toBe(false);
    expect(v.throttleActive).toBe(false);
  });

  it.each([
    { maxSpd: 20, backBlocked: false, speed: 7.5 },
    { maxSpd: 20, backBlocked: true, speed: 0 },
  ])('後退速度は maxSpd×0.55 と 7.5 の小さい方、真後ろが塞がれば 0 ($maxSpd, $backBlocked)', (c) => {
    const v = placeCar();
    blockBearings(v, [0, 0.55, -0.55, 0.95, -0.95, 1.3, -1.3, ...(c.backBlocked ? [Math.PI] : [])]);
    avoidance.tryObstacleAvoidance(v, DT, c.maxSpd, null, false);
    expect(Math.hypot(v.vx, v.vy)).toBeCloseTo(c.speed, 9);
  });

  it('前方が空いていれば回避状態を解除して false を返す', () => {
    const v = placeCar();
    Object.assign(v.aiDriver!, {
      blockedTime: 2,
      avoidanceMode: 'reverse',
      avoidanceTimer: 0,
      avoidanceLaneX: 1,
      avoidanceLaneY: 2,
    });
    expect(avoidance.tryObstacleAvoidance(v, DT, 20, null, false)).toBe(false);
    expect(v.aiDriver).toMatchObject({
      blockedTime: 0,
      avoidanceMode: 'none',
      avoidanceLaneX: undefined,
      avoidanceLaneY: undefined,
    });
  });

  it('迂回モードでもタイマー 0 なら新規判定に戻る', () => {
    const v = placeCar();
    Object.assign(v.aiDriver!, { avoidanceMode: 'detour', avoidanceTimer: 0 });
    expect(avoidance.tryObstacleAvoidance(v, DT, 20, null, false)).toBe(false);
    expect(v.aiDriver!.avoidanceMode).toBe('none');
  });

  it('AI 運転者がいなければ何もしない', () => {
    const v = addNpcVehicle(world, 'x', 'taxi', HOME.x, HOME.y, 0, null);
    blockBearings(v, [0]);
    expect(avoidance.tryObstacleAvoidance(v, DT, 20, null, false)).toBe(false);
  });
});

describe('通常交通のクラクション待機', () => {
  it.each([
    { start: 0, dt: 0.1, honking: true },
    { start: 1.0, dt: 0.2, honking: false },
  ])('乗員のいる先行車には停止して待つ（経過 $start + $dt 秒 → クラクション $honking）', ({ start, dt, honking }) => {
    const v = placeCar();
    v.vx = 10;
    v.aiDriver!.blockedTime = start;
    addNpcVehicle(world, 'lead', 'taxi', HOME.x + 2.4, HOME.y, 0);
    expect(avoidance.tryObstacleAvoidance(v, dt, 20, null, true)).toBe(true);
    expect(v.aiDriver!.state).toBe('blocked_honking');
    expect(v.honking).toBe(honking);
    expect(v.braking).toBe(true);
    expect(v.vx).toBe(0);
    expect(v.aiDriver!.avoidanceMode).toBe('none');
  });

  it.each([
    { start: 0, waits: true },
    { start: 0.75, waits: false },
  ])('無人の車両には 0.85 秒までクラクションで待つ（経過 $start 秒）', ({ start, waits }) => {
    const v = placeCar();
    v.vx = 10;
    v.vy = 10;
    v.aiDriver!.blockedTime = start;
    addNpcVehicle(world, 'empty', 'taxi', HOME.x + 2.4, HOME.y, 0).driverId = null;
    avoidance.tryObstacleAvoidance(v, DT, 20, null, true);
    if (waits) {
      expect(v.aiDriver!.state).toBe('blocked_honking');
      expect(v.honking).toBe(true);
      expect(v.braking).toBe(true);
      expect(v.vx).toBeCloseTo(3, 9);
      expect(v.vy).toBeCloseTo(3, 9);
    } else {
      expect(v.aiDriver!.avoidanceMode).toBe('detour');
    }
  });

  it('静的障害物や緊急車両（待機なし）はクラクション待機せずに迂回する', () => {
    const v = placeCar();
    blockBearings(v, [0]);
    avoidance.tryObstacleAvoidance(v, DT, 20, null, true);
    expect(v.aiDriver!.avoidanceMode).toBe('detour');

    const w = addNpcVehicle(world, 'w', 'taxi', 10, 80, 0);
    w.honking = false;
    addNpcVehicle(world, 'empty', 'taxi', 12.4, 80, 0).driverId = null;
    avoidance.tryObstacleAvoidance(w, DT, 20, null, false);
    expect(w.aiDriver!.state).toBe('patrol');
    expect(w.honking).toBe(false);
    expect(w.aiDriver!.avoidanceMode).toBe('detour');
  });
});

describe('対向車と正面対向したとき', () => {
  /**
   * 自車の前方 2.4m に対向車（NPC・乗員あり）を置く。
   * @returns 対向車
   */
  const placeOncoming = (): VehicleActor => addNpcVehicle(world, 'zz', 'taxi', HOME.x + 2.4, HOME.y, Math.PI);

  it('通常交通は右側の空いた斜め前方へ迂回し、クラクション待機はしない', () => {
    const v = placeCar();
    v.honking = false;
    placeOncoming();
    blockBearings(v, [0.55, 0.95]);
    avoidance.tryObstacleAvoidance(v, DT, 20, null, true);
    expect(v.aiDriver).toMatchObject({
      avoidanceMode: 'detour',
      avoidanceDir: 1,
      avoidanceLaneX: undefined,
      state: 'patrol',
    });
    expect(v.aiDriver!.avoidanceTargetAngle).toBeCloseTo(1.3, 9);
    expect(v.honking).toBe(false);
  });

  it('右側に同方向車線があればその車線中心へ迂回する', () => {
    const v = placeCar();
    world.setRoadRow(10, 8, 14, ROAD_ARROW_RIGHT);
    world.setRoadRow(11, 8, 14, ROAD_ARROW_RIGHT);
    v.honking = false;
    placeOncoming();
    avoidance.tryObstacleAvoidance(v, DT, 20, null, true);
    expect(v.aiDriver).toMatchObject({
      avoidanceMode: 'detour',
      avoidanceDir: 1,
      avoidanceLaneX: 42,
      avoidanceLaneY: 46,
      state: 'patrol',
    });
    expect(v.honking).toBe(false);
  });

  /**
   * 右前方をすべて塞いで、譲り合い判定まで進める。
   * @param v 自車
   * @param extra 追加で塞ぐ相対角
   */
  const blockRightSide = (v: VehicleActor, extra: number[] = []): void => {
    blockBearings(v, [0.55, 0.95, 1.3, -0.55, -0.95, -1.3, ...extra]);
  };

  it.each([
    { start: 0, honking: true },
    { start: 0.9, honking: false },
  ])('相手が後退中なら自車は停止して待つ（経過 $start 秒 → クラクション $honking）', ({ start, honking }) => {
    const v = placeCar();
    v.vx = 10;
    v.aiDriver!.blockedTime = start;
    placeOncoming().aiDriver!.avoidanceMode = 'reverse';
    blockRightSide(v);
    avoidance.tryObstacleAvoidance(v, DT, 20, null, true);
    expect(v.aiDriver!.state).toBe('blocked_honking');
    expect(v.honking).toBe(honking);
    expect(v.vx).toBe(0);
    expect(v.aiDriver!.avoidanceMode).toBe('none');
  });

  it('相手がプレイヤー運転なら、ID の大小に関係なく自車がバックして譲る', () => {
    const v = addNpcVehicle(world, 'zzz', 'taxi', HOME.x, HOME.y, 0);
    v.aiDriver!.blockedTime = 1;
    const other = placeOncoming();
    other.isNpc = false;
    other.driverId = 'player';
    blockRightSide(v);
    avoidance.tryObstacleAvoidance(v, DT, 20, null, true);
    expect(v.aiDriver!.avoidanceMode).toBe('reverse');
  });

  it.each([
    { label: '自車の後ろだけ空いている', meBack: true, otherBack: false, myId: 'zzz', yields: true },
    { label: '相手の後ろだけ空いている', meBack: false, otherBack: true, myId: 'a', yields: false },
    { label: '両方空いていれば ID の小さい方', meBack: true, otherBack: true, myId: 'a', yields: true },
    { label: '両方空いていて ID が大きい', meBack: true, otherBack: true, myId: 'zzz', yields: false },
  ])('後退余地で譲る側を決める: $label', ({ meBack, otherBack, myId, yields }) => {
    const v = addNpcVehicle(world, myId, 'taxi', HOME.x, HOME.y, 0);
    v.aiDriver!.blockedTime = 1;
    const other = placeOncoming();
    const blockedBehind: Array<{ x: number; y: number }> = [];
    if (!meBack) blockedBehind.push({ x: HOME.x - 3, y: HOME.y });
    if (!otherBack) blockedBehind.push({ x: other.x + 3, y: other.y });
    const ahead = new Set([0.55, 0.95, 1.3, -0.55, -0.95, -1.3]);
    world.blockedAt = vi.fn((x, y) => {
      if (blockedBehind.some((p) => Math.hypot(x - p.x, y - p.y) < 0.05)) return true;
      if (Math.hypot(x - HOME.x, y - HOME.y) < 1) return false;
      const bearing = Math.atan2(y - HOME.y, x - HOME.x);
      return [...ahead].some((a) => Math.abs(angleDiff(bearing, a)) < 0.02);
    });
    avoidance.tryObstacleAvoidance(v, DT, 20, null, true);
    expect(v.aiDriver!.avoidanceMode).toBe(yields ? 'reverse' : 'none');
    expect(v.aiDriver!.state).toBe(yields ? 'patrol' : 'blocked_honking');
  });
});

describe('継続中の回避', () => {
  it('バック切り返しはタイマーを減らしながら続け、満了で道路復帰へ移る', () => {
    const v = placeCar();
    Object.assign(v.aiDriver!, { avoidanceMode: 'reverse', avoidanceTimer: 0.5, avoidanceDir: -1, blockedTime: 3 });
    expect(avoidance.tryObstacleAvoidance(v, DT, 10, null, false)).toBe(true);
    expect(v.aiDriver!.avoidanceTimer).toBeCloseTo(0.4, 9);
    expect(v.aiDriver!.avoidanceMode).toBe('reverse');
    expect(v.angle).toBeCloseTo(-REVERSE_TURN_STEP, 9);
    v.aiDriver!.avoidanceTimer = 0.05;
    avoidance.tryObstacleAvoidance(v, DT, 10, null, false);
    expect(v.aiDriver).toMatchObject({ avoidanceTimer: 0, avoidanceMode: 'none', blockedTime: 0, roadAlignTimer: 2 });
  });

  /**
   * 迂回中の状態を設定する。
   * @param v 車両
   * @param timer 残りタイマー
   * @param extra 追加の状態
   */
  const setDetour = (v: VehicleActor, timer: number, extra: Record<string, unknown> = {}): void => {
    Object.assign(v.aiDriver!, {
      avoidanceMode: 'detour',
      avoidanceTimer: timer,
      avoidanceDir: 1,
      avoidanceBaseAngle: 0,
      avoidanceTargetAngle: 0.6,
      blockedTime: 3,
      ...extra,
    });
  };

  it('タイマーが十分残っていれば迂回角へ速度 10 で操舵し、迂回を続ける', () => {
    const v = placeCar();
    setDetour(v, 1.0);
    const twin = steeredTwin(v, 0.6, 10, 2.2);
    expect(avoidance.tryObstacleAvoidance(v, DT, 20, null, false)).toBe(true);
    expect(v.angle).toBeCloseTo(twin.angle, 9);
    expect(v.vx).toBeCloseTo(twin.vx, 9);
    expect(v.aiDriver).toMatchObject({ avoidanceMode: 'detour', blockedTime: 3 });
    expect(v.aiDriver!.avoidanceTimer).toBeCloseTo(0.9, 9);
  });

  it('残り 0.35 秒未満で元の進路が空いていれば元の向きへ戻す', () => {
    const v = placeCar(0.6);
    setDetour(v, 0.3);
    const twin = steeredTwin(v, 0, 10);
    avoidance.tryObstacleAvoidance(v, DT, 20, null, false);
    expect(v.angle).toBeCloseTo(twin.angle, 9);
    expect(v.vy).toBeCloseTo(twin.vy, 9);
    expect(v.aiDriver!.avoidanceMode).toBe('detour');
  });

  it('残り 0.35 秒未満でも元の進路が塞がれていれば迂回角を保つ', () => {
    const v = placeCar();
    setDetour(v, 0.3);
    blockBearings(v, [0]);
    const twin = steeredTwin(v, 0.6, 10, 2.2);
    avoidance.tryObstacleAvoidance(v, DT, 20, null, false);
    expect(v.angle).toBeCloseTo(twin.angle, 9);
  });

  it.each([
    { label: '元の進路へ戻る', timer: 0.05, blocked: [] as number[] },
    { label: '迂回角を進む', timer: 0.05, blocked: [0] },
  ])('タイマー満了で回避を終えて道路復帰へ移る（$label）', ({ timer, blocked }) => {
    const v = placeCar(0.6);
    setDetour(v, timer, { avoidanceLaneX: 1, avoidanceLaneY: 2 });
    blockBearings(
      v,
      blocked.map((a) => a - 0.6),
    );
    avoidance.tryObstacleAvoidance(v, DT, 20, null, false);
    expect(v.aiDriver).toMatchObject({
      avoidanceMode: 'none',
      avoidanceLaneX: undefined,
      avoidanceLaneY: undefined,
      blockedTime: 0,
      roadAlignTimer: 2,
    });
  });

  it('迂回角も塞がれたら別の空き方向へ速度 9 で切り替える', () => {
    const v = placeCar();
    setDetour(v, 1.0, { avoidanceTargetAngle: 0.55 });
    blockBearings(v, [0, 0.55]);
    const twin = steeredTwin(v, -0.55, 9, 2.2);
    avoidance.tryObstacleAvoidance(v, DT, 20, null, false);
    expect(v.aiDriver).toMatchObject({ avoidanceMode: 'detour', avoidanceDir: -1 });
    expect(v.aiDriver!.avoidanceTargetAngle).toBeCloseTo(-0.55, 9);
    expect(v.angle).toBeCloseTo(twin.angle, 9);
    expect(v.vx).toBeCloseTo(twin.vx, 9);
  });

  it.each([
    { heading: 1.0, mode: 'detour' },
    { heading: 1.1, mode: 'reverse' },
    { heading: -1.1, mode: 'detour' },
  ])('迂回し直す向きが開始時から 90° を超えるならバックする（現在の向き $heading → $mode）', ({ heading, mode }) => {
    const v = placeCar(heading);
    setDetour(v, 1.0, { avoidanceTargetAngle: heading });
    blockBearings(v, [0, -0.55]);
    avoidance.tryObstacleAvoidance(v, DT, 10, null, false);
    expect(v.aiDriver!.avoidanceMode).toBe(mode);
  });

  it('空き方向がなければバック切り返しへ移る', () => {
    const v = placeCar();
    setDetour(v, 1.0, { avoidanceDir: -1, avoidanceLaneX: 1, avoidanceLaneY: 2 });
    blockBearings(v, [0, 0.6, 0.55, -0.55, 0.95, -0.95, 1.3, -1.3]);
    avoidance.tryObstacleAvoidance(v, DT, 10, null, false);
    expect(v.aiDriver).toMatchObject({
      avoidanceMode: 'reverse',
      avoidanceTimer: 0.9,
      avoidanceDir: -1,
      avoidanceLaneX: undefined,
    });
    expect(v.vx).toBeLessThan(0);
  });

  it('記録済みの迂回角がなければ現在角 + 左右符号 × 0.65 へ向かう', () => {
    const v = placeCar(0.3);
    setDetour(v, 2.0, { avoidanceDir: -1, avoidanceTargetAngle: undefined });
    // dt 0.5 なら最大旋回量（2.8 × 2.2 × 0.5）が角度差 0.65 の 3 倍を上回り、操舵量がそのまま現れる
    avoidance.tryObstacleAvoidance(v, 0.5, 20, null, false);
    expect(v.angle).toBeCloseTo(0.3 - 0.65 * 3, 9);
  });

  it('通常交通は合流先車線の中心線上 4.5m 先を目指す（目標の向きなら操舵しない）', () => {
    const target = Math.atan2(46 - 43, 40 + 4 + 4.5 - 44);
    const v = addNpcVehicle(world, 'me', 'taxi', 44, 43, target);
    setDetour(v, 1.0, { avoidanceLaneX: 40, avoidanceLaneY: 46 });
    avoidance.tryObstacleAvoidance(v, DT, 20, null, true);
    expect(v.angle).toBeCloseTo(target, 9);
  });

  it('合流先車線の基準は回避開始時の向きで、斜めの基準でも中心線へ射影する', () => {
    const base = Math.PI / 2;
    const proj = 44 - 40;
    const target = Math.atan2(40 + proj + 4.5 - 44, 38 - 41);
    const v = addNpcVehicle(world, 'me', 'taxi', 41, 44, target);
    setDetour(v, 1.0, { avoidanceBaseAngle: base, avoidanceLaneX: 38, avoidanceLaneY: 40 });
    avoidance.tryObstacleAvoidance(v, DT, 20, null, true);
    expect(v.angle).toBeCloseTo(target, 9);
  });

  it('残りがちょうど 0.35 秒になったフレームは、まだ迂回角を保つ', () => {
    const v = placeCar();
    setDetour(v, 0.45);
    const twin = steeredTwin(v, 0.6, 10, 2.2);
    avoidance.tryObstacleAvoidance(v, DT, 20, null, false);
    expect(v.aiDriver!.avoidanceTimer).toBe(0.35);
    expect(v.angle).toBeCloseTo(twin.angle, 9);
  });

  it('回避モードなしではタイマーが残っていても継続処理をしない', () => {
    const v = placeCar();
    Object.assign(v.aiDriver!, { avoidanceMode: 'none', avoidanceTimer: 0.5, avoidanceTargetAngle: 0.6 });
    expect(avoidance.tryObstacleAvoidance(v, DT, 20, null, false)).toBe(false);
    expect(v.angle).toBe(0);
  });
});

describe('道路への向き復帰', () => {
  it('信号のない交差点扱いで、分岐の先頭候補ではなく直進方向へ合わせる', () => {
    const v = placeCar(Math.PI / 2 + 0.05);
    world.setRoad(10, 10, ROAD_ARROW_RIGHT | ROAD_ARROW_DOWN);
    expect(avoidance.alignVehicleToNearestRoad(v, DT, 20)).toBe(false);
  });

  it('マップ左端の列（X = 0）の道路上でも向きを合わせる', () => {
    const v = addNpcVehicle(world, 'me', 'taxi', world.center(0), world.center(5), 0);
    world.setRoad(0, 5, ROAD_ARROW_DOWN);
    expect(avoidance.alignVehicleToNearestRoad(v, DT, 20)).toBe(true);
    expect(v.angle).toBeGreaterThan(0);
  });

  it('信号のない交差点として直進方向へ合わせる（分岐候補があっても直進を選ぶ）', () => {
    const v = placeCar(0.05);
    world.setRoad(10, 10, ROAD_ARROW_UP | ROAD_ARROW_RIGHT);
    v.aiDriver!.roadAlignTimer = 1;
    expect(avoidance.alignVehicleToNearestRoad(v, DT, 20)).toBe(false);
    expect(v.aiDriver!.roadAlignTimer).toBe(0);
  });

  it('マップ左外の車両は、行の回り込み先にある道路を現在地とみなさない', () => {
    const v = addNpcVehicle(world, 'me', 'taxi', -2, world.center(5), 0);
    world.setRoad(world.map.width - 1, 4, ROAD_ARROW_DOWN);
    v.aiDriver!.roadAlignTimer = 1;
    expect(avoidance.alignVehicleToNearestRoad(v, DT, 20)).toBe(false);
    expect(v.angle).toBe(0);
  });

  it('マップ右外の車両は、次の行の先頭にある道路を現在地とみなさない', () => {
    const v = addNpcVehicle(world, 'me', 'taxi', world.map.width * 4 + 2, world.center(5), 0);
    world.setRoad(0, 6, ROAD_ARROW_DOWN);
    expect(avoidance.alignVehicleToNearestRoad(v, DT, 20)).toBe(false);
    expect(v.angle).toBe(0);
  });

  it('同じリング・同じ距離の候補では先に見つかった（北側の）道路へ向かう', () => {
    const v = placeCar(-Math.PI / 2);
    world.setRoad(10, 8);
    world.setRoad(10, 12);
    avoidance.alignVehicleToNearestRoad(v, DT, 20);
    expect(v.angle).toBeCloseTo(-Math.PI / 2, 9);
  });

  it('最寄り道路タイルの中心へ正確に向かう', () => {
    const target = Math.atan2(world.center(8) - HOME.y, world.center(12) - HOME.x);
    const v = placeCar(target);
    world.setRoad(12, 8);
    avoidance.alignVehicleToNearestRoad(v, DT, 20);
    expect(v.angle).toBeCloseTo(target, 9);
    expect(v.vx).toBeCloseTo(Math.cos(target) * 11, 9);
  });

  it('同じリング上では自車からの距離が短い道路を選ぶ', () => {
    const v = placeCar(0);
    world.setRoad(8, 8);
    world.setRoad(12, 10);
    avoidance.alignVehicleToNearestRoad(v, DT, 20);
    expect(v.angle).toBeCloseTo(0, 9);
  });
});

describe('交通の操舵と静的障害物（TrafficSteering）', () => {
  it('steerTowards は既定で角度差の 3 倍を操舵量にする', () => {
    const v = createVehicleActor('taxi', 's', undefined, 0, 0, 0);
    steerTowards(v, 0.001, 5, 1);
    expect(v.angle).toBeCloseTo(0.003, 12);
  });

  it.each([
    { from: TileType.ROAD, to: TileType.SIDEWALK, blocked: true },
    { from: TileType.ROAD, to: TileType.PARK, blocked: true },
    { from: TileType.SIDEWALK, to: TileType.SIDEWALK, blocked: false },
    { from: TileType.PARK, to: TileType.SIDEWALK, blocked: false },
    { from: TileType.SIDEWALK, to: TileType.PARK, blocked: false },
  ])('救急車は車道から歩道・公園へ乗り上げない（$from → $to: $blocked）', ({ from, to, blocked }) => {
    world.setTile(10, 10, from);
    world.setTile(11, 10, to);
    const amb = addNpcVehicle(world, 'amb', 'ambulance', HOME.x, HOME.y, 0);
    expect(isStaticRoadBlockedAt(world.asWorld(), amb, world.center(11), HOME.y)).toBe(blocked);
    const car = placeCar();
    expect(isStaticRoadBlockedAt(world.asWorld(), car, world.center(11), HOME.y)).toBe(false);
  });
});
