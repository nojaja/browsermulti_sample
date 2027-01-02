import { describe, expect, it, vi } from 'vitest';
import type { PlayerEntity, VehicleActor } from '../../../../../src/game-app/game/WorldTypes';
import { InputAction, type PlayerInputState } from '../../../../../src/game-app/input/InputManager';
import { addPlayer, addVehicle, type BotHarness, createBotHarness, near, polar } from '../../../../helpers/game/botAiHarness';

/** 操舵・照準系の非公開メンバーへテストからアクセスするための型。 */
interface Internals {
  botLastSteerError: Map<string, number>;
  botVehicleReverse: Map<string, { timer: number; steer: number }>;
  botVehicleReverseEscalation: Map<string, { streak: number; clearTimer: number }>;
  botTurnaroundCooldown: Map<string, number>;
  botAvoidHold: Map<string, { timer: number; angle: number }>;
  botFootMoving: Map<string, boolean>;
  botEvasionJumpCooldown: Map<string, number>;
  computeVehicleSteer(botId: string, diff: number, speed: number, reverse: boolean, dt: number): number;
  buildAvoidOffsets(pref: 1 | -1, locked: boolean): number[];
  computeType1MoveX(diff: number, dt: number): number;
  computeType1MoveY(botId: string, absDiff: number, canMove: boolean): number;
  buildFootMoveInput(
    bot: PlayerEntity,
    rawMoveAngle: number,
    aimAngle: number,
    actions: number,
    canMove?: boolean,
    skipSteer?: boolean,
    dt?: number,
    allowVehicleHop?: boolean,
  ): PlayerInputState;
  tickReverseClearReset(botId: string, dt: number): void;
  updateVehicleReverseState(
    bot: PlayerEntity,
    v: VehicleActor | null,
    diff: number,
    frontBlocked: boolean,
    exitCar: boolean,
    dt: number,
    turnAround?: boolean,
  ): { steer: number } | null;
  canTurnAround(v: VehicleActor, diff: number, speed: number): boolean;
  shouldBrakeForTurningCircle(v: VehicleActor, speed: number, tx: number, ty: number): boolean;
  maybeEvasionJumpAction(bot: PlayerEntity, dist: number, shouldFire: boolean): number;
  buildAimMoveInput(bot: PlayerEntity, dist: number, targetAngle: number, extra: number, dt?: number): PlayerInputState;
  buildArmedMoveInput(
    bot: PlayerEntity,
    dist: number,
    moveDx: number,
    moveDy: number,
    moveDist: number,
    targetAngle: number,
    shouldFire: boolean,
    dt?: number,
  ): PlayerInputState;
  buildEnterVehicleInput(bot: PlayerEntity, car: VehicleActor, dt: number): PlayerInputState;
  updateStuckRecovery(...args: unknown[]): number | null;
  resolvePathWaypoint(...args: unknown[]): { x: number; y: number };
  computeForwardThrottle(speed: number, speedLimit: number): number;
  hasJumpableObstacleAhead(bot: PlayerEntity, moveAngle: number): boolean;
}

type H = BotHarness<Internals>;

/**
 * ハーネスを生成する。
 * @param preset 操作プリセット
 * @param random 乱数の固定値
 * @returns ハーネス
 */
function harness(preset: 'type1' | 'casual' = 'casual', random = 0): H {
  return createBotHarness<Internals>({ preset, random });
}

