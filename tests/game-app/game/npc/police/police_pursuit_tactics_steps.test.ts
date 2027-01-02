import { describe, expect, it } from 'vitest';
import { VEHICLES } from '../../../../../src/game-app/game/constants';
import type {
  NpcDriverAI,
  PoliceTacticalRole as Role,
  PoliceTacticalState as State,
} from '../../../../../src/game-app/game/npc/NpcTypes';
import {
  assignPolicePursuitRoles,
  computePlayerBasis,
  evaluatePoliceTacticalStep,
  type TacticalPursuitStep,
} from '../../../../../src/game-app/game/npc/police/PolicePursuitTactics';
import { clampAimToDrivableRoad, shouldEnterSideSwipe } from '../../../../../src/game-app/game/npc/police/PoliceRamAndFootTactics';
import {
  offsetFromTarget,
  type PlayerBasis,
  type TacticalContext,
  transitionTacticalState,
} from '../../../../../src/game-app/game/npc/police/PoliceTacticalCore';
import { StandardVehicle } from '../../../../../src/game-app/game/VehicleActor';
import { TileType } from '../../../../../src/map/MapData';
import { patrol, pursuitWorld, trackingDriver } from '../../../../helpers/game/policePursuitFixture';

/** ターゲットの車両（フィクスチャのタクシー）の寸法 [m] */
const { lengthMeters: LEN, widthMeters: WID } = VEHICLES.taxi;
const LEAD_DIST = LEN * 1.42;
/** ターゲットの進行方向（X・Y の両方に動く向き） */
const COURSE = Math.atan2(4, 3);
/** 浮動小数の丸めを避けて、境界の少し内側・外側を表す差 */
const EPS = 1e-6;

/** 1 ステップの入力（相対指標は座標から計算せず、直接指定する） */
interface Situation {
  /** 評価前のドライバー状態 */
  ai?: Partial<NpcDriverAI>;
  /** 前方距離・側方距離・ターゲットとの距離 [m] */
  forward?: number;
  lateral?: number;
  dist?: number;
  /** ターゲットの速さ・追跡車両の速さ [m/s] */
  targetSpeed?: number;
  speed?: number;
  wanted?: number;
  onFoot?: boolean;
  /** 前方を塞ぐ役の車両のドライバー状態 */
  blocker?: Partial<NpcDriverAI>;
  dt?: number;
}

/** 評価前の準備 */
type Prepare = (scene: ReturnType<typeof pursuitWorld>, cop: StandardVehicle) => void;

/**
 * 狙い点を、ターゲットの前方・右方のずれとして読む
 * @param step - 戦術ステップ
 * @param basis - ターゲットの基準ベクトル
 * @returns 前方・右方のずれ [m]
 */
function aimOffset(step: TacticalPursuitStep, basis: PlayerBasis): [number, number] {
  const [dx, dy] = [step.aimX - 40, step.aimY - 40];
  return [dx * basis.pDirX + dy * basis.pDirY, dx * basis.pRightX + dy * basis.pRightY];
}

/**
 * 1 ステップ評価する
 * @param state - 評価前の戦術ステート
 * @param situation - 状況
 * @param prepare - 評価前の準備
 * @returns 評価後のドライバー状態と、狙い点のずれ・指示
 */
function evaluate(state: State, situation: Situation = {}, prepare?: Prepare) {
  const s = { forward: -20, lateral: 0, dist: 20, targetSpeed: 15, speed: 15, wanted: 3, dt: 0.1, ...situation };
  const scene = pursuitWorld(0, s.wanted);
  scene.target.vx = Math.cos(COURSE) * s.targetSpeed;
  scene.target.vy = Math.sin(COURSE) * s.targetSpeed;
  scene.target.angle = COURSE;
  if (s.onFoot) scene.target.vehicleId = null;
  const ai = trackingDriver({ policeTacticalState: state, policeRole: 'LEAD_CUTTER', ...s.ai });
  const cop = patrol('cop', 0, 0, ai);
  Object.assign(cop, { x: 10, y: 12, angle: 0.3, vx: s.speed * 0.6, vy: s.speed * 0.8 });
  prepare?.(scene, cop);
  const squad = [cop];
  if (s.blocker) squad.unshift(patrol('blocker', 0, 0, trackingDriver({ policeRole: 'LEAD_CUTTER', ...s.blocker })));
  const step = evaluatePoliceTacticalStep(
    scene.world,
    cop,
    ai,
    scene.target,
    squad,
    { forwardDist: s.forward, lateralDist: s.lateral, headingDot: 1 },
    s.dist,
    s.targetSpeed,
    s.dt,
  );
  const basis = computePlayerBasis(scene.target, s.targetSpeed);
  const [forward, right] = aimOffset(step, basis);
  const { aimX: _x, aimY: _y, ...orders } = step;
  return { ai, step, cop, state: ai.policeTacticalState, aim: { forward, right }, orders, basis };
}

/** 何も特別な指示の無いステップ */
const PLAIN = {
  desiredAngle: null,
  braking: false,
  handbraking: false,
  skidding: false,
  anchorPinning: false,
  reverseTurn: false,
  skipObstacleAvoidance: false,
};
/** 制動して封鎖を保つステップ */
const HOLD = {
  ...PLAIN,
  speedMult: 0,
  braking: true,
  handbraking: true,
  anchorPinning: true,
  skipObstacleAvoidance: true,
};

/**
 * 狙い点のずれを確かめる
 * @param aim - 狙い点のずれ
 * @param aim.forward - 前方
 * @param aim.right - 右方
 * @param forward - 期待する前方
 * @param right - 期待する右方
 */
function expectAim(aim: { forward: number; right: number }, forward: number, right: number): void {
  expect(aim.forward).toBeCloseTo(forward, 9);
  expect(aim.right).toBeCloseTo(right, 9);
}

/** 状況と、評価後のステートの表 */
type Transitions = Array<[Situation, State]>;

/**
 * 状況ごとの遷移先を確かめる
 * @param from - 評価前のステート
 * @param cases - 状況と遷移先
 */
function expectTransitions(from: State, cases: Transitions): void {
  for (const [situation, to] of cases) {
    expect(evaluate(from, situation).state, `${from} ${JSON.stringify(situation)}`).toBe(to);
  }
}

