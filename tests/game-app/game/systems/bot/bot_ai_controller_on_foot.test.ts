import { describe, expect, it } from 'vitest';
import type { PlayerEntity } from '../../../../../src/game-app/game/WorldTypes';
import { InputAction } from '../../../../../src/game-app/input/InputManager';
import { createHarness, type Harness } from '../../../../helpers/game/botAiControllerFixture';
import { addPlayer, addVehicle, polar } from '../../../../helpers/game/botAiHarness';

describe('BotAiController 単体仕様: 徒歩スタック脱出', () => {
  const desired = 0.3;

  /**
   * 停止状態で 0.45 秒経過させてスタック脱出を発動させる。
   * @param h ハーネス
   * @param bot BOT
   * @returns 脱出角
   */
  function triggerStuck(h: Harness, bot: PlayerEntity): number | null {
    expect(h.internals.updateStuckRecovery(bot, 0.225, true, desired)).toBeNull();
    return h.internals.updateStuckRecovery(bot, 0.225, true, desired);
  }

  /**
   * 脱出候補角の 1.4m 先を塞ぐ。
   * @param h ハーネス
   * @param bot BOT
   * @param angles 塞ぐ角度
   */
  function blockEscape(h: Harness, bot: PlayerEntity, angles: number[]): void {
    for (const a of angles) h.world.blocked.push({ ...polar(bot.x, bot.y, a, 1.4), r: 0.5 });
  }

  const candidates = [desired + Math.PI * 0.5, desired - Math.PI * 0.5, desired + Math.PI * 0.8, desired + Math.PI];

  it.each([0, 1, 2, 3])('先頭 %i 個の候補が塞がれていれば次の候補角へ脱出する', (blockedCount) => {
    const h = createHarness();
    const bot = addPlayer(h, 'bot', 5, 7);
    blockEscape(h, bot, candidates.slice(0, blockedCount));
    expect(triggerStuck(h, bot)).toBeCloseTo(candidates[blockedCount], 9);
  });

  it('全候補が塞がれていれば真後ろへ脱出する', () => {
    const h = createHarness();
    const bot = addPlayer(h, 'bot', 5, 7);
    blockEscape(h, bot, candidates);
    expect(triggerStuck(h, bot)).toBeCloseTo(desired + Math.PI, 9);
  });

  it('スタック時は経路キャッシュを破棄し回避側を交互に切り替える', () => {
    const h = createHarness();
    const bot = addPlayer(h, 'bot', 5, 7);
    h.internals.pathCache.set(bot.id, { targetId: 'x' });
    triggerStuck(h, bot);
    expect(h.internals.pathCache.has(bot.id)).toBe(false);
    expect(h.internals.botAvoidSide.get(bot.id)).toBe(-1);
    h.internals.botStuckState.delete(bot.id);
    triggerStuck(h, bot);
    expect(h.internals.botAvoidSide.get(bot.id)).toBe(1);
  });

  it('脱出中は 1.4 秒間脱出角を返し続け、その後は通常判定に戻る', () => {
    const h = createHarness();
    const bot = addPlayer(h, 'bot', 5, 7);
    const escapeAngle = triggerStuck(h, bot);
    expect(h.internals.updateStuckRecovery(bot, 0.5, false, desired)).toBe(escapeAngle);
    expect(h.internals.updateStuckRecovery(bot, 0.9, false, desired)).toBe(escapeAngle);
    expect(h.internals.updateStuckRecovery(bot, 0.1, false, desired)).toBeNull();
  });

  it('移動を望まない間は停滞として数えない', () => {
    const h = createHarness();
    const bot = addPlayer(h, 'bot', 5, 7);
    for (let i = 0; i < 4; i++) {
      expect(h.internals.updateStuckRecovery(bot, 0.3, false, desired)).toBeNull();
    }
  });

  it('0.8m 以上動いていれば停滞タイマーをリセットする', () => {
    const h = createHarness();
    const bot = addPlayer(h, 'bot', 0, 0);
    expect(h.internals.updateStuckRecovery(bot, 0.3, true, desired)).toBeNull();
    bot.x = 0.8;
    expect(h.internals.updateStuckRecovery(bot, 0.3, true, desired)).toBeNull();
    expect(h.internals.updateStuckRecovery(bot, 0.1, true, desired)).toBeNull();
  });
});

