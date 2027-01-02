import { afterEach, describe, expect, it, vi } from 'vitest';
import type { GameMode } from '../../../../../src/game-app/game/rules/GameRules';
import { RUN_OVER_RULES } from '../../../../../src/game-app/game/systems/bot/BotGoalStack';
import { BotScoreStrategist } from '../../../../../src/game-app/game/systems/bot/BotScoreStrategist';
import { STANDARD_BOT_PERSONALITY } from '../../../../../src/game-app/game/systems/bot/BotScoreStrategy';
import type { PlayerEntity } from '../../../../../src/game-app/game/WorldTypes';
import { TileType } from '../../../../../src/map/MapData';
import { CROSS_CENTER as C, crossRoads, makeRoadGraphWorld } from '../../../../helpers/world/roadGraphWorld';

/** 1 フレームの経過時間 */
const DT = 1 / 60;
/** 狙われているとみなされない遠さ（Bot からの差）[m] */
const FAR = 120;

/**
 * スコア戦のワールドと、交差点の中央に立つ Bot を用意する（標準の性格・イレギュラーなし）
 * @param mode 試合モード
 * @returns 操作一式
 */
function setup(mode: GameMode = 'points') {
  const { world } = makeRoadGraphWorld(crossRoads(false));
  (world.rules.config as { mode: GameMode }).mode = mode;
  const blocked = vi.spyOn(world, 'isPointBlocked').mockReturnValue(false);
  vi.spyOn(BotScoreStrategist.prototype, 'personalityOf').mockReturnValue({
    ...STANDARD_BOT_PERSONALITY,
    irregularChance: 0,
  });
  const strategist = new BotScoreStrategist(world);
  const bot = place('bot', 0, 0);

  /**
   * Bot の位置からの差でプレイヤーを置く
   * @param id ID
   * @param dx X 差
   * @param dy Y 差
   * @param score 所持ポイント
   * @returns プレイヤー
   */
  function place(id: string, dx: number, dy: number, score = 0): PlayerEntity {
    const p = world.addPlayer(id, id, id === 'bot');
    Object.assign(p, { x: C + dx, y: C + dy, z: 0, score });
    return p;
  }

  /**
   * Bot を車に乗せる
   * @param angle 車の向き [rad]
   */
  function drive(angle: number): void {
    const car = world.spawnVehicle('taxi' as never, bot.x, bot.y, angle);
    car.driverId = bot.id;
    bot.vehicleId = car.id;
  }

  /**
   * 生存中の相手（距離付き）を渡して行動を決める
   * @param hasWeapon 武器を持っているか
   * @param dt 経過時間 [秒]
   * @returns 行動
   */
  function resolve(hasWeapon = true, dt = DT) {
    const others = [...world.players.values()]
      .filter((p) => p.id !== bot.id && p.alive)
      .map((player) => ({ player, dist: Math.hypot(player.x - bot.x, player.y - bot.y) }));
    return strategist.resolve(bot, others, hasWeapon, dt);
  }

  /**
   * Bot が攻撃されたことにする
   * @param attackerId 攻撃者の ID
   */
  function attackedBy(attackerId: string): void {
    bot.attackedSeq = (bot.attackedSeq ?? 0) + 1;
    bot.lastAttackedBy = attackerId;
  }

  /**
   * 積まれている目的の種類
   * @returns 種類（末尾が先頭）
   */
  function kinds(): string[] {
    return strategist.goalsOf(bot.id).map((g) => g.kind);
  }
  return { world, blocked, strategist, bot, place, drive, resolve, attackedBy, kinds };
}

afterEach(() => vi.restoreAllMocks());

