/**
 * のぼり旗・日除けの描画（visual_update_daytime_tokyo.md §9.2）
 *
 * チャンクごとに、日除けとのぼり旗の竿を 1 つの静的メッシュ（頂点カラー）に、
 * 旗の布を 1 つの InstancedMesh（色はインスタンスカラー、揺れは草・木と共有の風の uniform）にまとめる。
 */

import * as THREE from 'three';
import type { ShadowCaster } from '../../domain/placement/projectedShadow';
import {
  AWNING_COLORS,
  type AwningPlacement,
  ENTRANCE_HEIGHT,
  type EntrancePlacement,
  FLAG_COLORS,
  type FlagPlacement,
} from '../../domain/placement/streetDressing';
import type { GuardrailPlacement } from '../../domain/placement/streetFurniture';
import { type StreetLightPlacement, streetLightParts } from '../../domain/placement/streetLights';
import { type StreetTreePlacement, TREE_PIT_SIZE, treePitCorners } from '../../domain/placement/streetTrees';
import { tactileCorners, type TactileTile } from '../../domain/placement/tactilePaving';
import { attachShellWindShader, type ShellSway, type WindUniform } from '../geometry/ShellWindShader';

/** 日除けの縞の幅 [m] */
export const AWNING_STRIPE_WIDTH = 0.5;
/** 日除けの先端の垂れ幕の高さ [m] */
export const AWNING_VALANCE = 0.28;
/** のぼり旗の竿の高さ・太さ [m] */
export const FLAG_POLE_HEIGHT = 3.0;
export const FLAG_POLE_WIDTH = 0.05;
/** 旗の布の幅・上端・下端の高さ [m] */
export const FLAG_CLOTH_WIDTH = 0.6;
export const FLAG_CLOTH_TOP = 2.9;
export const FLAG_CLOTH_BOTTOM = 1.0;
/** 竿の色 */
const POLE_COLOR = new THREE.Color(0x8a8f96);
/** 入口の扉のガラス・枠の色 */
const DOOR_GLASS = new THREE.Color(0x1d2a33);
const DOOR_FRAME = new THREE.Color(0xb8bcc0);
/** 入口の扉を壁から離す距離・枠の太さ [m] */
const DOOR_WALL_OFFSET = 0.04;
const DOOR_FRAME_WIDTH = 0.08;
/** 縞の白 */
const STRIPE_WHITE = new THREE.Color(0xf4f1ea);

/** 旗の布の揺れ */
const FLAG_SWAY: ShellSway = {
  phaseX: 0.31,
  phaseZ: 0.27,
  speed: 3.2,
  amp: 0.16,
  zRatio: 1.3,
  cacheKey: 'nobori-flag-cloth',
};

/** 頂点の書き込み先 */
export interface Sink {
  pos: number[];
  col: number[];
}

/**
 * 三角形を 1 つ書く（ワールド X・Y・高さ Z → Three.js X・Y = 高さ・Z）
 * @param sink 書き込み先
 * @param p 3 頂点（[x, y, z]）
 * @param c 色
 */
export function pushTri(sink: Sink, p: Array<[number, number, number]>, c: THREE.Color): void {
  for (const [x, y, z] of p) {
    sink.pos.push(x, z, y);
    sink.col.push(c.r, c.g, c.b);
  }
}

/**
 * 四角形を 2 つの三角形で書く
 * @param sink 書き込み先
 * @param a 頂点 A
 * @param b 頂点 B
 * @param c 頂点 C
 * @param d 頂点 D
 * @param color 色
 */
export function pushQuad(
  sink: Sink,
  a: [number, number, number],
  b: [number, number, number],
  c: [number, number, number],
  d: [number, number, number],
  color: THREE.Color,
): void {
  pushTri(sink, [a, b, c], color);
  pushTri(sink, [a, c, d], color);
}

/** 向きのある直方体（中心・高さの範囲・向き・長さ・幅） */
export interface OrientedBox {
  x: number;
  y: number;
  z0: number;
  z1: number;
  /** 長さの向き [rad] */
  angle: number;
  length: number;
  width: number;
  /** 長さの向きの勾配（水平 1m あたりの標高差。z0・z1 は中心での高さ。省略時は水平） */
  slope?: number;
}

