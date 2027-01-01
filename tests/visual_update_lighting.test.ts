import { describe, expect, it } from 'vitest';
import { computeSunLightPosition, SHADOW_DIR, SHADOW_LENGTH_PER_METER } from '../src/domain/placement/projectedShadow';
import { computeHeightHazeRange, getTimeOfDayPalette, type TimeOfDay } from '../src/shared/LightingShadowSystem';

// visual_update_daytime_tokyo_spec §3.2
describe('computeSunLightPosition（太陽光の向きを投影影から導く）', () => {
  it('指定した距離に置く', () => {
    const p = computeSunLightPosition(100);
    expect(Math.hypot(p.x, p.y, p.z)).toBeCloseTo(100, 6);
  });

  it('水平成分は影の向き（SHADOW_DIR）と逆向き（Three.js の z = ワールド Y）', () => {
    const p = computeSunLightPosition(50);
    const h = Math.hypot(p.x, p.z);
    expect(p.x / h).toBeCloseTo(-SHADOW_DIR.x, 6);
    expect(p.z / h).toBeCloseTo(-SHADOW_DIR.y, 6);
  });

  it('仰角は atan(1 / SHADOW_LENGTH_PER_METER)（約 61.2°）', () => {
    const p = computeSunLightPosition(80);
    const elevation = Math.atan2(p.y, Math.hypot(p.x, p.z));
    expect(elevation).toBeCloseTo(Math.atan(1 / SHADOW_LENGTH_PER_METER), 6);
    expect((elevation * 180) / Math.PI).toBeCloseTo(61.2, 1);
  });

  it('高さ h の点から光に沿って地面へ下ろした点は、投影影の先端（SHADOW_DIR × 0.55h）と一致する', () => {
    const p = computeSunLightPosition(10);
    const h = 23;
    // 光は p → 原点の向きに進む。点 (0, h, 0) から -p 方向へ t 進んで y = 0 になる点
    const t = h / p.y;
    expect(-p.x * t).toBeCloseTo(SHADOW_DIR.x * SHADOW_LENGTH_PER_METER * h, 6);
    expect(-p.z * t).toBeCloseTo(SHADOW_DIR.y * SHADOW_LENGTH_PER_METER * h, 6);
  });
});

// visual_update_daytime_tokyo_spec §3.3
describe('computeHeightHazeRange（カメラ距離に比例する高さのかすみ）', () => {
  const noon = getTimeOfDayPalette('noon');

  it('昼は near = 0.3H、far = 4.0H', () => {
    expect(computeHeightHazeRange(noon, 64, true)).toEqual({ near: 64 * 0.3, far: 64 * 4.0 });
  });

  it('地面（距離 = H）のかすみの割合はズームに依らず一定（約 19%）', () => {
    for (const h of [20.8, 36, 64]) {
      const { near, far } = computeHeightHazeRange(noon, h, true);
      expect((h - near) / (far - near)).toBeCloseTo(0.189, 3);
    }
  });

  it('カメラに近い超高層の屋上（距離 < near）はかすまない', () => {
    const { near } = computeHeightHazeRange(noon, 64, true);
    // 高さ 50m の屋上はカメラから 14m
    expect(64 - 50).toBeLessThan(near);
  });

  it('無効時はパレット既定の fogNear / fogFar に戻す', () => {
    expect(computeHeightHazeRange(noon, 64, false)).toEqual({ near: noon.fogNear, far: noon.fogFar });
  });

  it('距離は 1m 未満にしない（far > near を保つ）', () => {
    const r = computeHeightHazeRange(noon, 0, true);
    expect(r.near).toBeCloseTo(0.3, 6);
    expect(r.far).toBeGreaterThan(r.near);
  });

  it.each(['noon', 'dusk', 'night'] as TimeOfDay[])('%s の比率は 0 < near < far', (tod) => {
    const p = getTimeOfDayPalette(tod);
    expect(p.hazeNearRatio).toBeGreaterThan(0);
    expect(p.hazeFarRatio).toBeGreaterThan(p.hazeNearRatio);
  });

  it('夕方・夜は昼よりかすみが弱い（地面のかすみの割合が小さい）', () => {
    /**
     * 地面（距離 = H）のかすみの割合
     * @param tod 時間帯
     * @returns 割合
     */
    const ratio = (tod: TimeOfDay): number => {
      const p = getTimeOfDayPalette(tod);
      return (1 - p.hazeNearRatio) / (p.hazeFarRatio - p.hazeNearRatio);
    };
    expect(ratio('dusk')).toBeLessThan(ratio('noon'));
    expect(ratio('night')).toBeLessThan(ratio('noon'));
  });
});

describe('applyHeightHaze（霧へ高さのかすみを反映）', () => {
  it('THREE.Fog の near / far を computeHeightHazeRange の値にする', async () => {
    const THREE = await import('three');
    const { applyHeightHaze } = await import('../src/shared/LightingShadowSystem');
    const noon = getTimeOfDayPalette('noon');
    const fog = new THREE.Fog(0xffffff, 1, 2);
    applyHeightHaze(fog, noon, 40, true);
    expect({ near: fog.near, far: fog.far }).toEqual(computeHeightHazeRange(noon, 40, true));
    applyHeightHaze(fog, noon, 40, false);
    expect({ near: fog.near, far: fog.far }).toEqual({ near: noon.fogNear, far: noon.fogFar });
  });

  it('霧が無い（FogExp2・null）場合は何もしない', async () => {
    const THREE = await import('three');
    const { applyHeightHaze } = await import('../src/shared/LightingShadowSystem');
    const noon = getTimeOfDayPalette('noon');
    expect(() => applyHeightHaze(null, noon, 40, true)).not.toThrow();
    const exp = new THREE.FogExp2(0xffffff, 0.01);
    applyHeightHaze(exp, noon, 40, true);
    expect(exp.density).toBeCloseTo(0.01, 12);
  });
});

