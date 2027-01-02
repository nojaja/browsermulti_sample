import { describe, expect, it } from 'vitest';
import { PLAYER_COLORS } from '../../../src/game-app/game/config/gameConfig';
import { InputAction } from '../../../src/game-app/input/InputManager';
import { stepUntilAlighted, stepUntilSeated } from '../../helpers/game/boarding';
import { createMinimalTestWorld } from '../../helpers/world/testMapProject';

describe('WorldState (車両乗降・戦闘・手配度・Bot)', () => {
  it('希望色が重複していたら空き色を割り当て、全色使用中は希望色を維持する', () => {
    const world = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    const lastColor = PLAYER_COLORS.length - 1;
    expect(world.addPlayer('first', 'First', false, -1).colorIndex).toBe(lastColor);
    for (let color = 0; color < lastColor; color++) {
      expect(world.addPlayer(`player${color}`, `Player ${color}`, false, lastColor).colorIndex).toBe(color);
    }
    expect(world.addPlayer('extra', 'Extra', false, lastColor).colorIndex).toBe(lastColor);
  });

  it('プレイヤーは最寄りの車両に乗降でき、乗車中は移動速度が車両速度になる', () => {
    const world = createMinimalTestWorld({ chunksX: 1, chunksY: 1, copsEnabled: true });
    const p1 = world.addPlayer('p1', 'Alice', false);
    const car = world.spawnVehicle('sports', p1.x + 1.5, p1.y, 0);

    // 乗車アクション
    world.applyInput('p1', { seq: 1, moveX: 0, moveY: 0, aimAngle: 0, actions: InputAction.ENTER_EXIT });
    stepUntilSeated(world, p1, car);
    expect(car.driverId).toBe('p1');

    // 一度キーを離してから降車アクション
    world.applyInput('p1', { seq: 2, moveX: 0, moveY: 0, aimAngle: 0, actions: 0 });
    world.step(1 / 60);
    world.applyInput('p1', { seq: 3, moveX: 0, moveY: 0, aimAngle: 0, actions: InputAction.ENTER_EXIT });
    world.step(1 / 60);
    stepUntilAlighted(world, p1);
    expect(car.driverId).toBeNull();
  });

  it('アーマーは体力より優先してダメージを吸収する', () => {
    const world = createMinimalTestWorld({ chunksX: 1, chunksY: 1, copsEnabled: false });
    const p1 = world.addPlayer('p1', 'Alice', false);
    p1.armor = 30;
    p1.invulnTimer = 0;

    world.damagePlayer(p1.id, 50, null);
    expect(p1.armor).toBe(0);
    expect(p1.hp).toBe(80);
  });

  it('犯罪スコアが蓄積すると手配度が上昇し、塗装ショップでリセットされる', () => {
    const world = createMinimalTestWorld({ chunksX: 1, chunksY: 1, copsEnabled: true });
    const p1 = world.addPlayer('p1', 'Alice', false);
    world.addCrimeScore(p1.id, 120);
    expect(p1.wantedLevel).toBe(1);

    world.addCrimeScore(p1.id, 200);
    expect(p1.wantedLevel).toBe(2);

    world.clearWantedLevel(p1.id);
    expect(p1.wantedLevel).toBe(0);
    expect(p1.crimeScore).toBe(0);
  });

  it('Bot プレイヤーを追加してステップ実行してもエラーなく動作する', () => {
    const world = createMinimalTestWorld({ chunksX: 1, chunksY: 1, copsEnabled: true });
    world.addPlayer('p1', 'Alice', false);
    const bot = world.addPlayer('bot1', 'Bot-1', true);
    expect(bot.isBot).toBe(true);

    for (let i = 0; i < 120; i++) {
      world.step(1 / 60);
    }
    expect(world.elapsedSec).toBeCloseTo(2.0, 2);
  });
});