/**
 * 直方体の 4 隅（地面に平行な断面）
 * @param b 直方体
 * @returns 4 隅
 */
export function boxCorners(b: OrientedBox): Array<[number, number]> {
  const ax = Math.cos(b.angle) * (b.length / 2);
  const ay = Math.sin(b.angle) * (b.length / 2);
  const nx = -Math.sin(b.angle) * (b.width / 2);
  const ny = Math.cos(b.angle) * (b.width / 2);
  return [
    [b.x - ax - nx, b.y - ay - ny],
    [b.x + ax - nx, b.y + ay - ny],
    [b.x + ax + nx, b.y + ay + ny],
    [b.x - ax + nx, b.y - ay + ny],
  ];
}

/**
 * 直方体を書く（4 つの側面と上面。勾配があれば、側面を鉛直に保ったまま長さの向きに傾ける）
 * @param sink 書き込み先
 * @param b 直方体
 * @param color 色
 */
export function pushBox(sink: Sink, b: OrientedBox, color: THREE.Color): void {
  const c = boxCorners(b);
  const rise = ((b.slope ?? 0) * b.length) / 2;
  // boxCorners の並び（手前・奥・奥・手前）に合わせた、隅ごとの高さの差
  const dz = [-rise, rise, rise, -rise];
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    const [ax, ay] = c[i];
    const [bx, by] = c[j];
    pushQuad(
      sink,
      [ax, ay, b.z0 + dz[i]],
      [bx, by, b.z0 + dz[j]],
      [bx, by, b.z1 + dz[j]],
      [ax, ay, b.z1 + dz[i]],
      color,
    );
  }
  const [t0, t1, t2, t3] = c.map(([x, y], i): [number, number, number] => [x, y, b.z1 + dz[i]]);
  pushQuad(sink, t0, t1, t2, t3, color);
}

/** 点字ブロックの黄色（線形 RGB ではなく見た目の色） */
export const TACTILE_COLOR: readonly [number, number, number] = [0.93, 0.74, 0.08];
/** 点状ブロックは少し明るくして線状ブロックと見分ける */
const TACTILE_DOT_COLOR: readonly [number, number, number] = [0.98, 0.83, 0.2];
const tactileLine = new THREE.Color().setRGB(...TACTILE_COLOR);
const tactileDot = new THREE.Color().setRGB(...TACTILE_DOT_COLOR);

/**
 * 点字ブロックを 1 枚書く（歩道面の上の平らな矩形）
 * @param sink 書き込み先
 * @param t 点字ブロック
 */
export function pushTactile(sink: Sink, t: TactileTile): void {
  const corners = tactileCorners(t);
  const z0 = t.zCorners?.[0] ?? t.z;
  const z1 = t.zCorners?.[1] ?? t.z;
  const z2 = t.zCorners?.[2] ?? t.z;
  const z3 = t.zCorners?.[3] ?? t.z;
  pushQuad(
    sink,
    [...corners[0], z0],
    [...corners[1], z1],
    [...corners[2], z2],
    [...corners[3], z3],
    t.kind === 'dot' ? tactileDot : tactileLine,
  );
}

/**
 * 日除けを 1 つ書く（壁から先端へ下がる布の屋根と先端の垂れ幕。縞は幅方向に分ける）
 * @param sink 書き込み先
 * @param a 日除け
 */
export function pushAwning(sink: Sink, a: AwningPlacement): void {
  const ox = Math.cos(a.angle);
  const oy = Math.sin(a.angle);
  const tx = -oy;
  const ty = ox;
  const base = new THREE.Color(AWNING_COLORS[a.color] ?? AWNING_COLORS[0]);
  const stripes = Math.max(1, Math.round(a.width / AWNING_STRIPE_WIDTH));
  const frontTop = a.zBottom + AWNING_VALANCE;
  for (let i = 0; i < stripes; i++) {
    const s0 = -a.width / 2 + (a.width * i) / stripes;
    const s1 = -a.width / 2 + (a.width * (i + 1)) / stripes;
    const color = a.striped && i % 2 === 1 ? STRIPE_WHITE : base;
    const w0: [number, number, number] = [a.x + tx * s0, a.y + ty * s0, a.zTop];
    const w1: [number, number, number] = [a.x + tx * s1, a.y + ty * s1, a.zTop];
    const f0: [number, number, number] = [w0[0] + ox * a.depth, w0[1] + oy * a.depth, frontTop];
    const f1: [number, number, number] = [w1[0] + ox * a.depth, w1[1] + oy * a.depth, frontTop];
    pushQuad(sink, w0, w1, f1, f0, color);
    pushQuad(sink, f0, f1, [f1[0], f1[1], a.zBottom], [f0[0], f0[1], a.zBottom], color);
  }
}