describe('スコア戦の判断に渡す情報（BotScoreStrategist）', () => {
  it('性格は Bot ごとに 1 度だけ作る', () => {
    const { world } = makeRoadGraphWorld(crossRoads(false));
    const strategist = new BotScoreStrategist(world);
    expect(strategist.personalityOf('a')).toBe(strategist.personalityOf('a'));
    expect(strategist.personalityOf('a')).not.toEqual(strategist.personalityOf('b'));
  });

  it('相手がいなければ目的を積まずに標準の行動をとる', () => {
    const f = setup();
    expect(f.resolve()).toEqual({ kind: 'default' });
    expect(f.kinds()).toEqual([]);
  });

  it.each([
    [50, 50, 'hunt'],
    [50, 0, 'mission'],
    [0, 50, 'mission'],
  ])('自分の高さ %fm・相手の高さ %fm なら、高低差で %s を選ぶ', (botZ, richZ, kind) => {
    const f = setup();
    f.bot.z = botZ;
    f.place('rich', FAR, 0, 3000).z = richZ;
    expect(f.resolve().kind).toBe(kind);
  });

  it('相手の手配度を期待報酬に含める', () => {
    const f = setup();
    f.place('plain', FAR, 0, 2000);
    f.place('wanted', 0, FAR, 1600).wantedLevel = 4;
    expect(f.resolve()).toEqual({ kind: 'hunt', targetId: 'wanted' });
  });

  it('自分を攻撃対象にしている相手が 50m 以内にいれば交戦に任せる', () => {
    const f = setup();
    const rich = f.place('rich', 40, 0, 3000);
    expect(f.resolve().kind).toBe('hunt');
    rich.botTargetId = f.bot.id;
    expect(f.resolve().kind).toBe('default');
  });

  it('西を向いた Bot でも、正面 30m 以内の相手ならミッションから PK に切り替える', () => {
    const f = setup();
    f.bot.angle = Math.PI;
    const rival = f.place('rival', -28, 0);
    expect(f.resolve().kind).toBe('mission');
    rival.score = 1500;
    expect(f.resolve(true, 5)).toEqual({ kind: 'hunt', targetId: 'rival' });
  });

  it('見直しの時刻になるまでは、稼げる相手が現れてもミッションを続ける', () => {
    const f = setup();
    const rival = f.place('rival', FAR, 0);
    expect(f.resolve().kind).toBe('mission');
    rival.score = 3000;
    expect(f.resolve(true, 3.9).kind).toBe('mission');
    expect(f.resolve(true, 0.2).kind).toBe('hunt');
  });
});

describe('攻撃されたときの対応（BotScoreStrategist）', () => {
  it('自分の攻撃に巻き込まれただけなら反撃も逃走もしない', () => {
    const f = setup();
    f.place('rival', FAR, 0);
    f.attackedBy(f.bot.id);
    expect(f.resolve().kind).toBe('mission');
    expect(f.kinds()).toEqual(['mission']);
  });

  it('攻撃者が 60m 以内にいる間は、攻撃がやんで 6 秒たっても逃走を続ける', () => {
    const f = setup();
    f.place('attacker', 30, 40);
    f.attackedBy('attacker');
    expect(f.resolve(false).kind).toBe('flee');
    expect(f.resolve(false, 7).kind).toBe('flee');
  });

  it('スコア戦以外では、攻撃者がいなくなったら標準の行動に戻る', () => {
    const f = setup('frag');
    const attacker = f.place('attacker', FAR, 0);
    f.place('other', 0, FAR, 3000);
    f.attackedBy('attacker');
    expect(f.resolve().kind).toBe('retaliate');
    attacker.alive = false;
    expect(f.resolve()).toEqual({ kind: 'default' });
    expect(f.kinds()).toEqual([]);
  });

  it('反撃中は、正面に攻撃者以外の人がいても轢きに行かない', () => {
    const f = setup();
    f.drive(0);
    f.place('attacker', -FAR, 0);
    f.place('walker', 20, 0);
    f.attackedBy('attacker');
    expect(f.resolve()).toEqual({ kind: 'retaliate', targetId: 'attacker' });
  });
});

