import type { LaneNetwork, LanePath } from '../../../src/domain/road/laneNetwork';
import type { MapProject, PlayableWorldBounds } from '../../../src/domain/schema/mapSchema';
import { NpcPedestrianActor } from '../../../src/game-app/game/CharacterActor';
import type { GameRandom } from '../../../src/game-app/game/GameRandom';
import type { MissionWorldPort } from '../../../src/game-app/game/systems/mission/MissionTypes';
import { VehicleMissionSystem } from '../../../src/game-app/game/systems/mission/VehicleMissionSystem';
import { createVehicleActor, type VehicleActor } from '../../../src/game-app/game/VehicleActor';
import type { HudNoticeEvent, NpcPedestrian, PlayerEntity, ScorePopupEvent } from '../../../src/game-app/game/WorldTypes';
import { type CityMapData, TileType } from '../../../src/map/MapData';
import { runBoarding } from './boarding';

/** isPointBlocked の呼び出し記録 */
export interface BlockedCall {
  x: number;
  y: number;
  radius: number;
}

/** テスト用ミッションポートの生成オプション */
export interface MissionPortOptions {
  /** タイル列（行ごとの文字列。'R' = 道路、'S' = 歩道、それ以外 = 建物） */
  rows?: string[];
  /** タイルサイズ（m） */
  tileSize?: number;
  /** セーフエリア境界（未指定なら null） */
  bounds?: PlayableWorldBounds | null;
  /** 車線ネットワーク */
  laneNetwork?: LaneNetwork | null;
  /** マッププロジェクト */
  project?: MapProject | null;
  /** 乱数列（使い切ったら最後の値を返し続ける） */
  randoms?: number[];
  /** 地面標高 */
  ground?: (x: number, y: number, refZ?: number) => number;
}

/** テスト用ミッションポートと観測用の記録 */
export interface MissionPortFixture {
  port: MissionWorldPort;
  /** プレイヤーIDごとの加算ポイント */
  scores: Map<string, number>;
  /** isPointBlocked の呼び出し記録 */
  blockedCalls: BlockedCall[];
  /** NPC運転手として割り当てられた記録 */
  assignedDrivers: Array<{ vehicleId: string; npcId: string; angle: number }>;
  /** 遮蔽判定（差し替え可能） */
  blocked: { fn: (x: number, y: number, radius: number) => boolean };
  /** 乱数列（差し替え可能） */
  randoms: number[];
}

/**
 * 文字列のタイル列からマップデータを作る。
 * @param rows タイル列
 * @param tileSize タイルサイズ（m）
 * @param bounds セーフエリア境界
 * @returns マップデータ
 */
export function makeTileMap(rows: string[], tileSize: number, bounds: PlayableWorldBounds | null): CityMapData {
  const height = rows.length;
  const width = rows[0]?.length ?? 0;
  const tiles = new Uint8Array(width * height);
  for (let ty = 0; ty < height; ty++) {
    for (let tx = 0; tx < width; tx++) {
      const ch = rows[ty][tx];
      if (ch === 'R') tiles[ty * width + tx] = TileType.ROAD;
      else if (ch === 'S') tiles[ty * width + tx] = TileType.SIDEWALK;
      else tiles[ty * width + tx] = TileType.BUILDING;
    }
  }
  return { width, height, tileSize, tiles, playableBounds: bounds ?? undefined } as unknown as CityMapData;
}

/**
 * 決まった値を順に返す乱数を作る。
 * @param values 返す値の列（使い切ったら最後の値）
 * @returns 乱数
 */
export function sequenceRandom(values: number[]): GameRandom {
  let i = 0;
  return {
    /** @returns 次の値 */
    next: () => {
      const v = values[Math.min(i, values.length - 1)] ?? 0;
      i++;
      return v;
    },
  } as unknown as GameRandom;
}

/**
 * ミッションシステム用のテストポートを作る。
 * @param options 生成オプション
 * @returns テストポートと記録
 */
