import * as THREE from 'three';

/**
 * 既存の差し込み（透かし窓・草の風揺れ等）を残したまま、シェーダの差し込みを 1 つ足す
 * @param material 対象マテリアル
 * @param flag 二重適用を防ぐ userData のキー
 * @param cacheKey プログラムキャッシュキーに足す名前
 * @param inject 差し込み（対象のチャンクが無いシェーダでは何もしない）
 */
export function chainShaderInjection(
  material: THREE.Material,
  flag: string,
  cacheKey: string,
  inject: (shader: THREE.WebGLProgramParametersWithUniforms) => void,
): void {
  if (material.userData[flag]) return;
  material.userData[flag] = true;
  const prevOnBeforeCompile = material.onBeforeCompile.bind(material);
  // 既定のキーは「今の onBeforeCompile の文字列」なので、差し替える前の文字列を控える（どの差し込みも同じキーになるのを防ぐ）
  const prevHookSource = material.onBeforeCompile.toString();
  const prevCacheKey =
    material.customProgramCacheKey === THREE.Material.prototype.customProgramCacheKey
      ? () => prevHookSource
      : material.customProgramCacheKey.bind(material);
  /**
   * 既存の差し込みの後に足す
   * @param shader コンパイル前のシェーダ
   * @param renderer レンダラー
   */
  material.onBeforeCompile = (shader, renderer) => {
    prevOnBeforeCompile(shader, renderer);
    inject(shader);
  };
  /**
   * 差し込み版を別プログラムとしてキャッシュする
   * @returns プログラムキャッシュキー
   */
  material.customProgramCacheKey = () => `${prevCacheKey()}|${cacheKey}`;
  // 描画済み（コンパイル済み）のマテリアルにも反映する。v3 ワールドは地形・道路を先に描き、後から差し込むため必須
  material.needsUpdate = true;
}
