import { describe, expect, it, vi } from 'vitest';
import { BotAiController } from '../../../../../src/game-app/game/systems/bot/BotAiController';
import { findLaneGraphPath } from '../../../../../src/game-app/game/systems/bot/BotLaneRouter';
import { computeMissionApproach, missionArrivalRadius } from '../../../../../src/game-app/game/systems/bot/BotMissionApproach';
import { InputAction } from '../../../../../src/game-app/input/InputManager';
import { TileType } from '../../../../../src/map/MapData';
import { botParts } from '../../../../helpers/game/botParts';
import {
  CROSS_CENTER as C,
  crossRoads,
  GRID_ORIGIN as G,
  GRID_SPACING as S,
  gridRoads,
  makeRoadGraphWorld,
  runWorld,
} from '../../../../helpers/world/roadGraphWorld';

type TestWorld = ReturnType<typeof makeRoadGraphWorld>['world'];

/** BotAiController の非公開メンバへテストからアクセスするための型 */
interface BotAiInternals {
  pathCache: Map<string, { goalX: number; goalY: number; waypoints: Array<{ x: number; y: number }> }>;
  pickActiveWaypoint: (
    bot: unknown,
    cache: { waypoints: Array<{ x: number; y: number }>; waypointIndex: number },
    inVehicle: boolean,
    gx: number,
    gy: number,
  ) => { x: number; y: number };
  updateVehicleStuckCheck: (bot: unknown, dt: number, hasMission?: boolean) => boolean;
  pickStickyMissionVehicle: (bot: unknown) => { id: string } | null;
}

/**
 * テスト用プレイヤーを指定座標に配置して生成する。
 * @param world ワールド状態
 * @param id プレイヤーID
 * @param x X座標
 * @param y Y座標
 * @param isBot Botフラグ
 * @returns 生成されたプレイヤー
 */
function spawnAt(world: TestWorld, id: string, x: number, y: number, isBot: boolean) {
  const p = world.addPlayer(id, id, isBot);
  p.x = x;
  p.y = y;
  p.z = 0;
  p.invulnTimer = 0;
  return p;
}

/**
 * 東向きに走行中の車両へ Bot を乗車させる。
 * @param world ワールド状態
 * @param category 車種
 * @param speed 東向き速度（m/s）
 * @returns Bot と車両
 */
function seatBotInCar(world: TestWorld, category: string, speed: number) {
  const bot = spawnAt(world, 'bot_1', C - 40, C + 3, true);
  const car = world.spawnVehicle(category as never, C - 40, C + 3, 0);
  bot.vehicleId = car.id;
  car.driverId = bot.id;
  car.vx = speed;
  car.vy = 0;
  return { bot, car };
}

/**
 * ミッション要約のモックを設定する。
 * @param world ワールド状態
 * @param mode ミッションモード
 * @param destX 目的地X
 * @param destY 目的地Y
 */
function mockMission(world: TestWorld, mode: 'taxi' | 'bus' | 'delivery' | 'adtruck', destX: number, destY: number) {
  vi.spyOn(world.vehicleMissions, 'getMissionSummaryForVehicle').mockReturnValue({
    mode,
    phase: 'driving',
    hasDestination: true,
    destX,
    destY,
  });
}

describe('§14-1 ミッション目的地への減速・停車', () => {
  it('モード別の到着半径は VehicleMissionSystem の到着条件と一致する', () => {
    expect(missionArrivalRadius('taxi')).toBe(6.5);
    expect(missionArrivalRadius('bus')).toBe(10);
    expect(missionArrivalRadius('delivery')).toBe(5.5);
    expect(missionArrivalRadius('adtruck')).toBe(7.5);
  });

  it('遠方では介入せず、接近時は目標速度超過でブレーキ、半径内では停車保持する', () => {
    expect(computeMissionApproach('taxi', 120, 20)).toBeNull();
    const approaching = computeMissionApproach('taxi', 15, 18);
    expect(approaching?.moveY).toBeGreaterThan(0); // ブレーキ
    const holding = computeMissionApproach('taxi', 3, 0.3);
    expect(holding?.hold).toBe(true);
    expect(holding?.moveY).toBe(0);
    const slowFar = computeMissionApproach('taxi', 20, 2);
    expect(slowFar?.moveY).toBeLessThan(0); // 目標速度未満は前進
  });

  it('delivery は到着半径内で十分減速したら降車入力を出し、adtruck は停車しない', () => {
    expect(computeMissionApproach('delivery', 4, 1.0)?.exit).toBe(true);
    expect(computeMissionApproach('delivery', 4, 8.0)?.exit).toBe(false);
    const ad = computeMissionApproach('adtruck', 3, 3);
    expect(ad?.hold).toBe(false);
    expect(ad?.moveY).toBeLessThan(0);
  });

  it('タクシー運転中の Bot は目的地手前で全開にせずブレーキをかける', () => {
    const { world } = makeRoadGraphWorld(crossRoads(true));
    const { bot } = seatBotInCar(world, 'taxi', 16);
    mockMission(world, 'taxi', C - 30, C + 3);
    vi.spyOn(world, 'isPointBlocked').mockReturnValue(false);
    const ai = new BotAiController(world);
    const input = ai.computeBotInput(bot, 1 / 60);
    expect(input.moveY).toBeGreaterThan(0);
  });

  it('タクシーの停車保持中・乗降待ちフェーズでは停滞判定で降車しない', () => {
    const { world } = makeRoadGraphWorld(crossRoads(true));
    const { bot } = seatBotInCar(world, 'taxi', 0);
    mockMission(world, 'taxi', C - 37, C + 3);
    vi.spyOn(world, 'isPointBlocked').mockReturnValue(false);
    const ai = new BotAiController(world);
    let exited = false;
    for (let i = 0; i < 20; i++) {
      const input = ai.computeBotInput(bot, 0.5);
      exited ||= (input.actions & InputAction.ENTER_EXIT) !== 0;
    }
    expect(exited).toBe(false);
  });

  it('配送ミッションの Bot は目的地付近で停車後に降車する', () => {
    const { world } = makeRoadGraphWorld(crossRoads(true));
    const { bot } = seatBotInCar(world, 'taxi', 0.5);
    mockMission(world, 'delivery', C - 37, C + 3);
    vi.spyOn(world, 'isPointBlocked').mockReturnValue(false);
    const ai = new BotAiController(world);
    const input = ai.computeBotInput(bot, 1 / 60);
    expect(input.actions & InputAction.ENTER_EXIT).toBeTruthy();
  });
});

