import * as THREE from 'three';

const texturedMatCache = new WeakMap<THREE.Texture, Map<string, THREE.MeshLambertMaterial>>();
const nullTexMatCache = new Map<string, THREE.MeshLambertMaterial>();

/**
 * テクスチャ・頂点カラー付き Lambert マテリアルを新規生成する（非キャッシュ版）
 * @param tex テクスチャ
 * @param extra 追加オプション
 * @returns マテリアル
 */
export function createTexturedMat(
  tex: THREE.Texture | null,
  extra: THREE.MeshLambertMaterialParameters = {},
): THREE.MeshLambertMaterial {
  return new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, map: tex, ...extra });
}

/**
 * テクスチャ・頂点カラー付き Lambert マテリアルをキャッシュ共有で取得または生成する
 * @param tex テクスチャ
 * @param extra 追加オプション
 * @returns 共有マテリアル
 */
export function makeTexturedMat(
  tex: THREE.Texture | null,
  extra: THREE.MeshLambertMaterialParameters = {},
): THREE.MeshLambertMaterial {
  // 追加オプションは数値と真偽値だけなので、そのまま文字列にして鍵にする
  const key = JSON.stringify(extra);
  if (!tex) {
    let mat = nullTexMatCache.get(key);
    if (!mat) {
      mat = createTexturedMat(null, extra);
      nullTexMatCache.set(key, mat);
    }
    return mat;
  }
  let byKey = texturedMatCache.get(tex);
  if (!byKey) {
    byKey = new Map();
    texturedMatCache.set(tex, byKey);
  }
  let mat = byKey.get(key);
  if (!mat) {
    mat = createTexturedMat(tex, extra);
    byKey.set(key, mat);
  }
  return mat;
}