describe('PURSUE', () => {
  it('後端の 1.1m 後ろを、手配度ごとの速さで追う', () => {
    const { aim, orders } = evaluate('PURSUE', { dist: 28 });
    expectAim(aim, -1.1, 0);
    expect(orders).toEqual({ ...PLAIN, speedMult: 0.95 });
  });

  it('役割と距離に応じて、それぞれの戦術へ移る', () => {
    expectTransitions('PURSUE', [
      [{ dist: 28 }, 'PURSUE'],
      [{ dist: 28 - EPS }, 'OVERTAKE_CLEAR'],
      [{ dist: 10, forward: LEAD_DIST }, 'CUT_IN_BLOCK'],
      [{ dist: 10, forward: LEAD_DIST - EPS }, 'OVERTAKE_CLEAR'],
      [{ dist: 10, ai: { policeRole: 'REAR_PINCHER' } }, 'TAIL_SHADOW'],
      [{ dist: 10, ai: { policeRole: 'FLANK_SEALER' } }, 'FLANK_SEAL'],
      [{ dist: 10, ai: { policeRole: 'NONE' } }, 'PURSUE'],
      [{ dist: 48 - EPS, ai: { policeRole: 'HEAD_ON_INTERCEPTOR' } }, 'HEAD_ON_INTERCEPT'],
      [{ dist: 48, ai: { policeRole: 'HEAD_ON_INTERCEPTOR' } }, 'PURSUE'],
      [{ dist: 40, ai: { policeRole: 'REAR_PINCHER' } }, 'PURSUE'],
    ]);
    expect(evaluate('PURSUE', { dist: 40, ai: { policeRole: 'HEAD_ON_INTERCEPTOR' } }).ai.policeHeadOnApproach).toBe(
      true,
    );
    expect(evaluate('PURSUE', { dist: 10, ai: { policeHeadOnApproach: true } }).ai.policeHeadOnApproach).toBe(false);
  });
});

describe('追い越す側の選び方', () => {
  const basis = computePlayerBasis(Object.assign(pursuitWorld().target, { angle: COURSE }), 0);

  /**
   * ターゲットの右方 lateral の地点
   * @param lateral - 右方のずれ
   * @returns 座標
   */
  const beside = (lateral: number) => offsetFromTarget(pursuitWorld().target, basis, 0, lateral);

  /**
   * 追い越す側
   * @param prepare - 評価前の準備
   * @returns 右なら 1、左なら -1
   */
  const side = (prepare?: Prepare) => evaluate('PURSUE', { dist: 10 }, prepare).ai.policeOvertakeSide;

  /**
   * ターゲットの右方に車両を置く
   * @param scene - 追跡シナリオ
   * @param lateral - 右方のずれ
   * @param change - 車両の上書き
   */
  function park(scene: ReturnType<typeof pursuitWorld>, lateral: number, change: Partial<StandardVehicle> = {}): void {
    const { x, y } = beside(lateral);
    const id = `parked${lateral}`;
    scene.vehicles.set(id, Object.assign(new StandardVehicle('taxi', id, undefined, x, y, 0), change));
  }
  const PROBE = WID * 2.1;

  it('右が空いていれば右、塞がれていれば左、両方だめなら右', () => {
    expect(side()).toBe(1);
    expect(side((scene) => park(scene, PROBE))).toBe(-1);
    expect(
      side((scene) => {
        park(scene, PROBE);
        park(scene, -PROBE);
      }),
    ).toBe(1);
    expect(side((scene) => park(scene, -PROBE))).toBe(1);
  });

  it('調べる地点から 3.6m 未満の車両だけが塞ぐ', () => {
    expect(side((scene) => park(scene, PROBE + 3.59))).toBe(-1);
    expect(side((scene) => park(scene, PROBE + 3.61))).toBe(1);
  });

  it('爆発した車両・仲間の警察車両は数えない', () => {
    expect(side((scene) => park(scene, PROBE, { exploded: true }))).toBe(1);
    expect(
      side((scene) => {
        const { x, y } = beside(PROBE);
        const mate = patrol('mate', 0, 0, trackingDriver());
        Object.assign(mate, { x, y, isPoliceNpc: true });
        scene.vehicles.set('mate', mate);
      }),
    ).toBe(1);
  });

  it.each([
    [TileType.BUILDING, -1],
    [TileType.WATER, -1],
    [TileType.RAIL, -1],
    [TileType.PARK, 1],
  ])('右のタイルが %d なら %d 側', (tile, expected) => {
    const { x, y } = beside(PROBE);
    expect(
      side((scene) => {
        scene.tiles[Math.floor(y / 4) * 20 + Math.floor(x / 4)] = tile;
      }),
    ).toBe(expected);
  });

  it('右が地図の外なら左を選ぶ', () => {
    // 右方は X の負の向き。地図の西端に寄せる
    expect(
      side((scene) => {
        scene.target.x = 1;
      }),
    ).toBe(-1);
  });
});

describe('HEAD_ON_INTERCEPT', () => {
  /**
   * 予測位置までの前方距離
   * @param situation - 状況
   * @returns 前方距離 [m]
   */
  const lead = (situation: Situation) => evaluate('HEAD_ON_INTERCEPT', { forward: 20, ...situation }).aim.forward;

  it('出会うまでの時間の 78% だけ先の位置を狙う', () => {
    expect(lead({ dist: 30, targetSpeed: 15, speed: 15 })).toBeCloseTo(15 * 1 * 0.78, 9);
    expect(lead({ dist: 200, targetSpeed: 15, speed: 15 })).toBeCloseTo(15 * 1.2 * 0.78, 9);
    expect(lead({ dist: 0.1, targetSpeed: 15, speed: 15 })).toBeCloseTo(15 * 0.08 * 0.78, 9);
    // 近づく速さは 10m/s を下限とする
    expect(lead({ dist: 11, targetSpeed: 4, speed: 2 })).toBeCloseTo(4 * 1.1 * 0.78, 9);
  });

  it('すり抜けたら立て直し、近づいたら割り込む', () => {
    const near = LEN * 2.7;
    expectTransitions('HEAD_ON_INTERCEPT', [
      [{ forward: -2.8, dist: near }, 'HEAD_ON_INTERCEPT'],
      [{ forward: -2.8 - EPS, dist: 5 }, 'RECOVERY'],
      [{ forward: 5, dist: near - EPS }, 'CUT_IN_BLOCK'],
    ]);
    const ai = { policeHeadOnApproach: true };
    expect(evaluate('HEAD_ON_INTERCEPT', { forward: -3, ai }).ai.policeHeadOnApproach).toBe(false);
    expect(evaluate('HEAD_ON_INTERCEPT', { forward: 5, dist: 5 }).ai.policeHeadOnApproach).toBe(true);
  });

  it('12m 未満では障害物を避けない', () => {
    expect(evaluate('HEAD_ON_INTERCEPT', { forward: 5, dist: 12 }).orders).toEqual({ ...PLAIN, speedMult: 0.98 });
    expect(evaluate('HEAD_ON_INTERCEPT', { forward: 5, dist: 11.9 }).orders.skipObstacleAvoidance).toBe(true);
  });
});