/**
 * 入口を 1 つ書く（壁のすぐ前に、枠の中に暗いガラスの両開きの扉）
 * @param sink 書き込み先
 * @param e 入口
 */
export function pushEntrance(sink: Sink, e: EntrancePlacement): void {
  const ox = Math.cos(e.angle);
  const oy = Math.sin(e.angle);
  const tx = -oy;
  const ty = ox;
  /**
   * 壁に沿った位置 s・高さ z の点（壁の外へ d）
   * @param s 壁に沿った位置
   * @param z 床からの高さ
   * @param d 壁からの距離
   * @returns 点
   */
  const pt = (s: number, z: number, d: number): [number, number, number] => [
    e.x + tx * s + ox * d,
    e.y + ty * s + oy * d,
    e.floorZ + z,
  ];
  const h = e.width / 2;
  const f = DOOR_FRAME_WIDTH;
  const d = DOOR_WALL_OFFSET;
  pushQuad(sink, pt(-h, 0, d), pt(h, 0, d), pt(h, ENTRANCE_HEIGHT, d), pt(-h, ENTRANCE_HEIGHT, d), DOOR_FRAME);
  const g = d + 0.01;
  // 両開きの 2 枚のガラス（真ん中の縦枠を残す）
  pushQuad(
    sink,
    pt(-h + f, 0.02, g),
    pt(-f / 2, 0.02, g),
    pt(-f / 2, ENTRANCE_HEIGHT - f, g),
    pt(-h + f, ENTRANCE_HEIGHT - f, g),
    DOOR_GLASS,
  );
  pushQuad(
    sink,
    pt(f / 2, 0.02, g),
    pt(h - f, 0.02, g),
    pt(h - f, ENTRANCE_HEIGHT - f, g),
    pt(f / 2, ENTRANCE_HEIGHT - f, g),
    DOOR_GLASS,
  );
}

/**
 * 竿の断面（正方形）の 4 隅
 * @param f 旗
 * @returns 4 隅
 */
function poleSquare(f: FlagPlacement): Array<[number, number]> {
  const h = FLAG_POLE_WIDTH / 2;
  return [
    [f.x - h, f.y - h],
    [f.x + h, f.y - h],
    [f.x + h, f.y + h],
    [f.x - h, f.y + h],
  ];
}

/**
 * のぼり旗の竿を 1 本書く（細い四角柱の 4 面）
 * @param sink 書き込み先
 * @param f 旗
 */
export function pushFlagPole(sink: Sink, f: FlagPlacement): void {
  const corners = poleSquare(f);
  const top = f.z + FLAG_POLE_HEIGHT;
  for (let i = 0; i < 4; i++) {
    const [ax, ay] = corners[i];
    const [bx, by] = corners[(i + 1) % 4];
    pushQuad(sink, [ax, ay, f.z], [bx, by, f.z], [bx, by, top], [ax, ay, top], POLE_COLOR);
  }
}

/** 街灯の柱・腕の色と灯具の色（visual_update_daytime_tokyo.md §10.8） */
const STREET_LIGHT_POLE_COLOR = new THREE.Color(0x646c76);
const STREET_LIGHT_LUMINAIRE_COLOR = new THREE.Color(0xe6eaef);
const POLE_BASE_AO_COLOR = new THREE.Color(0x282d35);

/**
 * 街灯を 1 本書く（柱・腕・灯具の直方体＋足元ベースプレート）
 * @param sink 書き込み先
 * @param l 街灯
 */
