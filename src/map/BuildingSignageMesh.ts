/**
 * 渋谷・繁華街向けの壁面大型 LED ビジョン・縦長袖看板の描画メッシュ生成
 *
 * 1 チャンク 1 メッシュ（結合 BufferGeometry）で描画し、昼は鮮やかなカラー看板、
 * 夕方〜夜は時間帯の nightStrength に応じて自己発光するシェーダを共有マテリアルで適用する。
 */

import * as THREE from 'three';
import type { BuildingSignagePlacement } from '../domain/placement/buildingSignage';
import { chainShaderInjection } from './ShaderChain';

/** 看板の厚み（板を立体フレームに見せるため） [m] */
const SIGN_THICKNESS = 0.22;

/** 昼夜共有 uniform（0 = 昼、1 = 夜） */
const signageUniforms = { uSignageNight: { value: 0 } };

let sharedAtlasTex: THREE.CanvasTexture | null | undefined;
let sharedMaterial: THREE.MeshBasicMaterial | null = null;

/** LED ビジョンの架空デザイン定義（実在商標を避けた東京・渋谷風・高コントラスト） */
const LED_DESIGNS = [
  { bg: '#0c2440', accent: '#0284c7', sub: '#db2777', title: 'SHIBUYA', jp: 'シティビジョン' },
  { bg: '#3b0764', accent: '#be123c', sub: '#d97706', title: 'NEON 24', jp: 'ネオン横丁' },
  { bg: '#451a03', accent: '#b45309', sub: '#0369a1', title: 'TOKYO', jp: 'ビートスクエア' },
  { bg: '#064e3b', accent: '#047857', sub: '#ca8a04', title: 'CROSS', jp: 'スクランブル館' },
] as const;

/** 縦長袖看板の架空デザイン定義（8色バリエーション） */
const VERTICAL_DESIGNS = [
  { bg: '#b91c1c', border: '#fef08a', fg: '#ffffff', text: ['シ', 'ブ', 'ヤ', '館'] },
  { bg: '#1d4ed8', border: '#93c5fd', fg: '#ffffff', text: ['カ', 'フ', 'ェ', '音'] },
  { bg: '#facc15', border: '#111827', fg: '#111827', text: ['麺', '処', '東', '京'] },
  { bg: '#0f766e', border: '#99f6e4', fg: '#ffffff', text: ['薬', '＆', '雑', '貨'] },
  { bg: '#111827', border: '#f59e0b', fg: '#fef08a', text: ['B', 'A', 'R', '24'] },
  { bg: '#ea580c', border: '#ffedd5', fg: '#ffffff', text: ['焼', '肉', '横', '丁'] },
  { bg: '#f8fafc', border: '#0f172a', fg: '#0f172a', text: ['書', '店', '・', 'CD'] },
  { bg: '#be185d', border: '#fbcfe8', fg: '#ffffff', text: ['カ', 'ラ', 'オ', 'ケ'] },
] as const;

/**
 * サイネージの夜間発光強度を設定する（DayLook から同期）
 * @param strength 0（昼）〜 1（夜）
 */
export function setBuildingSignageNightStrength(strength: number): void {
  signageUniforms.uSignageNight.value = Math.max(0, Math.min(1, strength));
}

/**
 * 現在のサイネージ夜間発光強度を取得する
 * @returns 0〜1
 */
export function getBuildingSignageNightStrength(): number {
  return signageUniforms.uSignageNight.value;
}

/**
 * LED ビジョン 1 枚分をアトラス Canvas へ描く
 * @param ctx 2D コンテキスト
 * @param x 左上 X [px]
 * @param y 左上 Y [px]
 * @param w 幅 [px]
 * @param h 高さ [px]
 * @param d デザイン定義
 */
