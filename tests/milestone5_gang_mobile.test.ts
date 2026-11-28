import { describe, it, expect } from 'vitest';
import { WorldState } from '../src/game/WorldState';
import { InputManager } from '../src/input/InputManager';
import { TouchOverlay } from '../src/input/TouchOverlay';

describe('Milestone 5: Instant Gang (護衛NPC召喚) & モバイル2ペダル操作', () => {
  it('Instant Gang: summonGang で最大4名の護衛NPCを召喚し、敵プレイヤーを攻撃する', () => {
    const world = new WorldState({
      mode: 'points',
      mapId: 'shibuya',
      targetValue: 50000,
      timeLimitSec: 300,
      copsEnabled: false,
      maxWantedLevel: 4,
    });
    const p1 = world.addPlayer('p1', 'Alice', false);
    const enemy = world.addPlayer('p2', 'Bob', false);
    enemy.invulnTimer = 0;
    enemy.x = p1.x + 6;
    enemy.y = p1.y;

    world.summonGang(p1.id);
    const myGuards = world.guards.filter((g) => g.ownerId === p1.id);
    expect(myGuards).toHaveLength(4);

    // 再度召喚しても上限4名を超えない
    world.summonGang(p1.id);
    expect(world.guards.filter((g) => g.ownerId === p1.id)).toHaveLength(4);

    // ステップ進行すると護衛が敵に向けて発砲しダメージが入る
    for (let i = 0; i < 60; i++) world.step(1 / 60);
    expect(enemy.hp).toBeLessThan(100);
  });

  it('TouchOverlay: two_pedal モード時は車両乗車中にアクセル・ブレーキペダルボタンを表示する', () => {
    const input = new InputManager();
    const overlay = new TouchOverlay(input);

    overlay.setControlMode('two_pedal');
    overlay.setInVehicle(true);

    const accelBtn = overlay.root.querySelector('[data-pedal="accel"]') as HTMLButtonElement | null;
    const brakeBtn = overlay.root.querySelector('[data-pedal="brake"]') as HTMLButtonElement | null;
    expect(accelBtn).not.toBeNull();
    expect(brakeBtn).not.toBeNull();
    expect(accelBtn!.style.display).not.toBe('none');

    // アクセルペダル押下で moveY = -1 (前進) が入力される
    accelBtn!.dispatchEvent(new Event('pointerdown'));
    const s1 = input.sampleState();
    expect(s1.moveY).toBeCloseTo(-1, 2);

    accelBtn!.dispatchEvent(new Event('pointerup'));
    const s2 = input.sampleState();
    expect(s2.moveY).toBe(0);
  });
});
