import * as THREE from 'three';

export interface SpriteStackGeometryOptions {
  sliceW: number;
  sliceH: number;
  sliceCount: number;
  widthMeters: number;
  lengthMeters: number;
  heightMeters: number;
  yBase?: number;
}

/**
 * スプライトスタックジオメトリ生成
 *
 * 水平スライスシート用の 3D ワールド空間 Z 積層 BufferGeometry を生成する。
 * 透視投影カメラの放射状パースと数学的に一致する 2.5D 立体表現を実現するため
 * （各スライスを yBase + i * Δz に配置し、画像下端が +X 軸、右端が -Z 軸に一致する）。
 * @param opts ジオメトリ生成オプション
 * @returns 生成された 3D 積層 BufferGeometry
 */
export function createSpriteStackGeometry(opts: SpriteStackGeometryOptions): THREE.BufferGeometry {
  const { sliceCount, widthMeters, lengthMeters, heightMeters, yBase = 0 } = opts;
  const stepY = sliceCount > 1 ? heightMeters / sliceCount : heightMeters;

  const positions = new Float32Array(sliceCount * 4 * 3);
  const normals = new Float32Array(sliceCount * 4 * 3);
  const uvs = new Float32Array(sliceCount * 4 * 2);
  const indices: number[] = [];

  const hw = widthMeters * 0.5;
  const hl = lengthMeters * 0.5;
  const uvEps = 0.0005 / Math.max(1, sliceCount);

  for (let i = 0; i < sliceCount; i++) {
    const y = yBase + i * stepY;
    const u0 = i / sliceCount + uvEps;
    const u1 = (i + 1) / sliceCount - uvEps;

    // 4頂点 (ローカル座標: +X=前方, +Z=右側, +Y=上)
    // v=1 (画像上端=後方=-X), v=0 (画像下端=前方=+X)
    // u=0 (画像左端=右側=+Z), u=1 (画像右端=左側=-Z)
    const vBase = i * 4;
    const pBase = vBase * 3;
    const tBase = vBase * 2;

    // 0: 後方・右 (u0, v=1)
    positions[pBase + 0] = -hl;
    positions[pBase + 1] = y;
    positions[pBase + 2] = hw;
    uvs[tBase + 0] = u0;
    uvs[tBase + 1] = 1;

    // 1: 後方・左 (u1, v=1)
    positions[pBase + 3] = -hl;
    positions[pBase + 4] = y;
    positions[pBase + 5] = -hw;
    uvs[tBase + 2] = u1;
    uvs[tBase + 3] = 1;

    // 2: 前方・右 (u0, v=0)
    positions[pBase + 6] = hl;
    positions[pBase + 7] = y;
    positions[pBase + 8] = hw;
    uvs[tBase + 4] = u0;
    uvs[tBase + 5] = 0;

    // 3: 前方・左 (u1, v=0)
    positions[pBase + 9] = hl;
    positions[pBase + 10] = y;
    positions[pBase + 11] = -hw;
    uvs[tBase + 6] = u1;
    uvs[tBase + 7] = 0;

    for (let k = 0; k < 4; k++) {
      normals[pBase + k * 3 + 0] = 0;
      normals[pBase + k * 3 + 1] = 1;
      normals[pBase + k * 3 + 2] = 0;
    }

    indices.push(vBase + 0, vBase + 2, vBase + 1, vBase + 1, vBase + 2, vBase + 3);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeBoundingSphere();
  return geo;
}

/**
 * スプライトスタックマテリアル生成
 *
 * Sprite Stacking 用の標準マテリアル (NearestFilter + alphaTest + Zバッファ有効) を生成する。
 * ピクセルアートの輪郭を鮮明に保ちつつ正確な前後深度判定を行うため。
 * @param texture スライスシートテクスチャ
 * @returns 設定済みの MeshLambertMaterial
 */
export function createSpriteStackMaterial(texture: THREE.Texture): THREE.MeshLambertMaterial {
  return new THREE.MeshLambertMaterial({
    map: texture,
    alphaTest: 0.5,
    transparent: false,
    depthTest: true,
    depthWrite: true,
    side: THREE.DoubleSide,
  });
}
