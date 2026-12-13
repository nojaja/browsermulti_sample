import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { CameraController } from '../src/game-app/engine/camera/CameraController';
import {
  attachSeeThroughShader,
  computePlayerScreenState,
  createSeeThroughUniforms,
  shouldSeeThroughDiscard,
  updateSeeThroughUniforms,
} from '../src/map/SeeThroughShader';

/**
 * 静止した自機を追うカメラを収束させる
 * @param mode カメラモード
 * @param x 自機 X
 * @param y 自機 Y
 * @returns カメラ
 */
function settledCamera(mode: 'aerial' | 'classic', x: number, y: number): THREE.PerspectiveCamera {
  const cam = new CameraController(16 / 9, mode);
  for (let i = 0; i < 300; i++) cam.update(x, y, 0, 0, false, 1 / 30, 0, 0, false, 0);
  cam.camera.updateMatrixWorld(true);
  cam.camera.matrixWorldInverse.copy(cam.camera.matrixWorld).invert();
  return cam.camera;
}

/**
 * ワールド点のウィンドウ深度 (gl_FragCoord.z 相当)
 * @param camera カメラ
 * @param p ワールド点
 * @returns 0..1 の深度
 */
function windowDepth(camera: THREE.Camera, p: THREE.Vector3): number {
  return (p.clone().project(camera).z + 1) / 2;
}

/**
 * テスト用の偽シェーダ
 * @returns onBeforeCompile に渡す最小のシェーダ
 */
function fakeShader(): { uniforms: Record<string, unknown>; vertexShader: string; fragmentShader: string } {
  return {
    uniforms: {},
    vertexShader: '#include <common>\n#include <begin_vertex>\n#include <project_vertex>',
    fragmentShader: '#include <common>\n#include <dithering_fragment>',
  };
}