describe('OVERTAKE_CLEAR / OVERTAKE_PASS', () => {
  it('OVERTAKE_CLEAR は、横へ出てから前へ抜ける', () => {
    const clear = WID * 1.42;
    expectTransitions('OVERTAKE_CLEAR', [
      [{}, 'OVERTAKE_CLEAR'],
      [{ ai: { policeRole: 'NONE' } }, 'PURSUE'],
      [{ lateral: clear }, 'OVERTAKE_PASS'],
      [{ lateral: -clear }, 'OVERTAKE_PASS'],
      [{ lateral: clear - EPS }, 'OVERTAKE_CLEAR'],
      [{ forward: LEAD_DIST }, 'CUT_IN_BLOCK'],
      [{ forward: LEAD_DIST - EPS }, 'OVERTAKE_CLEAR'],
    ]);
    const right = evaluate('OVERTAKE_CLEAR', { forward: -10 });
    expectAim(right.aim, -6.5, WID * 2.15);
    expect(right.orders).toEqual({ ...PLAIN, speedMult: 0.95 });
    expectAim(evaluate('OVERTAKE_CLEAR', { forward: -10, ai: { policeOvertakeSide: -1 } }).aim, -6.5, -WID * 2.15);
  });

  it('OVERTAKE_PASS は、前へ抜けたら割り込み、離されたら追い直す', () => {
    expectTransitions('OVERTAKE_PASS', [
      [{}, 'OVERTAKE_PASS'],
      [{ ai: { policeRole: 'NONE' } }, 'PURSUE'],
      [{ forward: LEAD_DIST }, 'CUT_IN_BLOCK'],
      [{ forward: LEAD_DIST - EPS }, 'OVERTAKE_PASS'],
      [{ dist: 32 }, 'OVERTAKE_PASS'],
      [{ dist: 32 + EPS }, 'PURSUE'],
      [{ forward: 0, lateral: 3, ai: { policeStateTimer: 1 } }, 'SIDE_SWIPE_RAM'],
    ]);
    const { aim, orders } = evaluate('OVERTAKE_PASS');
    expectAim(aim, LEAD_DIST + 3, WID * 1.95);
    expect(orders).toEqual({ ...PLAIN, speedMult: 1.05 });
    expectAim(evaluate('OVERTAKE_PASS', { ai: { policeOvertakeSide: -1 } }).aim, LEAD_DIST + 3, -WID * 1.95);
  });
});

describe('CUT_IN_BLOCK', () => {
  it('追い抜かれたら、追い直す', () => {
    const passed = evaluate('CUT_IN_BLOCK', { forward: -2.6 - EPS, targetSpeed: 7.6 });
    expect([passed.state, passed.orders]).toEqual(['PURSUE', { ...PLAIN, speedMult: 0.95 }]);
    expectAim(passed.aim, 0, 0);
    expectTransitions('CUT_IN_BLOCK', [
      [{ forward: -2.6, targetSpeed: 7.6 }, 'CUT_IN_BLOCK'],
      [{ forward: -5, targetSpeed: 7.5 }, 'CUT_IN_BLOCK'],
    ]);
  });

  it('進路の真ん前で遅くなったら、斜めに止まって封鎖する', () => {
    const ready = { forward: 3, lateral: 0, speed: 4, dist: 20 };
    const { aim, orders, basis } = evaluate('CUT_IN_BLOCK', ready);
    expectAim(aim, 3.3, 0);
    expect(orders).toEqual({ ...HOLD, skidding: true, desiredAngle: basis.pHeading - (75 * Math.PI) / 180 });
    const slowTarget = { ...ready, speed: 9, targetSpeed: 5.9, dist: LEN * 1.25 - EPS };
    expectTransitions('CUT_IN_BLOCK', [
      [{ ...ready, lateral: WID * 1.15 - EPS }, 'PIN_HOLD'],
      [{ ...ready, lateral: WID * 1.15 }, 'CUT_IN_BLOCK'],
      [{ ...ready, lateral: -WID * 1.15 }, 'CUT_IN_BLOCK'],
      [{ ...ready, forward: 0.7 }, 'CUT_IN_BLOCK'],
      [{ ...ready, forward: 0.7 + EPS }, 'PIN_HOLD'],
      [{ ...ready, forward: LEN * 1.45 }, 'CUT_IN_BLOCK'],
      [{ ...ready, forward: LEN * 1.45 - EPS }, 'PIN_HOLD'],
      [{ ...ready, speed: 5 }, 'CUT_IN_BLOCK'],
      [slowTarget, 'PIN_HOLD'],
      [{ ...slowTarget, targetSpeed: 6 }, 'CUT_IN_BLOCK'],
      [{ ...slowTarget, dist: LEN * 1.25 }, 'CUT_IN_BLOCK'],
    ]);
  });

  it('まだ止まれないときは、前の車線に入っているかと速さで制動を変える', () => {
    /**
     * 封鎖前の指示
     * @param lateral - 側方距離
     * @param speed - 速さ
     * @returns 指示
     */
    const orders = (lateral: number, speed: number) => evaluate('CUT_IN_BLOCK', { forward: 10, lateral, speed }).orders;
    const base = { ...PLAIN, speedMult: 0.92, skipObstacleAvoidance: true };
    const front = {
      ...base,
      speedMult: 0.25,
      desiredAngle: expect.closeTo(COURSE - (75 * Math.PI) / 180, 9),
      braking: true,
      handbraking: true,
      skidding: true,
    };
    expect(orders(WID * 0.95 - EPS, 6.4)).toEqual({ ...front, anchorPinning: true });
    expect(orders(0, 6.5)).toEqual(front);
    expect(orders(WID * 0.95, 6.4)).toEqual(base);
    expect(orders(WID * 0.95, 8)).toEqual(base);
    expect(orders(WID * 0.95, 8.1)).toEqual({ ...base, skidding: true });
    expect(orders(WID * 1.35 - EPS, 12.6)).toEqual({ ...base, skidding: true, handbraking: true });
    expect(orders(WID, 12.5)).toEqual({ ...base, skidding: true });
    expect(orders(WID * 1.35, 12.6)).toEqual({ ...base, skidding: true });
    expectAim(evaluate('CUT_IN_BLOCK', { forward: 10 }).aim, 3.3, 0);
  });

  it('封鎖の角度は、近づいた向きと側で決まる', () => {
    /**
     * 封鎖の角度（ターゲットの進行方向との差、度）
     * @param lateral - 側方距離
     * @param ai - ドライバー状態
     * @returns 度
     */
    const angle = (lateral: number, ai: Partial<NpcDriverAI>) => {
      const { orders, basis } = evaluate('CUT_IN_BLOCK', { forward: 10, lateral, ai });
      return Math.round((((orders.desiredAngle ?? Number.NaN) - basis.pHeading) * 1800) / Math.PI) / 10;
    };
    expect(angle(0, { policeOvertakeSide: 1 })).toBe(-75);
    expect(angle(0, { policeOvertakeSide: -1 })).toBe(75);
    expect(angle(0, { policeHeadOnApproach: true })).toBe(129.6);
    expect(angle(-0.5, { policeHeadOnApproach: true })).toBe(230.4);
  });
});

