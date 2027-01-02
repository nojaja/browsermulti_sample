// @vitest-environment happy-dom
import { expect, it } from 'vitest';
import { InputManager } from '../../../src/game-app/input/InputManager';
import { TouchOverlay } from '../../../src/game-app/input/TouchOverlay';

describe('乗車中のタッチ操作ボタン', () => {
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
