import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { VEHICLES } from '../../../../../src/game-app/game/constants';
import { TrafficAvoidance } from '../../../../../src/game-app/game/npc/traffic/driving/TrafficAvoidance';
import type { TrafficFrameCaches } from '../../../../../src/game-app/game/npc/traffic/driving/TrafficSteering';
import { ROAD_ARROW_RIGHT, TileType } from '../../../../../src/map/MapTypes';
import { createMinimalTestWorld } from '../../../../helpers/world/testMapProject';

describe('交通 NPC の進路上の障害物判定', () => {
  let world: ReturnType<typeof createMinimalTestWorld>;
  let caches: TrafficFrameCaches;
  let avoidance: TrafficAvoidance;

  beforeAll(() => {
    world = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
  });

  beforeEach(() => {
    world.players.clear();
    world.vehicles.clear();
    world.npcManager.pedestrians.length = 0;
    caches = { sirenVehiclesBuf: [], sortedVehiclesBuf: [], sortedPedsBuf: [], frameCachesReady: false };
    avoidance = new TrafficAvoidance(world, caches);
  });

  it.each([
    { forward: 4, lateral: 0, height: 1.5, alive: true, inVehicle: false, detected: true },
    { forward: 4, lateral: 0, height: 1.51, alive: true, inVehicle: false, detected: false },
    { forward: 4, lateral: 0, height: 0, alive: false, inVehicle: false, detected: false },
    { forward: 4, lateral: 0, height: 0, alive: true, inVehicle: true, detected: false },
    { forward: 0.5, lateral: 0, height: 0, alive: true, inVehicle: false, detected: false },
    { forward: 6, lateral: 0, height: 0, alive: true, inVehicle: false, detected: false },
    { forward: 4, lateral: 1.5, height: 0, alive: true, inVehicle: false, detected: false },
  ])('前方 $forward m、横 $lateral m、高さ $height m のプレイヤーを判定する ($alive, $inVehicle)', (scenario) => {
    const vehicle = world.spawnVehicle('taxi', 80, 80, 0);
    const player = world.addPlayer('player', 'Player', false);
    Object.assign(player, {
      x: vehicle.x + scenario.forward,
      y: vehicle.y + scenario.lateral,
      z: vehicle.z + scenario.height,
      alive: scenario.alive,
      vehicleId: scenario.inVehicle ? vehicle.id : null,
    });
    expect(avoidance.hasActorAhead(vehicle)).toBe(scenario.detected);
  });

  it.each([
    { heading: 0, x: 84, y: 80, detected: true },
    { heading: 0, x: 84, y: 82, detected: false },
    { heading: Math.PI / 4, x: 83, y: 83, detected: true },
    { heading: Math.PI / 4, x: 83, y: 77, detected: false },
  ])('ソート済みの歩行者を車両の向き $heading に沿って検知する ($x, $y)', ({ heading, x, y, detected }) => {
    const vehicle = world.spawnVehicle('taxi', 80, 80, heading);
    caches.sortedPedsBuf.push(
      world.npcManager.spawnPedestrian('civilian', 60, 80),
      world.npcManager.spawnPedestrian('civilian', x, y),
      world.npcManager.spawnPedestrian('civilian', 100, 80),
    );
    expect(avoidance.hasActorAhead(vehicle)).toBe(detected);
  });

  it.each([
    { cached: false, offsetX: 1, offsetY: 1, detected: true },
    { cached: true, offsetX: 1, offsetY: 1, detected: true },
    { cached: false, offsetX: 1.5, offsetY: 1.5, detected: false },
    { cached: true, offsetX: 1.5, offsetY: 1.5, detected: false },
    { cached: false, offsetX: 0, offsetY: 2, detected: false },
    { cached: true, offsetX: 0, offsetY: 2, detected: false },
  ])('自車と除外車両を除いた半径内の車両を探す ($cached, $offsetX, $offsetY)', (scenario) => {
    const vehicle = world.spawnVehicle('taxi', 80, 80, 0);
    const excluded = world.spawnVehicle('taxi', 80, 80, Math.PI);
    const other = world.spawnVehicle('taxi', 80 + scenario.offsetX, 80 + scenario.offsetY, 0);
    caches.frameCachesReady = scenario.cached;
    if (scenario.cached) caches.sortedVehiclesBuf.push(vehicle, excluded, other);

    expect(avoidance.findBlockingVehicleNear(vehicle, 80, 80, 2, excluded.id)).toBe(scenario.detected ? other : null);
  });

  it.each([
    { blockX: 80, blockY: 80, clear: false },
    { blockX: 80, blockY: 82.5, clear: false },
    { blockX: 80, blockY: 85.5, clear: false },
    { blockX: 80, blockY: 75, clear: true },
  ])('北から南へ向かう合流先で障害物を判定する ($blockX, $blockY)', ({ blockX, blockY, clear }) => {
    const vehicle = world.spawnVehicle('taxi', 75, 80, Math.PI / 2);
    const collision = vi
      .spyOn(world, 'isPointBlocked')
      .mockImplementation((x, y) => Math.hypot(x - blockX, y - blockY) < 0.5);
    try {
      expect(avoidance.isLaneClearForMerge(vehicle, { x: 80, y: 80 }, Math.PI / 2)).toBe(clear);
    } finally {
      collision.mockRestore();
    }
  });

  it('短い経路の終点を検査し、探索距離を越えた障害物は無視する', () => {
    const vehicle = world.spawnVehicle('taxi', 80, 80, 0);
    const collision = vi.spyOn(world, 'isPointBlocked');
    try {
      collision.mockImplementation((x) => Math.abs(x - 84) < 0.1);
      expect(avoidance.isPathBlocked(vehicle, 0, 3).blocked).toBe(false);
      collision.mockImplementation((x) => Math.abs(x - 83) < 0.1);
      expect(avoidance.isPathBlocked(vehicle, 0, 3)).toMatchObject({ blocked: true, staticOnly: true });
    } finally {
      collision.mockRestore();
    }
  });

  it.each([
    { heading: 0, occupied: true, opposite: false },
    { heading: Math.PI * 0.6 - 0.01, occupied: true, opposite: false },
    { heading: Math.PI * 0.6 + 0.01, occupied: true, opposite: true },
    { heading: Math.PI, occupied: true, opposite: true },
    { heading: Math.PI, occupied: false, opposite: false },
  ])('進路を塞ぐ車両の向きと乗員を判定する ($heading, $occupied)', ({ heading, occupied, opposite }) => {
    const vehicle = world.spawnVehicle('taxi', 80, 80, 0);
    const blocker = world.spawnVehicle('taxi', 83, 80, heading);
    blocker.driverId = occupied ? 'driver' : null;

    expect(avoidance.isPathBlocked(vehicle, 0, 3)).toEqual({
      blocked: true,
      staticOnly: false,
      occupiedVehicleAhead: occupied,
      oppositeOccupiedVehicleAhead: opposite,
      oppositeVehicle: opposite ? blocker : null,
    });
    expect(avoidance.isPathBlocked(vehicle, 0, 3, blocker.id).blocked).toBe(false);
  });
});

