import { describe, expect, it, vi } from 'vitest';
import { PlayerActor } from '../src/game-app/game/CharacterActor';
import { VEHICLES } from '../src/game-app/game/constants';
import type { NpcDriverAI, PoliceTacticalState } from '../src/game-app/game/npc/NpcTypes';
import {
  assignPolicePursuitRoles,
  computePlayerBasis,
  computePoliceRelativeMetrics,
  evaluatePoliceTacticalStep,
  type TacticalPursuitStep,
} from '../src/game-app/game/npc/PolicePursuitTactics';
import { StandardVehicle, type VehicleActor } from '../src/game-app/game/VehicleActor';
import type { IWorldState } from '../src/game-app/game/WorldTypes';
import { TileType } from '../src/map/MapData';

const { lengthMeters: length, widthMeters: width } = VEHICLES.sedan;
const leadDistance = 1.42 * length;
const pinDistance = 1.26 * length;
const north = Math.PI / 2;

/**
 * 追跡車両の基本ステートを生成する。
 * @param overrides シナリオで指定する状態
 * @returns 追跡中のドライバー状態
 */
function trackingDriver(overrides: Partial<NpcDriverAI> = {}): NpcDriverAI {
  return {
    role: 'police',
    state: 'pursuing',
    aggression: true,
    maxDriveSpeed: null,
    stayInCar: true,
    useCarWeapon: false,
    isAggressivePersonality: false,
    isDummyTraffic: false,
    stateTimer: 0,
    stopLineCooldown: 0,
    lastTileKey: '',
    threatSearch: 'line_of_sight',
    threatReaction: 'attack',
    crewDeployed: false,
    ...overrides,
  };
}

/**
 * ターゲットは常に北向きで、車両の位置はターゲット基準で指定する。
 * @param id 車両 ID
 * @param forward 前方距離
 * @param lateral 側方距離
 * @param ai ドライバー状態
 * @returns 追跡車両
 */
function patrol(id: string, forward: number, lateral: number, ai?: NpcDriverAI): StandardVehicle {
  const vehicle = new StandardVehicle('police', id, undefined, 40 - lateral, 40 + forward, north);
  vehicle.aiDriver = ai;
  return vehicle;
}

/**
 * 追跡判断に必要な地図・車両一覧・乱数を用意する。
 * @param targetSpeed ターゲットの速度
 * @param wanted 手配度
 * @returns 追跡シナリオに共通の入力
 */
function pursuitWorld(targetSpeed = 12, wanted = 3) {
  const target = new PlayerActor({
    id: 'target',
    name: 'Target',
    isBot: false,
    colorIndex: 0,
    x: 40,
    y: 40,
    angle: north,
  });
  target.vy = targetSpeed;
  target.wantedLevel = wanted;
  const sedan = new StandardVehicle('sedan', 'target-car', undefined, target.x, target.y, north);
  target.vehicleId = sedan.id;
  const tiles = Array.from({ length: 400 }, () => TileType.ROAD);
  const next = vi.fn().mockReturnValue(0.99);
  const vehicles = new Map<string, VehicleActor>([[sedan.id, sedan]]);
  const world = {
    map: { tileSize: 4, width: 20, height: 20, tiles },
    vehicles,
    random: { next },
  } as unknown as IWorldState;
  return { world, target, next, tiles, vehicles };
}

/** 戦術ステートの入力と、そのコマで期待する操舵指示 */
interface PursuitScenario {
  name: string;
  state: PoliceTacticalState;
  next: PoliceTacticalState;
  forward: number;
  lateral: number;
  distance?: number;
  speed?: number;
  targetSpeed?: number;
  wanted?: number;
  ai?: Partial<NpcDriverAI>;
  blocker?: Partial<NpcDriverAI>;
  aim: [number, number];
  result: Partial<TacticalPursuitStep> & { speedMult: number };
}

const hold = { braking: true, handbraking: true, anchorPinning: true, skipObstacleAvoidance: true };
const angled = { braking: true, handbraking: true, skidding: true, skipObstacleAvoidance: true };
const cutAim: [number, number] = [3.3, 0];
const rearAim: [number, number] = [-pinDistance, 0];

