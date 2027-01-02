import * as THREE from 'three';
import { canopySliceRadius, PARK_TREE_CANOPY_BASE, type ParkTreePlacement } from '../../domain/placement/parkTrees';
import { IN_SHADOW_BRIGHTNESS, type ShadowField } from '../../domain/placement/projectedShadow';
import { attachShellWindShader, type ShellSway, type WindUniform } from '../geometry/ShellWindShader';

/**
 * 公園の木の描画（visual_update_daytime_tokyo.md §7.2）
 *
 * 草と同じシェル方式で、樹冠を高さ方向の水平な断面（葉の塊の抜きテクスチャ）の重なりで描く。
 * 幹は十字の板 2 枚。1 チャンクの木をまとめて InstancedMesh 1 個（1 ドローコール）にする。
 */

/** 樹冠の断面の枚数 */
export const TREE_CANOPY_LAYERS = 8;
/** 遠くの木で描く断面（上から順。輪郭が変わらないよう、最も太い断面を残す） */
const FAR_CANOPY_LAYERS: readonly number[] = [7, 6, 4, 2];
/** 断面を間引き始める、カメラから木のまとまりまでの距離 [m] */
const FAR_TREE_DISTANCE = 60;
/** 断面テクスチャ 1 枚の一辺 [px] */
export const TREE_TEXTURE_CELL = 64;
/** 断面テクスチャのコマ数（樹冠の断面 + 幹） */
export const TREE_TEXTURE_CELLS = TREE_CANOPY_LAYERS + 1;
/** 幹の板の半幅（樹冠の半径に対する比） */
const TRUNK_HALF_WIDTH = 0.07;
/** 樹冠の上端の揺れ幅（樹冠の半径に対する比） */
const CANOPY_SWAY_AMP = 0.035;

/** 葉の暗い色・明るい色（sRGB 0..255） */
const LEAF_DARK = [52, 86, 40] as const;
const LEAF_LIGHT = [145, 180, 72] as const;
/** 幹の色（sRGB 0..255） */
const TRUNK_RGB = [92, 74, 58] as const;

/**
 * 格子点の決定論的な乱数
 * @param x 格子 X
 * @param y 格子 Y
 * @param s コマ番号
 * @returns 0..1
 */