describe('§14-2 警官検知のヒステリシスと車両確保の維持', () => {
  it('一度検知した警官は 16m を超えても 20m 以内なら逃走を継続し、20m 超で解除する', () => {
    const { world } = makeRoadGraphWorld(crossRoads(true));
    world.controlPreset = 'type1';
    const bot = spawnAt(world, 'bot_1', C, C, true);
    bot.wantedLevel = 1;
    bot.angle = Math.PI / 2;
    bot.weapons = [{ id: 'smg', ammo: 30 }];
    bot.activeWeaponIndex = 0;
    spawnAt(world, 'p_far', C + 40, C, false);
    const cop = world.npcManager.spawnPedestrian('cop', C, C - 14, undefined, 'pistol');
    vi.spyOn(world, 'isPointBlocked').mockReturnValue(false);
    const ai = new BotAiController(world);

    const first = ai.computeBotInput(bot, 1 / 60);
    expect(Math.cos(first.aimAngle - Math.PI / 2)).toBeGreaterThan(0.85);

    cop.y = C - 18; // 16m 超・20m 以内
    const kept = ai.computeBotInput(bot, 1 / 60);
    expect(Math.cos(kept.aimAngle - Math.PI / 2)).toBeGreaterThan(0.85);
    expect(kept.actions & InputAction.SPRINT).toBeTruthy();

    // 20m 超へ離れた後、逃走保持 1.0s を経過させる（Bot は実際に南へ逃げて移動している）
    for (let i = 0; i < 6; i++) {
      bot.y += 1.5;
      cop.y = bot.y - 30;
      ai.computeBotInput(bot, 0.2);
    }
    const released = ai.computeBotInput(bot, 1 / 60);
    expect(Math.cos(released.aimAngle - Math.PI / 2)).toBeLessThan(0.85);
  });

  it('確保中の車両より 6m 未満しか近くない候補へは切り替えない', () => {
    const { world } = makeRoadGraphWorld(crossRoads(true));
    const bot = spawnAt(world, 'bot_1', C, C + 3, true);
    const first = world.spawnVehicle('taxi', C + 20, C + 3, 0);
    const ai = botParts<BotAiInternals>(new BotAiController(world));
    expect(ai.pickStickyMissionVehicle(bot)?.id).toBe(first.id);
    const slightlyCloser = world.spawnVehicle('taxi', C - 17, C + 3, 0);
    expect(ai.pickStickyMissionVehicle(bot)?.id).toBe(first.id);
    const muchCloser = world.spawnVehicle('taxi', C + 8, C + 3, 0);
    expect(ai.pickStickyMissionVehicle(bot)?.id).toBe(muchCloser.id);
    expect(slightlyCloser.id).not.toBe(muchCloser.id);
  });
});

