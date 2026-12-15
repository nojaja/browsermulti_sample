import { TileType } from '../../../map/MapData';
import { VEHICLES } from '../constants';
import type { PlayerEntity, VehicleActor, IWorldState as WorldState } from '../WorldTypes';
import type { NpcDriverAI, PoliceTacticalRole, PoliceTacticalState } from './NpcTypes';
import {
  shouldEnterSideSwipe,
  stepDismountSurround,
  stepPedBrakeDismount,
  stepPedCharge,
  stepSideSwipeRam,
} from './PoliceRamAndFootTactics';
import {
  clamp,
  computePlayerBasis,
  computePoliceRelativeMetrics,
  makeTacticalStep,
  type PoliceRelativeMetrics,
  type TacticalContext,
  type TacticalPursuitStep,
  transitionTacticalState,
} from './PoliceTacticalCore';
import { getPoliceWantedProfile, type PoliceWantedProfile } from './PoliceWantedProfile';
import { angleDiff } from './RoadNavigation';

export type { PoliceRelativeMetrics, TacticalPursuitStep } from './PoliceTacticalCore';
export { computePlayerBasis, computePoliceRelativeMetrics } from './PoliceTacticalCore';

/**
 * 単一車両の HEAD_ON_INTERCEPTOR ロール状態を評価する。
 * @param ai - ドライバーAI情報
 * @param m - 相対指標
 * @param hasHeadOn - 既に HEAD_ON_INTERCEPTOR が存在するか
 * @returns この車両が HEAD_ON_INTERCEPTOR として確定した場合は true
 */
function evaluateHeadOnCandidate(ai: NpcDriverAI, m: PoliceRelativeMetrics, hasHeadOn: boolean): boolean {
  if (ai.policeRole === 'HEAD_ON_INTERCEPTOR') {
    if (m.forwardDist < -2.8 || ai.policeTacticalState === 'RECOVERY') {
      ai.policeRole = 'NONE';
      return false;
    }
    return true;
  }
  const isOpposing = m.headingDot < -0.35 && m.forwardDist > 2.0 && m.forwardDist < 48.0;
  // RECOVERY 中・封鎖拘束（PIN_HOLD）中の車両は新たに対向迎撃役へ割り当てない（police_wanted_ai_spec §3.1）
  const reassignable = ai.policeTacticalState !== 'RECOVERY' && ai.policeTacticalState !== 'PIN_HOLD';
  if (!hasHeadOn && isOpposing && reassignable) {
    ai.policeRole = 'HEAD_ON_INTERCEPTOR';
    ai.policeRoleLockTimer = 0.8;
    return true;
  }
  return false;
}

/**
 * 既存の HEAD_ON_INTERCEPTOR を維持または解除する。
 * @param activeSquad - 未降車の追跡車両リスト
 * @param metricsMap - 相対指標マップ
 * @returns 維持された HEAD_ON_INTERCEPTOR（なければ undefined）
 */
function findOrUpdateHeadOnRole(
  activeSquad: VehicleActor[],
  metricsMap: Map<string, PoliceRelativeMetrics>,
): VehicleActor | undefined {
  let headOn: VehicleActor | undefined;
  for (const v of activeSquad) {
    const ai = v.aiDriver;
    const m = metricsMap.get(v.id);
    if (!ai || !m) continue;
    if (evaluateHeadOnCandidate(ai, m, headOn !== undefined)) {
      headOn = v;
    }
  }
  return headOn;
}

/**
 * 既存の LEAD_CUTTER を維持または新規選出する。
 * @param activeSquad - 未降車の追跡車両リスト
 * @param metricsMap - 相対指標マップ
 * @param headOn - 既存の HEAD_ON_INTERCEPTOR
 * @returns 選出された LEAD_CUTTER（なければ undefined）
 */
function findOrAssignLeadCutter(
  activeSquad: VehicleActor[],
  metricsMap: Map<string, PoliceRelativeMetrics>,
  headOn: VehicleActor | undefined,
): VehicleActor | undefined {
  let lead = activeSquad.find((v) => v.aiDriver?.policeRole === 'LEAD_CUTTER');
  if (lead?.aiDriver) {
    const ai = lead.aiDriver;
    const m = metricsMap.get(lead.id);
    if (m && ((ai.policeCutInAttempted && m.forwardDist < -2.8) || ai.policeTacticalState === 'RECOVERY')) {
      ai.policeRole = 'NONE';
      lead = undefined;
    }
  }
  if (headOn || lead) return lead;

  const candidates = activeSquad
    .filter((v) => v !== headOn && v.aiDriver?.policeTacticalState !== 'RECOVERY')
    .sort((a, b) => {
      const fa = metricsMap.get(a.id)?.forwardDist ?? 0;
      const fb = metricsMap.get(b.id)?.forwardDist ?? 0;
      const sa = fa >= -0.8 ? -fa : Math.abs(fa);
      const sb = fb >= -0.8 ? -fb : Math.abs(fb);
      return sa - sb;
    });
  const picked = candidates[0];
  if (picked?.aiDriver) {
    picked.aiDriver.policeRole = 'LEAD_CUTTER';
    picked.aiDriver.policeRoleLockTimer = 0.8;
    return picked;
  }
  return undefined;
}