describe('TAIL_SHADOW / REAR_PIN_CLOSE', () => {
  const REAR = LEN * 1.26;
  const rear = { policeRole: 'REAR_PINCHER' as const };

  it('TAIL_SHADOW は、車間に応じて速さを変えながら後ろに付く', () => {
    const shadow = REAR + 1.8;
    const { aim, orders, state } = evaluate('TAIL_SHADOW', { ai: rear, forward: -shadow - 5 });
    expectAim(aim, -shadow, 0);
    expect(state).toBe('TAIL_SHADOW');
    expect(orders).toEqual({ ...PLAIN, speedMult: expect.closeTo(0.85, 9), skipObstacleAvoidance: true });
    expect(evaluate('TAIL_SHADOW', { ai: rear, forward: -shadow - 50 }).orders.speedMult).toBe(1);
    expect(evaluate('TAIL_SHADOW', { ai: rear, forward: 0 }).orders.speedMult).toBe(0.45);
  });

  it('TAIL_SHADOW は、前が塞がるかターゲットが遅くなったら詰める', () => {
    const cases: Transitions = [
      [{ ai: rear, targetSpeed: 10.5 }, 'TAIL_SHADOW'],
      [{ ai: rear, targetSpeed: 10.4 }, 'REAR_PIN_CLOSE'],
      [{ targetSpeed: 15 }, 'OVERTAKE_CLEAR'],
    ];
    for (const [state, to] of [
      ['CUT_IN_BLOCK', 'REAR_PIN_CLOSE'],
      ['PIN_HOLD', 'REAR_PIN_CLOSE'],
      ['DISMOUNT_SURROUND', 'REAR_PIN_CLOSE'],
      ['OVERTAKE_PASS', 'TAIL_SHADOW'],
    ] as const) {
      for (const policeRole of ['LEAD_CUTTER', 'HEAD_ON_INTERCEPTOR'] as const) {
        cases.push([{ ai: rear, blocker: { policeRole, policeTacticalState: state } }, to]);
      }
      cases.push([{ ai: rear, blocker: { policeRole: 'FLANK_SEALER', policeTacticalState: state } }, 'TAIL_SHADOW']);
    }
    expectTransitions('TAIL_SHADOW', cases);
    expect(evaluate('TAIL_SHADOW', {}).ai.policeOvertakeSide).toBe(1);
    expect(
      [0.1, 0, -0.1].map((lateral) => evaluate('TAIL_SHADOW', { ai: rear, lateral, targetSpeed: 5 }).ai),
    ).toMatchObject([{ policeRearAngleSign: -1 }, { policeRearAngleSign: -1 }, { policeRearAngleSign: 1 }]);
  });

  it('REAR_PIN_CLOSE は、後端に詰めて遅くなったら 30 度の斜めで止まる', () => {
    const close = { ai: rear, dist: LEN * 1.25 - EPS, forward: -LEN * 0.42 - EPS, speed: 3.9 };
    const { aim, orders, basis } = evaluate('REAR_PIN_CLOSE', close);
    expectAim(aim, -REAR, 0);
    expect(orders).toEqual({ ...HOLD, desiredAngle: basis.pHeading + Math.PI / 6 });
    const left = evaluate('REAR_PIN_CLOSE', { ...close, ai: { ...rear, policeRearAngleSign: -1 } });
    expect(left.orders.desiredAngle).toBeCloseTo(COURSE - Math.PI / 6, 9);
    expectTransitions('REAR_PIN_CLOSE', [
      [close, 'PIN_HOLD'],
      [{ ...close, dist: LEN * 1.25 }, 'REAR_PIN_CLOSE'],
      [{ ...close, forward: -LEN * 0.42 }, 'REAR_PIN_CLOSE'],
      [{ ...close, speed: 4 }, 'REAR_PIN_CLOSE'],
    ]);
  });

  it('REAR_PIN_CLOSE は、近くてターゲットが遅い間だけ斜めに制動する', () => {
    const near = { ai: rear, dist: LEN * 1.48 - EPS, targetSpeed: 8.4 };
    const { aim, orders, basis } = evaluate('REAR_PIN_CLOSE', near);
    expectAim(aim, -REAR, 0);
    expect(orders).toEqual({ ...HOLD, speedMult: 0.35, desiredAngle: basis.pHeading + Math.PI / 6 });
    const cruise = { ...PLAIN, speedMult: 0.92, skipObstacleAvoidance: true };
    expect(evaluate('REAR_PIN_CLOSE', { ...near, dist: LEN * 1.48 }).orders).toEqual(cruise);
    expect(evaluate('REAR_PIN_CLOSE', { ...near, targetSpeed: 8.5 }).orders).toEqual(cruise);
  });
});