describe('§14-3 乗車時の車線グラフ経路の実用化', () => {
  it('車体が道路と直交する向きでも開始車線を吸着して経路を返す', () => {
    const { world } = makeRoadGraphWorld(crossRoads(true));
    const path = findLaneGraphPath(world.laneNetwork!, C - 28, C + 3, Math.PI / 2, C + 60, C + 3);
    expect(path).not.toBeNull();
  });

  it('目標が車線から 18m 超離れていても車道上の最寄り点までの経路を返し、末尾に車線外の目標点を加えない', () => {
    const { world } = makeRoadGraphWorld(crossRoads(true));
    const ln = world.laneNetwork!;
    const path = findLaneGraphPath(ln, C - 28, C + 3, 0, C + 60, C + 30);
    expect(path).not.toBeNull();
    const last = path![path!.length - 1];
    expect(ln.nearestLane(last.x, last.y, undefined, true)!.dist).toBeLessThan(2.0);
  });

  it('60m を超えるミッション目的地は切り詰めずに実目標で車線経路を探索する', () => {
    const { world } = makeRoadGraphWorld(crossRoads(true));
    const { bot } = seatBotInCar(world, 'taxi', 5);
    mockMission(world, 'taxi', C + 100, C + 3);
    vi.spyOn(world, 'isPointBlocked').mockReturnValue(false);
    const ai = new BotAiController(world);
    ai.computeBotInput(bot, 1 / 60);
    const cache = botParts<BotAiInternals>(ai).pathCache.get(bot.id);
    expect(cache?.goalX).toBeCloseTo(C + 100, 0);
    const ln = world.laneNetwork!;
    for (const wp of cache!.waypoints.slice(0, -1)) {
      expect(ln.nearestLane(wp.x, wp.y, undefined, true)!.dist).toBeLessThan(2.0);
    }
  });

  it('車線経路は目標が動かず経路上にいる間は再探索せず維持し、経路から外れたら再探索する', () => {
    const { world } = makeRoadGraphWorld(crossRoads(true));
    const { bot, car } = seatBotInCar(world, 'taxi', 5);
    mockMission(world, 'taxi', C + 100, C - 3);
    vi.spyOn(world, 'isPointBlocked').mockReturnValue(false);
    const ai = new BotAiController(world);
    ai.computeBotInput(bot, 1 / 60);
    const internals = botParts<BotAiInternals>(ai);
    const first = internals.pathCache.get(bot.id)!.waypoints;
    expect(first.length).toBeGreaterThan(2);
    // 再探索間隔（最大 1.3s）を超えて経過しても、経路上にいれば同じ経路を使い続ける
    ai.beginTick();
    ai.computeBotInput(bot, 1.5);
    expect(internals.pathCache.get(bot.id)!.waypoints).toBe(first);
    // 経路から大きく外れたら再探索する
    bot.x = car.x = C - 40;
    bot.y = car.y = C + 40;
    ai.beginTick();
    ai.computeBotInput(bot, 1.5);
    expect(internals.pathCache.get(bot.id)!.waypoints).not.toBe(first);
  });

  it('車線経路はタイル種別では棄却されず、静的障害物が無ければ採用される', () => {
    const { world } = makeRoadGraphWorld(crossRoads(true));
    const { bot } = seatBotInCar(world, 'taxi', 5);
    mockMission(world, 'taxi', C + 40, C + 3);
    vi.spyOn(world, 'isPointBlocked').mockReturnValue(false);
    vi.spyOn(world, 'getTileAtWorld').mockReturnValue(TileType.SIDEWALK);
    const ai = new BotAiController(world);
    ai.computeBotInput(bot, 1 / 60);
    const cache = botParts<BotAiInternals>(ai).pathCache.get(bot.id);
    const ln = world.laneNetwork!;
    expect(cache!.waypoints.length).toBeGreaterThan(2);
    for (const wp of cache!.waypoints.slice(0, -1)) {
      expect(ln.nearestLane(wp.x, wp.y, undefined, true)!.dist).toBeLessThan(2.0);
    }
  });
});

describe('§14-4 乗車時の運転改善', () => {
  it('車体後方 8m 以内のウェイポイントは次点があれば飛ばす', () => {
    const { world } = makeRoadGraphWorld(crossRoads(true));
    const { bot } = seatBotInCar(world, 'taxi', 3);
    const ai = botParts<BotAiInternals>(new BotAiController(world));
    const cache = {
      waypoints: [
        { x: bot.x - 4, y: bot.y },
        { x: bot.x + 20, y: bot.y },
      ],
      waypointIndex: 0,
    };
    const wp = ai.pickActiveWaypoint(bot, cache, true, bot.x + 30, bot.y);
    expect(wp.x).toBeCloseTo(bot.x + 20, 3);
  });

  it('目標が後方でも車体後方が塞がっていれば切り返さず前進旋回する', () => {
    const { world } = makeRoadGraphWorld(crossRoads(true));
    const { bot, car } = seatBotInCar(world, 'taxi', 2);
    // 車体後方（西側）だけ塞がっている
    vi.spyOn(world, 'isPointBlocked').mockImplementation((x) => x < car.x - 1.5);
    const ai = new BotAiController(world);
    const ang = Math.PI * 0.8;
    const input = botParts(ai).driveBotTowards(
      bot,
      bot.x + Math.cos(ang) * 20,
      bot.y + Math.sin(ang) * 20,
      false,
      1 / 60,
    );
    expect(input.moveY).toBeLessThan(0);
  });

  it('切り返しは開始から 2.3s 以内には再発動しない', () => {
    const { world } = makeRoadGraphWorld(crossRoads(true));
    const { bot } = seatBotInCar(world, 'taxi', 2);
    vi.spyOn(world, 'isPointBlocked').mockReturnValue(false);
    const ai = new BotAiController(world);
    const ang = Math.PI * 0.8;
    const tx = bot.x + Math.cos(ang) * 20;
    const ty = bot.y + Math.sin(ang) * 20;
    expect(botParts(ai).driveBotTowards(bot, tx, ty, false, 1 / 60).moveY).toBeGreaterThan(0);
    botParts(ai).driveBotTowards(bot, tx, ty, false, 0.9); // 後退保持 0.8s を終える
    expect(botParts(ai).driveBotTowards(bot, tx, ty, false, 1 / 60).moveY).toBeLessThan(0);
  });

  it('目標が後方かつ低速のときは全開旋回せず反対操舵で後退して切り返す', () => {
    const { world } = makeRoadGraphWorld(crossRoads(true));
    const { bot } = seatBotInCar(world, 'taxi', 2);
    vi.spyOn(world, 'isPointBlocked').mockReturnValue(false);
    const ai = new BotAiController(world);
    const ang = Math.PI * 0.8; // 左後方（diff > 0）
    const input = botParts(ai).driveBotTowards(
      bot,
      bot.x + Math.cos(ang) * 20,
      bot.y + Math.sin(ang) * 20,
      false,
      1 / 60,
    );
    expect(input.moveY).toBeGreaterThan(0);
    expect(input.moveX).toBeLessThan(0);
  });
});