/**
 * 動的役割調停（RoleArbitrator）: ヒステリシス付きで各追跡車両の戦術ロールを割り当てる。
 * @param squad - 同一ターゲットを追跡中の警察車両群
 * @param target - 対象プレイヤー
 * @param targetSpeed - プレイヤー速度
 * @returns 相対指標マップ
 */
export function assignPolicePursuitRoles(
  squad: VehicleActor[],
  target: PlayerEntity,
  targetSpeed: number,
): Map<string, PoliceRelativeMetrics> {
  const basis = computePlayerBasis(target, targetSpeed);
  const metricsMap = new Map<string, PoliceRelativeMetrics>();
  const activeSquad: VehicleActor[] = [];

  for (const v of squad) {
    if (!v.aiDriver || v.aiDriver.crewDeployed) continue;
    metricsMap.set(v.id, computePoliceRelativeMetrics(v, target, basis));
    if (!v.aiDriver.policeRole) v.aiDriver.policeRole = 'NONE';
    if (!v.aiDriver.policeTacticalState) v.aiDriver.policeTacticalState = 'PURSUE';
    activeSquad.push(v);
  }

  if (target.vehicleId === null) {
    assignPedHunterRoles(activeSquad);
    return metricsMap;
  }

  const headOn = findOrUpdateHeadOnRole(activeSquad, metricsMap);
  const lead = findOrAssignLeadCutter(activeSquad, metricsMap, headOn);

  const support = activeSquad
    .filter((v) => v !== headOn && v !== lead)
    .sort((a, b) => {
      const da = Math.abs(metricsMap.get(a.id)?.forwardDist ?? 0);
      const db = Math.abs(metricsMap.get(b.id)?.forwardDist ?? 0);
      return da - db;
    });

  assignSupportRole(support[0], 'REAR_PINCHER');
  assignSupportRole(support[1], 'FLANK_SEALER');

  return metricsMap;
}

/**
 * 徒歩プレイヤーに対して全有人車両へ車両突撃担当（PED_HUNTER）を割り当てる（police_wanted_ai_spec §3.1）。
 * @param activeSquad - 未降車の追跡車両リスト
 */
function assignPedHunterRoles(activeSquad: VehicleActor[]): void {
  for (const v of activeSquad) {
    if (v.aiDriver) v.aiDriver.policeRole = 'PED_HUNTER';
  }
}

/**
 * ロックタイマーが切れていれば支援ロールを割り当てる。
 * @param v - 対象車両
 * @param role - 割り当てるロール
 */
function assignSupportRole(v: VehicleActor | undefined, role: PoliceTacticalRole): void {
  if (!v?.aiDriver) return;
  if ((v.aiDriver.policeRoleLockTimer ?? 0) <= 0) {
    v.aiDriver.policeRole = role;
  }
}

/**
 * 指定座標が追越レーンとして進入不可または他車で塞がれているか判定する。
 * @param world - ワールド状態
 * @param target - 対象プレイヤー
 * @param px - 判定X座標
 * @param py - 判定Y座標
 * @returns 塞がれていれば true
 */
function isOvertakeProbeBlocked(world: WorldState, target: PlayerEntity, px: number, py: number): boolean {
  const tx = Math.floor(px / world.map.tileSize);
  const ty = Math.floor(py / world.map.tileSize);
  if (tx < 0 || ty < 0 || tx >= world.map.width || ty >= world.map.height) return true;
  const tile = world.map.tiles[ty * world.map.width + tx];
  if (tile === TileType.BUILDING || tile === TileType.WATER || tile === TileType.RAIL) return true;
  for (const veh of world.vehicles.values()) {
    if (veh.exploded || veh.id === target.vehicleId || veh.isPoliceNpc) continue;
    if (Math.hypot(veh.x - px, veh.y - py) < 3.6) return true;
  }
  return false;
}

/**
 * 日本・左側通行（LHT）仕様に基づき追越側を決定する。
 * 右側（中央・追越車線側 +1）を優先し、建物や他車で塞がれていれば左側（-1）へフォールバックする。
 * @param world - ワールド状態
 * @param target - 対象プレイヤー
 * @param pRightX - プレイヤー右方向単位X
 * @param pRightY - プレイヤー右方向単位Y
 * @param carWid - 車両幅
 * @returns +1（右側）または -1（左側）
 */
function chooseLhtOvertakeSide(
  world: WorldState,
  target: PlayerEntity,
  pRightX: number,
  pRightY: number,
  carWid: number,
): number {
  const probeDist = carWid * 2.1;
  const rx = target.x + pRightX * probeDist;
  const ry = target.y + pRightY * probeDist;
  const lx = target.x - pRightX * probeDist;
  const ly = target.y - pRightY * probeDist;

  if (!isOvertakeProbeBlocked(world, target, rx, ry)) return 1;
  if (!isOvertakeProbeBlocked(world, target, lx, ly)) return -1;
  return 1;
}