describe('BotAiController 車両操舵: computeVehicleSteer', () => {
  it('前進中は角度差 0.05rad 未満を不感帯として 0 を返し、0.05 ちょうどは操舵する', () => {
    const h = harness();
    expect(h.internals.computeVehicleSteer('b', 0.04, 0, false, 0.1)).toBe(0);
    expect(h.internals.botLastSteerError.get('b')).toBe(0.04);
    expect(h.internals.computeVehicleSteer('c', 0.05, 0, false, 0.1)).toBeCloseTo(0.1, 9);
  });

  it('後退中は不感帯を設けずゲイン 2.0 で操舵する', () => {
    const h = harness();
    expect(h.internals.computeVehicleSteer('b', 0.01, 0, true, 0.1)).toBeCloseTo(0.02, 9);
    expect(h.internals.computeVehicleSteer('c', 0.3, 20, true, 0.1)).toBeCloseTo(0.6, 9);
  });

  it.each([
    [10, 2.0],
    [14, 2.0],
    [20, 1.45 - 6 * 0.055],
    [40, 0.65],
  ])('車速 %i m/s のゲインは %f', (speed, gain) => {
    const h = harness();
    expect(h.internals.computeVehicleSteer('b', 0.3, speed, false, 0.1)).toBeCloseTo(0.3 * gain, 9);
  });

  it.each([
    [0.1, 0.3, 0.2],
    // 不感帯で返したときも誤差を記録し、次のダンピングに使う
    [0.04, 0.2, 0.16],
  ])('高速時は前回誤差（%f）との差分から角速度ダンピングを加える', (prev, cur, damping) => {
    const h = harness();
    h.internals.computeVehicleSteer('b', prev, 20, false, 0.1);
    const gain = 1.45 - 6 * 0.055;
    expect(h.internals.computeVehicleSteer('b', cur, 20, false, 0.1)).toBeCloseTo(cur * gain + damping, 9);
  });

  it('誤差の変化が 0.25 ちょうどまではダンピングし、それを超えるとウェイポイント切替とみなす', () => {
    const h = harness();
    const gain = 1.45 - 6 * 0.055;
    h.internals.computeVehicleSteer('b', 0.25, 20, false, 0.1);
    expect(h.internals.computeVehicleSteer('b', 0.5, 20, false, 0.1)).toBeCloseTo(0.5 * gain + 0.25, 9);
    h.internals.computeVehicleSteer('c', 0.1, 20, false, 0.1);
    expect(h.internals.computeVehicleSteer('c', 0.4, 20, false, 0.1)).toBeCloseTo(0.4 * gain, 9);
  });

  it('ダンピングの角速度は ±4 rad/s でクランプする', () => {
    const h = harness();
    const gain = 1.45 - 6 * 0.055;
    h.internals.computeVehicleSteer('b', 0.1, 20, false, 0.01);
    expect(h.internals.computeVehicleSteer('b', 0.3, 20, false, 0.01)).toBeCloseTo(0.3 * gain + 0.4, 9);
    h.internals.computeVehicleSteer('c', -0.1, 20, false, 0.01);
    expect(h.internals.computeVehicleSteer('c', -0.3, 20, false, 0.01)).toBeCloseTo(-0.3 * gain - 0.4, 9);
  });

  it('車速 14 ちょうど・後退中・dt が 1e-4 以下ではダンピングしない', () => {
    const h = harness();
    h.internals.computeVehicleSteer('a', 0.1, 14, false, 0.1);
    expect(h.internals.computeVehicleSteer('a', 0.3, 14, false, 0.1)).toBeCloseTo(0.6, 9);
    h.internals.computeVehicleSteer('b', 0.1, 20, true, 0.1);
    expect(h.internals.computeVehicleSteer('b', 0.3, 20, true, 0.1)).toBeCloseTo(0.6, 9);
    const gain = 1.45 - 6 * 0.055;
    h.internals.computeVehicleSteer('c', 0.1, 20, false, 1e-4);
    expect(h.internals.computeVehicleSteer('c', 0.3, 20, false, 1e-4)).toBeCloseTo(0.3 * gain, 9);
  });

  it('出力は -1〜1 にクランプする', () => {
    const h = harness();
    expect(h.internals.computeVehicleSteer('a', 2, 0, false, 0.1)).toBe(1);
    expect(h.internals.computeVehicleSteer('b', -2, 0, false, 0.1)).toBe(-1);
  });
});