function latticeHash(x: number, y: number, s: number): number {
  let h = Math.imul(x | 0, 0x27d4eb2d) ^ Math.imul(y | 0, 0x165667b1) ^ Math.imul(s | 0, 0x9e3779b1);
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/**
 * 値ノイズ（格子間を smoothstep で補間）
 * @param x 位置 X（格子単位）
 * @param y 位置 Y（格子単位）
 * @param s コマ番号
 * @returns 0..1
 */
function valueNoise(x: number, y: number, s: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const sx = fx * fx * (3 - 2 * fx);
  const sy = fy * fy * (3 - 2 * fy);
  const a = latticeHash(ix, iy, s);
  const b = latticeHash(ix + 1, iy, s);
  const c = latticeHash(ix, iy + 1, s);
  const d = latticeHash(ix + 1, iy + 1, s);
  return (a + (b - a) * sx) * (1 - sy) + (c + (d - c) * sx) * sy;
}

/**
 * 葉の塊の濃さ（2 オクターブの値ノイズ）
 * @param px コマ内の X [px]
 * @param py コマ内の Y [px]
 * @param s コマ番号
 * @returns 0..1
 */
function leafDensity(px: number, py: number, s: number): number {
  return 0.6 * valueNoise(px / 11, py / 11, s) + 0.4 * valueNoise(px / 4.5, py / 4.5, s + 50);
}

/**
 * 葉の色
 * @param k 明るさ（0 = 暗い葉、1 = 明るい葉）
 * @returns RGB（0..255）
 */
function leafColor(k: number): [number, number, number] {
  const [r, g, b] = LEAF_DARK.map((dark, i) => Math.round(dark + (LEAF_LIGHT[i] - dark) * k));
  return [r, g, b];
}

/**
 * 樹冠の断面 1 コマの 1 画素（円の内側で、縁ほど葉の塊がまばらになる）
 * @param px コマ内の X [px]
 * @param py コマ内の Y [px]
 * @param s コマ番号
 * @returns RGBA（0..255）
 */
function canopyPixel(px: number, py: number, s: number): [number, number, number, number] {
  const half = TREE_TEXTURE_CELL / 2;
  const d = Math.hypot(px + 0.5 - half, py + 0.5 - half) / half;
  const n = leafDensity(px, py, s);
  const edge = Math.min(1, Math.max(0, (d - 0.6) / 0.4));
  const threshold = 0.12 + 0.5 * edge * edge * (3 - 2 * edge);
  const height = s / (TREE_CANOPY_LAYERS - 1);
  // 層をまたぐ大きな葉の塊に、既存の葉密度による細かな陰影を重ねる。
  const cluster = valueNoise(px / 15, py / 15, 121) - 0.5;
  const k = Math.min(1, Math.max(0, (n - 0.5) * 1.55 + cluster * 0.98 + height * 0.43 + 0.35 - 0.24 * d));
  return [...leafColor(k), d <= 1 && n > threshold ? 255 : 0];
}

/**
 * 断面テクスチャの画素（横に樹冠の断面 8 コマ + 幹 1 コマ）
 * @returns RGBA 画素列（幅 64 × 9、高さ 64）
 */
export function createTreeTextureData(): Uint8Array<ArrayBuffer> {
  const w = TREE_TEXTURE_CELL * TREE_TEXTURE_CELLS;
  const data = new Uint8Array(w * TREE_TEXTURE_CELL * 4);
  for (let py = 0; py < TREE_TEXTURE_CELL; py++) {
    for (let x = 0; x < w; x++) {
      const s = Math.floor(x / TREE_TEXTURE_CELL);
      const px = x % TREE_TEXTURE_CELL;
      const o = (py * w + x) * 4;
      if (s < TREE_CANOPY_LAYERS) {
        data.set(canopyPixel(px, py, s), o);
      } else {
        // 幹のコマは全面を幹の色にする（板の幅はジオメトリで決める）
        data.set([TRUNK_RGB[0], TRUNK_RGB[1], TRUNK_RGB[2], 255], o);
      }
    }
  }
  return data;
}

let sharedTreeTexture: THREE.DataTexture | null = null;

/**
 * 断面テクスチャ（全チャンク共有）
 * @returns テクスチャ
 */
export function getTreeTexture(): THREE.DataTexture {
  if (sharedTreeTexture) return sharedTreeTexture;
  const tex = new THREE.DataTexture(
    createTreeTextureData(),
    TREE_TEXTURE_CELL * TREE_TEXTURE_CELLS,
    TREE_TEXTURE_CELL,
    THREE.RGBAFormat,
  );
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.LinearFilter;
  // 抜きが遠景で痩せないようミップマップは使わない
  tex.minFilter = THREE.LinearFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  sharedTreeTexture = tex;
  return tex;
}

/** ジオメトリを組み立てる頂点列 */
interface TreeGeometryArrays {
  pos: number[];
  uv: number[];
  col: number[];
  shellT: number[];
  index: number[];
}

/**
 * 四角形 1 枚を足す
 * @param g 頂点列
 * @param corners 4 隅の座標（反時計回り）
 * @param cell テクスチャのコマ番号
 * @param shade 明るさ
 * @param t 揺れの高さ比
 */
function pushQuad(g: TreeGeometryArrays, corners: number[][], cell: number, shade: number, t: number): void {
  const base = g.pos.length / 3;
  const u0 = cell / TREE_TEXTURE_CELLS;
  const u1 = (cell + 1) / TREE_TEXTURE_CELLS;
  for (const c of corners) g.pos.push(c[0], c[1], c[2]);
  g.uv.push(u0, 0, u1, 0, u1, 1, u0, 1);
  for (let k = 0; k < 4; k++) {
    g.col.push(shade, shade, shade);
    g.shellT.push(t);
  }
  g.index.push(base, base + 1, base + 2, base, base + 2, base + 3);
}

/**
 * 幹を十字の板 2 枚で足す（樹冠の中まで少し差し込む）
 * @param g 頂点列
 */
function pushTrunk(g: TreeGeometryArrays): void {
  const top = PARK_TREE_CANOPY_BASE + 0.1;
  const w = TRUNK_HALF_WIDTH;
  pushQuad(
    g,
    [
      [-w, 0, 0],
      [w, 0, 0],
      [w, top, 0],
      [-w, top, 0],
    ],
    TREE_CANOPY_LAYERS,
    0.75,
    0,
  );
  pushQuad(
    g,
    [
      [0, 0, -w],
      [0, 0, w],
      [0, top, w],
      [0, top, -w],
    ],
    TREE_CANOPY_LAYERS,
    0.75,
    0,
  );
}

/**
 * 木 1 本分のジオメトリ（半径 1・高さ 1 の単位。インスタンス行列で樹冠の半径・木の高さへ拡大する）
 * 描く順番の表には、断面 8 枚の並びの後ろに、遠くで使う 4 枚の並びを続けて入れる（頂点は共用する）
 * @param withTrunk 幹を含めるか
 * @returns ジオメトリ
 */
export function createTreeGeometry(withTrunk = true): THREE.BufferGeometry {
  const g: TreeGeometryArrays = { pos: [], uv: [], col: [], shellT: [], index: [] };
  if (withTrunk) pushTrunk(g);
  // 樹冠: 下から上へ水平な断面（下ほど暗く、断面の半径は楕円体）
  for (let l = 0; l < TREE_CANOPY_LAYERS; l++) {
    const t = l / (TREE_CANOPY_LAYERS - 1);
    const y = PARK_TREE_CANOPY_BASE + (1 - PARK_TREE_CANOPY_BASE) * t;
    const r = canopySliceRadius(t);
    pushQuad(
      g,
      [
        [-r, y, r],
        [r, y, r],
        [r, y, -r],
        [-r, y, -r],
      ],
      l,
      0.55 + 0.45 * t,
      t,
    );
  }
  // 見下ろすと上の断面が手前になる。手前から描いて、隠れる葉を塗らない（幹は最後）
  const quads = Array.from({ length: g.index.length / 6 }, (_, i) => g.index.slice(i * 6, i * 6 + 6));
  const canopyStart = quads.length - TREE_CANOPY_LAYERS;
  const far = [...FAR_CANOPY_LAYERS.map((l) => quads[canopyStart + l]), ...quads.slice(0, canopyStart).reverse()];
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(g.pos, 3));
  // 断面も幹も上向きの法線にして、太陽の当たり方を樹冠全体でそろえる
  const normal = new Float32Array(g.pos.length);
  for (let i = 1; i < normal.length; i += 3) normal[i] = 1;
  geo.setAttribute('normal', new THREE.BufferAttribute(normal, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(g.uv, 2));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(g.col, 3));
  geo.setAttribute('aShellT', new THREE.Float32BufferAttribute(g.shellT, 1));
  geo.setIndex([...quads.reverse(), ...far].flat());
  geo.setDrawRange(0, g.index.length);
  return geo;
}