/** 単純後方追尾モードの再判定間隔（秒） */
const SIMPLE_CHASE_RECHECK_SEC = 3.0;
const SIMPLE_CHASE_PROB_LV1 = 0.8;
const SIMPLE_CHASE_PROB_LV2 = 0.6;

/**
 * 手配度に応じて時間毎に単純後方追尾モードか戦術機動かを再判定する。
 * Lv.3 以降は常に現行の戦術機動（false）、Lv.1〜2 は一定時間毎に単純後方追尾を優先抽選する。
 * @param world - ワールド状態
 * @param ai - ドライバーAI情報
 * @param wantedLevel - 対象手配度
 * @param dt - 経過時間（秒）
 * @returns 単純後方追尾モード中なら true
 */
function updateSimpleChaseDecision(world: WorldState, ai: NpcDriverAI, wantedLevel: number, dt: number): boolean {
  if (wantedLevel >= 3) {
    ai.policeSimpleChaseMode = false;
    ai.policeSimpleChaseTimer = 0;
    return false;
  }
  ai.policeSimpleChaseTimer = (ai.policeSimpleChaseTimer ?? 0) - dt;
  if (ai.policeSimpleChaseTimer <= 0 || ai.policeSimpleChaseMode === undefined) {
    const prob = wantedLevel <= 1 ? SIMPLE_CHASE_PROB_LV1 : SIMPLE_CHASE_PROB_LV2;
    ai.policeSimpleChaseMode = world.random.next() < prob;
    ai.policeSimpleChaseTimer = SIMPLE_CHASE_RECHECK_SEC;
  }
  return ai.policeSimpleChaseMode;
}

/**
 * 警察車両の戦術FSM1ステップを評価し、操舵・速度・ブレーキ指示を返す。
 * @param world - ワールド状態
 * @param v - 警察車両
 * @param ai - ドライバーAI情報
 * @param target - 対象プレイヤー
 * @param squad - 追跡隊列
 * @param metrics - 相対指標
 * @param dist - ターゲット距離
 * @param targetSpeed - ターゲット速度
 * @param dt - 経過時間（秒）
 * @returns 戦術操舵ステップ
 */
export function evaluatePoliceTacticalStep(
  world: WorldState,
  v: VehicleActor,
  ai: NpcDriverAI,
  target: PlayerEntity,
  squad: VehicleActor[],
  metrics: PoliceRelativeMetrics,
  dist: number,
  targetSpeed: number,
  dt: number,
): TacticalPursuitStep {
  ai.policeStateTimer = (ai.policeStateTimer ?? 0) + dt;
  ai.policeRoleLockTimer = Math.max(0, (ai.policeRoleLockTimer ?? 0) - dt);
  const simpleChase = updateSimpleChaseDecision(world, ai, target.wantedLevel, dt);
  const ctx = buildTacticalContext(world, v, ai, target, metrics, dist, targetSpeed);

  updateStuckRecovery(ai, dist, ctx.curSpeed, dt);
  applyGlobalPreemption(ctx);

  if (simpleChase && !SIMPLE_CHASE_IMMUNE_STATES.has(ai.policeTacticalState ?? 'PURSUE')) {
    ai.policeTacticalState = 'PURSUE';
  }
  return dispatchTacticalState(ctx, squad, dt);
}

/** 単純後方追尾モードでも PURSUE へ強制しないステート（police_wanted_ai_spec §3.2） */
const SIMPLE_CHASE_IMMUNE_STATES: ReadonlySet<PoliceTacticalState> = new Set<PoliceTacticalState>([
  'RECOVERY',
  'PIN_HOLD',
  'PED_CHARGE',
  'PED_BRAKE_DISMOUNT',
  'DISMOUNT_SURROUND',
]);

/** 徒歩プレイヤー検知の割込みを受けないステート */
const FOOT_PREEMPT_EXEMPT_STATES: ReadonlySet<PoliceTacticalState> = new Set<PoliceTacticalState>([
  'PED_CHARGE',
  'PED_BRAKE_DISMOUNT',
  'DISMOUNT_SURROUND',
  'RECOVERY',
]);

/** 低速ピン留め割込みを受けないステート */
const PIN_PREEMPT_EXEMPT_STATES: ReadonlySet<PoliceTacticalState> = new Set<PoliceTacticalState>([
  'PIN_HOLD',
  'DISMOUNT_SURROUND',
  'RECOVERY',
]);

/**
 * 戦術ステップ評価に共通の入力（車両寸法・手配度プロファイル等）を組み立てる。
 * @param world - ワールド状態
 * @param v - 警察車両
 * @param ai - ドライバーAI情報
 * @param target - 対象プレイヤー
 * @param m - 相対指標
 * @param dist - ターゲット距離
 * @param targetSpeed - ターゲット速度
 * @returns 戦術評価コンテキスト
 */
function buildTacticalContext(
  world: WorldState,
  v: VehicleActor,
  ai: NpcDriverAI,
  target: PlayerEntity,
  m: PoliceRelativeMetrics,
  dist: number,
  targetSpeed: number,
): TacticalContext {
  const targetVeh = target.vehicleId ? world.vehicles.get(target.vehicleId) : undefined;
  const targetSpec = targetVeh ? VEHICLES[targetVeh.category] : VEHICLES.police;
  const carLen = targetSpec.lengthMeters;
  return {
    world,
    v,
    ai,
    target,
    basis: computePlayerBasis(target, targetSpeed),
    m,
    dist,
    curSpeed: Math.hypot(v.vx, v.vy),
    targetSpeed,
    carLen,
    carWid: targetSpec.widthMeters,
    cutInLeadDist: carLen * 1.42,
    profile: getPoliceWantedProfile(target.wantedLevel),
  };
}

