import type { LaneNetwork } from '../../../../domain/road/laneNetwork';
import type { RoadSurfaceQuery } from '../../../../domain/road/walkSurface';
import type { MapProject } from '../../../../domain/schema/mapSchema';
import type { CityMapData } from '../../../../map/MapData';
import type { VehicleCategory } from '../../constants';
import type { GameRandom } from '../../GameRandom';
import type { VehicleActor } from '../../VehicleActor';
import type { HudNoticeEvent, NpcPedestrian, PlayerEntity, ScorePopupEvent } from '../../WorldTypes';
import type { MissionMarkerFrame } from './MissionMarkerFrame';

/** ミッション種別 */
export type VehicleMissionMode = 'delivery' | 'taxi' | 'adtruck' | 'bus';

/** 目的地種別 */
export type MissionDestinationKind = 'parking' | 'road' | 'sidewalk';

/** ミッション状態フェーズ */
export type VehicleMissionPhase = 'driving' | 'boarding' | 'idle_taxi' | 'pickup' | 'waiting_passenger' | 'alighting';

/** ミッション目的地候補 */
export interface MissionDestinationCandidate {
  x: number;
  y: number;
  yaw: number;
  kind: MissionDestinationKind;
}

/** バスの乗車マーカーを置く停留所 */
export interface BusPickupStop {
  /** 停留所キー */
  key: string;
  x: number;
  y: number;
  z: number;
  yaw: number;
  /** マーカーの枠 */
  marker: MissionMarkerFrame;
}

/** 車両ごとのアクティブな車両ミッション状態 */
export interface VehicleMissionState {
  id: string;
  mode: VehicleMissionMode;
  vehicleId: string;
  vehicleCategory: VehicleCategory;
  /** 現在乗車しているプレイヤーID（未乗車時は null） */
  activePlayerId: string | null;
  /** 報酬受取対象のプレイヤーID（通常車両降車後やタクシー降車中などに使用） */
  rewardPlayerId: string | null;
  /** 後方互換: 表示オーナーID */
  ownerId: string;
  startX: number;
  startY: number;
  destX: number;
  destY: number;
  destZ: number;
  destYaw: number;
  destKind: MissionDestinationKind;
  /** 目的地マーカーの枠（目的地の無い間と、古いリプレイには無い） */
  marker?: MissionMarkerFrame;
  distanceMeters: number;
  /** 待機NPC / 乗り込み中NPC / 降車中NPC のID */
  npcId: string | null;
  phase: VehicleMissionPhase;
  phaseElapsedSec: number;
  /** 報酬計算時に固定する車両耐久度比（0〜1） */
  lockedHpRatio: number | null;
  /** 目的地が有効でマーカー・矢印を表示すべきか */
  hasDestination: boolean;
  /** 降車時に避けるべきプレイヤー座標 */
  avoidPlayerX: number | null;
  avoidPlayerY: number | null;
  /** ADトラック通過回数 */
  checkpointsCleared: number;
  /** タクシー次乗客待ちクールダウン（秒） */
  passengerCooldownSec?: number;
  /** バス乗降中の複数NPC IDリスト */
  passengerNpcIds?: string[];
  /** バスに現在乗車しているNPC人数（運転者を除く） */
  onboardPassengerCount?: number;
  /** バスの乗客の定員（運転者を除く） */
  passengerCapacity?: number;
  /** バスの乗車マーカーを置く停留所（満員・見つからない間は無い） */
  pickupStop?: BusPickupStop;
  /** バスの目的地（destX 等）が、乗客を降ろす地点として決まっているか */
  hasDropoff?: boolean;
  /** バスの乗車マーカーを調べ直すまでの秒数 */
  pickupSearchSec?: number;
  /** バスの降車地点を選び直すまでの秒数 */
  dropoffRetrySec?: number;
  /** 現在の停留所キー */
  currentBusStopKey?: string;
  /** 直近に巡回した停留所キー履歴（しばらく目的地から除外する） */
  recentBusStopKeys?: string[];
  /** 今回降車しているNPC人数（報酬計算用） */
  alightCount?: number;
}

/** VFX/HUD連携用ミッションイベント */
export interface VehicleMissionEvent {
  ownerId: string;
  vehicleId: string;
  missionId: string;
  type: 'started' | 'completed' | 'failed' | 'cancelled';
  x: number;
  y: number;
  z: number;
  yaw: number;
  reward?: number;
}

/** 目的地探索・NPC運転化に必要なワールドポート */
export interface MissionWorldPort {
  readonly map: CityMapData;
  readonly project: MapProject | null;
  readonly laneNetwork: LaneNetwork | null;
  /** 描画と同じ車道・歩道の範囲（地形の無いマップでは null） */
  readonly roadSurfaces?: RoadSurfaceQuery | null;
  readonly random: GameRandom;
  readonly players: Map<string, PlayerEntity>;
  readonly vehicles: Map<string, VehicleActor>;
  readonly pedestrians: NpcPedestrian[];
  readonly recentScorePopups: ScorePopupEvent[];
  readonly recentHudNotices: HudNoticeEvent[];
  getGroundElevationAt(x: number, y: number, refZ?: number): number;
  isPointBlocked(x: number, y: number, radius: number, refZ?: number): boolean;
  /** 全プレイヤーの視界外か（タクシーの乗車地点を通常の歩行者と同じ規則で選ぶため。省略時は視界を考慮しない） */
  isOutsideAllPlayersVisibility?(x: number, y: number): boolean;
  addActionPoints(playerId: string, points: number): void;
  nextEntityId(prefix: string): string;
  /** 乗客・受取人の同期用の番号を発行する（通りの歩行者と重ならない） */
  nextPedestrianNumericId(): number;
  /** NPCが乗り込んだ車両を通常のNPC乗車車両として登録する */
  assignNpcDriver(vehicle: VehicleActor, npcId: string): void;
}