describe('§14-5 車両の往復ループ検知', () => {
  it('乗車中に 8s 以上その場で往復（正味変位 < 10m・累積移動 >= 20m）するとスタック判定になる', () => {
    const { world } = makeRoadGraphWorld(crossRoads(true));
    const { bot } = seatBotInCar(world, 'taxi', 0);
    const ai = botParts<BotAiInternals>(new BotAiController(world));
    const baseX = bot.x;
    let stuck = false;
    for (let i = 0; i < 100 && !stuck; i++) {
      // 0.1s ごとに 6m 幅を往復（約 4m/s）
      const phase = (i % 30) / 15;
      bot.x = baseX + (phase <= 1 ? phase : 2 - phase) * 6;
      stuck = ai.updateVehicleStuckCheck(bot, 0.1, true);
    }
    expect(stuck).toBe(true);
  });
});

/** §15 のテストで使う非公開メンバ */
interface BotAiBoundsInternals {
  pathCache: BotAiInternals['pathCache'];
  pickActiveWaypoint: (
    bot: unknown,
    cache: { waypoints: Array<{ x: number; y: number }>; waypointIndex: number; laneRoute?: boolean },
    inVehicle: boolean,
    gx: number,
    gy: number,
  ) => { x: number; y: number };
  getOrCreateRoamGoal: (bot: unknown) => { x: number; y: number };
  clampGoalForGrid: (bot: unknown, gx: number, gy: number) => { x: number; y: number };
  botRoamGoal: Map<string, unknown>;
}

/** 十字路の東側（x > C + 50）をプレイ可能境界の外にする */
const EAST_CUT_BOUNDS = { minX: 0, maxX: C + 50, minY: 0, maxY: 400, hasBorder: true };

/**
 * 点がプレイ可能境界の内側（余白 3m）にあるか判定する。
 * @param p 判定する点
 * @param p.x X 座標
 * @param p.y Y 座標
 * @returns 内側なら true
 */
function insideEastCut(p: { x: number; y: number }): boolean {
  const b = EAST_CUT_BOUNDS;
  return p.x >= b.minX + 3 - 1e-6 && p.x <= b.maxX - 3 + 1e-6 && p.y >= b.minY + 3 - 1e-6 && p.y <= b.maxY - 3 + 1e-6;
}

describe('§15-1 プレイ可能境界の遵守', () => {
  it('車線探索は境界を渡すと境界外のウェイポイントを含む経路を返さない', () => {
    const { world } = makeRoadGraphWorld(crossRoads(true));
    const ln = world.laneNetwork!;
    expect(findLaneGraphPath(ln, C - 40, C - 3, 0, C + 80, C - 3)!.some((wp) => wp.x > C + 47)).toBe(true);
    const b = { minX: 3, maxX: C + 47, minY: 3, maxY: 397 };
    for (const wp of findLaneGraphPath(ln, C - 40, C - 3, 0, C + 80, C - 3, b) ?? [])
      expect(wp.x).toBeLessThanOrEqual(b.maxX);
  });

  it('境界外のミッション目的地へは境界内でクランプした目標で車線経路を探索する', () => {
    const { world } = makeRoadGraphWorld(crossRoads(true));
    world.map.playableBounds = EAST_CUT_BOUNDS;
    const { bot } = seatBotInCar(world, 'taxi', 5);
    mockMission(world, 'taxi', C + 80, C + 3);
    vi.spyOn(world, 'isPointBlocked').mockReturnValue(false);
    const ai = new BotAiController(world);
    ai.computeBotInput(bot, 1 / 60);
    const cache = botParts<BotAiBoundsInternals>(ai).pathCache.get(bot.id)!;
    expect(cache.waypoints.length).toBeGreaterThan(2);
    expect(cache.waypoints.every(insideEastCut)).toBe(true);
  });

  it('巡回目標とグリッド A* の目標は境界の内側に収める', () => {
    const { world } = makeRoadGraphWorld(crossRoads(true));
    world.map.playableBounds = EAST_CUT_BOUNDS;
    const bot = spawnAt(world, 'bot_1', C + 44, C - 3, true);
    const ai = botParts<BotAiBoundsInternals>(new BotAiController(world));
    for (let i = 0; i < 20; i++) {
      ai.botRoamGoal.delete(bot.id);
      expect(insideEastCut(ai.getOrCreateRoamGoal(bot))).toBe(true);
    }
    expect(insideEastCut(ai.clampGoalForGrid(bot, C + 80, C - 3))).toBe(true);
  });
});