/**
 * 全ステート共通の割込み遷移（徒歩検知 → PED_CHARGE、低速近接 → PIN_HOLD）を適用する。
 * @param ctx - 戦術評価コンテキスト
 */
function applyGlobalPreemption(ctx: TacticalContext): void {
  const { ai, target, dist, targetSpeed } = ctx;
  const state = ai.policeTacticalState ?? 'PURSUE';
  if (target.vehicleId === null) {
    if (!FOOT_PREEMPT_EXEMPT_STATES.has(state)) transitionTacticalState(ai, 'PED_CHARGE');
    return;
  }
  // 参照実装の「ステート経過 0.25s 超」の待ちは設けない（加速度のない追跡操舵で停止車両へ衝突するため。police_wanted_ai_spec §3.2）
  if (PIN_PREEMPT_EXEMPT_STATES.has(state)) return;
  if (targetSpeed < 2.5 && dist < 10.2) {
    transitionTacticalState(ai, 'PIN_HOLD');
  }
}

/**
 * 現在の戦術ステートに対応するステップ処理を実行する。
 * @param ctx - 戦術評価コンテキスト
 * @param squad - 追跡隊列
 * @param dt - 経過時間（秒）
 * @returns 操舵ステップ情報
 */
function dispatchTacticalState(ctx: TacticalContext, squad: VehicleActor[], dt: number): TacticalPursuitStep {
  const { world, v, ai, target, basis, m, dist, curSpeed, targetSpeed, carLen, carWid, cutInLeadDist, profile } = ctx;
  const rearPinDist = carLen * 1.26;
  const blocker = squad.find(
    (s) => s.aiDriver?.policeRole === 'LEAD_CUTTER' || s.aiDriver?.policeRole === 'HEAD_ON_INTERCEPTOR',
  );
  switch (ai.policeTacticalState ?? 'PURSUE') {
    case 'HEAD_ON_INTERCEPT':
      return stepHeadOnIntercept(v, ai, target, m, dist, targetSpeed, carLen, profile);
    case 'OVERTAKE_CLEAR':
      return stepOvertakeClear(ai, target, basis, m, carWid, cutInLeadDist);
    case 'OVERTAKE_PASS':
      return stepOvertakePass(ctx);
    case 'CUT_IN_BLOCK':
      return stepCutInBlock(ai, target, basis, m, dist, curSpeed, targetSpeed, carLen, carWid);
    case 'TAIL_SHADOW':
      return stepTailShadow(world, ai, target, basis, m, blocker, targetSpeed, carWid, rearPinDist);
    case 'REAR_PIN_CLOSE':
      return stepRearPinClose(ai, target, basis, m, dist, curSpeed, targetSpeed, carLen, rearPinDist);
    case 'FLANK_SEAL':
      return stepFlankSeal(ai, target, basis, blocker, dist, targetSpeed, carLen, carWid);
    case 'SIDE_SWIPE_RAM':
      return stepSideSwipeRam(ctx);
    case 'PIN_HOLD':
      return stepPinHold(ctx, dt);
    case 'DISMOUNT_SURROUND':
      return stepDismountSurround(ctx);
    case 'PED_CHARGE':
      return stepPedCharge(ctx);
    case 'PED_BRAKE_DISMOUNT':
      return stepPedBrakeDismount(ctx);
    case 'RECOVERY':
      return stepRecovery(v, ai, target);
    default:
      return stepPursue(world, ai, target, basis, m, dist, carWid, cutInLeadDist, profile);
  }
}

/**
 * 低速スタックを検知して RECOVERY ステートへ遷移させる。
 * @param ai - ドライバーAI情報
 * @param dist - ターゲット距離
 * @param curSpeed - 自車速度
 * @param dt - 経過時間（秒）
 */
function updateStuckRecovery(ai: NpcDriverAI, dist: number, curSpeed: number, dt: number): void {
  const state = ai.policeTacticalState;
  if (state === 'PIN_HOLD' || state === 'DISMOUNT_SURROUND' || state === 'PED_BRAKE_DISMOUNT' || state === 'RECOVERY')
    return;

  if (curSpeed < 1.5 && dist > 9.0) {
    ai.policeStuckTimer = (ai.policeStuckTimer ?? 0) + dt;
  } else {
    ai.policeStuckTimer = Math.max(0, (ai.policeStuckTimer ?? 0) - dt * 2);
  }
  if ((ai.policeStuckTimer ?? 0) > 1.25) {
    ai.policeStuckTimer = 0;
    transitionTacticalState(ai, 'RECOVERY');
  }
}