/** 樹冠の揺れ（草よりゆっくり小さく、上ほど大きい） */
const CANOPY_SWAY: ShellSway = {
  phaseX: 0.07,
  phaseZ: 0.09,
  speed: 0.9,
  amp: CANOPY_SWAY_AMP,
  zRatio: 0.8,
  cacheKey: 'park-tree-canopy',
};

const treeMaterialCache = new WeakMap<WindUniform, THREE.MeshLambertMaterial>();

/**
 * 風 uniform ごとに 1 個の木のマテリアルを共有して返す
 * @param windUniform 共有経過時間 uniform
 * @returns マテリアル
 */
export function getParkTreeMaterial(windUniform: WindUniform): THREE.MeshLambertMaterial {
  let mat = treeMaterialCache.get(windUniform);
  if (!mat) {
    mat = new THREE.MeshLambertMaterial({
      map: getTreeTexture(),
      vertexColors: true,
      alphaTest: 0.5,
      side: THREE.DoubleSide,
    });
    attachShellWindShader(mat, windUniform, CANOPY_SWAY);
    treeMaterialCache.set(windUniform, mat);
  }
  return mat;
}

/** 葉の色のばらつき（濃い緑・黄みの緑） */
const TINT_DEEP = new THREE.Color(0.88, 1, 0.9);
const TINT_WARM = new THREE.Color(1.06, 1.03, 0.86);