describe('BotAiController 車両後退: tickReverseClearReset / updateVehicleReverseState', () => {
  it('前方非遮蔽が累計 1 秒に達したら後退エスカレーションを解除する', () => {
    const h = harness();
    h.internals.botVehicleReverseEscalation.set('b', { streak: 2, clearTimer: 0.5 });
    h.internals.tickReverseClearReset('b', 0.25);
    expect(h.internals.botVehicleReverseEscalation.get('b')).toEqual({ streak: 2, clearTimer: 0.75 });
    h.internals.tickReverseClearReset('b', 0.25);
    expect(h.internals.botVehicleReverseEscalation.has('b')).toBe(false);
  });

  it('降車時は後退状態とエスカレーションを消して null', () => {
    const h = harness();
    const bot = addPlayer(h, 'b', 0, 0);
    const v = addVehicle(h, 'v', 0, 0);
    h.internals.botVehicleReverse.set('b', { timer: 1, steer: 0.5 });
    h.internals.botVehicleReverseEscalation.set('b', { streak: 1, clearTimer: 0 });
    expect(h.internals.updateVehicleReverseState(bot, v, 0.3, true, true, 0.1)).toBeNull();
    expect(h.internals.botVehicleReverse.has('b')).toBe(false);
    expect(h.internals.botVehicleReverseEscalation.has('b')).toBe(false);
  });

  it('前方が塞がれていても車体後方 2.5m が塞がれていれば後退しない', () => {
    const h = harness();
    const bot = addPlayer(h, 'b', 0, 0);
    const v = addVehicle(h, 'v', 5, 7, { angle: 0.7 } as Partial<VehicleActor>);
    h.internals.botVehicleReverse.set('b', { timer: 1, steer: 0.5 });
    h.world.blocked.push({ ...polar(5, 7, 0.7 + Math.PI, 2.5), r: 0.85 });
    expect(h.internals.updateVehicleReverseState(bot, v, 0.3, true, false, 0.1)).toBeNull();
    expect(h.internals.botVehicleReverse.has('b')).toBe(false);
  });

  it('前方遮蔽の初回は角度差の逆向きに 0.45 秒後退し、角度差 0.15 未満なら 0.8 で切り返す', () => {
    const h = harness();
    const bot = addPlayer(h, 'b', 0, 0);
    const v = addVehicle(h, 'v', 5, 7);
    expect(h.internals.updateVehicleReverseState(bot, v, 0.15, true, false, 0.1)).toEqual({ steer: -0.15 });
    expect(h.internals.botVehicleReverse.get('b')).toEqual({ timer: 0.45, steer: -0.15 });
    h.internals.botVehicleReverse.delete('b');
    h.internals.botVehicleReverseEscalation.delete('b');
    expect(h.internals.updateVehicleReverseState(bot, v, 0.1, true, false, 0.1)).toEqual({ steer: 0.8 });
  });

  it('後退保持時間を使い切ったら同じ操舵で保持時間を張り直す', () => {
    const h = harness();
    const bot = addPlayer(h, 'b', 0, 0);
    const v = addVehicle(h, 'v', 5, 7);
    h.internals.botVehicleReverse.set('b', { timer: 0.1, steer: 0.3 });
    h.internals.botVehicleReverseEscalation.set('b', { streak: 1, clearTimer: 0 });
    expect(h.internals.updateVehicleReverseState(bot, v, 1, true, false, 0.1)).toEqual({ steer: 0.3 });
    expect(h.internals.botVehicleReverse.get('b')).toEqual({ timer: 0.45, steer: 0.3 });
  });

  it('切り返し可能なら角度差の逆向きに 0.8 秒後退し、2.3 秒のクールダウンを設定する', () => {
    const h = harness();
    const bot = addPlayer(h, 'b', 0, 0);
    const v = addVehicle(h, 'v', 5, 7);
    expect(h.internals.updateVehicleReverseState(bot, v, 2.5, false, false, 0.1, true)).toEqual({ steer: -2.5 });
    expect(h.internals.botVehicleReverse.get('b')).toEqual({ timer: 0.8, steer: -2.5 });
    expect(h.internals.botTurnaroundCooldown.get('b')).toBe(2.3);
  });

  it('前方が空いて後退保持時間が尽きたら後退をやめる', () => {
    const h = harness();
    const bot = addPlayer(h, 'b', 0, 0);
    const v = addVehicle(h, 'v', 5, 7);
    h.internals.botVehicleReverse.set('b', { timer: 0.1, steer: 0.3 });
    expect(h.internals.updateVehicleReverseState(bot, v, 1, false, false, 0.1)).toBeNull();
    expect(h.internals.botVehicleReverse.has('b')).toBe(false);
    h.internals.botVehicleReverse.set('b', { timer: 0.3, steer: 0.3 });
    expect(h.internals.updateVehicleReverseState(bot, v, 1, false, false, 0.1)).toEqual({ steer: 0.3 });
  });
});

