export type AiControlMode = 'dummy' | 'physics';

export type NpcDriverRole =
  | 'civilian'
  | 'police'
  | 'swat'
  | 'agent'
  | 'military'
  | 'paramedic'
  | 'firefighter'
  | 'gang'
  | 'bus_driver'
  | 'taxi_driver'
  | 'tv_crew'
  | 'car_thief';

export type NpcDriverState =
  | 'patrol'
  | 'blocked_honking'
  | 'yielding_to_siren'
  | 'panic_drive'
  | 'panic_flee_foot'
  | 'evacuate_fire'
  | 'carjacked_flee'
  | 'carjacked_retaliate'
  | 'pursuing'
  | 'responding_emergency'
  | 'leaving_scene'
  | 'deploying_crew'
  | 'bus_stop_wait'
  | 'goto_area'
  | 'follow_car'
  | 'braking_stop';

export type ThreatSearchMode = 'none' | 'line_of_sight' | 'area';
export type ThreatReactionMode = 'none' | 'attack' | 'flee';

export interface NpcDriverAI {
  role: NpcDriverRole;
  state: NpcDriverState;
  aggression: boolean;
  maxDriveSpeed: number | null;
  stayInCar: boolean;
  useCarWeapon: boolean;
  isAggressivePersonality: boolean;
  isDummyTraffic: boolean;
  gangId?: string;
  targetEntityId?: string | null;
  targetX?: number;
  targetY?: number;
  stateTimer: number;
  emergencyApproachTimer?: number;
  stopLineCooldown: number;
  lastTileKey: string;
  threatSearch: ThreatSearchMode;
  threatReaction: ThreatReactionMode;
  crewDeployed: boolean;
  missionOrder?: 'goto_area' | 'follow_car' | 'kill_char' | 'destroy_car' | 'drive_away' | null;
  blockedTime?: number;
  avoidanceMode?: 'none' | 'detour' | 'reverse';
  avoidanceTimer?: number;
  avoidanceDir?: -1 | 1;
  avoidanceTargetAngle?: number;
  avoidanceBaseAngle?: number;
  avoidanceLaneX?: number;
  avoidanceLaneY?: number;
  roadAlignTimer?: number;
  /** 車線走行（v3 マップ。npc_vehicle_ai_spec.md §7）: 走っている車線・接続路と、次に進む経路 */
  laneId?: string | null;
  laneNextId?: string | null;
  /** 次の交差点で使う車線番号（左折は 0、右折は右端。null は通常の車線選択） */
  laneRouteIndex?: number | null;
  /** 次の交差点で進む枝（エッジ ID）と曲がり方 */
  laneRouteEdgeId?: string | null;
  laneRouteTurn?: 'straight' | 'left' | 'right' | 'uturn' | null;
  /** 右車線（追い越し車線）を好む車両か（生成時に 30% で決める） */
  preferRightLane?: boolean;
  /** 追い越し中の残り時間（この間は右車線に留まる） */
  laneOvertakeTimer?: number;
  /** 信号の無い停止線で一時停止を済ませた車線 */
  laneStopDoneId?: string | null;
  laneStopTimer?: number;
  /** 前方の車両に塞がれて止まっている時間（長く続いたら従来の回避へ切り替える） */
  laneBlockedTimer?: number;
  laneFallbackTimer?: number;
}

export type NpcPedRole =
  | 'civilian'
  | 'mugger'
  | 'elvis'
  | 'car_thief'
  | 'paramedic'
  | 'firefighter'
  | 'cop'
  | 'swat_trooper'
  | 'agent'
  | 'soldier'
  | 'gang_member';

export type NpcPedState =
  | 'walk'
  | 'wait_crosswalk'
  | 'flee'
  | 'retaliate'
  | 'knockdown'
  | 'steal_car'
  | 'reclaim_car'
  | 'reviving'
  | 'firefighting'
  | 'returning_to_vehicle'
  | 'combat'
  | 'arrest'
  | 'dead'
  | 'revived';