/**
 * 近接圏内の役割別戦術ステートへ分岐する。
 * @param world - ワールド状態
 * @param ai - ドライバーAI情報
 * @param target - 対象プレイヤー
 * @param basis - プレイヤー基準ベクトル
 * @param m - 相対指標
 * @param carWid - 車両幅
 * @param cutInLeadDist - カットイン先行距離
 */
function dispatchNearPursuitState(
  world: WorldState,
  ai: NpcDriverAI,
  target: PlayerEntity,
  basis: ReturnType<typeof computePlayerBasis>,
  m: PoliceRelativeMetrics,
  carWid: number,
  cutInLeadDist: number,
): void {
  if (ai.policeRole === 'LEAD_CUTTER') {
    ai.policeHeadOnApproach = false;
    ai.policeOvertakeSide = chooseLhtOvertakeSide(world, target, basis.pRightX, basis.pRightY, carWid);
    transitionTacticalState(ai, m.forwardDist >= cutInLeadDist ? 'CUT_IN_BLOCK' : 'OVERTAKE_CLEAR');
    return;
  }
  if (ai.policeRole === 'REAR_PINCHER') {
    transitionTacticalState(ai, 'TAIL_SHADOW');
    return;
  }
  if (ai.policeRole === 'FLANK_SEALER') {
    transitionTacticalState(ai, 'FLANK_SEAL');
  }
}

/**
 * PURSUE ステートの処理と役割別の戦術分岐。
 * @param world - ワールド状態
 * @param ai - ドライバーAI情報
 * @param target - 対象プレイヤー
 * @param basis - プレイヤー基準ベクトル
 * @param m - 相対指標
 * @param dist - 距離
 * @param carWid - 車両幅
 * @param cutInLeadDist - カットイン先行距離
 * @param profile - 手配度プロファイル
 * @returns 操舵ステップ情報
 */
function stepPursue(
  world: WorldState,
  ai: NpcDriverAI,
  target: PlayerEntity,
  basis: ReturnType<typeof computePlayerBasis>,
  m: PoliceRelativeMetrics,
  dist: number,
  carWid: number,
  cutInLeadDist: number,
  profile: PoliceWantedProfile,
): TacticalPursuitStep {
  if (!ai.policeSimpleChaseMode) {
    if (ai.policeRole === 'HEAD_ON_INTERCEPTOR' && dist < 48.0) {
      ai.policeHeadOnApproach = true;
      transitionTacticalState(ai, 'HEAD_ON_INTERCEPT');
    } else if (dist < 28.0 && target.vehicleId !== null) {
      dispatchNearPursuitState(world, ai, target, basis, m, carWid, cutInLeadDist);
    }
  }

  return {
    aimX: target.x - basis.pDirX * 1.1,
    aimY: target.y - basis.pDirY * 1.1,
    desiredAngle: null,
    speedMult: profile.pursuitSpeedMult,
    braking: false,
    handbraking: false,
    skidding: false,
    anchorPinning: false,
    reverseTurn: false,
    skipObstacleAvoidance: false,
  };
}

/**
 * HEAD_ON_INTERCEPT ステート: 対向車線から予測位置へ正面割り込みし、すり抜け時は RECOVERY へ遷移する。
 * @param v - 警察車両
 * @param ai - ドライバーAI情報
 * @param target - 対象プレイヤー
 * @param m - 相対指標
 * @param dist - 距離
 * @param targetSpeed - プレイヤー速度
 * @param carLen - 車両長
 * @param profile - 手配度プロファイル
 * @returns 操舵ステップ情報
 */
function stepHeadOnIntercept(
  v: VehicleActor,
  ai: NpcDriverAI,
  target: PlayerEntity,
  m: PoliceRelativeMetrics,
  dist: number,
  targetSpeed: number,
  carLen: number,
  profile: PoliceWantedProfile,
): TacticalPursuitStep {
  const closingSpeed = Math.max(10.0, Math.hypot(v.vx, v.vy) + targetSpeed);
  const tti = clamp(dist / closingSpeed, 0.08, 1.2);

  if (m.forwardDist < -2.8) {
    ai.policeHeadOnApproach = false;
    transitionTacticalState(ai, 'RECOVERY');
  } else if (dist < carLen * 2.7) {
    ai.policeHeadOnApproach = true;
    transitionTacticalState(ai, 'CUT_IN_BLOCK');
  }

  return {
    aimX: target.x + target.vx * tti * 0.78,
    aimY: target.y + target.vy * tti * 0.78,
    desiredAngle: null,
    speedMult: profile.headOnSpeedMult,
    braking: false,
    handbraking: false,
    skidding: false,
    anchorPinning: false,
    reverseTurn: false,
    skipObstacleAvoidance: dist < 12.0,
  };
}

/**
 * OVERTAKE_CLEAR ステート: 追突を避けつつ LHT 追越レーンへ移動する。
 * @param ai - ドライバーAI情報
 * @param target - 対象プレイヤー
 * @param basis - プレイヤー基準ベクトル
 * @param m - 相対指標
 * @param carWid - 車両幅
 * @param cutInLeadDist - カットイン先行距離
 * @returns 操舵ステップ情報
 */
