import { TileType } from '../../../../map/MapData';
import { VEHICLES } from '../../constants';
import type { VehicleActor } from '../../VehicleActor';
import type { PlayerEntity } from '../../WorldTypes';
import type { NpcDriverAI, PoliceTacticalRole, PoliceTacticalState } from '../NpcTypes';
import { angleDiff, tileIndexAtWorld } from '../RoadNavigation';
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
  offsetFromTarget,
  type PlayerBasis,
  type PoliceRelativeMetrics,
  type PoliceTacticalCoreWorld,
  type TacticalContext,
  type TacticalPursuitStep,
  transitionTacticalState,
} from './PoliceTacticalCore';
import { getPoliceWantedProfile } from './PoliceWantedProfile';

export type { PoliceRelativeMetrics, TacticalPursuitStep } from './PoliceTacticalCore';
export { computePlayerBasis, computePoliceRelativeMetrics } from './PoliceTacticalCore';

/** 役割調停の対象になる追跡車両と、その相対指標 */
interface SquadMember {
  v: VehicleActor;
  ai: NpcDriverAI;
  m: PoliceRelativeMetrics;
}

/** ターゲットの後ろへすり抜けたとみなす前後差（m） */
const PASSED_BEHIND_DIST = -2.8;
/** 対向迎撃を始める最大距離（m） */
const HEAD_ON_RANGE = 48.0;
/** 主導ロールを割り当てた直後に切り替えを禁止する時間（秒） */
const ROLE_LOCK_SEC = 0.8;

/**
 * 単一車両の HEAD_ON_INTERCEPTOR ロール状態を評価する。
 * @param member 対象車両
 * @param hasHeadOn 既に対向迎撃車両が存在するか
 * @returns HEAD_ON_INTERCEPTOR として維持または新規選出された場合は true
 */
function evaluateHeadOnCandidate(member: SquadMember, hasHeadOn: boolean): boolean {
  const { ai, m } = member;
  if (ai.policeRole === 'HEAD_ON_INTERCEPTOR') {
    if (m.forwardDist < PASSED_BEHIND_DIST || ai.policeTacticalState === 'RECOVERY') {
      ai.policeRole = 'NONE';
      return false;
    }
    return true;
  }
  const isOpposing = m.headingDot < -0.35 && m.forwardDist > 2.0 && m.forwardDist < HEAD_ON_RANGE;
  // RECOVERY 中・封鎖拘束（PIN_HOLD）中の車両は新たに対向迎撃役へ割り当てない（police_wanted_ai.md §3.1）
  const reassignable = ai.policeTacticalState !== 'RECOVERY' && ai.policeTacticalState !== 'PIN_HOLD';
  if (hasHeadOn || !isOpposing || !reassignable) return false;
  ai.policeRole = 'HEAD_ON_INTERCEPTOR';
  ai.policeRoleLockTimer = ROLE_LOCK_SEC;
  return true;
}

/**
 * 既存の HEAD_ON_INTERCEPTOR を維持または解除し、いなければ新規選出する。
 * @param squad 稼働中追跡車両リスト
 * @returns HEAD_ON_INTERCEPTOR 車両（存在しない場合は undefined）
 */
function findOrUpdateHeadOnRole(squad: SquadMember[]): SquadMember | undefined {
  let headOn: SquadMember | undefined;
  for (const member of squad) {
    if (evaluateHeadOnCandidate(member, headOn !== undefined)) headOn = member;
  }
  return headOn;
}

/**
 * 既存の LEAD_CUTTER を維持または新規選出する（対向迎撃車両がいる間は新規選出しない）。
 * @param squad 稼働中追跡車両リスト
 * @param headOn 現在の HEAD_ON_INTERCEPTOR 車両
 * @returns LEAD_CUTTER 車両（存在しない場合は undefined）
 */