describe('BotAiController 単体仕様: 建物回避ステアリング', () => {
  const raw = 0.3;

  /**
   * 回避候補角を指定数だけ塞ぎ、前方近傍または遠方を塞いで回避角を求める。
   * @param blockedCount 塞ぐ候補数
   * @param pref 回避優先側
   * @param front 前方のどちらを塞ぐか
   * @returns ハーネス・BOT・回避後角度
   */
  function steer(
    blockedCount: number,
    pref: 1 | -1 = 1,
    front: 'near' | 'far' = 'near',
  ): { h: Harness; bot: PlayerEntity; angle: number } {
    const h = createHarness();
    const bot = addPlayer(h, 'bot', 5, 7);
    h.internals.botAvoidSide.set(bot.id, pref);
    const frontPoint = front === 'near' ? { ...polar(5, 7, raw, 0.85), r: 0.5 } : { ...polar(5, 7, raw, 1.4), r: 0.55 };
    h.world.blocked.push(frontPoint);
    for (const off of offsets(pref).slice(0, blockedCount)) {
      h.world.blocked.push({ ...polar(5, 7, raw + off, 1.3), r: 0.45 });
    }
    return { h, bot, angle: h.internals.steerAroundBuilding(bot, raw) };
  }

  /**
   * 回避候補オフセットの期待値一覧。
   * @param pref 回避優先側
   * @returns オフセット配列
   */
  function offsets(pref: number): number[] {
    return [0.42, -0.42, 0.65, -0.65, 0.85, -0.85].map((k) => pref * k * Math.PI);
  }

  it('前方が空いていれば進行角をそのまま返す', () => {
    const h = createHarness();
    const bot = addPlayer(h, 'bot', 5, 7);
    expect(h.internals.steerAroundBuilding(bot, raw)).toBeCloseTo(raw, 12);
  });

  it.each([0, 1, 2, 3, 4, 5])('前方近傍が塞がれ先頭 %i 個の候補も塞がれていれば次の候補へ回避する', (count) => {
    const { h, bot, angle } = steer(count);
    expect(angle).toBeCloseTo(raw + offsets(1)[count], 9);
    expect(h.internals.botAvoidSide.get(bot.id)).toBe(offsets(1)[count] >= 0 ? 1 : -1);
  });

  it('前方遠方だけが塞がれている場合も回避する', () => {
    expect(steer(0, 1, 'far').angle).toBeCloseTo(raw + 0.42 * Math.PI, 9);
  });

  it('回避優先側が負なら逆側から試す', () => {
    const { h, bot, angle } = steer(0, -1);
    expect(angle).toBeCloseTo(raw - 0.42 * Math.PI, 9);
    expect(h.internals.botAvoidSide.get(bot.id)).toBe(-1);
    expect(steer(1, -1).angle).toBeCloseTo(raw + 0.42 * Math.PI, 9);
  });

  it('全候補が塞がれていれば元の角度を返す', () => {
    expect(steer(6).angle).toBeCloseTo(raw, 12);
  });
});

describe('BotAiController 単体仕様: 徒歩移動入力', () => {
  it('type1（既定）では旋回入力と前進可否を角度差から決める', () => {
    const h = createHarness();
    h.world.controlPreset = undefined;
    const bot = addPlayer(h, 'bot', 0, 0);
    const ahead = h.internals.buildFootMoveInput(bot, 0.2, 1.0, InputAction.FIRE);
    expect(ahead.moveX).toBeCloseTo(0.36, 9);
    expect(ahead.moveY).toBe(-1);
    expect(ahead.actions).toBe(InputAction.FIRE | InputAction.TANK_MODE);
    expect(ahead.aimAngle).toBe(1.0);
    const turning = h.internals.buildFootMoveInput(bot, 2.4, 2.4, 0);
    expect(turning.moveY).toBe(0);
    expect(turning.moveX).toBe(1);
  });

  it('type1 で移動しない場合は照準方向へ旋回し前進しない', () => {
    const h = createHarness({ preset: 'type1' });
    const bot = addPlayer(h, 'bot', 0, 0);
    const input = h.internals.buildFootMoveInput(bot, 1.0, 0.2, 0, false);
    expect(input.moveX).toBeCloseTo(0.36, 9);
    expect(input.moveY).toBe(0);
  });

  it('casual では進行方向ベクトルを直接入力し、移動しない場合はゼロにする', () => {
    const h = createHarness({ preset: 'casual' });
    const bot = addPlayer(h, 'bot', 0, 0);
    const moving = h.internals.buildFootMoveInput(bot, 0.7, 0.1, InputAction.SPRINT);
    expect(moving.moveX).toBeCloseTo(Math.cos(0.7), 9);
    expect(moving.moveY).toBeCloseTo(Math.sin(0.7), 9);
    expect(moving.actions).toBe(InputAction.SPRINT);
    const still = h.internals.buildFootMoveInput(bot, 0.7, 0.1, 0, false);
    expect(still.moveX).toBe(0);
    expect(still.moveY).toBe(0);
  });

  it('移動しない場合や脱出中は建物回避を行わない', () => {
    const h = createHarness({ preset: 'casual' });
    const bot = addPlayer(h, 'bot', 5, 7);
    h.world.blocked.push({ ...polar(5, 7, 0.3, 0.85), r: 0.5 });
    expect(h.internals.buildFootMoveInput(bot, 0.3, 0.3, 0, true, true).moveX).toBeCloseTo(Math.cos(0.3), 9);
    h.internals.buildFootMoveInput(bot, 0.3, 0.3, 0, false, false);
    expect(h.internals.botAvoidSide.has(bot.id)).toBe(false);
    const steered = h.internals.buildFootMoveInput(bot, 0.3, 0.3, 0, true, false);
    expect(steered.moveX).toBeCloseTo(Math.cos(0.3 + 0.42 * Math.PI), 9);
  });
});