function drawLedDesign(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  d: (typeof LED_DESIGNS)[number],
): void {
  const grad = ctx.createLinearGradient(x, y, x + w, y + h);
  grad.addColorStop(0, d.bg);
  grad.addColorStop(0.55, d.accent);
  grad.addColorStop(1, d.sub);
  ctx.fillStyle = grad;
  ctx.fillRect(x, y, w, h);

  // LED ドット走査線
  ctx.fillStyle = 'rgba(0,0,0,0.16)';
  for (let ly = y; ly < y + h; ly += 4) ctx.fillRect(x, ly, w, 1);

  // 黒ベゼル＋白内枠で大型ディスプレイ感を強調
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 10;
  ctx.strokeRect(x + 5, y + 5, w - 10, h - 10);
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 3;
  ctx.strokeRect(x + 11, y + 11, w - 22, h - 22);

  // 文字
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 42px sans-serif';
  ctx.fillText(d.title, x + w * 0.5, y + h * 0.4);
  ctx.font = 'bold 26px sans-serif';
  ctx.fillStyle = '#fef9c3';
  ctx.fillText(d.jp, x + w * 0.5, y + h * 0.72);
}

/**
 * 縦長袖看板 1 枚分をアトラス Canvas へ描く
 * @param ctx 2D コンテキスト
 * @param x 左上 X [px]
 * @param y 左上 Y [px]
 * @param w 幅 [px]
 * @param h 高さ [px]
 * @param d デザイン定義
 */
function drawVerticalDesign(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  d: (typeof VERTICAL_DESIGNS)[number],
): void {
  ctx.fillStyle = d.bg;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = d.border;
  ctx.lineWidth = 6;
  ctx.strokeRect(x + 4, y + 4, w - 8, h - 8);

  ctx.fillStyle = d.fg;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const step = (h - 24) / d.text.length;
  ctx.font = `bold ${Math.round(Math.min(w * 0.62, step * 0.8))}px sans-serif`;
  for (let i = 0; i < d.text.length; i++) {
    ctx.fillText(d.text[i], x + w * 0.5, y + 12 + step * (i + 0.5));
  }
}

/**
 * サイネージ用プロシージャルアトラス（512×512）を初回のみ生成する
 * ブラウザ環境以外（Node.js テスト等）では null を返す
 * @returns CanvasTexture または null
 */
function getSignageAtlasTexture(): THREE.CanvasTexture | null {
  if (sharedAtlasTex !== undefined) return sharedAtlasTex;
  if (typeof document === 'undefined') {
    sharedAtlasTex = null;
    return null;
  }
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    sharedAtlasTex = null;
    return null;
  }
  // 上半分 (y: 0..256): LED ビジョン 2×2
  for (let i = 0; i < LED_DESIGNS.length; i++) {
    const col = i % 2;
    const row = Math.floor(i / 2);
    drawLedDesign(ctx, col * 256, row * 128, 256, 128, LED_DESIGNS[i]);
  }
  // 下半分 (y: 256..512): 縦長袖看板 8 列
  for (let i = 0; i < VERTICAL_DESIGNS.length; i++) {
    drawVerticalDesign(ctx, i * 64, 256, 64, 256, VERTICAL_DESIGNS[i]);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  sharedAtlasTex = tex;
  return tex;
}

/**
 * サイネージ共有マテリアル（昼は鮮やかな発色、夕方〜夜は自己発光して Bloom に乗る）
 * @returns MeshBasicMaterial
 */
export function getBuildingSignageMaterial(): THREE.MeshBasicMaterial {
  if (sharedMaterial) return sharedMaterial;
  const map = getSignageAtlasTexture();
  sharedMaterial = new THREE.MeshBasicMaterial({
    map: map ?? undefined,
    vertexColors: !map,
    side: THREE.DoubleSide,
  });
  chainShaderInjection(sharedMaterial, 'buildingSignageGlow', 'buildingSignageGlow', (shader) => {
    shader.uniforms.uSignageNight = signageUniforms.uSignageNight;
    shader.fragmentShader = `uniform float uSignageNight;\n${shader.fragmentShader}`.replace(
      '#include <dithering_fragment>',
      'gl_FragColor.rgb *= mix(0.68, 0.94, uSignageNight);\n#include <dithering_fragment>',
    );
  });
  return sharedMaterial;
}

/**
 * 配置記述子に対応するアトラス UV 領域を返す（Canvas 原点左上 → Three.js UV 原点左下）
 * @param s サイネージ配置記述子
 * @returns [u0, v0, u1, v1]
 */