function findOrAssignLeadCutter(squad: SquadMember[], headOn: SquadMember | undefined): SquadMember | undefined {
  const lead = squad.find(({ ai }) => ai.policeRole === 'LEAD_CUTTER');
  if (lead) {
    const overshot = lead.ai.policeCutInAttempted && lead.m.forwardDist < PASSED_BEHIND_DIST;
    if (!overshot && lead.ai.policeTacticalState !== 'RECOVERY') return lead;
    lead.ai.policeRole = 'NONE';
  }
  if (headOn) return undefined;

  // 最も前にいる車両を先頭役にする
  const picked = squad
    .filter(({ ai }) => ai.policeTacticalState !== 'RECOVERY')
    .sort((a, b) => b.m.forwardDist - a.m.forwardDist)
    .at(0);
  if (!picked) return undefined;
  picked.ai.policeRole = 'LEAD_CUTTER';
  picked.ai.policeRoleLockTimer = ROLE_LOCK_SEC;
  return picked;
}

/**
 * 動的役割調停（RoleArbitrator）: ヒステリシス付きで各追跡車両の戦術ロールを割り当てる。
 * @param squad 追跡中警察車両群
 * @param target ターゲットプレイヤー
 * @param targetSpeed ターゲット速度
 * @returns 車両ID別の相対指標マップ
 */
export function assignPolicePursuitRoles(
  squad: VehicleActor[],
  target: PlayerEntity,
  targetSpeed: number,
): Map<string, PoliceRelativeMetrics> {
  const basis = computePlayerBasis(target, targetSpeed);
  const members: SquadMember[] = [];
  for (const v of squad) {
    const ai = v.aiDriver;
    if (!ai || ai.crewDeployed) continue;
    ai.policeRole ??= 'NONE';
    ai.policeTacticalState ??= 'PURSUE';
    members.push({ v, ai, m: computePoliceRelativeMetrics(v, target, basis) });
  }

  if (target.vehicleId === null) {
    // 徒歩プレイヤーには全有人車両を車両突撃担当にする（police_wanted_ai.md §3.1）
    for (const { ai } of members) ai.policeRole = 'PED_HUNTER';
  } else {
    assignVehiclePursuitRoles(members);
  }
  return new Map(members.map(({ v, m }) => [v.id, m]));
}

/**
 * 乗車中のプレイヤーを追う車両へ、主導役（対向迎撃・先頭）と支援役（後方・側面）を割り当てる。
 * @param members 稼働中追跡車両リスト
 */
function assignVehiclePursuitRoles(members: SquadMember[]): void {
  const headOn = findOrUpdateHeadOnRole(members);
  const lead = findOrAssignLeadCutter(members, headOn);
  const support = members
    .filter((member) => member !== headOn && member !== lead)
    .sort((a, b) => Math.abs(a.m.forwardDist) - Math.abs(b.m.forwardDist));
  assignSupportRole(support[0], 'REAR_PINCHER');
  assignSupportRole(support[1], 'FLANK_SEALER');
}

/**
 * ロックタイマーが切れていれば支援ロールを割り当てる。
 * @param member 対象車両
 * @param role 割り当てるロール
 */
function assignSupportRole(member: SquadMember | undefined, role: PoliceTacticalRole): void {
  if (!member || (member.ai.policeRoleLockTimer ?? 0) > 0) return;
  member.ai.policeRole = role;
}

/**
 * 指定座標が追越レーンとして進入不可または他車で塞がれているか判定する。
 * @param world ワールド状態
 * @param target ターゲットプレイヤー
 * @param px 判定X座標
 * @param py 判定Y座標
 * @returns 塞がれている場合は true
 */