const PREVIEW_RUNNER_SRC = 'src/game-app/app/V3PreviewRunner.ts';
const GAME_APP_SRC = 'src/game-app/app/GameSceneRuntime.ts';

describe('ゲーム本体・プレビューへの配線（ソース検査）', () => {
  it('太陽光の位置は computeSunLightPosition で決め、固定値を使わない', async () => {
    const fs = await import('node:fs');
    for (const f of [GAME_APP_SRC, PREVIEW_RUNNER_SRC, 'src/editor/main.ts', 'src/shared/DaylightScene.ts']) {
      const src = fs.readFileSync(f, 'utf8');
      // 直接求めるか、ゲーム本体と共通の描画環境（DaylightScene）かプレビュー共通のライト（PreviewLights）を使う
      expect(src, f).toMatch(/computeSunLightPosition\(|setupDaylightScene\(|addPreviewLights\(/);
      expect(src, f).not.toMatch(/(dir|sun3?d?)\.position\.set\(\s*\d+\s*,\s*\d+\s*,\s*\d+\s*\)/);
    }
  });

  it('GameApp は品質と ?gfx= から描画機能を解決し、毎フレーム高さのかすみを反映する', async () => {
    const fs = await import('node:fs');
    const src = fs.readFileSync(GAME_APP_SRC, 'utf8');
    expect(src).toMatch(/resolveGraphicsFeatures\(\s*settings\.quality\s*,\s*parseGfxOverrides\(/);
    expect(fs.readFileSync('src/game-app/app/GameSceneLighting.ts', 'utf8')).toMatch(
      /applyHeightHaze\([^)]*getHeight\(\)/,
    );
    // 接地 AO・煙・煤・破片の指定（§3.4・§8）をまとめて描画器へ渡す
    expect(src).toMatch(/new SpriteStackRenderer\([^)]*toSpriteRendererOptions\(this\.lighting\.graphicsFeatures\),?\s*\)/);
    expect(src).toMatch(/\.\.\.toSceneFeatureOptions\(this\.lighting\.graphicsFeatures, settings\.quality\)/);
  });

  it('実ゲームプレビューもエントリポイントから描画機能を注入してシーンを構築する', async () => {
    const fs = await import('node:fs');
    const main = fs.readFileSync('src/game-app/main.ts', 'utf8');
    // 品質は ?quality= で切り替え、既定は High
    expect(main).toMatch(/const previewQuality = params\.get\('quality'\) \?\? 'high';/);
    expect(main).toMatch(/resolveGraphicsFeatures\(\s*previewQuality\s*,\s*parseGfxOverrides\(/);
    expect(main).toMatch(/sceneOptions:\s*toSceneFeatureOptions\(previewFeatures, previewQuality\)/);
    const runner = fs.readFileSync(PREVIEW_RUNNER_SRC, 'utf8');
    expect(runner).toMatch(/populateV3SceneGroup\(worldGroup, project, \{[^}]*\.\.\.options\.sceneOptions/);
  });

  it('マップエディタの 3D 簡易プレビューも同じ描画機能（既定 High、?quality= / ?gfx= で切り替え）とライトでシーンを構築する', async () => {
    const fs = await import('node:fs');
    const editor = fs.readFileSync('src/editor/main.ts', 'utf8');
    expect(editor).toMatch(/resolveGraphicsFeatures\(\s*editorQuality\s*,\s*parseGfxOverrides\(/);
    expect(editor).toMatch(
      /const editorQuality = new URLSearchParams\(window\.location\.search\)\.get\('quality'\) \?\? 'high';/,
    );
    expect(editor).toMatch(
      /new EditorPreviewScene\(\s*\{[^}]*\.\.\.toSceneFeatureOptions\(editorFeatures, editorQuality\)/,
    );
    const editorScene = fs.readFileSync('src/editor/EditorPreviewScene.ts', 'utf8');
    expect(editorScene).toMatch(/populateV3SceneGroup\(next, request\.project, \{[^}]*\.\.\.this\.options/);
    // ゲーム本体と同じ描画環境（トーンマッピング・空・霧・環境マップ・光。§3.5）
    expect(editor).toMatch(/setupDaylightScene\(renderer3d, scene3d, 'noon', editorFeatures\.heightHaze\)/);
    expect(editor).toMatch(/daylight3d\.updateHaze\(cameraRig3d\.getHeight\(\)\)/);
    const runner = fs.readFileSync(PREVIEW_RUNNER_SRC, 'utf8');
    // 描画環境を渡されなければ従来のプレビュー用ライト
    expect(runner).toMatch(/options\.setupScene\?\.\(renderer, scene\) \?\? null/);
    expect(runner).toMatch(/if \(!daylight\) addPreviewLights\(scene\)/);
    expect(fs.readFileSync('src/game-app/main.ts', 'utf8')).toMatch(
      /setupScene: \(renderer, scene\) => setupDaylightScene\(renderer, scene, 'noon', previewFeatures\.heightHaze\)/,
    );
    expect(fs.readFileSync(GAME_APP_SRC, 'utf8')).toMatch(
      /setupDaylightScene\(\s*this\.viewport\.renderer,\s*this\.lighting\.scene,\s*tod,\s*this\.lighting\.graphicsFeatures\.heightHaze,?\s*\)/,
    );
  });
});