describe('BotAiController 切り返し・旋回円ブレーキ', () => {
  it('角度差 0.6π 超・車速 6m/s 未満・車体後方が空いているときだけ切り返す', () => {
    const h = harness();
    const v = addVehicle(h, 'v', 5, 7, { angle: 0.7 } as Partial<VehicleActor>);
    expect(h.internals.canTurnAround(v, Math.PI * 0.6, 0)).toBe(false);
    expect(h.internals.canTurnAround(v, Math.PI * 0.61, 0)).toBe(true);
    expect(h.internals.canTurnAround(v, -Math.PI * 0.61, 5.9)).toBe(true);
    expect(h.internals.canTurnAround(v, Math.PI * 0.61, 6)).toBe(false);
    h.world.blocked.push({ ...polar(5, 7, 0.7 + Math.PI, 2.5), r: 0.85 });
    expect(h.internals.canTurnAround(v, Math.PI * 0.61, 0)).toBe(false);
  });

  it('車速 5m/s 超〜14m/s 以下で目標が旋回円の内側のときだけブレーキする', () => {
    const h = harness();
    const v = { x: 0, y: 0, angle: 0 } as VehicleActor;
    expect(h.internals.shouldBrakeForTurningCircle(v, 5, 0, 3.4)).toBe(false);
    expect(h.internals.shouldBrakeForTurningCircle(v, 5.5, 0, 3.4)).toBe(true);
    expect(h.internals.shouldBrakeForTurningCircle(v, 14, 0, 7)).toBe(true);
    expect(h.internals.shouldBrakeForTurningCircle(v, 14.5, 0, 7)).toBe(false);
    expect(h.internals.shouldBrakeForTurningCircle(v, 10, 30, 0)).toBe(false);
  });
});

describe('BotAiController 徒歩回避: buildAvoidOffsets', () => {
  const q = Math.PI;
  it('ロック中は優先側を先に、非ロック時は左右交互に候補角を並べる', () => {
    const h = harness();
    /**
     * 角度列が期待値と一致することを検証する。
     * @param actual 実際の角度列
     * @param expected 期待する角度列
     */
    const expectAngles = (actual: number[], expected: number[]): void => {
      expect(actual).toHaveLength(expected.length);
      expected.forEach((e, i) => expect(actual[i]).toBeCloseTo(e, 12));
    };
    expectAngles(h.internals.buildAvoidOffsets(1, true), [
      0.42 * q,
      0.65 * q,
      0.85 * q,
      -0.42 * q,
      -0.65 * q,
      -0.85 * q,
    ]);
    expectAngles(h.internals.buildAvoidOffsets(-1, true), [
      -0.42 * q,
      -0.65 * q,
      -0.85 * q,
      0.42 * q,
      0.65 * q,
      0.85 * q,
    ]);
    expectAngles(h.internals.buildAvoidOffsets(1, false), [
      0.42 * q,
      -0.42 * q,
      0.65 * q,
      -0.65 * q,
      0.85 * q,
      -0.85 * q,
    ]);
    expectAngles(h.internals.buildAvoidOffsets(-1, false), [
      -0.42 * q,
      0.42 * q,
      -0.65 * q,
      0.65 * q,
      -0.85 * q,
      0.85 * q,
    ]);
  });
});