function isOvertakeProbeBlocked(world: PoliceTacticalCoreWorld, target: PlayerEntity, px: number, py: number): boolean {
  const idx = tileIndexAtWorld(world.map, px, py);
  if (idx < 0) return true;
  const tile = world.map.tiles[idx];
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
 * @param ctx 戦術ステップの入力
 * @returns 追越側（右側 +1 または左側 -1）
 */
function chooseLhtOvertakeSide(ctx: TacticalContext): number {
  const { world, target, basis, carWid } = ctx;
  for (const side of [1, -1]) {
    const probe = offsetFromTarget(target, basis, 0, side * carWid * 2.1);
    if (!isOvertakeProbeBlocked(world, target, probe.x, probe.y)) return side;
  }
  return 1;
}

/** 単純後方追尾モードの再判定間隔（秒） */
const SIMPLE_CHASE_RECHECK_SEC = 3.0;
const SIMPLE_CHASE_PROB_LV1 = 0.8;
const SIMPLE_CHASE_PROB_LV2 = 0.6;

/**
 * 手配度に応じて時間毎に単純後方追尾モードか戦術機動かを再判定する。
 * Lv.3 以降は常に現行の戦術機動（false）、Lv.1〜2 は一定時間毎に単純後方追尾を優先抽選する。
 * @param world ワールド状態
 * @param ai ドライバーAI
 * @param wantedLevel ターゲットの手配度
 * @param dt 経過時間（秒）
 * @returns 単純後方追尾モードを使用する場合は true
 */
function updateSimpleChaseDecision(
  world: PoliceTacticalCoreWorld,
  ai: NpcDriverAI,
  wantedLevel: number,
  dt: number,
): boolean {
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
 * @param world ワールド状態
 * @param v 対象警察車両
 * @param ai ドライバーAI
 * @param target ターゲットプレイヤー
 * @param squad 追跡車両リスト
 * @param metrics 対象車両の相対指標
 * @param dist ターゲットとの距離
 * @param targetSpeed ターゲット速度
 * @param dt 経過時間（秒）
 * @returns 戦術操舵ステップ
 */
export function evaluatePoliceTacticalStep(
  world: PoliceTacticalCoreWorld,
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

/** 単純後方追尾モードでも PURSUE へ強制しないステート（police_wanted_ai.md §3.2） */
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

/** 止まっていてもスタックとみなさないステート */
const STUCK_EXEMPT_STATES: ReadonlySet<PoliceTacticalState> = new Set<PoliceTacticalState>([
  'PIN_HOLD',
  'DISMOUNT_SURROUND',
  'PED_BRAKE_DISMOUNT',
  'RECOVERY',
]);

/** 前方を塞いでいるとみなす先頭車のステート */
const BLOCKING_STATES: ReadonlySet<PoliceTacticalState> = new Set<PoliceTacticalState>(['CUT_IN_BLOCK', 'PIN_HOLD']);

/**
 * 戦術ステップ評価に共通の入力（車両寸法・手配度プロファイル等）を組み立てる。
 * @param world ワールド状態
 * @param v 対象警察車両
 * @param ai ドライバーAI
 * @param target ターゲットプレイヤー
 * @param m 対象車両の相対指標
 * @param dist ターゲットとの距離
 * @param targetSpeed ターゲット速度
 * @returns 戦術ステップの入力
 */
function buildTacticalContext(
  world: PoliceTacticalCoreWorld,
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
 * @param ctx 戦術ステップの入力
 */
function applyGlobalPreemption(ctx: TacticalContext): void {
  const { ai, target, dist, targetSpeed } = ctx;
  const state = ai.policeTacticalState ?? 'PURSUE';
  if (target.vehicleId === null) {
    if (!FOOT_PREEMPT_EXEMPT_STATES.has(state)) transitionTacticalState(ai, 'PED_CHARGE');
    return;
  }
  // 参照実装の「ステート経過 0.25s 超」の待ちは設けない（加速度のない追跡操舵で停止車両へ衝突するため。police_wanted_ai.md §3.2）
  if (PIN_PREEMPT_EXEMPT_STATES.has(state)) return;
  if (targetSpeed < 2.5 && dist < 10.2) {
    transitionTacticalState(ai, 'PIN_HOLD');
  }
}

/**
 * 現在の戦術ステートに対応するステップ処理を実行する。
 * @param ctx 戦術ステップの入力
 * @param squad 追跡車両リスト
 * @param dt 経過時間（秒）
 * @returns 戦術操舵ステップ
 */
function dispatchTacticalState(ctx: TacticalContext, squad: VehicleActor[], dt: number): TacticalPursuitStep {
  const blocker = squad
    .map((s) => s.aiDriver)
    .find((ai) => ai?.policeRole === 'LEAD_CUTTER' || ai?.policeRole === 'HEAD_ON_INTERCEPTOR');
  switch (ctx.ai.policeTacticalState) {
    case 'HEAD_ON_INTERCEPT':
      return stepHeadOnIntercept(ctx);
    case 'OVERTAKE_CLEAR':
      return stepOvertakeClear(ctx);
    case 'OVERTAKE_PASS':
      return stepOvertakePass(ctx);
    case 'CUT_IN_BLOCK':
      return stepCutInBlock(ctx);
    case 'TAIL_SHADOW':
      return stepTailShadow(ctx, blocker);
    case 'REAR_PIN_CLOSE':
      return stepRearPinClose(ctx);
    case 'FLANK_SEAL':
      return stepFlankSeal(ctx, blocker);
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
      return stepRecovery(ctx);
    default:
      return stepPursue(ctx);
  }
}

/**
 * 低速スタックを検知して RECOVERY ステートへ遷移させる。
 * @param ai ドライバーAI
 * @param dist ターゲットとの距離
 * @param curSpeed 現在速度
 * @param dt 経過時間（秒）
 */
function updateStuckRecovery(ai: NpcDriverAI, dist: number, curSpeed: number, dt: number): void {
  if (ai.policeTacticalState && STUCK_EXEMPT_STATES.has(ai.policeTacticalState)) return;
  const isStuck = curSpeed < 1.5 && dist > 9.0;
  const timer = Math.max(0, (ai.policeStuckTimer ?? 0) + (isStuck ? dt : -dt * 2));
  if (timer > 1.25) {
    ai.policeStuckTimer = 0;
    transitionTacticalState(ai, 'RECOVERY');
    return;
  }
  ai.policeStuckTimer = timer;
}

/**
 * 近接圏内の役割別戦術ステートへ分岐する。
 * @param ctx 戦術ステップの入力
 */
function dispatchNearPursuitState(ctx: TacticalContext): void {
  const { ai, m, cutInLeadDist } = ctx;
  if (ai.policeRole === 'LEAD_CUTTER') {
    ai.policeHeadOnApproach = false;
    ai.policeOvertakeSide = chooseLhtOvertakeSide(ctx);
    transitionTacticalState(ai, m.forwardDist >= cutInLeadDist ? 'CUT_IN_BLOCK' : 'OVERTAKE_CLEAR');
  } else if (ai.policeRole === 'REAR_PINCHER') {
    transitionTacticalState(ai, 'TAIL_SHADOW');
  } else if (ai.policeRole === 'FLANK_SEALER') {
    transitionTacticalState(ai, 'FLANK_SEAL');
  }
}

/**
 * ターゲットからの前後・左右オフセットを狙う戦術ステップを作る。
 * @param ctx 戦術ステップの入力
 * @param forward 前方オフセット（m）
 * @param lateral 右方オフセット（m）
 * @param speedMult 速度倍率
 * @param flags 既定から変更するフラグ
 * @returns 戦術操舵ステップ
 */
function aimAtOffset(
  ctx: TacticalContext,
  forward: number,
  lateral: number,
  speedMult: number,
  flags?: Parameters<typeof makeTacticalStep>[3],
): TacticalPursuitStep {
  const aim = offsetFromTarget(ctx.target, ctx.basis, forward, lateral);
  return makeTacticalStep(aim.x, aim.y, speedMult, flags);
}

/**
 * PURSUE ステートの処理と役割別の戦術分岐。
 * @param ctx 戦術ステップの入力
 * @returns 戦術操舵ステップ
 */
function stepPursue(ctx: TacticalContext): TacticalPursuitStep {
  const { ai, target, dist, profile } = ctx;
  if (!ai.policeSimpleChaseMode) {
    if (ai.policeRole === 'HEAD_ON_INTERCEPTOR' && dist < HEAD_ON_RANGE) {
      ai.policeHeadOnApproach = true;
      transitionTacticalState(ai, 'HEAD_ON_INTERCEPT');
    } else if (dist < 28.0 && target.vehicleId !== null) {
      dispatchNearPursuitState(ctx);
    }
  }
  return aimAtOffset(ctx, -1.1, 0, profile.pursuitSpeedMult);
}

/**
 * HEAD_ON_INTERCEPT ステート: 対向車線から予測位置へ正面割り込みし、すり抜け時は RECOVERY へ遷移する。
 * @param ctx 戦術ステップの入力
 * @returns 戦術操舵ステップ
 */
function stepHeadOnIntercept(ctx: TacticalContext): TacticalPursuitStep {
  const { ai, target, m, dist, curSpeed, targetSpeed, carLen, profile } = ctx;
  const closingSpeed = Math.max(10.0, curSpeed + targetSpeed);
  const lookSec = clamp(dist / closingSpeed, 0.08, 1.2) * 0.78;

  if (m.forwardDist < PASSED_BEHIND_DIST) {
    ai.policeHeadOnApproach = false;
    transitionTacticalState(ai, 'RECOVERY');
  } else if (dist < carLen * 2.7) {
    ai.policeHeadOnApproach = true;
    transitionTacticalState(ai, 'CUT_IN_BLOCK');
  }

  return makeTacticalStep(target.x + target.vx * lookSec, target.y + target.vy * lookSec, profile.headOnSpeedMult, {
    skipObstacleAvoidance: dist < 12.0,
  });
}

/**
 * OVERTAKE_CLEAR ステート: 追突を避けつつ LHT 追越レーンへ移動する。
 * @param ctx 戦術ステップの入力
 * @returns 戦術操舵ステップ
 */
function stepOvertakeClear(ctx: TacticalContext): TacticalPursuitStep {
  const { ai, m, carWid, cutInLeadDist } = ctx;
  if (ai.policeRole !== 'LEAD_CUTTER') {
    transitionTacticalState(ai, 'PURSUE');
  } else if (Math.abs(m.lateralDist) >= carWid * 1.42) {
    transitionTacticalState(ai, 'OVERTAKE_PASS');
  } else if (m.forwardDist >= cutInLeadDist) {
    transitionTacticalState(ai, 'CUT_IN_BLOCK');
  }
  return aimAtOffset(ctx, m.forwardDist + 3.5, (ai.policeOvertakeSide ?? 1) * carWid * 2.15, 0.95);
}

/**
 * OVERTAKE_PASS ステート: 追越レーンを加速通過してプレイヤー前方へ抜ける。並走位置に入ったら幅寄せへ分岐する。
 * @param ctx 戦術ステップの入力
 * @returns 戦術操舵ステップ
 */
function stepOvertakePass(ctx: TacticalContext): TacticalPursuitStep {
  const { ai, m, dist, carWid, cutInLeadDist } = ctx;
  if (ai.policeRole !== 'LEAD_CUTTER') {
    transitionTacticalState(ai, 'PURSUE');
  } else if (shouldEnterSideSwipe(ctx)) {
    transitionTacticalState(ai, 'SIDE_SWIPE_RAM');
  } else if (m.forwardDist >= cutInLeadDist) {
    transitionTacticalState(ai, 'CUT_IN_BLOCK');
  } else if (dist > 32.0) {
    transitionTacticalState(ai, 'PURSUE');
  }
  return aimAtOffset(ctx, cutInLeadDist + 3.0, (ai.policeOvertakeSide ?? 1) * carWid * 1.95, 1.05);
}

/**
 * CUT_IN_BLOCK 時の目標ブロック角を算出する。
 * @param ai ドライバーAI
 * @param basis プレイヤー基準ベクトル
 * @param m 車両の相対指標
 * @returns 目標ブロック角（rad）
 */
function computeCutInBlockAngle(ai: NpcDriverAI, basis: PlayerBasis, m: PoliceRelativeMetrics): number {
  if (ai.policeHeadOnApproach) {
    const s = m.lateralDist >= 0 ? 1 : -1;
    return basis.pHeading + Math.PI - s * (Math.PI * 0.28);
  }
  const blockRad = (75 * Math.PI) / 180;
  return basis.pHeading - (ai.policeOvertakeSide ?? 1) * blockRad;
}

/**
 * CUT_IN_BLOCK ステート: プレイヤー直前へ斜めダイブ＋ハンドブレーキ横振りで進路を閉鎖する。
 * @param ctx 戦術ステップの入力
 * @returns 戦術操舵ステップ
 */
function stepCutInBlock(ctx: TacticalContext): TacticalPursuitStep {
  const { ai, target, basis, m, dist, curSpeed, targetSpeed, carLen, carWid } = ctx;
  if (m.forwardDist < -2.6 && targetSpeed > 7.5) {
    transitionTacticalState(ai, 'PURSUE');
    return makeTacticalStep(target.x, target.y, 0.95);
  }

  const blockAngle = computeCutInBlockAngle(ai, basis, m);
  const lateral = Math.abs(m.lateralDist);
  const readyToPin =
    lateral < carWid * 1.15 &&
    m.forwardDist > 0.7 &&
    m.forwardDist < carLen * 1.45 &&
    (curSpeed < 5.0 || (targetSpeed < 6.0 && dist < carLen * 1.25));

  if (readyToPin) {
    transitionTacticalState(ai, 'PIN_HOLD');
    return aimAtOffset(ctx, 3.3, 0, 0, {
      desiredAngle: blockAngle,
      braking: true,
      handbraking: true,
      skidding: true,
      anchorPinning: true,
      skipObstacleAvoidance: true,
    });
  }

  const inFrontLane = lateral < carWid * 0.95;
  return aimAtOffset(ctx, 3.3, 0, inFrontLane ? 0.25 : 0.92, {
    desiredAngle: inFrontLane ? blockAngle : null,
    braking: inFrontLane,
    handbraking: inFrontLane || (lateral < carWid * 1.35 && curSpeed > 12.5),
    skidding: inFrontLane || curSpeed > 8.0,
    anchorPinning: inFrontLane && curSpeed < 6.5,
    skipObstacleAvoidance: true,
  });
}

/**
 * ターゲットの後端へ詰めて止まるときの、ターゲット中心からの距離。
 * @param ctx 戦術ステップの入力
 * @returns 距離（m）
 */
function rearPinDistance(ctx: TacticalContext): number {
  return ctx.carLen * 1.26;
}

/**
 * TAIL_SHADOW ステート: 後方で車間を維持しつつ前方ブロックまたは減速に連動してリア封鎖へ突入する。
 * @param ctx 戦術ステップの入力
 * @param blocker 前方ブロック担当車両のドライバーAI
 * @returns 戦術操舵ステップ
 */
function stepTailShadow(ctx: TacticalContext, blocker: NpcDriverAI | undefined): TacticalPursuitStep {
  const { ai, m, targetSpeed } = ctx;
  if (ai.policeRole === 'LEAD_CUTTER') {
    ai.policeOvertakeSide = chooseLhtOvertakeSide(ctx);
    transitionTacticalState(ai, 'OVERTAKE_CLEAR');
  }

  const bState = blocker?.policeTacticalState;
  const blockerActive = bState !== undefined && (BLOCKING_STATES.has(bState) || bState === 'DISMOUNT_SURROUND');
  if (blockerActive || targetSpeed < 10.5) {
    ai.policeRearAngleSign = m.lateralDist >= 0 ? -1 : 1;
    transitionTacticalState(ai, 'REAR_PIN_CLOSE');
  }

  const shadowDist = rearPinDistance(ctx) + 1.8;
  const gapErr = -m.forwardDist - shadowDist;
  return aimAtOffset(ctx, -shadowDist, 0, clamp(0.65 + gapErr * 0.04, 0.45, 1.0), { skipObstacleAvoidance: true });
}

/**
 * REAR_PIN_CLOSE ステート: 後端バンパーへ詰めて30度斜め停止で押し止める。
 * @param ctx 戦術ステップの入力
 * @returns 戦術操舵ステップ
 */
function stepRearPinClose(ctx: TacticalContext): TacticalPursuitStep {
  const { ai, basis, m, dist, curSpeed, targetSpeed, carLen } = ctx;
  const pinAngle = basis.pHeading + (ai.policeRearAngleSign ?? 1) * ((30 * Math.PI) / 180);
  const closeToBumper = dist < carLen * 1.25 && m.forwardDist < -carLen * 0.42;
  const pinned = closeToBumper && curSpeed < 4.0;
  if (pinned) transitionTacticalState(ai, 'PIN_HOLD');

  const anglePin = pinned || (dist < carLen * 1.48 && targetSpeed < 8.5);
  const slowMult = pinned ? 0 : 0.35;
  return aimAtOffset(ctx, -rearPinDistance(ctx), 0, anglePin ? slowMult : 0.92, {
    desiredAngle: anglePin ? pinAngle : null,
    braking: anglePin,
    handbraking: anglePin,
    anchorPinning: anglePin,
    skipObstacleAvoidance: true,
  });
}

/**
 * FLANK_SEAL ステート: 先頭車の反対側の空き側面へ張り付き側方退路を封鎖する。
 * @param ctx 戦術ステップの入力
 * @param blocker 前方ブロック担当車両のドライバーAI
 * @returns 戦術操舵ステップ
 */
function stepFlankSeal(ctx: TacticalContext, blocker: NpcDriverAI | undefined): TacticalPursuitStep {
  const { ai, target, dist, targetSpeed, carLen, carWid } = ctx;
  const sealSide = -(blocker?.policeOvertakeSide ?? 1);
  const bState = blocker?.policeTacticalState;
  const isHighWanted = target.wantedLevel >= 3;
  const squeezing = isHighWanted && bState !== undefined && BLOCKING_STATES.has(bState);
  const normalLatScale = isHighWanted ? 1.6 : 1.9;
  const brakingNow = squeezing && targetSpeed < 4.5;
  const cruiseSpeedMult = isHighWanted ? 0.9 : 0.78;

  if (squeezing && dist < carLen * 1.22 && targetSpeed < 4.0) {
    transitionTacticalState(ai, 'PIN_HOLD');
  }

  return aimAtOffset(
    ctx,
    0,
    sealSide * carWid * (squeezing ? 1.1 : normalLatScale),
    brakingNow ? 0.3 : cruiseSpeedMult,
    {
      braking: brakingNow,
      handbraking: brakingNow,
      anchorPinning: squeezing && dist < carLen * 1.35,
      skipObstacleAvoidance: isHighWanted,
    },
  );
}

/**
 * PIN_HOLD ステート: ブレーキロックと高質量アンカーにより物理拘束を維持し、
 * 停止維持が手配度別の降車遅延に達したら DISMOUNT_SURROUND へ移って降車させる。
 * @param ctx 戦術ステップの入力
 * @param dt 経過時間（秒）
 * @returns 戦術操舵ステップ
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
 * @param ctx 戦術ステップの入力
 * @returns 戦術操舵ステップ
 */
function stepRecovery(ctx: TacticalContext): TacticalPursuitStep {
  const { v, ai, target } = ctx;
  if ((ai.policeStateTimer ?? 0) > 0.85) {
    transitionTacticalState(ai, 'PURSUE');
  }
  const desired = Math.atan2(target.y - v.y, target.x - v.x);
  return makeTacticalStep(target.x, target.y, 0.7, {
    reverseTurn: Math.abs(angleDiff(desired, v.angle)) > Math.PI * 0.65,
    skipObstacleAvoidance: true,
  });
}