function stepOvertakeClear(
  ai: NpcDriverAI,
  target: PlayerEntity,
  basis: ReturnType<typeof computePlayerBasis>,
  m: PoliceRelativeMetrics,
  carWid: number,
  cutInLeadDist: number,
): TacticalPursuitStep {
  if (ai.policeRole !== 'LEAD_CUTTER') {
    transitionTacticalState(ai, 'PURSUE');
  } else if (Math.abs(m.lateralDist) >= carWid * 1.42) {
    transitionTacticalState(ai, 'OVERTAKE_PASS');
  } else if (m.forwardDist >= cutInLeadDist) {
    transitionTacticalState(ai, 'CUT_IN_BLOCK');
  }

  const side = ai.policeOvertakeSide ?? 1;
  const fwdOff = m.forwardDist + 3.5;
  const latOff = side * carWid * 2.15;
  return {
    aimX: target.x + basis.pDirX * fwdOff + basis.pRightX * latOff,
    aimY: target.y + basis.pDirY * fwdOff + basis.pRightY * latOff,
    desiredAngle: null,
    speedMult: 0.95,
    braking: false,
    handbraking: false,
    skidding: false,
    anchorPinning: false,
    reverseTurn: false,
    skipObstacleAvoidance: false,
  };
}

/**
 * OVERTAKE_PASS ステート: 追越レーンを加速通過してプレイヤー前方へ抜ける。並走位置に入ったら幅寄せへ分岐する。
 * @param ctx - 戦術評価コンテキスト
 * @returns 操舵ステップ情報
 */
function stepOvertakePass(ctx: TacticalContext): TacticalPursuitStep {
  const { ai, target, basis, m, dist, carWid, cutInLeadDist } = ctx;
  if (ai.policeRole !== 'LEAD_CUTTER') {
    transitionTacticalState(ai, 'PURSUE');
  } else if (shouldEnterSideSwipe(ctx)) {
    transitionTacticalState(ai, 'SIDE_SWIPE_RAM');
  } else if (m.forwardDist >= cutInLeadDist) {
    transitionTacticalState(ai, 'CUT_IN_BLOCK');
  } else if (dist > 32.0) {
    transitionTacticalState(ai, 'PURSUE');
  }

  const side = ai.policeOvertakeSide ?? 1;
  const fwdOff = cutInLeadDist + 3.0;
  const latOff = side * carWid * 1.95;
  return {
    aimX: target.x + basis.pDirX * fwdOff + basis.pRightX * latOff,
    aimY: target.y + basis.pDirY * fwdOff + basis.pRightY * latOff,
    desiredAngle: null,
    speedMult: 1.05,
    braking: false,
    handbraking: false,
    skidding: false,
    anchorPinning: false,
    reverseTurn: false,
    skipObstacleAvoidance: false,
  };
}

/**
 * CUT_IN_BLOCK 時の目標ブロック角を算出する。
 * @param ai - ドライバーAI情報
 * @param basis - プレイヤー基準ベクトル
 * @param m - 相対指標
 * @returns 目標ブロック角度（ラジアン）
 */
function computeCutInBlockAngle(
  ai: NpcDriverAI,
  basis: ReturnType<typeof computePlayerBasis>,
  m: PoliceRelativeMetrics,
): number {
  if (ai.policeHeadOnApproach) {
    const s = m.lateralDist >= 0 ? 1 : -1;
    return basis.pHeading + Math.PI - s * (Math.PI * 0.28);
  }
  const blockRad = (75 * Math.PI) / 180;
  return basis.pHeading - (ai.policeOvertakeSide ?? 1) * blockRad;
}

/**
 * CUT_IN_BLOCK ステート: プレイヤー直前へ斜めダイブ＋ハンドブレーキ横振りで進路を閉鎖する。
 * @param ai - ドライバーAI情報
 * @param target - 対象プレイヤー
 * @param basis - プレイヤー基準ベクトル
 * @param m - 相対指標
 * @param dist - 距離
 * @param curSpeed - 自車速度
 * @param targetSpeed - プレイヤー速度
 * @param carLen - 車両長
 * @param carWid - 車両幅
 * @returns 操舵ステップ情報
 */