export function makeMissionPort(options: MissionPortOptions = {}): MissionPortFixture {
  const scores = new Map<string, number>();
  const blockedCalls: BlockedCall[] = [];
  const assignedDrivers: Array<{ vehicleId: string; npcId: string; angle: number }> = [];
  const blocked = {
    /**
     * 既定ではどこもふさがっていない
     * @param _x X座標
     * @param _y Y座標
     * @param _r 半径
     * @returns false
     */
    fn: (_x: number, _y: number, _r: number): boolean => false,
  };
  const randoms = options.randoms ?? [0];
  let seq = 0;
  let pedSeq = 0;
  const port: MissionWorldPort = {
    map: makeTileMap(options.rows ?? [''], options.tileSize ?? 10, options.bounds ?? null),
    project: options.project ?? null,
    laneNetwork: options.laneNetwork ?? null,
    random: sequenceRandom(randoms),
    players: new Map<string, PlayerEntity>(),
    vehicles: new Map<string, VehicleActor>(),
    pedestrians: [] as NpcPedestrian[],
    recentScorePopups: [] as ScorePopupEvent[],
    recentHudNotices: [] as HudNoticeEvent[],
    getGroundElevationAt: options.ground ?? (() => 0),
    /**
     * 遮蔽判定を記録しつつ差し替え可能な判定を返す。
     * @param x X座標
     * @param y Y座標
     * @param radius 半径
     * @returns 遮蔽されていれば true
     */
    isPointBlocked: (x, y, radius) => {
      blockedCalls.push({ x, y, radius });
      return blocked.fn(x, y, radius);
    },
    /**
     * ポイントを加算する。
     * @param playerId プレイヤーID
     * @param points 加算ポイント
     */
    addActionPoints: (playerId, points) => {
      scores.set(playerId, (scores.get(playerId) ?? 0) + points);
    },
    /**
     * 連番IDを返す。
     * @param prefix 接頭辞
     * @returns ID
     */
    nextEntityId: (prefix) => `${prefix}_${++seq}`,
    /** @returns 歩行者の同期用の番号 */
    nextPedestrianNumericId: () => 30000 + pedSeq++,
    /**
     * NPC運転手の割り当てを記録する。
     * @param vehicle 車両
     * @param npcId NPC ID
     */
    assignNpcDriver: (vehicle, npcId) => {
      assignedDrivers.push({ vehicleId: vehicle.id, npcId, angle: vehicle.angle });
    },
  };
  return { port, scores, blockedCalls, assignedDrivers, blocked, randoms };
}

/**
 * 候補収集のために呼ばれた半径 1.5m の遮蔽判定座標だけを取り出す。
 * @param calls 呼び出し記録
 * @returns 座標列
 */
export function candidateProbes(calls: BlockedCall[]): Array<[number, number]> {
  return calls.filter((c) => c.radius === 1.5).map((c) => [c.x, c.y]);
}

/**
 * テスト用の車線を作る。
 * @param id 車線ID
 * @param points 座標列
 * @param fromNodeId 始点ノード
 * @param toNodeId 終点ノード
 * @param kind 種別
 * @returns 車線
 */
export function makeLane(
  id: string,
  points: Array<[number, number]>,
  fromNodeId: string | null = null,
  toNodeId: string | null = null,
  kind: LanePath['kind'] = 'lane',
): LanePath {
  return { id, kind, points, fromNodeId, toNodeId } as unknown as LanePath;
}

/**
 * テスト用の車線ネットワークを作る。
 * @param lanes 車線
 * @param nodes ノード座標
 * @returns 車線ネットワーク
 */
export function makeLaneNetwork(lanes: LanePath[], nodes: Record<string, [number, number]> = {}): LaneNetwork {
  return {
    paths: new Map(lanes.map((l) => [l.id, l])),
    nodes: new Map(Object.entries(nodes).map(([id, [x, y]]) => [id, { x, y, hasTrafficLight: false }])),
    /**
     * 車道の断面を持たない代役（目的地の枠は最小の大きさになる）
     * @returns null
     */
    nearestLane: () => null,
  } as unknown as LaneNetwork;
}