describe('FLANK_SEAL', () => {
  const flank = { policeRole: 'FLANK_SEALER' as const };
  const block = { policeTacticalState: 'CUT_IN_BLOCK' as const };

  it('先頭車と反対の側に付き、手配度が高いほど寄せて速く走る', () => {
    const high = evaluate('FLANK_SEAL', { ai: flank });
    expectAim(high.aim, 0, -WID * 1.6);
    expect(high.orders).toEqual({ ...PLAIN, speedMult: 0.9, skipObstacleAvoidance: true });
    const low = evaluate('FLANK_SEAL', { ai: { ...flank, policeSimpleChaseMode: false }, wanted: 2 });
    expectAim(low.aim, 0, -WID * 1.9);
    expect(low.orders).toEqual({ ...PLAIN, speedMult: 0.78 });
    const lowBlocked = evaluate('FLANK_SEAL', { ai: flank, wanted: 2, blocker: block });
    expectAim(lowBlocked.aim, 0, -WID * 1.9);
    const other = evaluate('FLANK_SEAL', { ai: flank, blocker: { policeOvertakeSide: -1 } });
    expectAim(other.aim, 0, WID * 1.6);
  });

  it('前が塞がったら幅を詰め、ターゲットが遅くなったら制動する', () => {
    for (const policeTacticalState of ['CUT_IN_BLOCK', 'PIN_HOLD'] as const) {
      expectAim(evaluate('FLANK_SEAL', { ai: flank, blocker: { policeTacticalState } }).aim, 0, -WID * 1.1);
    }
    const seal = { ai: flank, blocker: block, dist: LEN * 1.35 };
    const base = { ...PLAIN, speedMult: 0.9, skipObstacleAvoidance: true };
    expect(evaluate('FLANK_SEAL', { ...seal, targetSpeed: 4.5 }).orders).toEqual(base);
    expect(evaluate('FLANK_SEAL', { ...seal, targetSpeed: 4.4 }).orders).toEqual({
      ...base,
      speedMult: 0.3,
      braking: true,
      handbraking: true,
    });
    expect(evaluate('FLANK_SEAL', { ...seal, dist: LEN * 1.35 - EPS }).orders).toEqual({
      ...base,
      anchorPinning: true,
    });
    expect(evaluate('FLANK_SEAL', { ai: flank, dist: 3 }).orders.anchorPinning).toBe(false);
  });

  it('十分近く、ターゲットがほぼ止まったら封鎖に加わる', () => {
    const near = { ai: flank, blocker: block, dist: LEN * 1.22 - EPS, targetSpeed: 3.9 };
    expectTransitions('FLANK_SEAL', [
      [near, 'PIN_HOLD'],
      [{ ...near, dist: LEN * 1.22 }, 'FLANK_SEAL'],
      [{ ...near, targetSpeed: 4 }, 'FLANK_SEAL'],
      [{ ...near, blocker: undefined }, 'FLANK_SEAL'],
    ]);
  });
});

describe('PIN_HOLD / RECOVERY と共通の割込み', () => {
  it('PIN_HOLD は、向きを保って止まり続ける', () => {
    const { aim, orders, ai } = evaluate('PIN_HOLD', { dist: 5, targetSpeed: 3.1, speed: 2.6 });
    expectAim(aim, 0, 0);
    expect(orders).toEqual({ ...HOLD, desiredAngle: 0.3 });
    expect(ai.policePinCountdown).toBeUndefined();
  });

  it('PIN_HOLD は、突破されたら追い直す', () => {
    const broken = evaluate('PIN_HOLD', { dist: 12.1, targetSpeed: 6.6 });
    expect([broken.state, broken.orders]).toEqual(['PURSUE', { ...PLAIN, speedMult: 0.95 }]);
    expectTransitions('PIN_HOLD', [
      [{ dist: 12, targetSpeed: 6.6 }, 'PIN_HOLD'],
      [{ dist: 12.1, targetSpeed: 6.5 }, 'PIN_HOLD'],
    ]);
  });

  it('PIN_HOLD は、どちらかが止まっている時間が手配度ごとの長さに達したら降車する', () => {
    for (const [targetSpeed, speed] of [
      [3, 10],
      [10, 2.5],
    ]) {
      const held = evaluate('PIN_HOLD', { dist: 5, targetSpeed, speed });
      expect(held.ai.policePinCountdown).toBeCloseTo(0.1, 9);
      const done = evaluate('PIN_HOLD', { dist: 5, targetSpeed, speed, dt: 0.408 });
      expect([done.state, done.orders.deployCrew]).toEqual(['DISMOUNT_SURROUND', true]);
      expect([done.step.aimX, done.step.aimY]).toEqual([10, 12]);
    }
    expect(evaluate('PIN_HOLD', { dist: 5, speed: 0, ai: { policePinCountdown: 0.2 } }).state).toBe('PIN_HOLD');
    expect(evaluate('PIN_HOLD', { dist: 5, speed: 0, ai: { policePinCountdown: 0.35 } }).state).toBe(
      'DISMOUNT_SURROUND',
    );
  });

  it('RECOVERY は、0.85 秒を超えたら追い直し、後ろを向いていたら後退で切り返す', () => {
    const { aim, orders } = evaluate('RECOVERY');
    expectAim(aim, 0, 0);
    expect(orders).toEqual({ ...PLAIN, speedMult: 0.7, skipObstacleAvoidance: true });
    expectTransitions('RECOVERY', [
      [{ dt: 0, ai: { policeStateTimer: 0.85 } }, 'RECOVERY'],
      [{ dt: 0, ai: { policeStateTimer: 0.86 } }, 'PURSUE'],
    ]);
    const toward = Math.atan2(28, 30);
    for (const [off, reverse] of [
      [0.64, false],
      [0.66, true],
      [-0.66, true],
    ] as const) {
      const result = evaluate('RECOVERY', {}, (_scene, cop) => {
        cop.angle = toward + off * Math.PI;
      });
      expect(result.orders.reverseTurn).toBe(reverse);
    }
  });

  it('ターゲットが遅く近ければ封鎖へ、徒歩なら突撃へ割り込む', () => {
    const slow = { targetSpeed: 2.4, dist: 10.1, speed: 10 };
    expectTransitions('OVERTAKE_CLEAR', [
      [slow, 'PIN_HOLD'],
      [{ ...slow, targetSpeed: 2.5 }, 'OVERTAKE_CLEAR'],
      [{ ...slow, dist: 10.2 }, 'OVERTAKE_CLEAR'],
      [{ onFoot: true, dist: 30 }, 'PED_CHARGE'],
    ]);
    expectTransitions('RECOVERY', [
      [slow, 'RECOVERY'],
      [{ onFoot: true }, 'RECOVERY'],
    ]);
    expectTransitions('DISMOUNT_SURROUND', [
      [slow, 'DISMOUNT_SURROUND'],
      [{ onFoot: true }, 'DISMOUNT_SURROUND'],
    ]);
  });

  it('離れたまま 1.25 秒を超えて止まっていたら立て直し、動けば倍の速さで回復する', () => {
    const stuck = { speed: 1.4, dist: 20, targetSpeed: 15 };
    /**
     * 止まっている時間
     * @param policeStuckTimer - 評価前の時間
     * @param extra - 状況の上書き
     * @returns 評価後の時間
     */
    const timer = (policeStuckTimer: number | undefined, extra: Situation = {}) =>
      evaluate('OVERTAKE_CLEAR', { ...stuck, ...extra, ai: { policeStuckTimer } }).ai.policeStuckTimer;
    expect(timer(undefined)).toBeCloseTo(0.1, 9);
    expect(timer(0.5)).toBeCloseTo(0.6, 9);
    expect(timer(0.5, { speed: 1.5 })).toBeCloseTo(0.3, 9);
    expect(timer(0.5, { dist: 9 })).toBeCloseTo(0.3, 9);
    expect(timer(0.1, { speed: 10 })).toBe(0);
    expect(timer(1.2)).toBe(0);
    expect(evaluate('OVERTAKE_CLEAR', { ...stuck, ai: { policeStuckTimer: 1.2 } }).state).toBe('RECOVERY');
    expect(evaluate('OVERTAKE_CLEAR', { ...stuck, dt: 0, ai: { policeStuckTimer: 1.25 } }).state).toBe(
      'OVERTAKE_CLEAR',
    );
    for (const state of ['PIN_HOLD', 'DISMOUNT_SURROUND', 'RECOVERY'] as const) {
      expect(evaluate(state, { ...stuck, ai: { policeStuckTimer: 0.5 } }).ai.policeStuckTimer).toBe(0.5);
    }
    expect(
      evaluate('PED_BRAKE_DISMOUNT', { ...stuck, onFoot: true, ai: { policeStuckTimer: 0.5 } }).ai.policeStuckTimer,
    ).toBe(0.5);
  });

  it('単純後方追尾は、時間が切れたときに抽選し直し、封鎖・立て直し中は崩さない', () => {
    /**
     * 手配度 1 か 2 での評価
     * @param roll - 乱数
     * @param wanted - 手配度
     * @param ai - ドライバー状態
     * @param state - 評価前のステート
     * @returns 評価結果
     */
    const simple = (roll: number, wanted: number, ai: Partial<NpcDriverAI> = {}, state: State = 'OVERTAKE_CLEAR') =>
      evaluate(state, { wanted, ai }, ({ next }) => {
        next.mockReturnValue(roll);
      });
    expect([simple(0.79, 1), simple(0.8, 1), simple(0.59, 2), simple(0.6, 2)].map((r) => r.state)).toEqual([
      'PURSUE',
      'OVERTAKE_CLEAR',
      'PURSUE',
      'OVERTAKE_CLEAR',
    ]);
    expect(simple(0.1, 1).ai.policeSimpleChaseTimer).toBe(3);
    expect(simple(0.1, 1, { policeSimpleChaseMode: false, policeSimpleChaseTimer: 1 }).state).toBe('OVERTAKE_CLEAR');
    expect(simple(0.1, 1, { policeSimpleChaseMode: false, policeSimpleChaseTimer: 0.1 }).state).toBe('PURSUE');
    expect(simple(0.1, 1, {}, 'RECOVERY').state).toBe('RECOVERY');
    const pinned = evaluate('PIN_HOLD', { wanted: 1, dist: 5 }, ({ next }) => {
      next.mockReturnValue(0.1);
    });
    expect(pinned.state).toBe('PIN_HOLD');
  });
});

