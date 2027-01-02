import { describe, expect, it } from 'vitest';
import type { LaneNetwork, LanePath } from '../../../../../src/domain/road/laneNetwork';
import { CHUNK_METERS } from '../../../../../src/domain/schema/mapSchema';
import { PlayerActor } from '../../../../../src/game-app/game/CharacterActor';
import { GameRandom } from '../../../../../src/game-app/game/GameRandom';
import { BotAiController } from '../../../../../src/game-app/game/systems/bot/BotAiController';
import {
  MISSION_MIN_DISTANCE_METERS,
  pickForwardRoadDestination,
  pickMissionDestination,
} from '../../../../../src/game-app/game/systems/mission/MissionDestinations';
import {
  computeVehicleMissionReward,
  isVehicleEligibleForMission,
} from '../../../../../src/game-app/game/systems/mission/MissionRules';
import type { MissionWorldPort } from '../../../../../src/game-app/game/systems/mission/MissionTypes';
import { VehicleMissionSystem } from '../../../../../src/game-app/game/systems/mission/VehicleMissionSystem';
import { createVehicleActor } from '../../../../../src/game-app/game/VehicleActor';
import type { HudNoticeEvent, NpcPedestrian, PlayerEntity, ScorePopupEvent } from '../../../../../src/game-app/game/WorldTypes';
import { InputAction } from '../../../../../src/game-app/input/InputManager';
import { type CityMapData, TileType } from '../../../../../src/map/MapData';
import { runBoarding } from '../../../../helpers/game/boarding';

/**
 * テスト用の簡易ワールドポートを作成する。
 * @param seed 乱数シード
 * @returns ミッションシステム用テストポート
 */
function createTestMissionPort(seed = 42): {
  port: MissionWorldPort;
  scores: Map<string, number>;
  popups: ScorePopupEvent[];
  notices: HudNoticeEvent[];
  peds: NpcPedestrian[];
  assignedDrivers: Array<{ vehicleId: string; npcId: string }>;
} {
  const width = 40;
  const height = 40;
  const tileSize = 10; // 400m x 400m
  const tiles = new Uint8Array(width * height);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = y * width + x;
      if (y % 2 === 0) tiles[idx] = TileType.ROAD;
      else tiles[idx] = TileType.SIDEWALK;
    }
  }
  const map: CityMapData = {
    id: 'shibuya',
    width,
    height,
    tileSize,
    tiles,
    zones: [],
    paintShops: [],
    crushers: [],
    pickupSpawns: [],
    playableBounds: { hasBorder: true, minX: 0, minY: 0, maxX: width * tileSize, maxY: height * tileSize },
  } as unknown as CityMapData;

  const scores = new Map<string, number>();
  const popups: ScorePopupEvent[] = [];
  const notices: HudNoticeEvent[] = [];
  const peds: NpcPedestrian[] = [];
  const players = new Map<string, PlayerEntity>();
  const vehicles = new Map<string, ReturnType<typeof createVehicleActor>>();
  const assignedDrivers: Array<{ vehicleId: string; npcId: string }> = [];
  let seq = 1;
  let pedSeq = 0;

  const port: MissionWorldPort = {
    map,
    project: null,
    laneNetwork: null,
    random: new GameRandom(seed),
    players,
    vehicles,
    pedestrians: peds,
    recentScorePopups: popups,
    recentHudNotices: notices,
    /**
     * テスト用の接地面標高（常に0）。
     * @returns 0
     */
    getGroundElevationAt: () => 0,
    /**
     * テスト用の遮蔽判定（常に false）。
     * @returns false
     */
    isPointBlocked: () => false,
    /**
     * テスト用のポイント加算処理。
     * @param playerId プレイヤーID
     * @param points 加算ポイント
     */
    addActionPoints: (playerId, points) => {
      scores.set(playerId, (scores.get(playerId) ?? 0) + points);
    },
    /**
     * テスト用のエンティティID採番。
     * @param prefix 接頭辞
     * @returns 採番ID
     */
    nextEntityId: (prefix) => `${prefix}_${seq++}`,
    /** @returns 歩行者の同期用の番号 */
    nextPedestrianNumericId: () => 30000 + pedSeq++,
    /**
     * テスト用のNPC運転手割り当て記録。
     * @param vehicle 対象車両
     * @param npcId 乗り込んだNPC ID
     */
    assignNpcDriver: (vehicle, npcId) => {
      vehicle.isNpc = true;
      vehicle.driverId = npcId;
      assignedDrivers.push({ vehicleId: vehicle.id, npcId });
    },
  };

  return { port, scores, popups, notices, peds, assignedDrivers };
}

