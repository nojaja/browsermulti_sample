import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { applyWallTileRepeat } from '../../../src/map/shaders/RetainingWallShader';

const SOURCE = 'uv_pars\n#include <map_pars_fragment>\nvoid main() {\n#include <map_fragment>\n}';

/**
 * マテリアルのシェーダ差し込みを実行する
 * @param material マテリアル
 * @returns 差し込み後のシェーダ
 */
function compile(material: THREE.Material): { uniforms: Record<string, THREE.IUniform>; fragmentShader: string } {
  const shader = { uniforms: {} as Record<string, THREE.IUniform>, vertexShader: '', fragmentShader: SOURCE };
  material.onBeforeCompile(shader as unknown as THREE.WebGLProgramParametersWithUniforms, {} as THREE.WebGLRenderer);
  return shader;
}

describe('applyWallTileRepeat: アトラスの 1 区画の繰り返し', () => {
  it('擁壁の範囲を渡し、絵柄の読み取りをすべて折り返した UV に置き換える', () => {
    const material = new THREE.MeshLambertMaterial();
    applyWallTileRepeat(material, { u0: 0.1, v0: 0.2, u1: 0.3, v1: 0.4 });
    const { uniforms, fragmentShader } = compile(material);
    expect((uniforms.uWallTileRect.value as THREE.Vector4).toArray()).toEqual([0.1, 0.2, 0.3, 0.4]);
    const [head, body] = fragmentShader.split('void main() {');
    expect(head.indexOf('uv_pars')).toBeLessThan(head.indexOf('#include <map_pars_fragment>'));
    expect(head.indexOf('#include <map_pars_fragment>')).toBeLessThan(head.indexOf('vec2 wallTileUv()'));
    expect(head).toContain('mix(uWallTileRect.xy, uWallTileRect.zw, clamp(fract(vMapUv), 0.001, 0.999))');
    expect(body).toContain('texture2D( map, wallTileUv() )');
    expect(body).not.toContain('vMapUv');
    expect(body).not.toContain('#include');
    expect(material.customProgramCacheKey()).toContain('wallTileRepeat');
  });

  it('同じマテリアルへ 2 度適用しても関数は 1 つだけで、範囲は新しい値になる', () => {
    const material = new THREE.MeshLambertMaterial();
    applyWallTileRepeat(material, { u0: 0, v0: 0, u1: 1, v1: 1 });
    applyWallTileRepeat(material, { u0: 0.5, v0: 0.6, u1: 0.7, v1: 0.8 });
    const { uniforms, fragmentShader } = compile(material);
    expect(fragmentShader.split('vec2 wallTileUv()')).toHaveLength(2);
    expect((uniforms.uWallTileRect.value as THREE.Vector4).toArray()).toEqual([0.5, 0.6, 0.7, 0.8]);
  });
});