describe('航空写真カメラの透かし窓が下半分欠けない (env_water_grass_and_emergency_vfx_spec §2)', () => {
  const px = 100;
  const py = 100;
  const head = new THREE.Vector3(px, 0.8, py);

  it('航空写真カメラでは自機の南の地面が深度上は「自機より手前」になる（不具合の再現条件）', () => {
    const camera = settledCamera('aerial', px, py);
    const { fragZ } = computePlayerScreenState(camera, head);
    const groundSouth = new THREE.Vector3(px, 0, py + 5);
    expect(windowDepth(camera, groundSouth)).toBeLessThan(fragZ);
  });

  it('自機の南の地面は抜かず、カメラと自機の間のビルの壁・屋根は抜く', () => {
    for (const mode of ['aerial', 'classic'] as const) {
      const camera = settledCamera(mode, px, py);
      const { fragZ } = computePlayerScreenState(camera, head);
      for (const d of [2, 5, 9]) {
        const ground = new THREE.Vector3(px, 0, py + d);
        expect(shouldSeeThroughDiscard(windowDepth(camera, ground), 0, fragZ, head.y), `${mode} ground +${d}m`).toBe(
          false,
        );
      }
      // 自機の南 3m にある高さ 20m のビルの屋根・壁（カメラ側）は抜く
      const roof = new THREE.Vector3(px, 20, py + 3);
      expect(shouldSeeThroughDiscard(windowDepth(camera, roof), roof.y, fragZ, head.y), `${mode} roof`).toBe(true);
    }
  });

  it('シェーダにワールド高さの条件と uPlayerHeadY を入れ、updateSeeThroughUniforms が頭の高さを渡す', () => {
    const uniforms = createSeeThroughUniforms();
    // 省略時は条件を無効化（従来の挙動）
    expect(uniforms.uPlayerHeadY.value).toBeLessThan(-1e8);
    updateSeeThroughUniforms(
      uniforms,
      { screenU: 0.5, screenV: 0.5, fragZ: 0.9, resW: 100, resH: 100, occluded: true, headWorldY: 12.3 },
      1 / 60,
    );
    expect(uniforms.uPlayerHeadY.value).toBeCloseTo(12.3, 6);

    const mat = new THREE.MeshLambertMaterial();
    attachSeeThroughShader(mat, uniforms);
    const shader = fakeShader();
    mat.onBeforeCompile(shader as unknown as THREE.WebGLProgramParametersWithUniforms, {} as THREE.WebGLRenderer);
    expect(shader.uniforms.uPlayerHeadY).toBe(uniforms.uPlayerHeadY);
    expect(shader.vertexShader).toContain('vSeeThroughWorldY');
    expect(shader.vertexShader).toContain('instanceMatrix');
    expect(shader.fragmentShader).toContain('vSeeThroughWorldY > uPlayerHeadY');
    expect(shader.fragmentShader).not.toContain('ST_HIGHP');
  });

  it('実際の THREE.ShaderLib.lambert に対して vertex/fragment 間の varying 宣言が一致し不正マクロを含まない', () => {
    const uniforms = createSeeThroughUniforms();
    const mat = new THREE.MeshLambertMaterial();
    attachSeeThroughShader(mat, uniforms);
    const realShader = {
      uniforms: THREE.UniformsUtils.clone(THREE.ShaderLib.lambert.uniforms),
      vertexShader: THREE.ShaderLib.lambert.vertexShader,
      fragmentShader: THREE.ShaderLib.lambert.fragmentShader,
    };
    mat.onBeforeCompile(realShader as unknown as THREE.WebGLProgramParametersWithUniforms, {} as THREE.WebGLRenderer);
    const VARYING_WORLD_Y = 'varying float vSeeThroughWorldY;';
    expect(realShader.vertexShader).toContain(VARYING_WORLD_Y);
    expect(realShader.fragmentShader).toContain(VARYING_WORLD_Y);
    expect(realShader.vertexShader).not.toContain('ST_HIGHP');
    expect(realShader.fragmentShader).not.toContain('ST_HIGHP');
  });

  it('既存の onBeforeCompile（草の風・水面など）を消さずにチェーンし、キャッシュキーも区別する', () => {
    const uniforms = createSeeThroughUniforms();
    const mat = new THREE.MeshLambertMaterial();
    /**
     * 先に登録された差し込み（草の風揺れの代わり）
     * @param shader コンパイル前のシェーダ
     */
    mat.onBeforeCompile = (shader) => {
      shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n// WIND');
    };
    /**
     * 先に登録されたキャッシュキー
     * @returns キャッシュキー
     */
    mat.customProgramCacheKey = () => 'grass-wind';
    attachSeeThroughShader(mat, uniforms);
    const shader = fakeShader();
    mat.onBeforeCompile(shader as unknown as THREE.WebGLProgramParametersWithUniforms, {} as THREE.WebGLRenderer);
    expect(shader.vertexShader).toContain('// WIND');
    expect(shader.fragmentShader).toContain('discard');
    expect(mat.customProgramCacheKey()).toContain('grass-wind');
    expect(mat.customProgramCacheKey()).toContain('see-through');
  });

  it('共有キャッシュ済みマテリアルへ別セッションの uniforms で再アタッチすると新しい uniforms へ切り替わる', () => {
    const uniforms1 = createSeeThroughUniforms();
    uniforms1.uOccludedFactor.value = 0.0;
    const uniforms2 = createSeeThroughUniforms();
    uniforms2.uOccludedFactor.value = 0.9;

    const mat = new THREE.MeshLambertMaterial();
    attachSeeThroughShader(mat, uniforms1);
    attachSeeThroughShader(mat, uniforms2);

    const shader = fakeShader();
    mat.onBeforeCompile(shader as unknown as THREE.WebGLProgramParametersWithUniforms, {} as THREE.WebGLRenderer);
    expect((shader.uniforms.uOccludedFactor as { value: number }).value).toBeCloseTo(0.9, 5);
  });

  it('Three.js ShaderChunk 展開後の GLSL で #include 漏れ・varying 不一致・uniform 未バインドが無いことを検証できる', () => {
    const uniforms = createSeeThroughUniforms();
    for (const libName of ['lambert', 'basic'] as const) {
      const mat = libName === 'lambert' ? new THREE.MeshLambertMaterial() : new THREE.MeshBasicMaterial();
      attachSeeThroughShader(mat, uniforms);
      const lib = THREE.ShaderLib[libName];
      const shader = {
        uniforms: THREE.UniformsUtils.clone(lib.uniforms),
        vertexShader: lib.vertexShader,
        fragmentShader: lib.fragmentShader,
      };
      mat.onBeforeCompile(shader as unknown as THREE.WebGLProgramParametersWithUniforms, {} as THREE.WebGLRenderer);

      /**
       * Three.js の #include チャンクを再帰展開する
       * @param src シェーダ文字列
       * @returns 展開済み GLSL 文字列
       */
      const resolveIncludes = (src: string): string =>
        src.replace(/#include <(\w+)>/g, (_, name: string) => {
          const chunk = THREE.ShaderChunk[name as keyof typeof THREE.ShaderChunk];
          return chunk ? resolveIncludes(chunk) : `#include <${name}>`;
        });
      const expandedVert = resolveIncludes(shader.vertexShader);
      const expandedFrag = resolveIncludes(shader.fragmentShader);

      const VARYING_WORLD_Y = 'varying float vSeeThroughWorldY;';
      expect(expandedVert).not.toMatch(/#include </);
      expect(expandedFrag).not.toMatch(/#include </);
      expect(expandedVert).toContain(VARYING_WORLD_Y);
      expect(expandedFrag).toContain(VARYING_WORLD_Y);
      expect(expandedVert).toContain('vSeeThroughWorldY = (modelMatrix * seeThroughWorld).y;');
      expect(shader.uniforms.uPlayerScreenPos).toBe(uniforms.uPlayerScreenPos);
      expect(shader.uniforms.uPlayerDepth).toBe(uniforms.uPlayerDepth);
      expect(shader.uniforms.uPlayerHeadY).toBe(uniforms.uPlayerHeadY);
    }
  });
});