describe('幅寄せ', () => {
  it('並走して 0.35 秒を超えたら始め、一度譲ったら始めない', () => {
    /**
     * 幅寄せを始めるか
     * @param forwardDist - 前方距離
     * @param lateralDist - 側方距離
     * @param ai - ドライバー状態
     * @returns 始めるなら true
     */
    const enters = (forwardDist: number, lateralDist: number, ai: Partial<NpcDriverAI> = { policeStateTimer: 0.36 }) =>
      shouldEnterSideSwipe({ ai, m: { forwardDist, lateralDist, headingDot: 1 } } as unknown as TacticalContext);
    expect([enters(3, 6.4), enters(-3, -6.4), enters(3.1, 0), enters(-3.1, 0), enters(0, 6.5)]).toEqual([
      true,
      true,
      false,
      false,
      false,
    ]);
    expect([enters(0, 0, { policeStateTimer: 0.35 }), enters(0, 0, {})]).toEqual([false, false]);
    expect(enters(0, 0, { policeStateTimer: 1, policeSideRamYielded: true })).toBe(false);
  });

  it('終える条件', () => {
    const side = { lateral: 3, dist: 5, dt: 0 };
    const low = { ...side, wanted: 2, forward: 0, ai: { policeStateTimer: 2.31, policeSimpleChaseMode: false } };
    expectTransitions('SIDE_SWIPE_RAM', [
      [{ ...side, forward: 0 }, 'SIDE_SWIPE_RAM'],
      [{ ...side, ai: { policeRole: 'NONE' } }, 'PURSUE'],
      [{ ...side, dist: 23.7 }, 'SIDE_SWIPE_RAM'],
      [{ ...side, dist: 23.8 }, 'PURSUE'],
      [{ ...side, forward: LEAD_DIST + 0.9 }, 'SIDE_SWIPE_RAM'],
      [{ ...side, forward: LEAD_DIST + 0.9 + EPS }, 'CUT_IN_BLOCK'],
      [{ ...side, forward: 0, ai: { policeStateTimer: 9 } }, 'SIDE_SWIPE_RAM'],
      [low, 'OVERTAKE_PASS'],
      [{ ...low, ai: { ...low.ai, policeStateTimer: 2.3 } }, 'SIDE_SWIPE_RAM'],
      [{ ...low, forward: -0.74 }, 'SIDE_SWIPE_RAM'],
      [{ ...low, forward: -0.73 }, 'OVERTAKE_PASS'],
    ]);
    expect(evaluate('SIDE_SWIPE_RAM', low).ai.policeSideRamYielded).toBe(true);
  });

  it('横に並んでいる間は食い込みと引きを繰り返し、離れたら並び直す', () => {
    /**
     * 狙い点と速度倍率
     * @param forward - 前方距離
     * @param lateral - 側方距離
     * @param policeStateTimer - ステートの経過時間
     * @returns 前方・右方・速度倍率
     */
    const ram = (forward: number, lateral: number, policeStateTimer = 0) => {
      const { aim, orders } = evaluate('SIDE_SWIPE_RAM', {
        forward,
        lateral,
        dist: 5,
        dt: 0,
        ai: { policeStateTimer },
      });
      return [aim.forward, aim.right, orders.speedMult].map((n) => Math.round(n * 1e4) / 1e4);
    };
    const push = [1.5, -0.74, 0.988];
    const pull = [1.5, Math.round((-0.74 + 0.65 * 2.07) * 1e4) / 1e4, 0.988];
    const align = [0.4, Math.round(WID * 1.55 * 1e4) / 1e4, 1.064];
    expect(ram(0, 0)).toEqual(push);
    expect(ram(0, -0.6)).toEqual(push);
    expect(ram(0, -0.61)).toEqual([1.5, 0.74, 0.988]);
    expect(ram(0, 0, 0.63)).toEqual(push);
    expect(ram(0, 0, 0.9)).toEqual(pull);
    expect(ram(-LEN * 0.85 + EPS, 0)).toEqual(push);
    expect(ram(-LEN * 0.85, 0)).toEqual(align);
    expect(ram(LEN * 0.65 - EPS, 0)).toEqual(push);
    expect(ram(LEN * 0.65, 0)).toEqual(align);
  });
});