export function pushStreetLight(sink: Sink, l: StreetLightPlacement): void {
  // 足元の金属ベース・接地陰影
  pushBox(
    sink,
    { x: l.x, y: l.y, z0: l.z + 0.01, z1: l.z + 0.08, angle: l.angle, length: 0.42, width: 0.42 },
    POLE_BASE_AO_COLOR,
  );
  for (const part of streetLightParts(l)) {
    const c = part.polygon;
    const z0 = l.z + part.z0;
    const z1 = l.z + part.z1;
    const color = part.kind === 'luminaire' ? STREET_LIGHT_LUMINAIRE_COLOR : STREET_LIGHT_POLE_COLOR;
    for (let i = 0; i < 4; i++) {
      const [ax, ay] = c[i];
      const [bx, by] = c[(i + 1) % 4];
      pushQuad(sink, [ax, ay, z0], [bx, by, z0], [bx, by, z1], [ax, ay, z1], color);
    }
    pushQuad(sink, [...c[0], z1], [...c[1], z1], [...c[2], z1], [...c[3], z1], color);
  }
}

/** 植樹桝の縁石ブロック・土の色 */
const TREE_PIT_CURB_COLOR = new THREE.Color(0xa9a79f);
const TREE_PIT_SOIL_COLOR = new THREE.Color(0x4a3a2b);
/** 植樹桝の縁石ブロックの幅 [m] */
const TREE_PIT_CURB_WIDTH = 0.12;
/** 歩道面から浮かせる高さ（縁石ブロック・土）[m] */
const TREE_PIT_CURB_LIFT = 0.02;
const TREE_PIT_SOIL_LIFT = 0.035;

/** 植樹桝を描く街路樹と、その足元の高さ */
export interface TreePitSource {
  trees: readonly StreetTreePlacement[];
  groundAt: (x: number, y: number) => number;
}

/**
 * 植樹桝を書く（縁石ブロックの枠の中に土。歩道の傾きに沿わせる）
 * @param sink 書き込み先
 * @param pits 街路樹と歩道面の高さ
 */
function pushTreePits(sink: Sink, pits: TreePitSource): void {
  const layers = [
    { size: TREE_PIT_SIZE, lift: TREE_PIT_CURB_LIFT, color: TREE_PIT_CURB_COLOR },
    { size: TREE_PIT_SIZE - TREE_PIT_CURB_WIDTH * 2, lift: TREE_PIT_SOIL_LIFT, color: TREE_PIT_SOIL_COLOR },
  ];
  for (const tree of pits.trees) {
    for (const { size, lift, color } of layers) {
      const [a, b, c, d] = treePitCorners(tree, size).map(([x, y]): [number, number, number] => [
        x,
        y,
        pits.groundAt(x, y) + lift,
      ]);
      pushQuad(sink, a, b, c, d, color);
    }
  }
}

/**
 * 日除けと竿・街灯の静的メッシュ（チャンクに 1 つ）
 * @param awnings 日除け
 * @param flags のぼり旗
 * @param tactile 点字ブロック
 * @param entrances 日除けの下の入口
 * @param streetLights 道路沿いの街灯（§10.8）
 * @param pits 街路樹の植樹桝（§7.2.1）
 * @returns メッシュ（何も無ければ null）
 */
export function buildAwningAndPoleMesh(
  awnings: AwningPlacement[],
  flags: FlagPlacement[],
  tactile: readonly TactileTile[] = [],
  entrances: readonly EntrancePlacement[] = [],
  streetLights: readonly StreetLightPlacement[] = [],
  pits?: TreePitSource,
): THREE.Mesh | null {
  const sink: Sink = { pos: [], col: [] };
  for (const a of awnings) pushAwning(sink, a);
  for (const e of entrances) pushEntrance(sink, e);
  for (const f of flags) pushFlagPole(sink, f);
  for (const t of tactile) pushTactile(sink, t);
  for (const l of streetLights) pushStreetLight(sink, l);
  if (pits) pushTreePits(sink, pits);
  if (sink.pos.length === 0) return null;
  // 点字ブロック・植樹桝だけのチャンクは名前を分ける（日除け・旗を描かない設定でも歩道の一部として描く）
  const furnished = awnings.length + flags.length + entrances.length + streetLights.length > 0;
  return sinkToMesh(sink, furnished ? 'streetAwnings' : 'sidewalkTactile');
}

/**
 * 書き込んだ頂点から頂点カラーの静的メッシュを作る（日除け・工事現場で共有のマテリアル）
 * @param sink 書き込み先
 * @param name メッシュの名前
 * @returns メッシュ
 */