describe('BotAiController 徒歩 type1: computeType1MoveX / computeType1MoveY', () => {
  it('角度差 0.06rad 未満は旋回しない', () => {
    const h = harness();
    expect(h.internals.computeType1MoveX(0.05, 0.1)).toBe(0);
    expect(h.internals.computeType1MoveX(0.06, 0)).toBeCloseTo(0.06 * 1.8, 9);
  });

  it('旋回量は 1・オーバーシュート防止量・角度差 × 1.8 の最小で、符号は角度差に従う', () => {
    const h = harness();
    expect(h.internals.computeType1MoveX(0.5, 0.01)).toBeCloseTo(0.9, 9);
    expect(h.internals.computeType1MoveX(-0.5, 0.5)).toBeCloseTo(-0.5 / (4.2 * 0.5), 9);
    expect(h.internals.computeType1MoveX(1, 0.01)).toBe(1);
  });

  it('dt が 0 以下ならオーバーシュート防止をかけない', () => {
    const h = harness();
    expect(h.internals.computeType1MoveX(0.5, 0)).toBeCloseTo(0.9, 9);
    expect(h.internals.computeType1MoveX(0.5, -0.1)).toBeCloseTo(0.9, 9);
  });

  it('停止中は 0.48π 以内で歩き出し、0.42π を超える角度差では減速する', () => {
    const h = harness();
    expect(h.internals.computeType1MoveY('a', Math.PI * 0.49, true)).toBe(0);
    expect(h.internals.computeType1MoveY('b', Math.PI * 0.48, true)).toBe(-0.45);
    expect(h.internals.computeType1MoveY('c', Math.PI * 0.42, true)).toBe(-1);
    expect(h.internals.computeType1MoveY('d', 0.1, false)).toBe(0);
  });

  it('歩行中は 0.68π まで歩き続け、それを超えると止まる', () => {
    const h = harness();
    expect(h.internals.computeType1MoveY('a', 0.3, true)).toBe(-1);
    expect(h.internals.computeType1MoveY('a', Math.PI * 0.6, true)).toBe(-0.45);
    expect(h.internals.computeType1MoveY('a', Math.PI * 0.69, true)).toBe(0);
    expect(h.internals.botFootMoving.get('a')).toBe(false);
    expect(h.internals.computeType1MoveY('a', Math.PI * 0.6, true)).toBe(0);
  });
});

describe('BotAiController 徒歩入力: 回避保持・車両ジャンプ', () => {
  it('回避保持中は保持角へ進み、skipSteer では保持を消す', () => {
    const h = harness();
    const bot = addPlayer(h, 'b', 3, 4);
    h.internals.botAvoidHold.set('b', { timer: 1, angle: 1.2 });
    const input = h.internals.buildFootMoveInput(bot, 0, 0, 0);
    expect(input.moveX).toBeCloseTo(Math.cos(1.2), 9);
    expect(input.moveY).toBeCloseTo(Math.sin(1.2), 9);
    h.internals.buildFootMoveInput(bot, 0, 0, 0, true, true);
    expect(h.internals.botAvoidHold.has('b')).toBe(false);
  });

  /**
   * 指定距離の前方判定点にだけ車両上面を返すワールドを設定する。
   * @param h ハーネス
   * @param bot BOT
   * @param angle 進む向き
   * @param tops 判定距離ごとの上面高さ
   */
  function vehicleTops(h: H, bot: PlayerEntity, angle: number, tops: Record<number, number>): void {
    /**
     * 指定距離の前方判定点にだけ車両上面の高さを返す。
     * @param x 判定X座標
     * @param y 判定Y座標
     * @param r 判定半径
     * @returns 上面高さ（車両なしは null）
     */
    h.world.getVehicleTopAtPoint = (x: number, y: number, r: number) => {
      if (r !== 0.3) return null;
      for (const [d, top] of Object.entries(tops)) {
        const p = polar(bot.x, bot.y, angle, Number(d));
        if (near(p.x, x) && near(p.y, y)) return top;
      }
      return null;
    };
  }

  it.each([[0.9], [1.8]])('前方 %f m の判定点が車両上面より低ければジャンプする', (d) => {
    const h = harness();
    const bot = addPlayer(h, 'b', 3, 4, { z: 1 } as Partial<PlayerEntity>);
    vehicleTops(h, bot, 0.6, { [d]: 1.3 });
    expect(h.internals.buildFootMoveInput(bot, 0.6, 0.6, 0).actions & InputAction.JUMP_HANDBRAKE).toBeTruthy();
  });

  it('上面が足元 +0.25m 以下、跳躍禁止・移動しない・前回押下中ならジャンプしない', () => {
    const h = harness();
    const bot = addPlayer(h, 'b', 3, 4, { z: 1 } as Partial<PlayerEntity>);
    vehicleTops(h, bot, 0.6, { 0.9: 1.25 });
    expect(h.internals.buildFootMoveInput(bot, 0.6, 0.6, 0).actions).toBe(0);
    vehicleTops(h, bot, 0.6, { 0.9: 1.3 });
    expect(h.internals.buildFootMoveInput(bot, 0.6, 0.6, 0, true, false, 1 / 60, false).actions).toBe(0);
    expect(h.internals.buildFootMoveInput(bot, 0.6, 0.6, 0, false).actions).toBe(0);
    bot.lastJumpPressed = true;
    expect(h.internals.buildFootMoveInput(bot, 0.6, 0.6, 0).actions).toBe(0);
  });

  it('乗り込む車両まで 8m 以内では跳び越えない', () => {
    const h = harness();
    const bot = addPlayer(h, 'b', 0, 0, { z: 0 } as Partial<PlayerEntity>);
    vehicleTops(h, bot, 0, { 0.9: 1.5 });
    h.internals.resolvePathWaypoint = vi.fn(() => ({ x: 10, y: 0 }));
    const close = addVehicle(h, 'v1', 8, 0);
    expect(h.internals.buildEnterVehicleInput(bot, close, 0).actions & InputAction.JUMP_HANDBRAKE).toBe(0);
    const far = addVehicle(h, 'v2', 8.5, 0);
    expect(h.internals.buildEnterVehicleInput(bot, far, 0).actions & InputAction.JUMP_HANDBRAKE).toBeTruthy();
  });
});