function resolveSignUv(s: BuildingSignagePlacement): [number, number, number, number] {
  if (s.kind === 'led_vision' || s.kind === 'facade_banner') {
    const idx = ((s.variant % LED_DESIGNS.length) + LED_DESIGNS.length) % LED_DESIGNS.length;
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const u0 = col * 0.5;
    const u1 = u0 + 0.5;
    const v1 = 1.0 - row * 0.25;
    const v0 = v1 - 0.25;
    return [u0, v0, u1, v1];
  }
  const idx = ((s.variant % VERTICAL_DESIGNS.length) + VERTICAL_DESIGNS.length) % VERTICAL_DESIGNS.length;
  const u0 = idx / VERTICAL_DESIGNS.length;
  const u1 = u0 + 1 / VERTICAL_DESIGNS.length;
  return [u0, 0.0, u1, 0.5];
}

/**
 * サイネージの頂点 1 つをバッファへ追加する
 * @param pos 頂点座標出力先
 * @param uv UV 出力先
 * @param col 頂点カラー出力先
 * @param c ベースカラー
 * @param x X
 * @param z 高さ
 * @param y Y
 * @param u UV U
 * @param v UV V
 * @param mul 明度係数
 */
function appendSignVertex(
  pos: number[],
  uv: number[],
  col: number[],
  c: THREE.Color,
  x: number,
  z: number,
  y: number,
  u: number,
  v: number,
  mul = 1,
): void {
  pos.push(x, z, y);
  uv.push(u, v);
  col.push(c.r * mul, c.g * mul, c.b * mul);
}

/**
 * 壁に直交して突き出す両面袖看板ボックス（左右表示面＋先端・上下端）を追加する
 * @param pos 頂点座標出力先
 * @param uv UV 出力先
 * @param col 頂点カラー出力先
 * @param s サイネージ配置記述子
 */
function pushProjectingSignBox(pos: number[], uv: number[], col: number[], s: BuildingSignagePlacement): void {
  const nx = Math.cos(s.angleRad);
  const ny = Math.sin(s.angleRad);
  const hw = s.width * 0.5;
  const hd = (s.depth ?? 1.2) * 0.5;
  // 厚み方向（壁に平行）と突き出し方向（壁に直交）
  const wx = ny * hw;
  const wy = -nx * hw;
  const dx = nx * hd;
  const dy = ny * hd;
  const c = new THREE.Color(s.colorHex);
  const [u0, v0, u1, v1] = resolveSignUv(s);

  /**
   * 四角形を 2 三角形で追加する
   * @param p0 左下
   * @param p1 右下
   * @param p2 右上
   * @param p3 左上
   * @param mul 明度係数
   */
  const quad = (
    p0: [number, number, number],
    p1: [number, number, number],
    p2: [number, number, number],
    p3: [number, number, number],
    mul = 1,
  ): void => {
    appendSignVertex(pos, uv, col, c, p0[0], p0[1], p0[2], u0, v0, mul);
    appendSignVertex(pos, uv, col, c, p1[0], p1[1], p1[2], u1, v0, mul);
    appendSignVertex(pos, uv, col, c, p2[0], p2[1], p2[2], u1, v1, mul);
    appendSignVertex(pos, uv, col, c, p0[0], p0[1], p0[2], u0, v0, mul);
    appendSignVertex(pos, uv, col, c, p2[0], p2[1], p2[2], u1, v1, mul);
    appendSignVertex(pos, uv, col, c, p3[0], p3[1], p3[2], u0, v1, mul);
  };

  // 壁側 (back) と先端側 (front)
  const bl: [number, number, number] = [s.x - dx - wx, s.zBottom, s.y - dy - wy];
  const br: [number, number, number] = [s.x - dx + wx, s.zBottom, s.y - dy + wy];
  const fl: [number, number, number] = [s.x + dx - wx, s.zBottom, s.y + dy - wy];
  const fr: [number, number, number] = [s.x + dx + wx, s.zBottom, s.y + dy + wy];
  const blT: [number, number, number] = [bl[0], s.zTop, bl[2]];
  const brT: [number, number, number] = [br[0], s.zTop, br[2]];
  const flT: [number, number, number] = [fl[0], s.zTop, fl[2]];
  const frT: [number, number, number] = [fr[0], s.zTop, fr[2]];

  // 左右の表示面（表裏両面）
  quad(bl, fl, flT, blT, 1.0);
  quad(fr, br, brT, frT, 1.0);
  // 先端面・上下端フレーム（暗めの縁で立体感を出す）
  quad(fl, fr, frT, flT, 0.55);
  quad(blT, flT, frT, brT, 0.45);
  quad(bl, br, fr, fl, 0.4);
}