export function sinkToMesh(sink: Sink, name: string): THREE.Mesh {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(sink.pos, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(sink.col, 3));
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, getAwningMaterial());
  mesh.name = name;
  return mesh;
}

let awningMaterial: THREE.MeshLambertMaterial | null = null;

/**
 * 日除け・竿のマテリアル（共有）
 * @returns マテリアル
 */
export function getAwningMaterial(): THREE.MeshLambertMaterial {
  if (!awningMaterial) awningMaterial = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  return awningMaterial;
}

/**
 * 旗の布のジオメトリ（竿の位置が原点、布はローカル +X へ伸びる。aShellT = 竿から離れるほど・下ほど大きい揺れの重み）
 * @returns ジオメトリ
 */
export function createFlagClothGeometry(): THREE.BufferGeometry {
  const geo = new THREE.PlaneGeometry(FLAG_CLOTH_WIDTH, FLAG_CLOTH_TOP - FLAG_CLOTH_BOTTOM, 2, 3);
  geo.translate(FLAG_CLOTH_WIDTH / 2 + FLAG_POLE_WIDTH / 2, (FLAG_CLOTH_TOP + FLAG_CLOTH_BOTTOM) / 2, 0);
  const pos = geo.getAttribute('position');
  const shellT = new Float32Array(pos.count);
  for (let i = 0; i < pos.count; i++) {
    const along = (pos.getX(i) - FLAG_POLE_WIDTH / 2) / FLAG_CLOTH_WIDTH;
    const down = (FLAG_CLOTH_TOP - pos.getY(i)) / (FLAG_CLOTH_TOP - FLAG_CLOTH_BOTTOM);
    shellT[i] = Math.min(1, Math.max(0, along * 0.8 + down * 0.4));
  }
  geo.setAttribute('aShellT', new THREE.BufferAttribute(shellT, 1));
  return geo;
}

const clothMaterialCache = new WeakMap<WindUniform, THREE.MeshLambertMaterial>();

/**
 * 旗の布のマテリアル（風 uniform ごとに共有）
 * @param windUniform 共有経過時間
 * @returns マテリアル
 */
export function getFlagClothMaterial(windUniform: WindUniform): THREE.MeshLambertMaterial {
  let mat = clothMaterialCache.get(windUniform);
  if (!mat) {
    mat = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide });
    attachShellWindShader(mat, windUniform, FLAG_SWAY);
    clothMaterialCache.set(windUniform, mat);
  }
  return mat;
}

/**
 * 旗の布（チャンクに 1 つの InstancedMesh）
 * @param flags のぼり旗
 * @param windUniform 共有経過時間
 * @returns InstancedMesh（旗が無ければ null）
 */
export function buildFlagClothMesh(flags: FlagPlacement[], windUniform: WindUniform): THREE.InstancedMesh | null {
  if (flags.length === 0) return null;
  const mesh = new THREE.InstancedMesh(createFlagClothGeometry(), getFlagClothMaterial(windUniform), flags.length);
  mesh.name = 'noboriFlags';
  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  flags.forEach((f, i) => {
    dummy.position.set(f.x, f.z, f.y);
    dummy.rotation.set(0, -f.angle, 0);
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
    mesh.setColorAt(i, color.set(FLAG_COLORS[f.color] ?? FLAG_COLORS[0]));
  });
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  mesh.computeBoundingSphere();
  return mesh;
}

/**
 * のぼり旗の影を落とす物体（竿と、宙に浮いた薄い布）
 * @param f 旗
 * @returns 影を落とす物体
 */
export function flagShadowCasters(f: FlagPlacement): ShadowCaster[] {
  const ox = Math.cos(f.angle);
  const oy = Math.sin(f.angle);
  const nx = -oy * 0.03;
  const ny = ox * 0.03;
  const x1 = f.x + ox * FLAG_CLOTH_WIDTH;
  const y1 = f.y + oy * FLAG_CLOTH_WIDTH;
  return [
    {
      polygon: poleSquare(f),
      height: FLAG_POLE_HEIGHT,
    },
    {
      polygon: [
        [f.x - nx, f.y - ny],
        [x1 - nx, y1 - ny],
        [x1 + nx, y1 + ny],
        [f.x + nx, f.y + ny],
      ],
      height: FLAG_CLOTH_TOP,
      baseHeight: FLAG_CLOTH_BOTTOM,
    },
  ];
}