const scenarios: PursuitScenario[] = [
  {
    name: '対向車は進路を先読みして接近する',
    state: 'HEAD_ON_INTERCEPT',
    next: 'HEAD_ON_INTERCEPT',
    forward: 16,
    lateral: 3,
    distance: 16,
    speed: 8,
    aim: [12 * 0.8 * 0.78, 0],
    result: { speedMult: 0.98 },
  },
  {
    name: '遠い対向車の先読み時間には上限がある',
    state: 'HEAD_ON_INTERCEPT',
    next: 'HEAD_ON_INTERCEPT',
    forward: 45,
    lateral: 0,
    distance: 45,
    speed: 5,
    wanted: 2,
    aim: [12 * 1.2 * 0.78, 0],
    result: { speedMult: 0.9 },
  },
  {
    name: '対向車は直前でカットインへ進む',
    state: 'HEAD_ON_INTERCEPT',
    next: 'CUT_IN_BLOCK',
    forward: 3,
    lateral: 1,
    distance: 3,
    speed: 2,
    targetSpeed: 4,
    aim: [4 * 0.3 * 0.78, 0],
    result: { speedMult: 0.98, skipObstacleAvoidance: true },
  },
  {
    name: 'すれ違った対向車は切り返しに入る',
    state: 'HEAD_ON_INTERCEPT',
    next: 'RECOVERY',
    forward: -3,
    lateral: 0,
    distance: 3,
    speed: 30,
    aim: [12 * 0.08 * 0.78, 0],
    result: { speedMult: 0.98, skipObstacleAvoidance: true },
  },
  {
    name: '追い越し前は後ろから左へ移る',
    state: 'OVERTAKE_CLEAR',
    next: 'OVERTAKE_CLEAR',
    forward: -5,
    lateral: -0.5,
    ai: { policeOvertakeSide: -1 },
    aim: [-1.5, -2.15 * width],
    result: { speedMult: 0.95 },
  },
  {
    name: '横に出たら追い越す',
    state: 'OVERTAKE_CLEAR',
    next: 'OVERTAKE_PASS',
    forward: 0,
    lateral: 2 * width,
    aim: [3.5, 2.15 * width],
    result: { speedMult: 0.95 },
  },
  {
    name: '先行したら追い越し準備から直接カットインする',
    state: 'OVERTAKE_CLEAR',
    next: 'CUT_IN_BLOCK',
    forward: leadDistance + 1,
    lateral: 0,
    aim: [leadDistance + 4.5, 2.15 * width],
    result: { speedMult: 0.95 },
  },
  {
    name: '役割を外れた車は追い越し準備を解除する',
    state: 'OVERTAKE_CLEAR',
    next: 'PURSUE',
    forward: 0,
    lateral: 0,
    ai: { policeRole: 'REAR_PINCHER' },
    aim: [3.5, 2.15 * width],
    result: { speedMult: 0.95 },
  },
  {
    name: '追い越し中は先行距離を取り加速する',
    state: 'OVERTAKE_PASS',
    next: 'OVERTAKE_PASS',
    forward: 3,
    lateral: 2,
    ai: { policeOvertakeSide: -1 },
    aim: [leadDistance + 3, -1.95 * width],
    result: { speedMult: 1.05 },
  },
  {
    name: '追い越し完了で進路をふさぐ',
    state: 'OVERTAKE_PASS',
    next: 'CUT_IN_BLOCK',
    forward: leadDistance + 1,
    lateral: 2,
    aim: [leadDistance + 3, 1.95 * width],
    result: { speedMult: 1.05 },
  },
  {
    name: '追い越し中に距離が開くと追尾に戻る',
    state: 'OVERTAKE_PASS',
    next: 'PURSUE',
    forward: -33,
    lateral: 2,
    aim: [leadDistance + 3, 1.95 * width],
    result: { speedMult: 1.05 },
  },
  {
    name: '速い標的に抜き返されるとカットインを解除する',
    state: 'CUT_IN_BLOCK',
    next: 'PURSUE',
    forward: -2.7,
    lateral: 0,
    aim: [0, 0],
    result: { speedMult: 0.95 },
  },
  {
    name: '低速で前方に入ると斜めに停車する',
    state: 'CUT_IN_BLOCK',
    next: 'PIN_HOLD',
    forward: 3,
    lateral: 0,
    speed: 4,
    aim: cutAim,
    result: { ...angled, anchorPinning: true, desiredAngle: Math.PI / 12, speedMult: 0 },
  },
  {
    name: '対向カットインの角度は進入側で変わる',
    state: 'CUT_IN_BLOCK',
    next: 'PIN_HOLD',
    forward: 3,
    lateral: -1,
    speed: 8,
    targetSpeed: 5,
    ai: { policeHeadOnApproach: true },
    aim: cutAim,
    result: { ...angled, anchorPinning: true, desiredAngle: 1.78 * Math.PI, speedMult: 0 },
  },
  {
    name: '停止位置に達していないカットインは制動しつつ前進する',
    state: 'CUT_IN_BLOCK',
    next: 'CUT_IN_BLOCK',
    forward: 0.6,
    lateral: 0,
    speed: 6,
    ai: { policeOvertakeSide: -1 },
    aim: cutAim,
    result: { ...angled, anchorPinning: true, desiredAngle: (11 * Math.PI) / 12, speedMult: 0.25 },
  },
  {
    name: '前方ゾーン内を高速で横切る場合はまだ固定しない',
    state: 'CUT_IN_BLOCK',
    next: 'CUT_IN_BLOCK',
    forward: length * 1.6,
    lateral: 0,
    speed: 7,
    ai: { policeHeadOnApproach: true },
    aim: cutAim,
    result: { ...angled, desiredAngle: 1.22 * Math.PI, speedMult: 0.25 },
  },
  {
    name: '側方から高速で進入するとハンドブレーキを掛ける',
    state: 'CUT_IN_BLOCK',
    next: 'CUT_IN_BLOCK',
    forward: 3,
    lateral: 1.25 * width,
    speed: 13,
    aim: cutAim,
    result: { handbraking: true, skidding: true, skipObstacleAvoidance: true, speedMult: 0.92 },
  },
  {
    name: '側方で中速ならスキッドだけ、遠い側方では制動しない',
    state: 'CUT_IN_BLOCK',
    next: 'CUT_IN_BLOCK',
    forward: 3,
    lateral: 1.5 * width,
    speed: 9,
    aim: cutAim,
    result: { skidding: true, skipObstacleAvoidance: true, speedMult: 0.92 },
  },
  {
    name: '側方の低速車はまだスキッドも制動もしない',
    state: 'CUT_IN_BLOCK',
    next: 'CUT_IN_BLOCK',
    forward: 3,
    lateral: 1.25 * width,
    speed: 7,
    aim: cutAim,
    result: { skipObstacleAvoidance: true, speedMult: 0.92 },
  },
  {
    name: '後方追尾の遠距離では速度を上限まで上げる',
    state: 'TAIL_SHADOW',
    next: 'TAIL_SHADOW',
    forward: -30,
    lateral: 0,
    ai: { policeRole: 'REAR_PINCHER' },
    aim: [-pinDistance - 1.8, 0],
    result: { skipObstacleAvoidance: true, speedMult: 1 },
  },
  {
    name: '先頭車が進路をふさいだら後方から詰める',
    state: 'TAIL_SHADOW',
    next: 'REAR_PIN_CLOSE',
    forward: -4,
    lateral: 1,
    blocker: { policeTacticalState: 'CUT_IN_BLOCK' },
    aim: [-pinDistance - 1.8, 0],
    result: { skipObstacleAvoidance: true, speedMult: 0.65 + 0.04 * (4 - pinDistance - 1.8) },
  },
  {
    name: '標的が減速した場合も後方から詰める',
    state: 'TAIL_SHADOW',
    next: 'REAR_PIN_CLOSE',
    forward: -1,
    lateral: -1,
    targetSpeed: 9,
    aim: [-pinDistance - 1.8, 0],
    result: { skipObstacleAvoidance: true, speedMult: 0.45 },
  },
  {
    name: '後方バンパーまで低速で詰めたら斜めに固定する',
    state: 'REAR_PIN_CLOSE',
    next: 'PIN_HOLD',
    forward: -3,
    lateral: 1,
    speed: 3,
    ai: { policeRearAngleSign: -1 },
    aim: rearAim,
    result: { ...hold, speedMult: 0, desiredAngle: Math.PI / 3 },
  },
  {
    name: '後方で速度が残る車は減速して固定位置へ移動する',
    state: 'REAR_PIN_CLOSE',
    next: 'REAR_PIN_CLOSE',
    forward: -3,
    lateral: 1,
    speed: 5,
    targetSpeed: 8,
    aim: rearAim,
    result: { ...hold, speedMult: 0.35, desiredAngle: (2 * Math.PI) / 3 },
  },
  {
    name: '後方車が離れていれば追い付くまで固定しない',
    state: 'REAR_PIN_CLOSE',
    next: 'REAR_PIN_CLOSE',
    forward: -8,
    lateral: 0,
    speed: 3,
    aim: rearAim,
    result: { skipObstacleAvoidance: true, speedMult: 0.92 },
  },
  {
    name: '側方封鎖は先頭車の反対側を取る',
    state: 'FLANK_SEAL',
    next: 'FLANK_SEAL',
    forward: 4,
    lateral: 0,
    blocker: { policeOvertakeSide: -1 },
    aim: [0, 1.6 * width],
    result: { skipObstacleAvoidance: true, speedMult: 0.9 },
  },
  {
    name: '低手配度の側方車は標的との間隔を広く取る',
    state: 'FLANK_SEAL',
    next: 'FLANK_SEAL',
    forward: 4,
    lateral: 0,
    wanted: 2,
    blocker: { policeTacticalState: 'PIN_HOLD' },
    aim: [0, -1.9 * width],
    result: { speedMult: 0.78 },
  },
  {
    name: '前方封鎖と連携し低速の標的を側面から固定する',
    state: 'FLANK_SEAL',
    next: 'PIN_HOLD',
    forward: 2,
    lateral: 1,
    targetSpeed: 3,
    blocker: { policeTacticalState: 'PIN_HOLD' },
    aim: [0, -1.1 * width],
    result: { ...hold, speedMult: 0.3 },
  },
  {
    name: '側方封鎖の接近中は車体を固定しても走行を続ける',
    state: 'FLANK_SEAL',
    next: 'FLANK_SEAL',
    forward: 2,
    lateral: 1,
    targetSpeed: 5,
    blocker: { policeTacticalState: 'CUT_IN_BLOCK' },
    aim: [0, -1.1 * width],
    result: { anchorPinning: true, skipObstacleAvoidance: true, speedMult: 0.9 },
  },
  {
    name: '固定は近距離の間維持する',
    state: 'PIN_HOLD',
    next: 'PIN_HOLD',
    forward: 5.5,
    lateral: 0,
    aim: [0, 0],
    result: { ...hold, speedMult: 0 },
  },
  {
    name: '標的が速く距離も離れたら固定を解除する',
    state: 'PIN_HOLD',
    next: 'PURSUE',
    forward: 13,
    lateral: 0,
    aim: [0, 0],
    result: { anchorPinning: true, skipObstacleAvoidance: true, speedMult: 0.5 },
  },
  {
    name: '切り返しは反対方向なら後退し、保持時間を過ぎると追尾へ戻る',
    state: 'RECOVERY',
    next: 'PURSUE',
    forward: 4,
    lateral: 0,
    ai: { policeStateTimer: 0.85 },
    aim: [0, 0],
    result: { reverseTurn: true, skipObstacleAvoidance: true, speedMult: 0.7 },
  },
];