function stepCutInBlock(
  ai: NpcDriverAI,
  target: PlayerEntity,
  basis: ReturnType<typeof computePlayerBasis>,
  m: PoliceRelativeMetrics,
  dist: number,
  curSpeed: number,
  targetSpeed: number,
  carLen: number,
  carWid: number,
): TacticalPursuitStep {
  if (m.forwardDist < -2.6 && targetSpeed > 7.5) {
    transitionTacticalState(ai, 'PURSUE');
    return {
      aimX: target.x,
      aimY: target.y,
      desiredAngle: null,
      speedMult: 0.95,
      braking: false,
      handbraking: false,
      skidding: false,
      anchorPinning: false,
      reverseTurn: false,
      skipObstacleAvoidance: false,
    };
  }

  const blockAngle = computeCutInBlockAngle(ai, basis, m);
  const readyToPin =
    Math.abs(m.lateralDist) < carWid * 1.15 &&
    m.forwardDist > 0.7 &&
    m.forwardDist < carLen * 1.45 &&
    (curSpeed < 5.0 || (targetSpeed < 6.0 && dist < carLen * 1.25));

  if (readyToPin) {
    transitionTacticalState(ai, 'PIN_HOLD');
    return {
      aimX: target.x + basis.pDirX * 3.3,
      aimY: target.y + basis.pDirY * 3.3,
      desiredAngle: blockAngle,
      speedMult: 0,
      braking: true,
      handbraking: true,
      skidding: true,
      anchorPinning: true,
      reverseTurn: false,
      skipObstacleAvoidance: true,
    };
  }

  const inFrontLane = Math.abs(m.lateralDist) < carWid * 0.95;
  return {
    aimX: target.x + basis.pDirX * 3.3,
    aimY: target.y + basis.pDirY * 3.3,
    desiredAngle: inFrontLane ? blockAngle : null,
    speedMult: inFrontLane ? 0.25 : 0.92,
    braking: inFrontLane,
    handbraking: inFrontLane || (Math.abs(m.lateralDist) < carWid * 1.35 && curSpeed > 12.5),
    skidding: inFrontLane || curSpeed > 8.0,
    anchorPinning: inFrontLane && curSpeed < 6.5,
    reverseTurn: false,
    skipObstacleAvoidance: true,
  };
}

/**
 * TAIL_SHADOW ステート: 後方で車間を維持しつつ前方ブロックまたは減速に連動してリア封鎖へ突入する。
 * @param world - ワールド状態
 * @param ai - ドライバーAI情報
 * @param target - 対象プレイヤー
 * @param basis - プレイヤー基準ベクトル
 * @param m - 相対指標
 * @param blocker - 先頭迎撃/カットイン車両
 * @param targetSpeed - プレイヤー速度
 * @param carWid - 車両幅
 * @param rearPinDist - 後方ピン留め距離
 * @returns 操舵ステップ情報
 */
function stepTailShadow(
  world: WorldState,
  ai: NpcDriverAI,
  target: PlayerEntity,
  basis: ReturnType<typeof computePlayerBasis>,
  m: PoliceRelativeMetrics,
  blocker: VehicleActor | undefined,
  targetSpeed: number,
  carWid: number,
  rearPinDist: number,
): TacticalPursuitStep {
  if (ai.policeRole === 'LEAD_CUTTER') {
    ai.policeOvertakeSide = chooseLhtOvertakeSide(world, target, basis.pRightX, basis.pRightY, carWid);
    transitionTacticalState(ai, 'OVERTAKE_CLEAR');
  }

  const bState = blocker?.aiDriver?.policeTacticalState;
  const blockerActive = bState === 'CUT_IN_BLOCK' || bState === 'PIN_HOLD' || bState === 'DISMOUNT_SURROUND';
  if (blockerActive || targetSpeed < 10.5) {
    ai.policeRearAngleSign = m.lateralDist >= 0 ? -1 : 1;
    transitionTacticalState(ai, 'REAR_PIN_CLOSE');
  }

  const shadowDist = rearPinDist + 1.8;
  const gapErr = -m.forwardDist - shadowDist;
  const speedMult = clamp(0.65 + gapErr * 0.04, 0.45, 1.0);
  return {
    aimX: target.x - basis.pDirX * shadowDist,
    aimY: target.y - basis.pDirY * shadowDist,
    desiredAngle: null,
    speedMult,
    braking: false,
    handbraking: false,
    skidding: false,
    anchorPinning: false,
    reverseTurn: false,
    skipObstacleAvoidance: true,
  };
}

/**
 * REAR_PIN_CLOSE ステート: 後端バンパーへ詰めて30度斜め停止で押し止める。
 * @param ai - ドライバーAI情報
 * @param target - 対象プレイヤー
 * @param basis - プレイヤー基準ベクトル
 * @param m - 相対指標
 * @param dist - 距離
 * @param curSpeed - 自車速度
 * @param targetSpeed - プレイヤー速度
 * @param carLen - 車両長
 * @param rearPinDist - 後方ピン留め距離
 * @returns 操舵ステップ情報
 */
function stepRearPinClose(
  ai: NpcDriverAI,
  target: PlayerEntity,
  basis: ReturnType<typeof computePlayerBasis>,
  m: PoliceRelativeMetrics,
  dist: number,
  curSpeed: number,
  targetSpeed: number,
  carLen: number,
  rearPinDist: number,
): TacticalPursuitStep {
  const sign = ai.policeRearAngleSign ?? 1;
  const pinAngle = basis.pHeading + sign * ((30 * Math.PI) / 180);
  const closeToBumper = dist < carLen * 1.25 && m.forwardDist < -carLen * 0.42;

  if (closeToBumper && curSpeed < 4.0) {
    transitionTacticalState(ai, 'PIN_HOLD');
    return {
      aimX: target.x - basis.pDirX * rearPinDist,
      aimY: target.y - basis.pDirY * rearPinDist,
      desiredAngle: pinAngle,
      speedMult: 0,
      braking: true,
      handbraking: true,
      skidding: false,
      anchorPinning: true,
      reverseTurn: false,
      skipObstacleAvoidance: true,
    };
  }

  const shouldAnglePin = dist < carLen * 1.48 && targetSpeed < 8.5;
  return {
    aimX: target.x - basis.pDirX * rearPinDist,
    aimY: target.y - basis.pDirY * rearPinDist,
    desiredAngle: shouldAnglePin ? pinAngle : null,
    speedMult: shouldAnglePin ? 0.35 : 0.92,
    braking: shouldAnglePin,
    handbraking: shouldAnglePin,
    skidding: false,
    anchorPinning: shouldAnglePin,
    reverseTurn: false,
    skipObstacleAvoidance: true,
  };
}