/** 短い柵で、支柱 1 本が受け持つ長さ [m] */
const GUARDRAIL_POST_SPACING = 1.2;
/** この長さ以上の柵は、両端と中間に支柱を 4 本立てる [m] */
const GUARDRAIL_FULL_LENGTH = 3.6;

/**
 * 支柱の位置（カーブで短く分けた柵は、つなぎ目で支柱が並ばないよう内側へ等間隔に置く）
 * @param length 柵の長さ [m]
 * @returns 柵の中心からの距離 [m]
 */
function guardrailPostOffsets(length: number): number[] {
  const half = length * 0.5;
  if (length >= GUARDRAIL_FULL_LENGTH) return [-half + 0.18, -half * 0.33, half * 0.33, half - 0.18];
  const count = Math.max(1, Math.round(length / GUARDRAIL_POST_SPACING));
  return Array.from({ length: count }, (_, i) => ((i + 0.5) / count - 0.5) * length);
}

/** ガードパイプの色（渋谷都心風のダークメタリックグレー） */
const GUARDRAIL_TOP = new THREE.Color(0x525b67);
const GUARDRAIL_MID = new THREE.Color(0x363d46);
const GUARDRAIL_POST = new THREE.Color(0x232830);
const GUARDRAIL_SHADOW = new THREE.Color(0x1f242c);

/**
 * 都心型の金属ガードパイプ（防護柵）1 本をバッファへ積む（坂では勾配に沿って傾け、支柱は鉛直に立てる）
 * @param sink 書き込み先
 * @param g ガードレール配置
 */
function pushGuardrail(sink: Sink, g: GuardrailPlacement): void {
  const tx = Math.cos(g.angleRad);
  const ty = Math.sin(g.angleRad);
  const along = { x: g.x, y: g.y, angle: g.angleRad, slope: g.slope };
  // 足元の細い接地影ライン（俯瞰時の輪郭を際立たせる）
  pushBox(sink, { ...along, z0: g.z + 0.01, z1: g.z + 0.03, length: g.length + 0.12, width: 0.26 }, GUARDRAIL_SHADOW);
  // 上部・中部の横パイプ（上段をやや明るくして俯瞰時の輪郭を際立たせる）
  pushBox(sink, { ...along, z0: g.z + 0.72, z1: g.z + 0.9, length: g.length, width: 0.13 }, GUARDRAIL_TOP);
  pushBox(sink, { ...along, z0: g.z + 0.36, z1: g.z + 0.48, length: g.length, width: 0.1 }, GUARDRAIL_MID);
  for (const offset of guardrailPostOffsets(g.length)) {
    const z = g.z + g.slope * offset;
    pushBox(
      sink,
      {
        ...along,
        x: g.x + tx * offset,
        y: g.y + ty * offset,
        z0: z,
        z1: z + 0.86,
        length: 0.11,
        width: 0.11,
      },
      GUARDRAIL_POST,
    );
  }
}

let guardrailMaterial: THREE.MeshLambertMaterial | null = null;

/**
 * ガードレールの共有マテリアル（チャンクごとに作ると、読み込むたびに材質と差し込んだシェーダの控えが増える）
 * @returns 頂点カラーのマテリアル
 */
function getGuardrailMaterial(): THREE.MeshLambertMaterial {
  guardrailMaterial ??= new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  return guardrailMaterial;
}

/**
 * 大通り沿いの白いガードレールを 1 つの静的メッシュに結合して生成する
 * @param guardrails ガードレール配置配列
 * @returns 結合済み Mesh（0 件時は null）
 */
export function buildGuardrailMesh(guardrails: ReadonlyArray<GuardrailPlacement>): THREE.Mesh | null {
  if (guardrails.length === 0) return null;
  const sink: Sink = { pos: [], col: [] };
  for (const g of guardrails) pushGuardrail(sink, g);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(sink.pos, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(sink.col, 3));
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, getGuardrailMaterial());
  mesh.name = 'streetGuardrails';
  return mesh;
}