describe('BotAiController 交戦: maybeEvasionJumpAction', () => {
  it('射撃中かつ 18m 以内なら 1.6 秒のクールダウンを置いて 3 割未満の乱数でジャンプする', () => {
    const h = harness('casual', 0.29);
    const bot = addPlayer(h, 'b', 0, 0);
    expect(h.internals.maybeEvasionJumpAction(bot, 18, true)).toBe(InputAction.JUMP_HANDBRAKE);
    expect(h.internals.botEvasionJumpCooldown.get('b')).toBe(1.6);
    expect(h.internals.maybeEvasionJumpAction(bot, 18, true)).toBe(0);
  });

  it('乱数 0.3 ちょうどではジャンプしない', () => {
    const h = harness('casual', 0.3);
    const bot = addPlayer(h, 'b', 0, 0);
    expect(h.internals.maybeEvasionJumpAction(bot, 5, true)).toBe(0);
    expect(h.internals.botEvasionJumpCooldown.get('b')).toBe(1.6);
  });

  it('射撃していない・18m 超・前回押下中はクールダウンも設定しない', () => {
    const h = harness('casual', 0);
    const bot = addPlayer(h, 'b', 0, 0);
    expect(h.internals.maybeEvasionJumpAction(bot, 5, false)).toBe(0);
    expect(h.internals.maybeEvasionJumpAction(bot, 18.5, true)).toBe(0);
    bot.lastJumpPressed = true;
    expect(h.internals.maybeEvasionJumpAction(bot, 5, true)).toBe(0);
    expect(h.internals.botEvasionJumpCooldown.has('b')).toBe(false);
  });
});