describe('§15-2 車線経路の先読み追従', () => {
  it('車線経路では射影点から先読み距離（速度 × 0.6）先の経路上の点を狙う', () => {
    const { world } = makeRoadGraphWorld(crossRoads(true));
    const { bot } = seatBotInCar(world, 'taxi', 20);
    bot.y += 0.8; // 経路から横にずれている
    const ai = botParts<BotAiBoundsInternals>(new BotAiController(world));
    const waypoints = Array.from({ length: 8 }, (_, i) => ({ x: C - 38 + i * 6, y: C + 3 }));
    const cache = { waypoints, waypointIndex: 0, laneRoute: true };
    const target = ai.pickActiveWaypoint(bot, cache, true, C + 20, C + 3);
    expect(target.x).toBeCloseTo(bot.x + 12, 0);
    expect(target.y).toBeCloseTo(C + 3, 3);
  });

  it('先読みの途中で 6m より先に急な折れ点があれば折れ点を狙う', () => {
    const { world } = makeRoadGraphWorld(crossRoads(true));
    const { bot } = seatBotInCar(world, 'taxi', 20);
    const ai = botParts<BotAiBoundsInternals>(new BotAiController(world));
    const cx = bot.x + 9;
    const waypoints = [
      { x: bot.x + 3, y: bot.y },
      { x: cx, y: bot.y },
      { x: cx, y: bot.y - 6 },
      { x: cx, y: bot.y - 12 },
    ];
    const target = ai.pickActiveWaypoint(bot, { waypoints, waypointIndex: 0, laneRoute: true }, true, cx, bot.y - 12);
    expect(target.x).toBeCloseTo(cx, 3);
    expect(target.y).toBeCloseTo(bot.y, 3);
  });
  it('直線ではフルスロットルを保ち、急カーブが制動距離内に迫ったらブレーキを踏む（§18-1）', () => {
    const { world } = makeRoadGraphWorld(crossRoads(true));
    const { bot } = seatBotInCar(world, 'taxi', 40);
    vi.spyOn(world, 'isPointBlocked').mockReturnValue(false);
    const ai = new BotAiController(world);
    const internals = botParts<BotAiBoundsInternals>(ai);
    const straight = Array.from({ length: 16 }, (_, i) => ({ x: bot.x + 3 + i * 6, y: bot.y }));
    const corner = [
      ...straight.slice(0, 3),
      ...Array.from({ length: 6 }, (_, i) => ({ x: bot.x + 15, y: bot.y - 6 * (i + 1) })),
    ];
    const t1 = internals.pickActiveWaypoint(
      bot,
      { waypoints: straight, waypointIndex: 0, laneRoute: true },
      true,
      0,
      0,
    );
    expect(botParts(ai).driveBotTowards(bot, t1.x, t1.y, false, 1 / 60).moveY).toBe(-1);
    const t2 = internals.pickActiveWaypoint(bot, { waypoints: corner, waypointIndex: 0, laneRoute: true }, true, 0, 0);
    expect(botParts(ai).driveBotTowards(bot, t2.x, t2.y, false, 1 / 60).moveY).toBe(1);
    // 上限は経路を選んだティックだけに効く
    expect(botParts(ai).driveBotTowards(bot, bot.x + 40, bot.y, false, 1 / 60).moveY).toBe(-1);
  });

  it.each([
    { place: '車道の外', onRoad: false, lane: true, reach: 8, moveY: 1 },
    { place: '車道の上', onRoad: true, lane: true, reach: 12, moveY: -1 },
    { place: '車道の外（車線経路でない）', onRoad: false, lane: false, reach: 60, moveY: -1 },
  ])('$place では先読み $reach m、スロットル $moveY で走る（§18-2）', ({ onRoad, lane, reach, moveY }) => {
    const { world } = makeRoadGraphWorld(crossRoads(true));
    const { bot } = seatBotInCar(world, 'taxi', 20);
    vi.spyOn(world, 'isPointBlocked').mockReturnValue(false);
    Object.defineProperty(world, 'roadSurfaces', {
      value: { isRoad: vi.fn(() => onRoad), isSidewalk: vi.fn(() => false) },
    });
    const ai = new BotAiController(world);
    const internals = botParts<BotAiBoundsInternals>(ai);
    const waypoints = [
      { x: bot.x + 60, y: bot.y },
      { x: bot.x + 90, y: bot.y },
    ];
    const cache = { waypoints, waypointIndex: 0, laneRoute: lane };
    const target = internals.pickActiveWaypoint(bot, cache, true, bot.x + 90, bot.y);
    expect(target.x - bot.x).toBeCloseTo(reach, 6);
    expect(botParts(ai).driveBotTowards(bot, target.x, target.y, false, 1 / 60).moveY).toBe(moveY);
  });
});