describe('BotAiController 単体仕様: ターゲット選択', () => {
  /**
   * 3 人の候補を距離順に用意する。
   * @param random 乱数値
   * @returns ハーネス・BOT・候補
   */
  function setup(random: number) {
    const h = createHarness({ random });
    const bot = addPlayer(h, 'bot', 0, 0);
    const a = addPlayer(h, 'a', 3, 0);
    const b = addPlayer(h, 'b', 5, 0);
    const c = addPlayer(h, 'c', 9, 0);
    const others = [a, b, c].map((p) => ({ player: p, dist: p.x }));
    return { h, bot, others };
  }

  it('切替タイマーが残っていれば現ターゲットを維持し、切れたら再抽選する', () => {
    const { h, bot, others } = setup(0);
    bot.botTargetId = 'c';
    bot.botTargetTimer = 1.0;
    expect(h.internals.selectBotTarget(bot, others, 0.5).id).toBe('c');
    expect(h.internals.selectBotTarget(bot, others, 0.5).id).toBe('a');
    expect(bot.botTargetTimer).toBe(4.0);
  });

  it('乱数で近い 2 名のどちらかを選ぶ', () => {
    const { h, bot, others } = setup(0.6);
    expect(h.internals.selectBotTarget(bot, others, 0.1).id).toBe('b');
  });
});

