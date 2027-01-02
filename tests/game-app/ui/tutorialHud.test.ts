// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest';
import type { TutorialConfig } from '../../../src/domain/schema/tutorialSchema';
import { TutorialSystem, type TutorialWorldPort } from '../../../src/game-app/game/systems/tutorial/TutorialSystem';
import { TutorialHud } from '../../../src/game-app/ui/TutorialHud';

/**
 * テスト用のダミーワールドポートを返す
 * @returns TutorialWorldPort
 */
function createDummyPort(): TutorialWorldPort {
  return {
    /**
     * 地面高さを返す
     * @returns 0
     */
    getGroundElevationAt: () => 0,
    /**
     * ポイント加算（何もしない）
     */
    addPoints: () => {},
    /**
     * スコアポップアップ（何もしない）
     */
    pushScorePopup: () => {},
    /**
     * 敵 NPC スポーン（空配列）
     * @returns 空配列
     */
    spawnMeleeEnemyNpc: () => [],
    /**
     * 敵生存判定（false）
     * @returns false
     */
    isNpcAlive: () => false,
    /**
     * スコア取得（0）
     * @returns 0
     */
    getPlayerScore: () => 0,
  };
}

describe('TutorialHud', () => {
  it('ステップ説明・コントローラグリフ・ミニマップ強調・成功エフェクト・ラップアップ遷移を処理できる', () => {
    const hudLayer = document.createElement('div');
    const minimap = document.createElement('canvas');
    minimap.id = 'hud-minimap';
    hudLayer.appendChild(minimap);
    document.body.appendChild(hudLayer);

    const onNextStage = vi.fn();
    const onReturnToTitle = vi.fn();
    const hud = new TutorialHud(hudLayer, { onNextStage, onReturnToTitle });

    const config: TutorialConfig = {
      enabled: true,
      startX: 80,
      startY: 200,
      nextMapId: 'shibuya',
      steps: [
        {
          id: 's1',
          title: '1. 運転とマップ',
          description: '{glyph:drive} で移動し、{glyph:minimap} を確認しよう。',
          glyphActions: ['drive', 'minimap'],
          objective: 'confirm',
          highlightMinimap: true,
        },
      ],
    };
    const sys = new TutorialSystem(config, createDummyPort());
    hud.update(sys, 'keyboard_type1', hudLayer);

    expect(hudLayer.innerHTML).toContain('TUTORIAL 1 / 1');
    expect(hudLayer.innerHTML).toContain('ctrl-glyph-svg');
    expect(minimap.classList.contains('tutorial-minimap-highlight')).toBe(true);

    hud.playSuccessEffect({
      stepIndex: 0,
      stepId: 's1',
      title: '1. 運転とマップ',
      effect: 'confetti',
      message: 'NICE!',
      x: 80,
      y: 200,
      z: 0,
    });
    expect(hudLayer.innerHTML).toContain('NICE!');
    expect(hudLayer.querySelectorAll('.tutorial-confetti').length).toBeGreaterThan(0);

    (hudLayer.querySelector('#btn-tutorial-next-stage') as HTMLButtonElement).click();
    expect(onNextStage).toHaveBeenCalledWith('shibuya');

    (hudLayer.querySelector('#btn-tutorial-title') as HTMLButtonElement).click();
    expect(onReturnToTitle).toHaveBeenCalledTimes(1);

    hud.dispose(hudLayer);
    expect(minimap.classList.contains('tutorial-minimap-highlight')).toBe(false);
    hudLayer.remove();
  });

  it('3方式移動ヒントとコントローラの下ボタンジャンプ案内を表示できる', () => {
    const hudLayer = document.createElement('div');
    document.body.appendChild(hudLayer);
    const hud = new TutorialHud(hudLayer, { onNextStage: vi.fn(), onReturnToTitle: vi.fn() });
    const config: TutorialConfig = {
      enabled: true,
      startX: 80,
      startY: 200,
      steps: [
        {
          id: 's1',
          title: '1. 移動',
          description: '移動しよう',
          glyphActions: ['move'],
          objective: 'reach_zone',
          detectControlMode: true,
        },
        {
          id: 's2',
          title: '2. ジャンプ',
          description: '{glyph:jump}',
          glyphActions: ['jump'],
          objective: 'jump',
          bindGamepadJump: true,
        },
      ],
    };
    const sys = new TutorialSystem(config, createDummyPort());
    hud.update(sys, 'keyboard_type1', hudLayer);
    expect(hudLayer.innerHTML).toContain('コントローラ');
    expect(hudLayer.innerHTML).toContain('矢印タンク');
    expect(hudLayer.innerHTML).toContain('カジュアル');

    // ステップ 2 へ進めてゲームパッド表示を確認
    sys.step(0.016, {
      id: 'p1',
      x: 80,
      y: 200,
      z: 0,
      vz: 0,
      hp: 100,
      alive: true,
      vehicleId: null,
      weapons: [{ id: 'fist', ammo: Infinity }],
    } as never);
    hud.update(sys, 'gamepad', hudLayer);
    expect(hudLayer.innerHTML).toContain('右の 4 ボタン');
    expect(hudLayer.innerHTML).toContain('gamepad_bottom');
    hud.dispose(hudLayer);
    hudLayer.remove();
  });
});