describe('警察車両の追跡戦術', () => {
  it.each(scenarios)('$name', (scenario) => {
    const { world, target } = pursuitWorld(scenario.targetSpeed, scenario.wanted);
    const ai = trackingDriver({
      policeRole: 'LEAD_CUTTER',
      policeTacticalState: scenario.state,
      policeRoleLockTimer: 0.5,
      policeStateTimer: 0.1,
      ...scenario.ai,
    });
    const cop = patrol('cop', scenario.forward, scenario.lateral, ai);
    cop.vy = scenario.speed ?? 8;
    const squad = scenario.blocker
      ? [patrol('blocker', 5, 0, trackingDriver({ policeRole: 'LEAD_CUTTER', ...scenario.blocker })), cop]
      : [cop];
    const speed = scenario.targetSpeed ?? 12;
    const metrics = computePoliceRelativeMetrics(cop, target, computePlayerBasis(target, speed));
    const step = evaluatePoliceTacticalStep(
      world,
      cop,
      ai,
      target,
      squad,
      metrics,
      scenario.distance ?? Math.hypot(scenario.forward, scenario.lateral),
      speed,
      0.1,
    );
    const { aimX, aimY, desiredAngle, speedMult, ...flags } = step;
    const { desiredAngle: angle = null, speedMult: expectedSpeed, ...expectedFlags } = scenario.result;
    expect(aimX).toBeCloseTo(40 - scenario.aim[1], 8);
    expect(aimY).toBeCloseTo(40 + scenario.aim[0], 8);
    expect(speedMult).toBeCloseTo(expectedSpeed, 8);
    if (angle === null) expect(desiredAngle).toBeNull();
    else expect(desiredAngle).toBeCloseTo(angle, 8);
    expect(flags).toEqual({
      braking: false,
      handbraking: false,
      skidding: false,
      anchorPinning: false,
      reverseTurn: false,
      skipObstacleAvoidance: false,
      ...expectedFlags,
    });
    expect(ai.policeTacticalState).toBe(scenario.next);
    expect(ai.policeStateTimer).toBeCloseTo(
      scenario.next === scenario.state ? (scenario.ai?.policeStateTimer ?? 0.1) + 0.1 : 0,
    );
    expect(ai.policeRoleLockTimer).toBeCloseTo(0.4);
    if (scenario.next === 'CUT_IN_BLOCK' && scenario.state !== scenario.next)
      expect(ai.policeCutInAttempted).toBe(true);
  });

  it('最初の対向車を迎撃役に選び、ロック中の支援役を維持する', () => {
    const { target } = pursuitWorld();
    target.angle = 0;
    const opposite = patrol('opposite', 12, -3, trackingDriver());
    opposite.angle = -north;
    const otherOpposite = patrol('other-opposite', 20, 2, trackingDriver());
    otherOpposite.angle = -north;
    const rear = patrol('rear', -1, -4, trackingDriver());
    const flank = patrol('flank', 4, 3, trackingDriver({ policeRole: 'FLANK_SEALER', policeRoleLockTimer: 1 }));
    const deployed = patrol('deployed', 3, 0, trackingDriver({ crewDeployed: true }));
    const idle = patrol('idle', 4, 1);
    const squad = [opposite, otherOpposite, flank, rear, deployed, idle];
    const result = assignPolicePursuitRoles(squad, target, 12);
    expect([...result.keys()]).toEqual(['opposite', 'other-opposite', 'flank', 'rear']);
    expect(result.get(opposite.id)?.forwardDist).toBeCloseTo(12);
    expect(result.get(opposite.id)?.lateralDist).toBeCloseTo(-3);
    expect(result.get(opposite.id)?.headingDot).toBeCloseTo(-1);
    expect(opposite.aiDriver).toMatchObject({ policeRole: 'HEAD_ON_INTERCEPTOR', policeRoleLockTimer: 0.8 });
    expect(otherOpposite.aiDriver?.policeRole).toBe('NONE');
    expect(rear.aiDriver?.policeRole).toBe('REAR_PINCHER');
    expect(flank.aiDriver?.policeRole).toBe('FLANK_SEALER');

    opposite.y = 36;
    otherOpposite.angle = north;
    rear.aiDriver!.policeTacticalState = 'RECOVERY';
    assignPolicePursuitRoles(squad, target, 12);
    expect(opposite.aiDriver?.policeRole).not.toBe('HEAD_ON_INTERCEPTOR');
    expect(otherOpposite.aiDriver).toMatchObject({ policeRole: 'LEAD_CUTTER', policeRoleLockTimer: 0.8 });
    expect(rear.aiDriver?.policeRole).not.toBe('LEAD_CUTTER');
  });

  it.each([
    { obstacles: [], expected: 1 },
    { obstacles: [TileType.BUILDING], expected: -1 },
    { obstacles: [TileType.WATER], expected: -1 },
    { obstacles: [TileType.RAIL], expected: -1 },
    { obstacles: [TileType.BUILDING, TileType.WATER], expected: 1 },
    { obstacles: ['traffic'], expected: -1 },
    { obstacles: ['wreck'], expected: 1 },
    { obstacles: ['police'], expected: 1 },
  ] as const)('追い越し候補の障害物 $obstacles に応じて側を選ぶ', ({ obstacles, expected }) => {
    const { world, target, tiles, vehicles } = pursuitWorld();
    const rightX = 40 - width * 2.1;
    const leftX = 40 + width * 2.1;
    const right = Math.floor(rightX / 4) + 200;
    const left = Math.floor(leftX / 4) + 200;
    const [first, second] = obstacles;
    if (typeof first === 'number') tiles[right] = first;
    else if (first) {
      const blocking = new StandardVehicle('sedan', 'obstacle', undefined, rightX, 40, 0);
      blocking.exploded = first === 'wreck';
      blocking.isPoliceNpc = first === 'police';
      vehicles.set(blocking.id, blocking);
    }
    if (typeof second === 'number') tiles[left] = second;
    const ai = trackingDriver({ policeRole: 'LEAD_CUTTER', policeTacticalState: 'PURSUE' });
    const car = patrol('cop', -10, 0, ai);
    const basis = computePlayerBasis(target, 12);
    const m = computePoliceRelativeMetrics(car, target, basis);
    evaluatePoliceTacticalStep(world, car, ai, target, [car], m, 10, 12, 0.1);
    expect(ai.policeOvertakeSide).toBe(expected);
    expect(ai.policeTacticalState).toBe('OVERTAKE_CLEAR');
  });

  it('低手配度の追尾抽選を期限まで保持し、低速スタックで切り返す', () => {
    const { world, target, next } = pursuitWorld(12, 1);
    next.mockReturnValueOnce(0.7).mockReturnValue(0.7);
    const ai = trackingDriver({ policeRole: 'LEAD_CUTTER', policeTacticalState: 'PURSUE', policeStuckTimer: 0.25 });
    const car = patrol('cop', -10, 0, ai);
    const m = computePoliceRelativeMetrics(car, target, computePlayerBasis(target, 12));
    const chase = evaluatePoliceTacticalStep(world, car, ai, target, [car], m, 10, 12, 1);
    expect(chase.speedMult).toBeCloseTo(0.85);
    expect(ai).toMatchObject({
      policeSimpleChaseMode: true,
      policeSimpleChaseTimer: 3,
      policeStuckTimer: 1.25,
      policeTacticalState: 'PURSUE',
    });
    target.wantedLevel = 2;
    evaluatePoliceTacticalStep(world, car, ai, target, [car], m, 10, 12, 0.1);
    expect(next).toHaveBeenCalledTimes(1);
    expect(ai.policeSimpleChaseTimer).toBeCloseTo(2.9);
    expect(ai).toMatchObject({ policeTacticalState: 'RECOVERY', policeStuckTimer: 0 });
    evaluatePoliceTacticalStep(world, car, ai, target, [car], m, 10, 12, 3);
    expect(next).toHaveBeenCalledTimes(2);
    expect(ai).toMatchObject({
      policeSimpleChaseMode: false,
      policeSimpleChaseTimer: 3,
      policeTacticalState: 'PURSUE',
    });
  });
});
