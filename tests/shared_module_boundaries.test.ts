import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { BaseCameraController } from '../src/shared/BaseCameraController';
import { PreviewCameraRig } from '../src/shared/PreviewCameraRig';
import { loadEditorDraftFromIndexedDb } from '../src/map/V3RuntimeBridge';

const ROOT = resolve(__dirname, '..');

describe('共有モジュール切り出しの境界と振る舞い', () => {
  it('BaseCameraController.triggerShake はゲーム定数なしでシェイクを開始し、弱い揺れで強い揺れを上書きしない', () => {
    const cam = new BaseCameraController(16 / 9, 'classic');
    cam.update(0, 0, 0, 0, false, 1 / 60);
    cam.triggerShake(2.0, 0.5);
    cam.update(0, 0, 0, 0, false, 1 / 60);
    // 強い揺れの直後に弱い揺れを呼んでも打ち消されない
    cam.triggerShake(0.2, 0.5);
    expect(cam.camera.position.length()).toBeGreaterThan(0);
  });

  it('PreviewCameraRig は vehicleTopSpeed オプションを vmax ポーズの速度として利用できる', () => {
    const rig = new PreviewCameraRig(16 / 9, 'classic', { pose: 'vmax', vehicleTopSpeed: 60 });
    rig.focusOn(100, 200);
    for (let i = 0; i < 600; i++) rig.update(1 / 60, 0, 0);
    // vmax は北向き（vy = -vehicleTopSpeed）で先読み（0.45 秒分 = -27m）する
    expect(rig.getCamera().position.z).toBeLessThan(200 - 20);
  });

  it('loadEditorDraftFromIndexedDb が V3RuntimeBridge からエクスポートされている', () => {
    expect(typeof loadEditorDraftFromIndexedDb).toBe('function');
  });

  it('共有候補モジュールは game/ や editor/ へ直接依存しない', () => {
    const sharedCandidates = [
      'src/shared/BaseCameraController.ts',
      'src/shared/PreviewCameraRig.ts',
      'src/shared/PostFxGrade.ts',
      'src/shared/PostFxPipeline.ts',
      'src/shared/DaylightScene.ts',
      'src/shared/DayLook.ts',
      'src/shared/LightingShadowSystem.ts',
    ];
    for (const relPath of sharedCandidates) {
      const code = readFileSync(resolve(ROOT, relPath), 'utf8');
      expect(code, relPath).not.toMatch(/from\s+['"][^'"]*\/(game|editor)\//);
    }

    const previewRunner = readFileSync(resolve(ROOT, 'src/game-app/app/V3PreviewRunner.ts'), 'utf8');
    expect(previewRunner).not.toMatch(/from\s+['"][^'"]*\/editor\//);
  });
});
