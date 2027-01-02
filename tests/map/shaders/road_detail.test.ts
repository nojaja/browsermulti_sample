import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import {
  applyRoadDetail,
  generateRoadDetailData,
  getRoadDetailTexture,
  ROAD_DETAIL_SIZE,
  ROAD_PATCH_THRESHOLD,
  ROAD_STAIN_THRESHOLD,
} from '../../../src/map/shaders/RoadDetailShader';

/**
 * チャンネル c の (x, y) の値
 * @param d RGBA データ
 * @param size 一辺
 * @param x X
 * @param y Y
 * @param c チャンネル
 * @returns 値
 */
function at(d: Uint8Array, size: number, x: number, y: number, c: number): number {
  return d[(y * size + x) * 4 + c];
}

/**
 * Lambert のシェーダ一式に onBeforeCompile を適用した結果
 * @param mat マテリアル
 * @returns 差し込み後のシェーダ
 */
function compiled(mat: THREE.Material): {
  vertexShader: string;
  fragmentShader: string;
  uniforms: Record<string, unknown>;
} {
  const shader = {
    vertexShader: THREE.ShaderLib.lambert.vertexShader,
    fragmentShader: THREE.ShaderLib.lambert.fragmentShader,
    uniforms: {} as Record<string, unknown>,
  };
  mat.onBeforeCompile(shader as unknown as THREE.WebGLProgramParametersWithUniforms, {} as THREE.WebGLRenderer);
  return shader;
}

// visual_update_daytime_tokyo_spec §4.1
describe('generateRoadDetailData（路面ディテールのタイルテクスチャ）', () => {
  const size = ROAD_DETAIL_SIZE;
  const data = generateRoadDetailData();

  it('一辺 256 の RGBA で、毎回同じ内容（決定論的）', () => {
    expect(size).toBe(256);
    expect(data).toHaveLength(size * size * 4);
    expect(generateRoadDetailData()).toEqual(data);
  });

  it('各チャンネルの平均はほぼ中央、アルファは不透明', () => {
    for (const c of [0, 1, 2]) {
      let sum = 0;
      for (let i = c; i < data.length; i += 4) sum += data[i];
      const mean = sum / (size * size);
      expect(mean).toBeGreaterThan(90);
      expect(mean).toBeLessThan(165);
    }
    for (let i = 3; i < data.length; i += 4) expect(data[i]).toBe(255);
  });

  it('上下左右がつながる（端と反対側の端の差が、内部の隣接差と同程度）', () => {
    for (const c of [0, 1, 2]) {
      let seam = 0;
      let inner = 0;
      for (let k = 0; k < size; k++) {
        seam += Math.abs(at(data, size, size - 1, k, c) - at(data, size, 0, k, c));
        seam += Math.abs(at(data, size, k, size - 1, c) - at(data, size, k, 0, c));
        inner += Math.abs(at(data, size, size / 2, k, c) - at(data, size, size / 2 + 1, k, c));
        inner += Math.abs(at(data, size, k, size / 2, c) - at(data, size, k, size / 2 + 1, c));
      }
      expect(seam).toBeLessThan(inner * 1.6 + size);
    }
  });

  it.each([
    ['補修跡（G）', 1, ROAD_PATCH_THRESHOLD],
    ['汚れ（B）', 2, ROAD_STAIN_THRESHOLD],
  ])('%s が閾値を超える割合は数 % 〜 20%', (_label, c, threshold) => {
    let n = 0;
    for (let i = c; i < data.length; i += 4) if (data[i] / 255 > threshold) n++;
    const ratio = n / (size * size);
    expect(ratio).toBeGreaterThan(0.02);
    expect(ratio).toBeLessThan(0.2);
  });
});

describe('applyRoadDetail（路面マテリアルへの差し込み）', () => {
  it('テクスチャは 1 枚を共有し、繰り返し・ミップマップ付き', () => {
    const tex = getRoadDetailTexture();
    expect(getRoadDetailTexture()).toBe(tex);
    expect(tex.wrapS).toBe(THREE.RepeatWrapping);
    expect(tex.wrapT).toBe(THREE.RepeatWrapping);
    expect(tex.generateMipmaps).toBe(true);
    expect(tex.minFilter).toBe(THREE.LinearMipmapLinearFilter);
  });

  it('粒だけ（Low）: ワールド座標 UV で 1 回だけ引き、ムラ・きらめきは入らない', () => {
    const mat = new THREE.MeshLambertMaterial();
    applyRoadDetail(mat, { grain: true, mottle: false, sparkle: false });
    const s = compiled(mat);
    expect(s.vertexShader).toContain('vRoadUv');
    expect(s.fragmentShader).toContain('uRoadDetail');
    expect(s.fragmentShader.match(/texture2D\(\s*uRoadDetail/g)).toHaveLength(1);
    expect(s.fragmentShader).not.toContain('ROAD_MOTTLE');
    expect(s.fragmentShader).not.toContain('ROAD_SPARKLE');
    expect(s.uniforms.uRoadDetail).toEqual({ value: getRoadDetailTexture() });
  });

  it('すべて有効（High）: フェッチは 2 回まで、ムラ・きらめきが入る', () => {
    const mat = new THREE.MeshLambertMaterial();
    applyRoadDetail(mat, { grain: true, mottle: true, sparkle: true });
    const s = compiled(mat);
    expect(s.fragmentShader.match(/texture2D\(\s*uRoadDetail/g)).toHaveLength(2);
    expect(s.fragmentShader).toContain('ROAD_MOTTLE');
    expect(s.fragmentShader).toContain('ROAD_SPARKLE');
  });

  it('すべて無効なら何も差し込まない', () => {
    const mat = new THREE.MeshLambertMaterial();
    const before = mat.customProgramCacheKey();
    applyRoadDetail(mat, { grain: false, mottle: false, sparkle: false });
    const s = compiled(mat);
    expect(s.fragmentShader).not.toContain('uRoadDetail');
    expect(mat.customProgramCacheKey()).toBe(before);
  });

  it('プログラムのキャッシュキーは組み合わせごとに共有し、組み合わせが違えば別になる', () => {
    const a = new THREE.MeshLambertMaterial();
    const b = new THREE.MeshLambertMaterial({ color: 0x123456 });
    const c = new THREE.MeshLambertMaterial();
    applyRoadDetail(a, { grain: true, mottle: true, sparkle: false });
    applyRoadDetail(b, { grain: true, mottle: true, sparkle: false });
    applyRoadDetail(c, { grain: true, mottle: false, sparkle: false });
    expect(a.customProgramCacheKey()).toBe(b.customProgramCacheKey());
    expect(a.customProgramCacheKey()).not.toBe(c.customProgramCacheKey());
  });

  it('既存の onBeforeCompile を壊さずにつなぐ', () => {
    const mat = new THREE.MeshLambertMaterial();
    let called = false;
    /** 既存の差し込み（呼ばれたことを記録する） */
    mat.onBeforeCompile = () => {
      called = true;
    };
    applyRoadDetail(mat, { grain: true, mottle: false, sparkle: false });
    compiled(mat);
    expect(called).toBe(true);
  });
});