describe('BotAiController 交戦: buildAimMoveInput', () => {
  it('casual では 11m 以内で背後 1.8m が空いていれば後退しながら狙う', () => {
    const h = harness('casual');
    const bot = addPlayer(h, 'b', 3, 4);
    const input = h.internals.buildAimMoveInput(bot, 11, 0.5, InputAction.FIRE);
    expect(input.moveX).toBeCloseTo(Math.cos(0.5 + Math.PI), 9);
    expect(input.moveY).toBeCloseTo(Math.sin(0.5 + Math.PI), 9);
    expect(input.aimAngle).toBe(0.5);
    expect(input.actions).toBe(InputAction.FIRE);
    const far = h.internals.buildAimMoveInput(bot, 11.5, 0.5, 0);
    expect([far.moveX, far.moveY]).toEqual([0, 0]);
  });

  it('背後が塞がれていれば止まって狙う', () => {
    const h = harness('casual');
    const bot = addPlayer(h, 'b', 3, 4);
    h.world.blocked.push({ ...polar(3, 4, 0.5 + Math.PI, 1.8), r: 0.5 });
    const input = h.internals.buildAimMoveInput(bot, 5, 0.5, 0);
    expect([input.moveX, input.moveY]).toEqual([0, 0]);
  });

  it.each([['type1'], [undefined]])(
    'type1（既定）では照準方向へ旋回し、向きが 0.58π 以内なら後退する: %s',
    (preset) => {
      const h = harness('casual');
      h.world.controlPreset = preset as 'type1' | undefined;
      const bot = addPlayer(h, 'b', 3, 4, { angle: 0.4 } as Partial<PlayerEntity>);
      const input = h.internals.buildAimMoveInput(bot, 5, 0.5, InputAction.FIRE, 0.01);
      expect(input.moveX).toBeCloseTo(0.1 * 1.8, 9);
      expect(input.moveY).toBe(1);
      expect(input.actions).toBe(InputAction.FIRE | InputAction.TANK_MODE);
      bot.angle = 0.5 + Math.PI * 0.7;
      expect(h.internals.buildAimMoveInput(bot, 5, 0.5, 0, 0.01).moveY).toBe(0);
    },
  );
});

describe('BotAiController 交戦: buildArmedMoveInput', () => {
  it('移動先まで 0.1m ちょうど以内なら照準方向を基準に停滞判定する', () => {
    const h = harness('casual');
    const bot = addPlayer(h, 'b', 3, 4);
    const recovery = vi.fn(() => null);
    h.internals.updateStuckRecovery = recovery;
    const input = h.internals.buildArmedMoveInput(bot, 10, 0, 0.1, 0.1, 0.7, false, 0.1);
    expect(recovery).toHaveBeenCalledWith(bot, 0.1, false, 0.7);
    expect(input.aimAngle).toBe(0.7);
    h.internals.buildArmedMoveInput(bot, 10, 0, 0.2, 0.2, 0.7, false, 0.1);
    expect(recovery).toHaveBeenLastCalledWith(bot, 0.1, true, Math.PI / 2);
  });
});

describe('BotAiController 車速の上限に合わせたアクセル操作（§18-1）', () => {
  it('上限以下なら加速し、上限を超えたらアクセルを離し、1.5m/s を超えて上回ったらブレーキをかける', () => {
    const h = harness();
    const throttles = [19.9, 20, 20.1, 21.4, 21.6].map((speed) => h.internals.computeForwardThrottle(speed, 20));
    expect(throttles).toEqual([-1, -1, 0, 0, 1]);
    expect(h.internals.computeForwardThrottle(60, Infinity)).toBe(-1);
  });
});

describe('BotAiController 跳び越えられる段差の判定', () => {
  /**
   * 進む向きの 1 地点にだけ、足元から指定の高さまでの障害物を置いて判定する
   * @param along 障害物までの距離 [m]
   * @param height 障害物の高さ [m]
   * @returns 跳び越えられると判定したら true
   */
  function jumpable(along: number, height: number): boolean {
    const h = harness();
    const bot = addPlayer(h, 'bot', 40, 60, { z: 5 } as Partial<PlayerEntity>);
    const angle = 0.6;
    const spot = polar(40, 60, angle, along);
    vi.spyOn(h.world, 'isPointBlocked').mockImplementation(
      (x, y, _r, z = 0) => near(x, spot.x) && near(y, spot.y) && z >= 5 && z < 5 + height,
    );
    return h.internals.hasJumpableObstacleAhead(bot, angle);
  }

  it('進む向きの 0.85m 先か 1.5m 先のどちらかに低い障害物があれば跳ぶ', () => {
    expect(jumpable(0.85, 1)).toBe(true);
    expect(jumpable(1.5, 1)).toBe(true);
    expect(jumpable(3, 1)).toBe(false);
  });

  it('跳んでも届かない高さの障害物には跳ばない', () => {
    expect(jumpable(0.85, 4)).toBe(false);
  });
});