describe('§15-3 ウェイポイント周回の防止', () => {
  it('最小旋回円の内側にあるウェイポイントは次点があれば通過済みとして飛ばす', () => {
    const { world } = makeRoadGraphWorld(crossRoads(true));
    const { bot } = seatBotInCar(world, 'taxi', 8);
    const ai = botParts<BotAiBoundsInternals>(new BotAiController(world));
    const waypoints = [
      { x: bot.x + 1, y: bot.y + 4 },
      { x: bot.x + 20, y: bot.y + 4 },
    ];
    const target = ai.pickActiveWaypoint(bot, { waypoints, waypointIndex: 0 }, true, bot.x + 20, bot.y + 4);
    expect(target.x).toBeCloseTo(bot.x + 20, 3);
  });

  it('最終目標が旋回円の内側にあり 5〜14m/s ならブレーキで減速する（§16-2）', () => {
    const { world } = makeRoadGraphWorld(crossRoads(true));
    const { bot } = seatBotInCar(world, 'taxi', 8);
    vi.spyOn(world, 'isPointBlocked').mockReturnValue(false);
    const ai = new BotAiController(world);
    const input = botParts(ai).driveBotTowards(bot, bot.x + 1, bot.y + 4, false, 1 / 60);
    expect(input.moveY).toBeGreaterThan(0);
  });
});

describe('§16 ミッションループ防止とエリア外スタック補修', () => {
  it('前進中の中角旋回でもスロットルを絞らずフルスロットルを維持する', () => {
    const { world } = makeRoadGraphWorld(crossRoads(true));
    const { bot } = seatBotInCar(world, 'taxi', 20);
    vi.spyOn(world, 'isPointBlocked').mockReturnValue(false);
    const ai = new BotAiController(world);
    const ang = 0.5;
    const input = botParts(ai).driveBotTowards(
      bot,
      bot.x + Math.cos(ang) * 40,
      bot.y + Math.sin(ang) * 40,
      false,
      1 / 60,
    );
    expect(input.moveY).toBe(-1);
  });

  it('スタック強制降車した車両はブラックリスト期間中に再搭乗候補から除外される', () => {
    const { world } = makeRoadGraphWorld(crossRoads(true));
    const { bot, car } = seatBotInCar(world, 'taxi', 0);
    mockMission(world, 'delivery', C + 120, C + 3);
    vi.spyOn(world, 'isPointBlocked').mockReturnValue(false);
    const ai = new BotAiController(world);

    let exited = false;
    for (let i = 0; i < 12 && !exited; i++) {
      const input = ai.computeBotInput(bot, 0.5);
      exited = (input.actions & InputAction.ENTER_EXIT) !== 0;
    }
    expect(exited).toBe(true);

    // 降車後のクールダウン中・直後は同じ車両を選ばない
    car.driverId = null;
    bot.vehicleId = null;
    expect(botParts(ai).findNearestAvailableVehicle(bot.x, bot.y, 48, true)).toBeNull();
  });

  it('車両ミッションの目的地への最短到達距離が 25s 間改善しない場合に強制降車判定される', () => {
    const { world } = makeRoadGraphWorld(crossRoads(true));
    const { bot, car } = seatBotInCar(world, 'taxi', 10);
    mockMission(world, 'taxi', C + 100, C + 3);
    vi.spyOn(world, 'isPointBlocked').mockReturnValue(false);
    const ai = new BotAiController(world);

    // 毎回 3m ずつ動かして単一点停滞・低進展・8s 往復ループはすり抜けさせる
    let exited = false;
    for (let i = 0; i < 60 && !exited; i++) {
      const offset = i % 2 === 0 ? 0 : 12;
      bot.x = C - 40 + offset;
      car.x = bot.x;
      const input = ai.computeBotInput(bot, 0.5);
      exited = (input.actions & InputAction.ENTER_EXIT) !== 0;
    }
    expect(exited).toBe(true);
  });

  it('findNearestAvailableVehicle は playableBounds 外の車両を除外する', () => {
    const { world } = makeRoadGraphWorld(crossRoads(true));
    world.map.playableBounds = EAST_CUT_BOUNDS;
    const bot = spawnAt(world, 'bot_1', C + 40, C + 3, true);
    world.spawnVehicle('taxi', C + 55, C + 3, 0); // 境界 maxX = C + 50 の外側
    const ai = new BotAiController(world);
    expect(botParts(ai).findNearestAvailableVehicle(bot.x, bot.y, 48, true)).toBeNull();
  });

  it('BotPathfinder は playableBounds が指定されたとき境界外を通る経路を返さない', () => {
    const { world } = makeRoadGraphWorld(crossRoads(true));
    const pathfinder = botParts<{ pathfinder: { findPath: Function } }>(new BotAiController(world)).pathfinder;
    const b = { minX: 3, maxX: C + 47, minY: 3, maxY: 397 };
    const path: Array<{ x: number; y: number }> = pathfinder.findPath(C + 35, C + 3, C + 65, C + 3, {
      clearanceRadius: 1.6,
      playableBounds: b,
    });
    for (const wp of path) {
      expect(wp.x).toBeLessThanOrEqual(b.maxX + 1e-6);
      expect(wp.x).toBeGreaterThanOrEqual(b.minX - 1e-6);
    }
  });

  it('警察回避時に逃走方向が境界外へ向かう場合、中央方向へ補正された経路を選ぶ', () => {
    const { world } = makeRoadGraphWorld(crossRoads(true));
    world.map.playableBounds = EAST_CUT_BOUNDS;
    const { bot, car } = seatBotInCar(world, 'taxi', 5);
    bot.x = car.x = C + 42;
    bot.y = car.y = C + 3;
    bot.wantedLevel = 2;
    const police = world.spawnVehicle('police', C + 30, C + 3, 0);
    police.isPoliceNpc = true;
    police.policeTargetId = bot.id;
    police.sirenActive = true;
    vi.spyOn(world, 'isPointBlocked').mockReturnValue(false);
    const ai = new BotAiController(world);
    ai.computeBotInput(bot, 1 / 60);
    const cache = botParts<BotAiBoundsInternals>(ai).pathCache.get(bot.id);
    expect(cache).toBeDefined();
    expect(cache!.goalX).toBeLessThan(C + 42);
  });
});