describe('轢き殺しの開始と終了（BotScoreStrategist）', () => {
  it('高い場所でも、同じ高さの相手なら轢き殺しを始めて続ける', () => {
    const f = setup();
    f.drive(0);
    f.bot.z = 50;
    const walker = f.place('walker', 20, 0);
    walker.z = 50;
    expect(f.resolve().kind).toBe('run_over');
    expect(f.resolve().kind).toBe('run_over');
    walker.z = 0;
    expect(f.resolve().kind).not.toBe('run_over');
  });

  it('自分だけ・相手だけが高い場所にいるときは始めない', () => {
    for (const [botZ, walkerZ] of [
      [50, 0],
      [0, 50],
    ]) {
      const f = setup();
      f.drive(0);
      f.bot.z = botZ;
      f.place('walker', 20, 0).z = walkerZ;
      expect(f.resolve().kind).not.toBe('run_over');
      vi.restoreAllMocks();
    }
  });

  it('乗車中の相手・水の上の相手・建物の中の相手は轢きに行かない', () => {
    const riding = setup();
    riding.drive(0);
    const walker = riding.place('walker', 20, 0);
    walker.vehicleId = 'other_car';
    expect(riding.resolve().kind).not.toBe('run_over');
    walker.vehicleId = null;
    const tile = vi.spyOn(riding.world, 'getTileAtWorld').mockReturnValue(TileType.WATER);
    expect(riding.resolve().kind).not.toBe('run_over');
    tile.mockRestore();
    riding.blocked.mockReturnValue(true);
    expect(riding.resolve().kind).not.toBe('run_over');
    riding.blocked.mockReturnValue(false);
    expect(riding.resolve().kind).toBe('run_over');
  });

  it('北向きの車でも、相手が後ろになったら終える', () => {
    const f = setup();
    f.drive(Math.PI / 2);
    const walker = f.place('walker', 0, 20);
    expect(f.resolve().kind).toBe('run_over');
    walker.y = C - 5;
    expect(f.resolve().kind).not.toBe('run_over');
  });

  it('8 秒たっても轢けなければ終える', () => {
    const f = setup();
    f.drive(0);
    f.place('walker', 20, 0);
    expect(f.resolve().kind).toBe('run_over');
    expect(f.resolve(true, 7).kind).toBe('run_over');
    expect(f.resolve(true, 1.1).kind).not.toBe('run_over');
  });

  it('自分が車を降りたら終える', () => {
    const f = setup();
    f.drive(0);
    f.place('walker', 20, 0);
    expect(f.resolve().kind).toBe('run_over');
    f.bot.vehicleId = null;
    expect(f.resolve().kind).not.toBe('run_over');
  });

  it('轢き殺しの途中で、より近い人が現れても相手を変えない', () => {
    const f = setup();
    f.drive(0);
    f.place('first', 30, 0);
    expect(f.resolve()).toEqual({ kind: 'run_over', targetId: 'first' });
    f.place('nearer', 15, 0);
    expect(f.resolve()).toEqual({ kind: 'run_over', targetId: 'first' });
  });

  it('狩りをあきらめた相手でも、正面に来れば轢きに行く（狙い直しの待ちは轢き殺しの失敗だけ）', () => {
    const f = setup();
    f.drive(0);
    const rich = f.place('rich', 0, FAR, 3000);
    expect(f.resolve().kind).toBe('hunt');
    rich.x = C + 20;
    rich.y = C;
    // 武器を失って狩りは失敗する
    expect(f.resolve(false)).toEqual({ kind: 'run_over', targetId: 'rich' });
  });

  it('轢き殺しに成功した相手は、復活したらすぐに狙い直す', () => {
    const f = setup();
    f.drive(0);
    const rich = f.place('rich', 15, 0, 5000);
    f.place('other', FAR, 0);
    expect(f.resolve().kind).toBe('run_over');
    rich.alive = false;
    expect(f.resolve().kind).not.toBe('run_over');
    rich.alive = true;
    expect(f.resolve(true, 1.1).kind).toBe('run_over');
  });

  it('轢き殺しに失敗した相手は 5 秒たつまで狙い直さない', () => {
    const f = setup();
    f.drive(0);
    const walker = f.place('walker', 20, 0);
    expect(f.resolve().kind).toBe('run_over');
    walker.x = C - 5;
    expect(f.resolve().kind).not.toBe('run_over');
    walker.x = C + 20;
    expect(f.resolve(true, RUN_OVER_RULES.retryCooldownSec - 0.1).kind).not.toBe('run_over');
    expect(f.resolve(true, 0.2).kind).toBe('run_over');
  });
});