/**
 * テスト用の市民NPCを作る。
 * @param id NPC ID
 * @param x X座標
 * @param y Y座標
 * @param extra 追加プロパティ
 * @returns NPC
 */
export function makeCivilian(id: string, x: number, y: number, extra: Partial<NpcPedestrian> = {}): NpcPedestrian {
  const npc = new NpcPedestrianActor({
    id,
    role: 'civilian',
    state: 'walk',
    x,
    y,
    z: 0,
    angle: 0,
    hp: 50,
    maxHp: 50,
    missionOwnerId: null,
  });
  return Object.assign(npc, extra);
}

/**
 * テスト用のプレイヤーを作る。
 * @param id プレイヤーID
 * @param x X座標
 * @param y Y座標
 * @returns プレイヤー
 */
export function makePlayer(id: string, x = 0, y = 0): PlayerEntity {
  return { id, vehicleId: null, x, y } as unknown as PlayerEntity;
}

/**
 * ハブノードへ繋がる 2 点車線を候補点ごとに作り、ADトラック用の前方候補シナリオを組む。
 * 各候補点 p は「p → p」の車線（始点ノード F_i → ハブ H）で、H → K の車線があるため接続済みとなる。
 * @param points 候補点
 * @returns 車線ネットワーク
 */
export function makeHubNetwork(points: Array<[number, number]>): LaneNetwork {
  const nodes: Record<string, [number, number]> = { H: [5000, 5000], K: [5100, 5000] };
  const lanes = points.map((p, i) => {
    nodes[`F${i}`] = [p[0], p[1]];
    return makeLane(`L${i}`, [p, p], `F${i}`, 'H');
  });
  lanes.push(
    makeLane(
      'HK',
      [
        [9000, 9000],
        [9001, 9000],
      ],
      'H',
      'K',
    ),
  );
  return makeLaneNetwork(lanes, nodes);
}

/** ミッションのテスト文脈 */
export interface MissionContext extends MissionPortFixture {
  sys: VehicleMissionSystem;
  player: PlayerEntity;
  car: VehicleActor;
}

/**
 * 車両とプレイヤーを登録し、乗車させる。
 * @param fx テストポート
 * @param category 車両カテゴリ
 * @param x 車両X
 * @param y 車両Y
 * @param angle 車両の向き
 * @returns テスト文脈
 */
export function board(
  fx: MissionPortFixture,
  category: VehicleActor['category'],
  x: number,
  y: number,
  angle = 0,
): MissionContext {
  const sys = new VehicleMissionSystem(fx.port);
  const player = makePlayer('p1', x, y);
  const car = createVehicleActor(category, 'car1', undefined, x, y, angle);
  car.vx = 0;
  car.vy = 0;
  fx.port.players.set(player.id, player);
  fx.port.vehicles.set(car.id, car);
  player.vehicleId = car.id;
  sys.onPlayerEnterVehicle(player, car);
  return { ...fx, sys, player, car };
}

/**
 * 乗り込み始めた NPC が全員座るまでミッションを進める（player_controls.md §5.5）。
 * @param ctx テスト文脈
 */
export function finishNpcBoarding(ctx: MissionContext): void {
  for (let i = 0; i < 200 && ctx.port.pedestrians.some((p) => p.boarding?.kind === 'enter'); i++) ctx.sys.step(0.05);
}

/**
 * 降り始めた NPC を、ミッションの時間を進めずに全員降ろし終える（本番では歩行者の更新が進める）。
 * @param ctx テスト文脈
 */
export function finishNpcExits(ctx: MissionContext): void {
  for (const p of ctx.port.pedestrians) if (p.boarding?.kind === 'exit') runBoarding(ctx.port, p);
}