/**
 * ウェイポイント列の総延長を返す
 * @param sx 開始 X
 * @param sy 開始 Y
 * @param pts ウェイポイント列
 * @returns 総延長 [m]
 */
function routeLength(sx: number, sy: number, pts: Array<{ x: number; y: number }>): number {
  let len = 0;
  let px = sx;
  let py = sy;
  for (const p of pts) {
    len += Math.hypot(p.x - px, p.y - py);
    px = p.x;
    py = p.y;
  }
  return len;
}

describe('§17-1 目的地ミッションの交差点では車線に関係なく最短方向へ曲がる', () => {
  /**
   * 西から十字路へ東向きに進入する車線のうち、指定番号の車線上の点（交差点の 40m 手前）を返す
   * @param ln 車線ネットワーク
   * @param laneIndex 車線番号（0 = 左 = 路肩側）
   * @returns 開始点
   */
  function startOnWestLane(ln: NonNullable<TestWorld['laneNetwork']>, laneIndex: number): { x: number; y: number } {
    const lane = [...ln.paths.values()].find(
      (p) => p.kind === 'lane' && p.edgeId === 'eW' && p.toNodeId === 'J' && p.laneIndex === laneIndex,
    )!;
    const pt = lane.points[0];
    return { x: C - 40, y: pt[1] };
  }

  it('左車線（右折できない車線）からでも、freeTurns なら交差点で右折して最短で目的地へ向かう', () => {
    const { world } = makeRoadGraphWorld(crossRoads(true));
    const ln = world.laneNetwork!;
    const s = startOnWestLane(ln, 0);
    const goal = { x: C - 3, y: C + 60 };
    const direct = Math.abs(goal.x - s.x) + Math.abs(goal.y - s.y);

    const strict = findLaneGraphPath(ln, s.x, s.y, 0, goal.x, goal.y);
    const free = findLaneGraphPath(ln, s.x, s.y, 0, goal.x, goal.y, null, { freeTurns: true });

    // 車線どおりだと右折できず大回り（行き止まりでの折り返し等）になる
    expect(strict === null || routeLength(s.x, s.y, strict) > direct * 1.6).toBe(true);
    expect(free).not.toBeNull();
    expect(routeLength(s.x, s.y, free!)).toBeLessThan(direct * 1.4);
    // 交差点を越えて東へ行き過ぎない
    expect(free!.every((wp) => wp.x < C + 20)).toBe(true);
  });

  it('右車線（左折できない車線）からでも、freeTurns なら交差点で左折して最短で目的地へ向かう', () => {
    const { world } = makeRoadGraphWorld(crossRoads(true));
    const ln = world.laneNetwork!;
    const s = startOnWestLane(ln, 1);
    const goal = { x: C + 3, y: C - 60 };
    const direct = Math.abs(goal.x - s.x) + Math.abs(goal.y - s.y);
    const free = findLaneGraphPath(ln, s.x, s.y, 0, goal.x, goal.y, null, { freeTurns: true });
    expect(free).not.toBeNull();
    expect(routeLength(s.x, s.y, free!)).toBeLessThan(direct * 1.4);
  });

  it('乗車中 Bot のミッション目的地への経路探索は freeTurns で行う', () => {
    const { world } = makeRoadGraphWorld(crossRoads(true));
    const ln = world.laneNetwork!;
    const s = startOnWestLane(ln, 0);
    const { bot, car } = seatBotInCar(world, 'taxi', 5);
    bot.x = s.x;
    bot.y = s.y;
    car.x = s.x;
    car.y = s.y;
    mockMission(world, 'taxi', C - 3, C + 60);
    vi.spyOn(world, 'isPointBlocked').mockReturnValue(false);
    const ai = new BotAiController(world);
    ai.computeBotInput(bot, 1 / 60);
    const cache = botParts<{
      pathCache: Map<string, { laneRoute: boolean; waypoints: Array<{ x: number; y: number }> }>;
    }>(ai).pathCache.get(bot.id)!;
    // グリッド A* への退避ではなく車線経路で右折する
    expect(cache.laneRoute).toBe(true);
    expect(cache.waypoints.every((wp) => wp.x < C + 20)).toBe(true);
    expect(routeLength(s.x, s.y, cache.waypoints)).toBeLessThan(140);
  });
});