describe('徒歩のプレイヤーへの突撃', () => {
  const foot = { onFoot: true, ai: { policeRole: 'PED_HUNTER' as const } };

  it('距離に応じた時間だけ先を狙い、近づいたら急停車へ移る', () => {
    /**
     * 狙う先の時間
     * @param dist - 距離
     * @returns 秒
     */
    const look = (dist: number) => evaluate('PED_CHARGE', { ...foot, dist, targetSpeed: 5 }).aim.forward / 5;
    expect(look(23.7 * 0.3)).toBeCloseTo(0.3, 9);
    expect(look(0.1)).toBeCloseTo(0.08, 9);
    expect(look(100)).toBeCloseTo(0.55, 9);
    expect(evaluate('PED_CHARGE', { ...foot, dist: 20 }).orders).toEqual({
      ...PLAIN,
      speedMult: 0.95 * 1.15,
      skipObstacleAvoidance: true,
    });
    expectTransitions('PED_CHARGE', [
      [{ ...foot, dist: 4.7 }, 'PED_BRAKE_DISMOUNT'],
      [{ ...foot, dist: 4.8 }, 'PED_CHARGE'],
      [{ dist: 20 }, 'PURSUE'],
    ]);
  });

  it('急停車は、止まるか 0.65 秒を超えるまで車体を振って制動する', () => {
    /**
     * 急停車中の車体の振り角
     * @param lateral - 側方距離
     * @returns 角度の差 [rad]
     */
    const swing = (lateral: number) =>
      (evaluate('PED_BRAKE_DISMOUNT', { ...foot, lateral }).orders.desiredAngle ?? Number.NaN) - 0.3;
    expect([1, 0, -1].map(swing)).toEqual([-0.9, -0.9, 0.9].map((n) => expect.closeTo(n, 9)));
    const { orders } = evaluate('PED_BRAKE_DISMOUNT', foot);
    expect(orders).toEqual({
      ...HOLD,
      anchorPinning: false,
      skidding: true,
      desiredAngle: expect.closeTo(-0.6, 9),
    });
    expectTransitions('PED_BRAKE_DISMOUNT', [
      [{ ...foot, speed: 3 }, 'DISMOUNT_SURROUND'],
      [{ ...foot, speed: 3.2 }, 'PED_BRAKE_DISMOUNT'],
      [{ ...foot, dt: 0, ai: { policeStateTimer: 0.65 } }, 'PED_BRAKE_DISMOUNT'],
      [{ ...foot, dt: 0, ai: { policeStateTimer: 0.66 } }, 'DISMOUNT_SURROUND'],
      [{ dist: 20 }, 'PURSUE'],
    ]);
  });

  it('狙い点が車道の外なら、自車の側へ半タイルずつ戻して車道の点を探す', () => {
    const { world, tiles } = pursuitWorld();
    tiles.fill(TileType.PARK);
    // 自車 (10, 10) から狙い点 (30, 50) へ向かう途中のタイル (3, 4) だけが車道
    tiles[4 * 20 + 3] = TileType.ROAD;
    const found = clampAimToDrivableRoad(world, 10, 10, 30, 50);
    const len = Math.hypot(20, 40);
    const steps = Math.round(Math.hypot(30 - found.x, 50 - found.y) / 2);
    expect(found.x).toBeCloseTo(30 - (20 / len) * 2 * steps, 9);
    expect(found.y).toBeCloseTo(50 - (40 / len) * 2 * steps, 9);
    expect([Math.floor(found.x / 4), Math.floor(found.y / 4)]).toEqual([3, 4]);
    tiles.fill(TileType.PARK);
    expect(clampAimToDrivableRoad(world, 10, 10, 30, 50)).toEqual({ x: 30, y: 50 });
    // 自車の足元だけが車道なら、最後に自車の位置まで戻る
    tiles[2 * 20 + 2] = TileType.ROAD;
    const own = clampAimToDrivableRoad(world, 11.9, 11.9, 12.5, 12.5);
    expect([own.x, own.y]).toEqual([expect.closeTo(11.9, 9), expect.closeTo(11.9, 9)]);
  });
});

