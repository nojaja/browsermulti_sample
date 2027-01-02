import { describe, expect, it } from 'vitest';
import previewRunner from '../../src/game-app/app/V3PreviewRunner.ts?raw';
import { loadEditorDraftFromIndexedDb } from '../../src/map/V3RuntimeBridge';
import { BaseCameraController } from '../../src/shared/BaseCameraController';
import BaseCameraControllerSource from '../../src/shared/BaseCameraController.ts?raw';
import DaylightSceneSource from '../../src/shared/DaylightScene.ts?raw';
import DayLookSource from '../../src/shared/DayLook.ts?raw';
import LightingShadowSystemSource from '../../src/shared/LightingShadowSystem.ts?raw';
import PostFxGradeSource from '../../src/shared/PostFxGrade.ts?raw';
import PostFxPipelineSource from '../../src/shared/PostFxPipeline.ts?raw';
import { PreviewCameraRig } from '../../src/shared/PreviewCameraRig';
import PreviewCameraRigSource from '../../src/shared/PreviewCameraRig.ts?raw';
import { checkWiring } from '../helpers/app/checkWiring';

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
    for (const [relPath, code] of [
      ['src/shared/BaseCameraController.ts', BaseCameraControllerSource],
      ['src/shared/PreviewCameraRig.ts', PreviewCameraRigSource],
      ['src/shared/PostFxGrade.ts', PostFxGradeSource],
      ['src/shared/PostFxPipeline.ts', PostFxPipelineSource],
      ['src/shared/DaylightScene.ts', DaylightSceneSource],
      ['src/shared/DayLook.ts', DayLookSource],
      ['src/shared/LightingShadowSystem.ts', LightingShadowSystemSource],
    ] as const) {
      checkWiring(code, /from\s+['"][^'"]*\/(game|editor)\//, false, relPath);
    }

    checkWiring(previewRunner, /from\s+['"][^'"]*\/editor\//, false, 'previewRunner');
  });
});