describe('§17-9 車線経路の目標車線に反対向きの車線も含める', () => {
  /** 西向きに走る開始位置（南から 2 本目の東西道路の西行き車線、交差点 n1_2 の 60m 東） */
  const START = { x: G + S * 1.5, y: G + S * 2 + 3, angle: Math.PI };
  /** 北の東西道路（n1_1 – n2_1）上の目的地（西行き車線側） */
  const GOAL = { x: G + S + 30, y: G + S + 5 };

  it('目標に最寄りの車線の流れが逆でも、反対向きの車線を使って交差点で目標側へ曲がる', () => {
    const { world } = makeRoadGraphWorld(gridRoads());
    const route = findLaneGraphPath(world.laneNetwork!, START.x, START.y, START.angle, GOAL.x, GOAL.y, null, {
      freeTurns: true,
    });
    expect(route).not.toBeNull();
    // 街区を 1 周せず、交差点 n1_2 で北へ曲がる（南の道路へ出ない）
    expect(routeLength(START.x, START.y, route!)).toBeLessThan(260);
    expect(route!.every((wp) => wp.y < G + S * 2 + 12)).toBe(true);
  });

  it('目的地ミッションの Bot は交差点で逆方向へ進まず目的地に着く', () => {
    const { world } = makeRoadGraphWorld(gridRoads());
    const bot = spawnAt(world, 'bot_1', START.x, START.y, true);
    const car = world.spawnVehicle('taxi' as never, START.x, START.y, START.angle);
    bot.vehicleId = car.id;
    car.driverId = bot.id;
    mockMission(world, 'bus', GOAL.x, GOAL.y);
    let maxY = -Infinity;
    let arrivedAt = -1;
    runWorld(world, 15, (t) => {
      if (arrivedAt >= 0) return;
      maxY = Math.max(maxY, car.y);
      if (Math.hypot(car.x - GOAL.x, car.y - GOAL.y) < 8) arrivedAt = t;
    });
    expect(maxY).toBeLessThan(G + S * 2 + 12);
    expect(arrivedAt).toBeGreaterThan(0);
    expect(arrivedAt).toBeLessThan(12);
  });
});

describe('§17-10 徒歩の Bot は進路をふさぐ車両をジャンプで越える', () => {
  /** BotAiController の徒歩入力の非公開メンバ */
  interface FootInternals {
    buildFootMoveInput: (
      bot: unknown,
      moveAngle: number,
      aimAngle: number,
      actions: number,
      canMove?: boolean,
      skipSteer?: boolean,
      dt?: number,
    ) => { actions: number };
    buildEnterVehicleInput: (bot: unknown, car: unknown, dt: number) => { actions: number };
  }

  /**
   * 東西道路上に徒歩の Bot と、その東の進路を横切る向きの駐車車両を置く
   * @param carDx Bot から車両までの東向きの距離 [m]
   * @returns ワールド・Bot・車両・内部メンバ
   */
  function setupFoot(carDx: number) {
    const { world } = makeRoadGraphWorld(crossRoads(false));
    vi.spyOn(world, 'isPointBlocked').mockReturnValue(false);
    const bot = spawnAt(world, 'bot_1', C - 60, C + 3, true);
    bot.angle = 0;
    const car = world.spawnVehicle('taxi' as never, bot.x + carDx, bot.y, Math.PI / 2);
    const ai = new BotAiController(world);
    return { world, bot, car, internals: botParts<FootInternals>(ai) };
  }

  it('進む向きのすぐ先が車両ならジャンプを押し、前のティックで押していれば押さない', () => {
    const { bot, internals } = setupFoot(1.6);
    expect(
      internals.buildFootMoveInput(bot, 0, 0, InputAction.SPRINT).actions & InputAction.JUMP_HANDBRAKE,
    ).toBeTruthy();
    bot.lastJumpPressed = true;
    expect(internals.buildFootMoveInput(bot, 0, 0, InputAction.SPRINT).actions & InputAction.JUMP_HANDBRAKE).toBe(0);
  });

  it('進む向きに車両が無い・止まっているときはジャンプしない', () => {
    const { bot, internals } = setupFoot(1.6);
    expect(
      internals.buildFootMoveInput(bot, Math.PI, Math.PI, InputAction.SPRINT).actions & InputAction.JUMP_HANDBRAKE,
    ).toBe(0);
    expect(internals.buildFootMoveInput(bot, 0, 0, 0, false).actions & InputAction.JUMP_HANDBRAKE).toBe(0);
  });

  it('乗り込む車両へ歩くときは、その車両の手前でジャンプしない', () => {
    const { bot, car, internals } = setupFoot(2.5);
    expect(internals.buildEnterVehicleInput(bot, car, 1 / 60).actions & InputAction.JUMP_HANDBRAKE).toBe(0);
  });

  it('素手で武器へ走る Bot は、間に止まっている車両を跳び越えて進む', () => {
    const { world, bot, car } = setupFoot(4);
    world.pickups.length = 0;
    world.pickups.push({
      id: 'pk_over_car',
      x: bot.x + 14,
      y: bot.y,
      kind: 'weapon',
      weaponId: 'smg',
      respawnTimer: 0,
    });
    runWorld(world, 3);
    expect(bot.x).toBeGreaterThan(car.x + 2);
  });
});