/**
 * 1 枚のサイネージの前面四角形（2 三角形）と側面フレームをバッファへ追加する
 * @param pos 頂点座標出力先
 * @param uv UV 出力先
 * @param col 頂点カラー出力先
 * @param s サイネージ配置記述子
 */
function pushSignageQuad(pos: number[], uv: number[], col: number[], s: BuildingSignagePlacement): void {
  if (s.projecting) {
    pushProjectingSignBox(pos, uv, col, s);
    return;
  }
  const nx = Math.cos(s.angleRad);
  const ny = Math.sin(s.angleRad);
  // Three.js 右手系 (x, z, y) で外向き法線 (nx, 0, ny) を見たとき右方向は (ny, 0, -nx)
  const tx = ny * (s.width * 0.5);
  const ty = -nx * (s.width * 0.5);
  const bx = nx * SIGN_THICKNESS;
  const by = ny * SIGN_THICKNESS;
  const c = new THREE.Color(s.colorHex);
  const [u0, v0, u1, v1] = resolveSignUv(s);

  // 前面（表示面）
  const fx0 = s.x - tx;
  const fy0 = s.y - ty;
  const fx1 = s.x + tx;
  const fy1 = s.y + ty;
  appendSignVertex(pos, uv, col, c, fx0, s.zBottom, fy0, u0, v0);
  appendSignVertex(pos, uv, col, c, fx1, s.zBottom, fy1, u1, v0);
  appendSignVertex(pos, uv, col, c, fx1, s.zTop, fy1, u1, v1);
  appendSignVertex(pos, uv, col, c, fx0, s.zBottom, fy0, u0, v0);
  appendSignVertex(pos, uv, col, c, fx1, s.zTop, fy1, u1, v1);
  appendSignVertex(pos, uv, col, c, fx0, s.zTop, fy0, u0, v1);

  // 上端の薄い枠（斜め俯瞰時に立体感を出す）
  appendSignVertex(pos, uv, col, c, fx0, s.zTop, fy0, u0, v1, 0.45);
  appendSignVertex(pos, uv, col, c, fx1, s.zTop, fy1, u1, v1, 0.45);
  appendSignVertex(pos, uv, col, c, fx1 - bx, s.zTop, fy1 - by, u1, v1, 0.45);
  appendSignVertex(pos, uv, col, c, fx0, s.zTop, fy0, u0, v1, 0.45);
  appendSignVertex(pos, uv, col, c, fx1 - bx, s.zTop, fy1 - by, u1, v1, 0.45);
  appendSignVertex(pos, uv, col, c, fx0 - bx, s.zTop, fy0 - by, u0, v1, 0.45);
}

/**
 * チャンク内の壁面サイネージ群を 1 つの Mesh に結合して生成する
 * @param signage サイネージ配置記述子配列
 * @returns 結合済み Mesh（0 件時は null）
 */
export function buildBuildingSignageMesh(signage: ReadonlyArray<BuildingSignagePlacement>): THREE.Mesh | null {
  if (signage.length === 0) return null;
  const pos: number[] = [];
  const uv: number[] = [];
  const col: number[] = [];
  for (const s of signage) pushSignageQuad(pos, uv, col, s);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.computeBoundingSphere();
  const mesh = new THREE.Mesh(geo, getBuildingSignageMaterial());
  mesh.name = 'buildingSignage';
  mesh.userData.noOcclusion = true;
  return mesh;
}