/**
 * FLANK_SEAL ステート: 先頭車の反対側の空き側面へ張り付き側方退路を封鎖する。
 * @param ai - ドライバーAI情報
 * @param target - 対象プレイヤー
 * @param basis - プレイヤー基準ベクトル
 * @param blocker - 先頭迎撃/カットイン車両
 * @param dist - 距離
 * @param targetSpeed - プレイヤー速度
 * @param carLen - 車両長
 * @param carWid - 車両幅
 * @returns 操舵ステップ情報
 */
function stepFlankSeal(
  ai: NpcDriverAI,
  target: PlayerEntity,
  basis: ReturnType<typeof computePlayerBasis>,
  blocker: VehicleActor | undefined,
  dist: number,
  targetSpeed: number,
  carLen: number,
  carWid: number,
): TacticalPursuitStep {
  const leadSide = blocker?.aiDriver?.policeOvertakeSide ?? 1;
  const sealSide = -leadSide;
  const bState = blocker?.aiDriver?.policeTacticalState;
  const isHighWanted = target.wantedLevel >= 3;
  const squeezing = isHighWanted && (bState === 'CUT_IN_BLOCK' || bState === 'PIN_HOLD');
  const normalLatScale = isHighWanted ? 1.6 : 1.9;
  const latOff = sealSide * (squeezing ? carWid * 1.1 : carWid * normalLatScale);
  const brakingNow = squeezing && targetSpeed < 4.5;
  const cruiseSpeedMult = isHighWanted ? 0.9 : 0.78;

  if (squeezing && dist < carLen * 1.22 && targetSpeed < 4.0) {
    transitionTacticalState(ai, 'PIN_HOLD');
  }

  return {
    aimX: target.x + basis.pRightX * latOff,
    aimY: target.y + basis.pRightY * latOff,
    desiredAngle: null,
    speedMult: brakingNow ? 0.3 : cruiseSpeedMult,
    braking: brakingNow,
    handbraking: brakingNow,
    skidding: false,
    anchorPinning: squeezing && dist < carLen * 1.35,
    reverseTurn: false,
    skipObstacleAvoidance: isHighWanted,
  };
}

/**
 * PIN_HOLD ステート: ブレーキロックと高質量アンカーにより物理拘束を維持し、
 * 停止維持が手配度別の降車遅延に達したら DISMOUNT_SURROUND へ移って降車させる。
 * @param ctx - 戦術評価コンテキスト
 * @param dt - 経過時間（秒）
 * @returns 操舵ステップ情報
 */
function stepPinHold(ctx: TacticalContext, dt: number): TacticalPursuitStep {
  const { v, ai, target, dist, targetSpeed, curSpeed, profile } = ctx;
  if (dist > 12.0 && targetSpeed > 6.5) {
    // 突破された: 追尾速度で PURSUE へ復帰する
    transitionTacticalState(ai, 'PURSUE');
    return makeTacticalStep(target.x, target.y, profile.pursuitSpeedMult);
  }
  if (targetSpeed < 3.1 || curSpeed < 2.6) {
    ai.policePinCountdown = (ai.policePinCountdown ?? 0) + dt;
    if (ai.policePinCountdown >= profile.dismountDelaySec) {
      transitionTacticalState(ai, 'DISMOUNT_SURROUND');
      return stepDismountSurround(ctx);
    }
  }
  // 距離に関わらずスロットルを切ってハンドブレーキで制動停止し、封鎖角を崩さないよう車体の向きを保持する
  return makeTacticalStep(target.x, target.y, 0, {
    desiredAngle: v.angle,
    braking: true,
    handbraking: true,
    anchorPinning: true,
    skipObstacleAvoidance: true,
  });
}

/**
 * RECOVERY ステート: すり抜け反転やスタック時に後退切り返しで追走へ復帰する。
 * @param v - 警察車両
 * @param ai - ドライバーAI情報
 * @param target - 対象プレイヤー
 * @returns 操舵ステップ情報
 */
function stepRecovery(v: VehicleActor, ai: NpcDriverAI, target: PlayerEntity): TacticalPursuitStep {
  if ((ai.policeStateTimer ?? 0) > 0.85) {
    transitionTacticalState(ai, 'PURSUE');
  }
  const desired = Math.atan2(target.y - v.y, target.x - v.x);
  const diff = Math.abs(angleDiff(desired, v.angle));
  return {
    aimX: target.x,
    aimY: target.y,
    desiredAngle: null,
    speedMult: 0.7,
    braking: false,
    handbraking: false,
    skidding: false,
    anchorPinning: false,
    reverseTurn: diff > Math.PI * 0.65,
    skipObstacleAvoidance: true,
  };
}