describe('回避後の道路への復帰 (alignVehicleToNearestRoad)', () => {
  let world: ReturnType<typeof createMinimalTestWorld>;
  let avoidance: TrafficAvoidance;
  let ts: number;
  const DT = 0.01;

  beforeAll(() => {
    world = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    ts = world.map.tileSize;
  });

  beforeEach(() => {
    world.vehicles.clear();
    world.map.tiles.fill(TileType.PARK);
    world.map.roadArrows.fill(0);
    world.map.tunnelBlockers.fill(0);
    avoidance = new TrafficAvoidance(world, {
      sirenVehiclesBuf: [],
      sortedVehiclesBuf: [],
      sortedPedsBuf: [],
      frameCachesReady: false,
    });
  });

  /**
   * タイルを道路にする
   * @param tx タイルX
   * @param ty タイルY
   * @param arrow 道路矢印ビット
   * @param tunnel トンネル遮断値
   */
  const setRoad = (tx: number, ty: number, arrow = 0, tunnel = 0): void => {
    const i = ty * world.map.width + tx;
    world.map.tiles[i] = TileType.ROAD;
    world.map.roadArrows[i] = arrow;
    world.map.tunnelBlockers[i] = tunnel;
  };

  /**
   * 指定タイルの中心に、道路復帰タイマー付きの NPC 車両を置く
   * @param tx タイルX
   * @param ty タイルY
   * @param angle 向き
   * @returns 車両
   */
  const placeVehicle = (tx: number, ty: number, angle: number) => {
    const v = world.npcManager.spawnNpcVehicle('taxi', 0, 0, angle);
    v.x = (tx + 0.5) * ts;
    v.y = (ty + 0.5) * ts;
    v.angle = angle;
    v.vx = 0;
    v.vy = 0;
    if (v.aiDriver) v.aiDriver.roadAlignTimer = 1;
    return v;
  };

  /**
   * 1 フレームで曲がれる最大角（旋回性能と、前輪の最大舵角 60° の小さい方）
   * @param boost 旋回倍率
   * @param speed 走る速さ [m/s]
   * @returns 角度 [rad]
   */
  const turnStep = (boost: number, speed = 11): number =>
    Math.min(VEHICLES.taxi.turnRate * boost, (speed * Math.sqrt(3)) / (VEHICLES.taxi.lengthMeters * 0.66)) * DT;

  it.each([
    { maxSpd: 20, speed: 11 },
    { maxSpd: 5, speed: 5 },
  ])('道路上で矢印とずれていれば矢印の向きへ曲げ、速度は 11 と maxSpd の小さい方 ($maxSpd)', ({ maxSpd, speed }) => {
    const v = placeVehicle(10, 10, 0.5);
    setRoad(10, 10, ROAD_ARROW_RIGHT);
    expect(avoidance.alignVehicleToNearestRoad(v, DT, maxSpd)).toBe(true);
    expect(v.angle).toBeCloseTo(0.5 - turnStep(2.0, speed), 9);
    expect(Math.hypot(v.vx, v.vy)).toBeCloseTo(speed, 9);
    expect(v.aiDriver?.roadAlignTimer).toBe(1);
  });

  it.each([
    { angle: 0.1, arrow: ROAD_ARROW_RIGHT },
    { angle: -0.11, arrow: ROAD_ARROW_RIGHT },
    { angle: 1.0, arrow: 0 },
  ])('道路上で向きが合っている（または矢印なし）なら復帰を終える ($angle, $arrow)', ({ angle, arrow }) => {
    const v = placeVehicle(10, 10, angle);
    setRoad(10, 10, arrow);
    expect(avoidance.alignVehicleToNearestRoad(v, DT, 20)).toBe(false);
    expect(v.aiDriver?.roadAlignTimer).toBe(0);
    expect(v.angle).toBe(angle);
    expect(v.vx).toBe(0);
  });

  it('道路外では最寄りの道路タイル中心へ向かい、速度は 11 に抑える', () => {
    const v = placeVehicle(10, 10, 0);
    setRoad(10, 8); // 北に 2 タイル（距離 2）
    setRoad(13, 10); // 東に 3 タイル（遠い）
    expect(avoidance.alignVehicleToNearestRoad(v, DT, 30)).toBe(true);
    expect(v.angle).toBeCloseTo(-turnStep(2.2), 9);
    expect(Math.hypot(v.vx, v.vy)).toBeCloseTo(11, 9);
    expect(v.aiDriver?.roadAlignTimer).toBe(1);
  });

  it('同じ距離のリングでは自車に近い道路タイルを選ぶ', () => {
    const v = placeVehicle(10, 10, 0);
    v.y = 10.9 * ts; // タイル内で南寄り
    setRoad(10, 8); // 北（遠い）
    setRoad(10, 12); // 南（近い）
    expect(avoidance.alignVehicleToNearestRoad(v, DT, 30)).toBe(true);
    expect(v.angle).toBeCloseTo(turnStep(2.2), 9);
  });

  it('トンネル遮断のある道路は現在地・候補とも道路として扱わない', () => {
    const v = placeVehicle(10, 10, 0.5);
    setRoad(10, 10, ROAD_ARROW_RIGHT, 1);
    setRoad(10, 9, 0, 1);
    setRoad(10, 12); // 南に 2 タイル
    expect(avoidance.alignVehicleToNearestRoad(v, DT, 30)).toBe(true);
    expect(v.angle).toBeCloseTo(0.5 + turnStep(2.2), 9);
  });

  it.each([
    { distance: 8, found: true },
    { distance: 9, found: false },
  ])('道路は半径 8 タイルまで探す ($distance タイル先)', ({ distance, found }) => {
    const v = placeVehicle(10, 10, 0);
    setRoad(10 + distance, 10);
    expect(avoidance.alignVehicleToNearestRoad(v, DT, 30)).toBe(found);
    expect(v.aiDriver?.roadAlignTimer).toBe(found ? 1 : 0);
    if (found) expect(Math.hypot(v.vx, v.vy)).toBeCloseTo(11, 9);
    else expect(v.vx).toBe(0);
  });

  /**
   * 負の値をマップ端からの位置として解決する（-1 = 最後の列・行）
   * @param n タイル座標（負なら端から）
   * @param size マップの幅または高さ
   * @returns タイル座標
   */
  const fromEdge = (n: number, size: number): number => (n < 0 ? size + n : n);

  it.each([
    { label: '左端の列', outer: [0, 5], inner: [1, 5], from: [2, 5] },
    { label: '上端の行', outer: [5, 0], inner: [5, 1], from: [5, 2] },
    { label: '右端の列', outer: [-1, 5], inner: [-2, 5], from: [-3, 5] },
    { label: '下端の行', outer: [5, -1], inner: [5, -2], from: [5, -3] },
  ])('マップ外周 1 タイル（$label）の道路は復帰先にせず、1 つ内側なら復帰先にする', ({ outer, inner, from }) => {
    const { width: w, height: h } = world.map;
    const v = placeVehicle(fromEdge(from[0], w), fromEdge(from[1], h), 0);
    setRoad(fromEdge(outer[0], w), fromEdge(outer[1], h));
    expect(avoidance.alignVehicleToNearestRoad(v, DT, 30)).toBe(false);
    setRoad(fromEdge(inner[0], w), fromEdge(inner[1], h));
    if (v.aiDriver) v.aiDriver.roadAlignTimer = 1;
    expect(avoidance.alignVehicleToNearestRoad(v, DT, 30)).toBe(true);
  });

  it('マップの外にいる車両も、マップ内の最寄り道路へ向かう', () => {
    const v = placeVehicle(-1, 5, 0);
    setRoad(1, 5);
    expect(avoidance.alignVehicleToNearestRoad(v, DT, 30)).toBe(true);
    expect(v.angle).toBeCloseTo(0, 9);
    expect(v.vx).toBeCloseTo(11, 9);
  });

  it('AI 運転者のいない車両は何もしない', () => {
    const v = placeVehicle(10, 10, 0.5);
    v.aiDriver = undefined;
    setRoad(10, 10, ROAD_ARROW_RIGHT);
    expect(avoidance.alignVehicleToNearestRoad(v, DT, 30)).toBe(false);
    expect(v.angle).toBe(0.5);
  });
});