describe('BotAiController 単体仕様: 経路キャッシュ', () => {
  const base = {
    targetId: 'g',
    goalX: 0,
    goalY: 0,
    waypoints: [],
    waypointIndex: 0,
    repathTimer: 1,
    minCooldown: 0,
    inVehicle: false,
  };

  it('キャッシュ有効性は目標・乗車状態・タイマー・目標移動量で判定する', () => {
    const { internals } = createHarness();
    /**
     * 基準キャッシュを部分変更して有効性を判定する。
     * @param patch キャッシュの差分
     * @param gx 現在の目標X座標
     * @param dist 目標までの距離
     * @param goalId 目標ID
     * @returns キャッシュが有効なら true
     */
    const valid = (patch: Record<string, unknown>, gx: number, dist: number, goalId = 'g') =>
      internals.isPathCacheValid({ ...base, ...patch }, goalId, gx, 0, dist, false);
    expect(valid({}, 0, 10, 'other')).toBe(false);
    expect(valid({ repathTimer: 0 }, 0, 10)).toBe(false);
    expect(valid({ minCooldown: 0.1 }, 50, 10)).toBe(true);
    expect(valid({}, 4, 40)).toBe(true);
    expect(valid({}, 2.5, 10)).toBe(false);
    expect(valid({}, 2.4, 10)).toBe(true);
  });

  it('経路再計算は乗車中なら車幅(1.6m)、徒歩なら人幅(0.5m)のクリアランスで探索する', () => {
    const h = createHarness();
    const walker = addPlayer(h, 'w', 0, 0);
    h.internals.resolvePathWaypoint(walker, 'g', 10, 0, 10, 0);
    expect(h.findPath.mock.calls[0][4].clearanceRadius).toBe(0.5);
    h.ctrl.beginTick();
    addVehicle(h, 'car', 0, 0);
    const driver = addPlayer(h, 'd', 0, 0, { vehicleId: 'car' } as Partial<PlayerEntity>);
    h.internals.resolvePathWaypoint(driver, 'g', 10, 0, 10, 0, 'car');
    expect(h.findPath.mock.calls[1][4]).toMatchObject({ clearanceRadius: 1.6, excludeVehicleId: 'car' });
  });

  it('再探索間隔は経路なしで 0.55+r*0.25 秒、経路ありで 0.35+r*0.15 秒', () => {
    const h = createHarness({ random: 0.4 });
    const bot = addPlayer(h, 'bot', 0, 0);
    h.internals.resolvePathWaypoint(bot, 'g', 10, 0, 10, 0);
    expect(h.internals.pathCache.get(bot.id)?.repathTimer).toBeCloseTo(0.65, 9);
    const h2 = createHarness({ random: 0.4, path: [{ x: 5, y: 0 }] });
    const bot2 = addPlayer(h2, 'bot', 0, 0);
    h2.internals.resolvePathWaypoint(bot2, 'g', 10, 0, 10, 0);
    expect(h2.internals.pathCache.get(bot2.id)?.repathTimer).toBeCloseTo(0.41, 9);
  });

  it('60m を超える目標は 58m 手前の中間目標点を使って A* を呼び出す', () => {
    const h = createHarness();
    const bot = addPlayer(h, 'bot', 0, 0);
    h.internals.pathCache.set(bot.id, { ...base });
    expect(h.internals.resolvePathWaypoint(bot, 'g', 61, 0, 61, 0)).toEqual({ x: 58, y: 0 });
    expect(h.findPath).toHaveBeenCalledTimes(1);
    expect(h.findPath.mock.calls[0][2]).toBeCloseTo(58, 9);
    h.ctrl.beginTick();
    h.internals.resolvePathWaypoint(bot, 'g', 60, 0, 60, 0);
    expect(h.findPath).toHaveBeenCalledTimes(1);
  });

  it('再探索タイマーは dt だけ減り、切れたら再探索する', () => {
    const h = createHarness();
    const bot = addPlayer(h, 'bot', 0, 0);
    h.internals.pathCache.set(bot.id, { ...base, goalX: 10, repathTimer: 0.1, waypoints: [] });
    h.internals.resolvePathWaypoint(bot, 'g', 10, 0, 10, 0.2);
    expect(h.findPath).toHaveBeenCalledTimes(1);
  });

  it('最小クールダウン中は目標が動いても再探索しない', () => {
    const h = createHarness();
    const bot = addPlayer(h, 'bot', 0, 0);
    h.internals.pathCache.set(bot.id, { ...base, minCooldown: 0.5, waypoints: [] });
    h.internals.resolvePathWaypoint(bot, 'g', 20, 0, 20, 0.1);
    expect(h.findPath).not.toHaveBeenCalled();
  });

  it('1 ティックの再探索は 1 回までで、予算切れなら古い経路か目標座標を使う', () => {
    const h = createHarness({ path: [{ x: 5, y: 5 }] });
    const a = addPlayer(h, 'a', 0, 0);
    const b = addPlayer(h, 'b', 0, 0);
    const c = addPlayer(h, 'c', 0, 0);
    h.ctrl.beginTick();
    expect(h.internals.resolvePathWaypoint(a, 'g', 10, 0, 10, 0)).toEqual({ x: 5, y: 5 });
    expect(h.internals.resolvePathWaypoint(b, 'g', 10, 0, 10, 0)).toEqual({ x: 10, y: 0 });
    h.internals.pathCache.set(c.id, { ...base, targetId: 'old', waypoints: [{ x: 3, y: 3 }] });
    expect(h.internals.resolvePathWaypoint(c, 'g', 10, 0, 10, 0)).toEqual({ x: 3, y: 3 });
    expect(h.findPath).toHaveBeenCalledTimes(1);
  });

  it('到達判定距離は徒歩 1.2m（ちょうどは到達）、乗車中 2.6m', () => {
    const h = createHarness({
      path: [
        { x: 1.2, y: 0 },
        { x: 2, y: 0 },
        { x: 8, y: 0 },
      ],
    });
    const walker = addPlayer(h, 'w', 0, 0);
    expect(h.internals.resolvePathWaypoint(walker, 'g', 10, 0, 10, 0)).toEqual({ x: 2, y: 0 });
    h.ctrl.beginTick();
    addVehicle(h, 'car', 0, 0);
    const driver = addPlayer(h, 'd', 0, 0, { vehicleId: 'car' } as Partial<PlayerEntity>);
    expect(h.internals.resolvePathWaypoint(driver, 'g', 10, 0, 10, 0)).toEqual({ x: 8, y: 0 });
  });
});