const cameraPositionTmp = new THREE.Vector3();

/**
 * 描く直前に、カメラからの距離で断面の枚数（8 枚・4 枚）を選ぶ
 * @param mesh 木のメッシュ
 */
function attachFarLayers(mesh: THREE.InstancedMesh): void {
  const { geometry } = mesh;
  const nearCount = geometry.drawRange.count;
  const farCount = (geometry.index?.count ?? 0) - nearCount;
  mesh.computeBoundingBox();
  /**
   * 描く範囲を選ぶ
   * @param _renderer レンダラー
   * @param _scene シーン
   * @param camera 描画カメラ
   */
  mesh.onBeforeRender = (_renderer, _scene, camera) => {
    const distance =
      mesh.boundingBox?.distanceToPoint(cameraPositionTmp.setFromMatrixPosition(camera.matrixWorld)) ?? 0;
    if (distance > FAR_TREE_DISTANCE) geometry.setDrawRange(nearCount, farCount);
    else geometry.setDrawRange(0, nearCount);
  };
}

/**
 * 公園の木（1 チャンク分を InstancedMesh 1 個に）
 * 樹冠は自機を隠しうるため透かし窓の遮蔽判定の対象のままにする。
 * @param trees 木の配置（shade は木ごとの明るさ。省略時は 1）
 * @param windUniform 共有経過時間 uniform
 * @param shadowField 建物・高架の影の場（影の中の木を暗くする）
 * @param withTrunk 幹を描くか（森の内側の木は、幹が見えないので省く）
 * @returns InstancedMesh（0 本なら null）
 */
export function buildParkTreeMesh(
  trees: ReadonlyArray<ParkTreePlacement & { shade?: number }>,
  windUniform: WindUniform,
  shadowField?: ShadowField,
  withTrunk = true,
): THREE.InstancedMesh | null {
  if (trees.length === 0) return null;
  const inst = new THREE.InstancedMesh(createTreeGeometry(withTrunk), getParkTreeMaterial(windUniform), trees.length);
  inst.name = 'parkTreeCanopy';
  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  trees.forEach((t, i) => {
    dummy.position.set(t.x, t.z, t.y);
    dummy.rotation.set(0, t.rotationRad, 0);
    dummy.scale.set(t.canopyRadius, t.height, t.canopyRadius);
    dummy.updateMatrix();
    inst.setMatrixAt(i, dummy.matrix);
    color
      .copy(TINT_DEEP)
      .lerp(TINT_WARM, t.tint)
      .multiplyScalar(t.shade ?? 1);
    if (shadowField?.isShadowedAt(t.x, t.y)) color.multiplyScalar(IN_SHADOW_BRIGHTNESS);
    inst.setColorAt(i, color);
  });
  inst.instanceMatrix.needsUpdate = true;
  if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
  inst.computeBoundingSphere();
  attachFarLayers(inst);
  return inst;
}
