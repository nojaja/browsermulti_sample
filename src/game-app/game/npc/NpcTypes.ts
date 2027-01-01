export type NpcDriverRole =
  | 'civilian'
  | 'police'
  | 'swat'
  | 'agent'
  | 'military'
  | 'paramedic'
  | 'firefighter'
  | 'hansya'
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

export type PoliceTacticalRole =
  | 'NONE'
  | 'HEAD_ON_INTERCEPTOR'
  | 'LEAD_CUTTER'
  | 'REAR_PINCHER'
  | 'FLANK_SEALER'
  /** 徒歩プレイヤーへの車両突撃担当（police_wanted_ai.md §3.1） */
  | 'PED_HUNTER';

export type PoliceTacticalState =
  | 'PURSUE'
  | 'HEAD_ON_INTERCEPT'
  | 'OVERTAKE_CLEAR'
  | 'OVERTAKE_PASS'
  | 'CUT_IN_BLOCK'
  | 'TAIL_SHADOW'
  | 'REAR_PIN_CLOSE'
  | 'FLANK_SEAL'
  | 'SIDE_SWIPE_RAM'
  | 'PIN_HOLD'
  | 'DISMOUNT_SURROUND'
  | 'PED_CHARGE'
  | 'PED_BRAKE_DISMOUNT'
  | 'RECOVERY';

export interface NpcDriverAI {
  role: NpcDriverRole;
  state: NpcDriverState;
  aggression: boolean;
  maxDriveSpeed: number | null;
  stayInCar: boolean;
  useCarWeapon: boolean;
  isAggressivePersonality: boolean;
  hansyaId?: string;
  targetEntityId?: string | null;
  targetX?: number;
  targetY?: number;
  stateTimer: number;
  emergencyApproachTimer?: number;
  stopLineCooldown: number;
  lastTileKey: string;
  /** 矢印タイルで始めた旋回の目標の向き [rad] と打ち切る時刻 [s]（曲がり切るまで前輪を切り続ける） */
  tileTurn?: { angle: number; until: number };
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
  /** 車線走行（v3 マップ。npc_vehicle_ai.md §7）: 走っている車線・接続路と、次に進む経路 */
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
  /** car_thief 暴走時のグラフ経路ウェイポイント列 */
  thiefRoutePoints?: Array<{ x: number; y: number }>;
  /** car_thief 暴走時の現在目標ウェイポイントインデックス */
  thiefRouteIndex?: number;
  laneStopTimer?: number;
  /** 前方の車両に塞がれて止まっている時間（長く続いたら従来の回避へ切り替える） */
  laneBlockedTimer?: number;
  laneFallbackTimer?: number;
  /** 乗っ取り直後にドアを閉めるモーション完了まで待機するタイマー（秒） */
  boardingDoorTimer?: number;
  /** 統合警察AI戦術ロール（RoleArbitrator により割り当て） */
  policeRole?: PoliceTacticalRole;
  /** 統合警察AIの近接戦術ステート */
  policeTacticalState?: PoliceTacticalState;
  /** ロール変更ヒステリシスタイマー（秒） */
  policeRoleLockTimer?: number;
  /** 現戦術ステート経過時間（秒） */
  policeStateTimer?: number;
  /** スタック検知タイマー（秒） */
  policeStuckTimer?: number;
  /** 日本LHT追越方向（+1: 右側・追越車線側, -1: 左側フォールバック） */
  policeOvertakeSide?: number;
  /** リアピン留め角度符号 */
  policeRearAngleSign?: number;
  /** 対向迎撃アプローチ中か */
  policeHeadOnApproach?: boolean;
  /** カットイン試行済みか */
  policeCutInAttempted?: boolean;
  /** Lv.3未満の単純後方追尾再判定タイマー（秒） */
  policeSimpleChaseTimer?: number;
  /** true の間は戦術幅寄せ・体当たりを行わず単純後方追尾する */
  policeSimpleChaseMode?: boolean;
  /** PIN_HOLD 中の降車カウント（秒）。手配度別の降車遅延に達すると降車する */
  policePinCountdown?: number;
  /** Lv.1〜2 で幅寄せを譲歩済みか（PURSUE へ戻るまで再幅寄せしない） */
  policeSideRamYielded?: boolean;
}

export type NpcPedRole =
  | 'civilian'
  | 'mugger'
  | 'side_by_side_walker'
  | 'car_thief'
  | 'paramedic'
  | 'firefighter'
  | 'cop'
  | 'swat_trooper'
  | 'agent'
  | 'soldier'
  | 'hansya_member';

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

/** 警察・軍の徒歩 NPC の役割（視認・反撃・脅威の判定で共通に使う） */
export const POLICE_PED_ROLES: ReadonlySet<NpcPedRole> = new Set<NpcPedRole>([
  'cop',
  'swat_trooper',
  'agent',
  'soldier',
]);
