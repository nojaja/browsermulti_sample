import type * as THREE from 'three';

/** 差し込み対象のチャンクをすべて持つ頂点シェーダ */
export const VERTEX_SOURCE = `#include <common>
void main() {
#include <begin_vertex>
#include <project_vertex>
}`;

/** 差し込み対象のチャンクをすべて持つフラグメントシェーダ */
export const FRAGMENT_SOURCE = `#include <common>
void main() {
#include <color_fragment>
#include <emissivemap_fragment>
#include <lights_fragment_end>
#include <opaque_fragment>
}`;

/** コンパイル前のシェーダのうち、差し込みが触る部分 */
export interface ShaderParts {
  uniforms: Record<string, THREE.IUniform>;
  vertexShader: string;
  fragmentShader: string;
}

/**
 * マテリアルの onBeforeCompile を通した後のシェーダを返す
 * @param material 対象マテリアル
 * @param vertexShader 元の頂点シェーダ
 * @param fragmentShader 元のフラグメントシェーダ
 * @returns 差し込み後のシェーダ
 */
export function compileShader(
  material: THREE.Material,
  vertexShader = VERTEX_SOURCE,
  fragmentShader = FRAGMENT_SOURCE,
): ShaderParts {
  const shader: ShaderParts = { uniforms: {}, vertexShader, fragmentShader };
  material.onBeforeCompile(shader as unknown as THREE.WebGLProgramParametersWithUniforms, {} as THREE.WebGLRenderer);
  return shader;
}