describe('VehicleMissionSystem', () => {
  it('除外車両と対象車両を正しく判定する', () => {
    expect(isVehicleEligibleForMission('compact')).toBe(true);
    expect(isVehicleEligibleForMission('compact')).toBe(true);
    expect(isVehicleEligibleForMission('sports')).toBe(true);
    expect(isVehicleEligibleForMission('taxi')).toBe(true);
    expect(isVehicleEligibleForMission('adtruck')).toBe(true);

    expect(isVehicleEligibleForMission('train')).toBe(false);
    expect(isVehicleEligibleForMission('police')).toBe(false);
    expect(isVehicleEligibleForMission('swat')).toBe(false);
    expect(isVehicleEligibleForMission('ambulance')).toBe(false);
    expect(isVehicleEligibleForMission('firetruck')).toBe(false);
    expect(isVehicleEligibleForMission('tank')).toBe(false);
    expect(isVehicleEligibleForMission('apc')).toBe(false);
    expect(isVehicleEligibleForMission('agent_car')).toBe(false);
  });

  it('車両種類・耐久度・距離に応じて報酬が変動する', () => {
    const shortCompactFull = computeVehicleMissionReward({
      category: 'compact',
      vehicleHpRatio: 1.0,
      distanceMeters: 220,
    });
    const longCompactFull = computeVehicleMissionReward({
      category: 'compact',
      vehicleHpRatio: 1.0,
      distanceMeters: 420,
    });
    const longCompactDamaged = computeVehicleMissionReward({
      category: 'compact',
      vehicleHpRatio: 0.2,
      distanceMeters: 420,
    });
    const longSportsFull = computeVehicleMissionReward({
      category: 'sports',
      vehicleHpRatio: 1.0,
      distanceMeters: 420,
    });

    expect(longCompactFull).toBeGreaterThan(shortCompactFull);
    expect(longCompactFull).toBeGreaterThan(longCompactDamaged);
    expect(longSportsFull).toBeGreaterThan(longCompactFull);
  });

  it('乗車地点から1チャンク以上離れたランダムな目的地をシード決定論的に選ぶ', () => {
    const envA = createTestMissionPort(99);
    const envB = createTestMissionPort(99);
    const destA = pickMissionDestination(envA.port, 50, 50);
    const destB = pickMissionDestination(envB.port, 50, 50);

    expect(destA).not.toBeNull();
    expect(destA).toEqual(destB);
    expect(MISSION_MIN_DISTANCE_METERS).toBe(CHUNK_METERS);
    const dist = Math.hypot((destA?.x ?? 0) - 50, (destA?.y ?? 0) - 50);
    expect(dist).toBeGreaterThanOrEqual(CHUNK_METERS);
    expect(['parking', 'road', 'sidewalk']).toContain(destA?.kind);
  });

  it('目的地は車両ごとに固定され、他プレイヤーが乗り降りしても変更されない', () => {
    const { port, peds } = createTestMissionPort(21);
    const sys = new VehicleMissionSystem(port);

    const p1 = new PlayerActor({ id: 'p1', name: 'P1', isBot: false, x: 30, y: 30, colorIndex: 0 });
    const p2 = new PlayerActor({ id: 'p2', name: 'P2', isBot: false, x: 32, y: 30, colorIndex: 1 });
    const sedan = createVehicleActor('compact', 'v1', undefined, 30, 30, 0);
    port.players.set(p1.id, p1);
    port.players.set(p2.id, p2);
    port.vehicles.set(sedan.id, sedan);

    p1.vehicleId = sedan.id;
    sys.onPlayerEnterVehicle(p1, sedan);
    const firstDest = sys.getMission(p1.id);
    expect(firstDest).not.toBeNull();
    const destX = firstDest?.destX;
    const destY = firstDest?.destY;

    // p1 が降車して p2 が乗車しても目的地・NPC数は変わらない
    sys.onPlayerExitVehicle(p1, sedan);
    p1.vehicleId = null;
    p2.vehicleId = sedan.id;
    sys.onPlayerEnterVehicle(p2, sedan);

    const secondDest = sys.getMission(p2.id);
    expect(secondDest?.destX).toBe(destX);
    expect(secondDest?.destY).toBe(destY);
    expect(peds).toHaveLength(1);
  });

  it('通常車両で目的地降車→NPC乗り込み完了→報酬付与＆通常NPC乗車車両になる（プレイヤー回避向き補正含む）', () => {
    const { port, scores, notices, peds, assignedDrivers } = createTestMissionPort(7);
    const sys = new VehicleMissionSystem(port);

    const player = new PlayerActor({ id: 'p1', name: 'P1', isBot: false, x: 30, y: 30, colorIndex: 0 });
    const veh = createVehicleActor('compact', 'v1', undefined, 30, 30, 0);
    port.players.set(player.id, player);
    port.vehicles.set(veh.id, veh);

    player.vehicleId = veh.id;
    sys.onPlayerEnterVehicle(player, veh);
    const mission = sys.getMission(player.id);
    expect(mission).not.toBeNull();
    expect(peds).toHaveLength(1);
    const missionNpcId = peds[0].id;

    // 目的地で車両の正面にプレイヤーが立って降車するケース
    veh.x = mission!.destX;
    veh.y = mission!.destY;
    veh.angle = 0;
    player.x = veh.x + 3.0;
    player.y = veh.y;
    player.vehicleId = null;
    sys.onPlayerExitVehicle(player, veh);
    expect(sys.getMissionByVehicle(veh.id)?.phase).toBe('boarding');

    for (let i = 0; i < 80; i++) {
      sys.step(0.05);
    }

    expect(sys.getMissionByVehicle(veh.id)).toBeNull();
    expect(peds).toHaveLength(0);
    expect(assignedDrivers).toEqual([{ vehicleId: veh.id, npcId: missionNpcId }]);
    expect(veh.isNpc).toBe(true);
    expect(veh.driverId).toBe(missionNpcId);
    // 正面(0 rad)にいたプレイヤーを避ける方向へ角度が変わっている
    expect(Math.abs(veh.angle)).toBeGreaterThan(Math.PI / 3);
    expect(scores.get(player.id) ?? 0).toBeGreaterThan(0);
    expect(notices.some((n) => n.text.includes('ミッションクリア'))).toBe(true);
  });

  it('目的地で降車して配達が成立した車両だけを、届けたプレイヤーの配達済み車両に記録する（§5.2 5.）', () => {
    const { port } = createTestMissionPort(7);
    const sys = new VehicleMissionSystem(port);
    const player = new PlayerActor({ id: 'p1', name: 'P1', isBot: true, x: 30, y: 30, colorIndex: 0 });
    const veh = createVehicleActor('compact', 'v1', undefined, 30, 30, 0);
    port.players.set(player.id, player);
    port.vehicles.set(veh.id, veh);
    player.vehicleId = veh.id;
    sys.onPlayerEnterVehicle(player, veh);
    const mission = sys.getMission(player.id);

    // 目的地以外での降車は記録しない
    player.vehicleId = null;
    sys.onPlayerExitVehicle(player, veh);
    expect(player.deliveredVehicleIds?.has(veh.id) ?? false).toBe(false);

    player.vehicleId = veh.id;
    sys.onPlayerEnterVehicle(player, veh);
    veh.x = mission!.destX;
    veh.y = mission!.destY;
    player.vehicleId = null;
    sys.onPlayerExitVehicle(player, veh);
    expect(player.deliveredVehicleIds?.has(veh.id)).toBe(true);
  });

  it('通常車両の待機NPCが死亡するとミッション失敗になる', () => {
    const { port, scores, notices, peds } = createTestMissionPort(12);
    const sys = new VehicleMissionSystem(port);

    const player = new PlayerActor({ id: 'p1', name: 'P1', isBot: false, x: 30, y: 30, colorIndex: 0 });
    const veh = createVehicleActor('compact', 'v1', undefined, 30, 30, 0);
    port.players.set(player.id, player);
    port.vehicles.set(veh.id, veh);

    player.vehicleId = veh.id;
    sys.onPlayerEnterVehicle(player, veh);
    expect(peds).toHaveLength(1);

    peds[0].alive = false;
    peds[0].state = 'dead';
    sys.step(0.05);

    expect(sys.getMissionByVehicle(veh.id)).toBeNull();
    expect(scores.get(player.id) ?? 0).toBe(0);
    expect(notices.some((n) => n.text.includes('ミッション失敗'))).toBe(true);
  });

  it('タクシーは乗車マーカー → 乗客が乗る → 降車マーカー → 降車・運賃を繰り返し、停車しただけでは車の脇に乗客を出さない（§4.5）', () => {
    const { port, scores, peds } = createTestMissionPort(15);
    const sys = new VehicleMissionSystem(port);

    const player = new PlayerActor({ id: 'p1', name: 'P1', isBot: false, x: 40, y: 40, colorIndex: 0 });
    const taxi = createVehicleActor('taxi', 't1', undefined, 40, 40, 0);
    port.players.set(player.id, player);
    port.vehicles.set(taxi.id, taxi);

    player.vehicleId = taxi.id;
    sys.onPlayerEnterVehicle(player, taxi);
    // 乗車直後に、通常の歩行者のスポーン距離（30〜58m）の乗車地点へマーカーを置き、乗客をそこで待たせる
    const pickup = sys.getMission(player.id);
    expect(pickup?.phase).toBe('pickup');
    const pickupDist = Math.hypot(pickup!.destX - taxi.x, pickup!.destY - taxi.y);
    expect(pickupDist).toBeGreaterThanOrEqual(30);
    expect(pickupDist).toBeLessThanOrEqual(58);
    expect(peds).toHaveLength(1);
    const waiting = peds[0];
    expect(Math.hypot(waiting.x - pickup!.destX, waiting.y - pickup!.destY)).toBeLessThan(8);

    // 乗車地点以外で停車しても車の脇に乗客は出ない
    taxi.vx = 0;
    taxi.vy = 0;
    sys.step(0.05);
    expect(sys.getMissionByVehicle(taxi.id)?.phase).toBe('pickup');
    expect(peds).toHaveLength(1);

    // 乗車マーカーで停車 → 待っていた乗客が乗り込む → 降車マーカー
    taxi.x = pickup!.destX;
    taxi.y = pickup!.destY;
    sys.step(0.05);
    expect(sys.getMissionByVehicle(taxi.id)?.phase).toBe('waiting_passenger');
    for (let i = 0; i < 120; i++) sys.step(0.05);
    const dropoff = sys.getMission(player.id);
    expect(dropoff?.phase).toBe('driving');
    expect(peds).toHaveLength(0);
    expect(Math.hypot(dropoff!.destX - taxi.x, dropoff!.destY - taxi.y)).toBeGreaterThanOrEqual(
      MISSION_MIN_DISTANCE_METERS,
    );

    // 降車マーカーで停車 → 降車・運賃 → 次の乗車マーカー
    taxi.x = dropoff!.destX;
    taxi.y = dropoff!.destY;
    sys.step(0.05);
    expect(sys.getMissionByVehicle(taxi.id)?.phase).toBe('alighting');
    for (const ped of peds) runBoarding(port, ped);
    for (let i = 0; i < 40; i++) sys.step(0.05);
    expect(scores.get(player.id) ?? 0).toBeGreaterThan(0);
    const alighted = peds.find((p) => p.noTaxiBoarding);
    expect(alighted).toBeDefined();
    expect(sys.alightedTaxiNpcIds.has(alighted!.id)).toBe(true);
    for (let i = 0; i < 80; i++) sys.step(0.05);
    const next = sys.getMission(player.id);
    expect(next?.phase).toBe('pickup');
    expect(Math.hypot(next!.destX - taxi.x, next!.destY - taxi.y)).toBeGreaterThanOrEqual(30);
    expect(peds.filter((p) => p.missionOwnerId === taxi.id)).toHaveLength(1);
  });

  it('タクシーの乗車地点で待つ乗客が死亡したら、マーカーを消して 2 秒後に乗車地点を選び直す（§4.5）', () => {
    const { port, peds } = createTestMissionPort(16);
    const sys = new VehicleMissionSystem(port);
    const player = new PlayerActor({ id: 'p1', name: 'P1', isBot: false, x: 40, y: 40, colorIndex: 0 });
    const taxi = createVehicleActor('taxi', 't1', undefined, 40, 40, 0);
    port.players.set(player.id, player);
    port.vehicles.set(taxi.id, taxi);
    player.vehicleId = taxi.id;
    sys.onPlayerEnterVehicle(player, taxi);
    const first = peds[0];
    first.alive = false;
    first.state = 'dead';

    sys.step(0.05);
    expect(sys.getMission(player.id)).toBeNull();
    sys.step(1.9);
    expect(sys.getMission(player.id)).toBeNull();
    sys.step(0.2);
    sys.step(0.05);

    const mission = sys.getMission(player.id);
    expect(mission?.phase).toBe('pickup');
    expect(mission?.npcId).not.toBe(first.id);
    expect(peds.some((p) => p.id === mission?.npcId && p.alive)).toBe(true);
  });

  it('タクシーの乗車地点は、全プレイヤーの視界外の候補があればそこから選ぶ（§4.5）', () => {
    const { port } = createTestMissionPort(17);
    /**
     * X > 80 だけを全プレイヤーの視界外とみなす
     * @param x X座標
     * @returns 視界外なら true
     */
    port.isOutsideAllPlayersVisibility = (x: number): boolean => x > 80;
    const sys = new VehicleMissionSystem(port);
    const player = new PlayerActor({ id: 'p1', name: 'P1', isBot: false, x: 60, y: 60, colorIndex: 0 });
    const taxi = createVehicleActor('taxi', 't1', undefined, 60, 60, 0);
    port.players.set(player.id, player);
    port.vehicles.set(taxi.id, taxi);
    player.vehicleId = taxi.id;

    sys.onPlayerEnterVehicle(player, taxi);

    expect(sys.getMission(player.id)?.destX ?? 0).toBeGreaterThan(80);
  });

  it('ADトラックはエリア外の道路や行き止まりを除外し、エリア内で次へ繋がる道路のみを選定する', () => {
    const { port } = createTestMissionPort(41);
    port.map.playableBounds = { hasBorder: true, minX: 0, maxX: 500, minY: 0, maxY: 500 };

    /**
     * テスト用レーンオブジェクト生成ヘルパー。
     * @param id レーンID
     * @param fromNodeId 始点ノードID
     * @param toNodeId 終点ノードID
     * @param pts 座標列
     * @returns 簡易 LanePath
     */
    const makeLane = (id: string, fromNodeId: string, toNodeId: string, pts: Array<[number, number]>): LanePath =>
      ({
        id,
        kind: 'lane',
        edgeId: id,
        nodeId: null,
        fromNodeId,
        toNodeId,
        laneIndex: 0,
        laneCount: 1,
        points: pts,
        cum: [0, 100],
        length: 100,
        speedLimit: 15,
        medianOffset: 0,
        isOneWay: false,
        edgeWidth: 8,
      }) as unknown as LanePath;

    const paths = new Map<string, LanePath>([
      // 行き止まり（n_dead から出る道がない）
      [
        'dead_end',
        makeLane('dead_end', 'n_start', 'n_dead', [
          [150, 100],
          [250, 100],
        ]),
      ],
      // エリア外へ出る道（n_out が境界外）
      [
        'to_outside',
        makeLane('to_outside', 'n_start', 'n_out', [
          [150, 120],
          [320, 120],
        ]),
      ],
      // エリア内に次が繋がる有効ルート（n_a -> n_b -> n_c）
      [
        'valid_1',
        makeLane('valid_1', 'n_start', 'n_a', [
          [150, 200],
          [250, 200],
        ]),
      ],
      [
        'valid_2',
        makeLane('valid_2', 'n_a', 'n_b', [
          [250, 200],
          [350, 200],
        ]),
      ],
      [
        'valid_3',
        makeLane('valid_3', 'n_b', 'n_c', [
          [350, 200],
          [350, 300],
        ]),
      ],
    ]);

    const nodes = new Map([
      ['n_start', { x: 100, y: 150, hasTrafficLight: false }],
      ['n_dead', { x: 250, y: 100, hasTrafficLight: false }],
      ['n_out', { x: 520, y: 120, hasTrafficLight: false }],
      ['n_a', { x: 250, y: 200, hasTrafficLight: false }],
      ['n_b', { x: 350, y: 200, hasTrafficLight: false }],
      ['n_c', { x: 350, y: 300, hasTrafficLight: false }],
    ]);

    (port as { laneNetwork: LaneNetwork | null }).laneNetwork = {
      paths,
      crosswalks: [],
      nodes,
    } as unknown as LaneNetwork;

    for (let i = 0; i < 10; i++) {
      const dest = pickForwardRoadDestination(port, 50, 200, 0);
      expect(dest).not.toBeNull();
      // 必ず有効ルート(y=200 or x=350)上の点が選ばれ、行き止まり(y=100)やエリア外(y=120)は選ばれない
      expect(dest?.y).not.toBe(100);
      expect(dest?.y).not.toBe(120);
    }
  });

  it('Botは相手不在でも車両ミッションが有効なら降車せず目的地へ走行する', () => {
    const { port } = createTestMissionPort(55);
    const sys = new VehicleMissionSystem(port);
    const bot = new PlayerActor({ id: 'b1', name: 'BOT1', isBot: true, x: 30, y: 30, colorIndex: 1 });
    const sedan = createVehicleActor('compact', 'v_bot', undefined, 30, 30, 0);
    port.players.set(bot.id, bot);
    port.vehicles.set(sedan.id, sedan);

    bot.vehicleId = sedan.id;
    sys.onPlayerEnterVehicle(bot, sedan);

    const fakeWorld = {
      map: port.map,
      players: port.players,
      vehicles: port.vehicles,
      pickups: [],
      random: port.random,
      vehicleMissions: sys,
      /**
       * テスト用の遮蔽判定（常に false）。
       * @returns false
       */
      isPointBlocked: () => false,
      /**
       * テスト用のタイル取得（常に道路）。
       * @returns 道路タイル種別
       */
      getTileAtWorld: () => TileType.ROAD,
      /**
       * テスト用の地面高度（常に 0）。
       * @returns 0
       */
      getGroundElevationAt: () => 0,
    } as unknown as ConstructorParameters<typeof BotAiController>[0];
    const ai = new BotAiController(fakeWorld);

    // 相手不在の素手 Bot でもミッションがある場合は降車せず目的地へ走行する
    const unarmedDrive = ai.computeBotInput(bot, 0.05);
    expect(unarmedDrive.actions & InputAction.ENTER_EXIT).toBe(0);
    expect(unarmedDrive.moveY).toBeLessThan(0);

    // 武装 Bot も同様にミッション目的地へ走行する
    bot.weapons.push({ id: 'pistol', ammo: 20 });
    bot.activeWeaponIndex = 1;
    const armedDrive = ai.computeBotInput(bot, 0.05);
    expect(armedDrive.actions & InputAction.ENTER_EXIT).toBe(0);
    expect(armedDrive.moveY).toBeLessThan(0);
  });

  it('ADトラックは進行方向の道路上に目的地が設定され、通過すると報酬と次の目的地が出る', () => {
    const { port, scores } = createTestMissionPort(25);
    const sys = new VehicleMissionSystem(port);

    const player = new PlayerActor({ id: 'p1', name: 'P1', isBot: false, x: 50, y: 100, colorIndex: 0 });
    const adtruck = createVehicleActor('adtruck', 'a1', undefined, 50, 100, 0);
    port.players.set(player.id, player);
    port.vehicles.set(adtruck.id, adtruck);

    player.vehicleId = adtruck.id;
    sys.onPlayerEnterVehicle(player, adtruck);
    const m1 = sys.getMission(player.id);
    expect(m1).not.toBeNull();
    expect(m1?.destKind).toBe('road');
    expect(m1?.destX).toBeGreaterThan(adtruck.x);

    const firstId = m1!.id;
    // 目的地を通過（降車せずとも通過で報酬＋次目的地）
    adtruck.x = m1!.destX;
    adtruck.y = m1!.destY;
    sys.step(0.05);

    const firstScore = scores.get(player.id) ?? 0;
    expect(firstScore).toBeGreaterThan(0);
    const m2 = sys.getMission(player.id);
    expect(m2).not.toBeNull();
    expect(m2?.id).not.toBe(firstId);
    expect(m2?.checkpointsCleared).toBe(1);
  });

  it('セーフエリア（playableBounds）外や境界際の候補は除外される', () => {
    const { port, peds } = createTestMissionPort(33);
    port.map.playableBounds = {
      hasBorder: true,
      minX: 100,
      maxX: 350,
      minY: 100,
      maxY: 350,
    };

    const sys = new VehicleMissionSystem(port);
    const player = new PlayerActor({ id: 'p1', name: 'P1', isBot: false, x: 120, y: 120, colorIndex: 0 });
    const veh = createVehicleActor('compact', 'v1', undefined, 120, 120, 0);
    port.players.set(player.id, player);
    port.vehicles.set(veh.id, veh);

    player.vehicleId = veh.id;
    sys.onPlayerEnterVehicle(player, veh);
    const mission = sys.getMission(player.id);
    expect(mission).not.toBeNull();
    expect(mission?.destX).toBeGreaterThanOrEqual(106.5);
    expect(mission?.destX).toBeLessThanOrEqual(343.5);
    expect(mission?.destY).toBeGreaterThanOrEqual(106.5);
    expect(mission?.destY).toBeLessThanOrEqual(343.5);

    expect(peds).toHaveLength(1);
    expect(peds[0].x).toBeGreaterThanOrEqual(101.5);
    expect(peds[0].x).toBeLessThanOrEqual(348.5);
    expect(peds[0].y).toBeGreaterThanOrEqual(101.5);
    expect(peds[0].y).toBeLessThanOrEqual(348.5);
  });
});
