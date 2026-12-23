// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { InputManager } from '../src/game-app/input/InputManager';
import { TouchOverlay } from '../src/game-app/input/TouchOverlay';
import { gedge, gnode, makeRoadGraphWorld } from './helpers/roadGraphWorld';

describe('Milestone 5: Instant Hansya (護衛NPC召喚) & モバイル2ペダル操作', () => {
  it('Instant Hansya: summonHansya で最大4名の護衛NPCを召喚し、敵プレイヤーを攻撃する', () => {
    const { world } = makeRoadGraphWorld({
      nodes: [gnode('A', 40, 200), gnode('B', 360, 200)],
      edges: [gedge('ab', 'A', 'B')],
    });
    const p1 = world.addPlayer('p1', 'Alice', false);
    p1.x = 150;
    p1.y = 200;
    const enemy = world.addPlayer('p2', 'Bob', false);
    enemy.invulnTimer = 0;
    enemy.x = p1.x + 6;
    enemy.y = p1.y;

    world.summonHansya(p1.id);
    const myGuards = world.guards.filter((g) => g.ownerId === p1.id);
    expect(myGuards).toHaveLength(4);

    // 再度召喚しても上限4名を超えない
    world.summonHansya(p1.id);
    expect(world.guards.filter((g) => g.ownerId === p1.id)).toHaveLength(4);

    // ステップ進行すると護衛が敵に向けて発砲しダメージが入る
    for (let i = 0; i < 60; i++) world.step(1 / 60);
    expect(enemy.hp).toBeLessThan(100);
  });

  it('TouchOverlay: 武器/ラジオ/2ペダルボタンを廃止し、攻撃と同サイズの後進トグル・跳躍/ブレーキボタンを配置する', () => {
    const input = new InputManager();
    const overlay = new TouchOverlay(input);
    overlay.setControlMode('plan_a');

    // 2ペダル・武器・ラジオボタンは存在しない
    expect(overlay.root.querySelector('[data-pedal="accel"]')).toBeNull();
    expect(overlay.root.querySelector('[data-pedal="brake"]')).toBeNull();
    expect(overlay.root.querySelector('[data-action="weapon"]')).toBeNull();

    const fireBtn = overlay.root.querySelector('[data-action="fire"]') as HTMLButtonElement | null;
    const jumpBtn = overlay.root.querySelector('[data-action="jump"]') as HTMLButtonElement | null;
    const reverseBtn = overlay.root.querySelector('[data-action="reverse"]') as HTMLButtonElement | null;
    expect(fireBtn).not.toBeNull();
    expect(jumpBtn).not.toBeNull();
    expect(reverseBtn).not.toBeNull();

    // 跳躍ボタンと後進トグルボタンは攻撃ボタンと同じ大型サイズクラス (touch-btn-large) を持つ
    const largeCls = 'touch-btn-large';
    expect(fireBtn!.classList.contains(largeCls)).toBe(true);
    expect(jumpBtn!.classList.contains(largeCls)).toBe(true);
    expect(reverseBtn!.classList.contains(largeCls)).toBe(true);

    // 初期状態は前進モード（「後進」ボタン表示）-> 押下で後進モードへトグル
    expect(reverseBtn!.textContent).toContain('後進');
    reverseBtn!.dispatchEvent(new Event('pointerdown'));
    expect(reverseBtn!.textContent).toContain('前進');

    // 車両乗車時は跳躍がブレーキに切り替わり、同じボタン要素・サイズを維持する
    overlay.setInVehicle(true);
    expect(jumpBtn!.textContent).toContain('ブレーキ');
    expect(jumpBtn!.classList.contains(largeCls)).toBe(true);
    expect(reverseBtn!.style.display).not.toBe('none');

    // もう一度押すと前進モードに戻る
    reverseBtn!.dispatchEvent(new Event('pointerdown'));
    expect(reverseBtn!.textContent).toContain('後進');
  });
});