describe('ステートの遷移', () => {
  it('同じステートへは経過時間を戻さず、移るときだけ付随する状態を初期化する', () => {
    const ai = trackingDriver({ policeTacticalState: 'PIN_HOLD', policeStateTimer: 3, policePinCountdown: 1 });
    transitionTacticalState(ai, 'PIN_HOLD');
    expect([ai.policeStateTimer, ai.policePinCountdown]).toEqual([3, 1]);
    transitionTacticalState(ai, 'CUT_IN_BLOCK');
    expect([ai.policeStateTimer, ai.policePinCountdown, ai.policeCutInAttempted]).toEqual([0, 1, true]);
    Object.assign(ai, { policeHeadOnApproach: true, policeSideRamYielded: true });
    transitionTacticalState(ai, 'RECOVERY');
    expect(ai).toMatchObject({ policeCutInAttempted: true, policeHeadOnApproach: true, policeSideRamYielded: true });
    transitionTacticalState(ai, 'PURSUE');
    expect(ai).toMatchObject({ policeCutInAttempted: false, policeHeadOnApproach: false, policeSideRamYielded: false });
    transitionTacticalState(ai, 'PIN_HOLD');
    expect(ai.policePinCountdown).toBe(0);
  });

  it('ターゲットの向きは、2.5m/s を超えたら速度の向き、それ以下なら車体の向き', () => {
    const { target } = pursuitWorld();
    Object.assign(target, { vx: 1, vy: 0, angle: 1 });
    expect([computePlayerBasis(target, 2.5).pHeading, computePlayerBasis(target, 2.51).pHeading]).toEqual([1, 0]);
  });
});

describe('役割の割り当て', () => {
  /**
   * 隊列へ役割を割り当てる（ターゲットは北へ走る）
   * @param cops - 前方距離・ドライバー状態・向き（省略時は同じ向き）
   * @returns 割り当て後の役割
   */
  function roles(...cops: Array<[number, Partial<NpcDriverAI>?, number?]>): Array<Role | undefined> {
    const { target } = pursuitWorld();
    const squad = cops.map(([forward, ai, angle], i) => {
      const v = patrol(`c${i}`, forward, 0, trackingDriver(ai));
      if (angle !== undefined) v.angle = angle;
      return v;
    });
    assignPolicePursuitRoles(squad, target, 12);
    return squad.map((v) => v.aiDriver?.policeRole);
  }
  /** ターゲットと向かい合う向き */
  const FACING = -Math.PI / 2;

  it('2m より先・48m 未満から向かってくる車両を、対向迎撃にする', () => {
    expect([2, 2.1, 47.9, 48].map((d) => roles([d, {}, FACING])[0])).toEqual([
      'LEAD_CUTTER',
      'HEAD_ON_INTERCEPTOR',
      'HEAD_ON_INTERCEPTOR',
      'LEAD_CUTTER',
    ]);
    // 向きの差の cos が -0.35 より小さいときだけ
    const limit = Math.PI / 2 + Math.acos(-0.35);
    expect([limit - 0.01, limit + 0.01].map((a) => roles([20, {}, a])[0])).toEqual([
      'LEAD_CUTTER',
      'HEAD_ON_INTERCEPTOR',
    ]);
    expect(roles([20, {}, FACING], [30, {}, FACING])).toEqual(['HEAD_ON_INTERCEPTOR', 'REAR_PINCHER']);
    expect(roles([20, { policeTacticalState: 'RECOVERY' }, FACING])).toEqual(['REAR_PINCHER']);
    expect(roles([20, { policeTacticalState: 'PIN_HOLD' }, FACING])).toEqual(['LEAD_CUTTER']);
  });

  it('対向迎撃は、2.8m より後ろへ抜けるか立て直し中なら外す', () => {
    const headOn = { policeRole: 'HEAD_ON_INTERCEPTOR' as const };
    expect(roles([-2.8, headOn])).toEqual(['HEAD_ON_INTERCEPTOR']);
    expect(roles([-2.9, headOn])).toEqual(['LEAD_CUTTER']);
    expect(roles([20, { ...headOn, policeTacticalState: 'RECOVERY' }])).toEqual(['REAR_PINCHER']);
  });

  it('先頭役は、割り込みに失敗して抜かれるか立て直し中なら、最も前の車両に替える', () => {
    const lead = { policeRole: 'LEAD_CUTTER' as const };
    expect(roles([-9, lead], [-5])).toEqual(['LEAD_CUTTER', 'REAR_PINCHER']);
    expect(roles([-9, { ...lead, policeCutInAttempted: true }], [-5])).toEqual(['REAR_PINCHER', 'LEAD_CUTTER']);
    expect(roles([-2.8, { ...lead, policeCutInAttempted: true }], [-1])).toEqual(['LEAD_CUTTER', 'REAR_PINCHER']);
    expect(roles([-1, { ...lead, policeTacticalState: 'RECOVERY' }], [-5])).toEqual(['REAR_PINCHER', 'LEAD_CUTTER']);
    expect(roles([-5, { policeTacticalState: 'RECOVERY' }], [-9], [-20])).toEqual([
      'REAR_PINCHER',
      'LEAD_CUTTER',
      'FLANK_SEALER',
    ]);
    expect(roles([-9], [3], [-1])).toEqual(['FLANK_SEALER', 'LEAD_CUTTER', 'REAR_PINCHER']);
  });

  it('支援役は近い順に割り当て、ロック中の役割は変えない', () => {
    expect(roles([30], [-20], [-5], [-40])).toEqual(['LEAD_CUTTER', 'FLANK_SEALER', 'REAR_PINCHER', 'NONE']);
    const locked = { policeRole: 'FLANK_SEALER' as const, policeRoleLockTimer: 0.1 };
    expect(roles([30], [-5, locked])).toEqual(['LEAD_CUTTER', 'FLANK_SEALER']);
    expect(roles([30], [-5, { ...locked, policeRoleLockTimer: 0 }])).toEqual(['LEAD_CUTTER', 'REAR_PINCHER']);
  });

  it('主導役は 0.8 秒間ロックし、降車済みと運転手のいない車両は数えない', () => {
    const { target } = pursuitWorld();
    const lead = patrol('lead', -5, 0, trackingDriver());
    const headOn = patrol('headOn', 20, 0, trackingDriver());
    headOn.angle = FACING;
    const left = patrol('left', -6, 0, trackingDriver({ crewDeployed: true }));
    const metrics = assignPolicePursuitRoles([lead, left, patrol('empty', -7, 0)], target, 12);
    expect([...metrics.keys()]).toEqual(['lead']);
    expect(metrics.get('lead')?.forwardDist).toBeCloseTo(-5, 9);
    expect(left.aiDriver?.policeRole).toBeUndefined();
    assignPolicePursuitRoles([headOn], target, 12);
    expect([lead, headOn].map((v) => v.aiDriver?.policeRoleLockTimer)).toEqual([0.8, 0.8]);
    expect(lead.aiDriver?.policeTacticalState).toBe('PURSUE');
    target.vehicleId = null;
    assignPolicePursuitRoles([lead], target, 0);
    expect(lead.aiDriver?.policeRole).toBe('PED_HUNTER');
  });
});
