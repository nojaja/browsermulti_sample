import * as THREE from 'three';
import type { BrickCurbDescriptor, GroundEdgePadDescriptor } from '../../domain/index';
import { GROUND_CELL_HALF, type GroundCell, PARK_EDGE_GLSL } from '../../domain/placement/dualGridGround';
import type { GroundPatch } from '../../domain/placement/structures/GroundPatches';
import type { GroundCover } from '../../domain/terrain/terrain';
import { drapeTriangle } from '../../domain/terrain/terrainDrape';
import type { TerrainSurface } from '../../domain/terrain/terrainSurface';
import {
  hexToRgb,
  PLAZA_TEXTURE_METERS,
  resolvePadUv,
  TILE_PAD_MAT_PARAMS,
  type Vec2,
  type Vec3,
} from '../geometry/ProceduralMeshBuilder';
import { DUAL_GRID_SDF_GLSL } from '../surfaces/WaterSurfaceBuilder';

/**
 * 地表の種別の境界の描画（env_water_grass_and_emergency_vfx.md §3.5・§3.6）
 *
 * 種別が混ざるセルの地面 1 枚の中を、水際からの距離と公園の割合でフラグメントごとに塗り分ける。
 */

/** 地面の、地形からの高さ [m]（歩道・広場・公園と同じ） */
const GROUND_OFFSET = 0.12;
/** レンガの縁の幅 [m]・地形からの高さ [m]・水面の下まで下ろす深さ [m] */
const CURB_WIDTH = 0.7;
const CURB_TOP = 0.34;
const CURB_FOOT = 0.03;
/** 縁の側面の法線の、横と上の成分（45 度） */
const SIDE_TILT = Math.SQRT1_2;

const EDGE_VERTEX_HEADER = `
attribute vec2 aCell;
attribute vec3 aMasks;
attribute vec3 aParkColor;
attribute vec3 aPlazaColor;
varying vec2 vCell;
varying vec3 vMasks;
varying vec3 vParkColor;
varying vec3 vPlazaColor;
varying vec2 vGroundXZ;
`;
const EDGE_VERTEX_BODY = `#include <begin_vertex>
vCell = aCell;
vMasks = aMasks;
vParkColor = aParkColor;
vPlazaColor = aPlazaColor;
vGroundXZ = (modelMatrix * vec4(transformed, 1.0)).xz;
`;
const EDGE_FRAGMENT_HEADER = `
varying vec2 vCell;
varying vec3 vMasks;
varying vec3 vParkColor;
varying vec3 vPlazaColor;
varying vec2 vGroundXZ;
${DUAL_GRID_SDF_GLSL}
${PARK_EDGE_GLSL}
`;

/** 芝・舗装・その間の細いレンガ敷き・公園の岸の湿った土を塗り分ける */
const EDGE_COLOR_FRAGMENT = `#include <color_fragment>
{
  float shore = dualGridSdf(vCell, vMasks.y);
  if (shore < 0.0 && vMasks.z < 0.5) discard;
  float field = parkEdgeField(vCell, vGroundXZ, vMasks.x, vMasks.y);
  // 境からの距離 [m]（傾きで割って、どこでも同じ太さにする）
  float e = 0.05;
  float gx = parkEdgeField(vCell + vec2(e / ${GROUND_CELL_HALF.toFixed(1)}, 0.0), vGroundXZ + vec2(e, 0.0), vMasks.x, vMasks.y) - field;
  float gy = parkEdgeField(vCell + vec2(0.0, e / ${GROUND_CELL_HALF.toFixed(1)}), vGroundXZ + vec2(0.0, e), vMasks.x, vMasks.y) - field;
  float reach = field * e / max(length(vec2(gx, gy)), 1e-4);
  float aa = max(fwidth(vGroundXZ.x) + fwidth(vGroundXZ.y), 1e-3) * 0.5;
  vec3 paving = diffuseColor.rgb * vPlazaColor;
  vec2 stone = floor(vGroundXZ / 0.3);
  float tint = fract(sin(dot(stone, vec2(127.1, 311.7))) * 43758.5453);
  vec3 edging = mix(vec3(0.27, 0.13, 0.08), vec3(0.42, 0.21, 0.13), tint);
  vec3 soil = mix(vec3(0.3, 0.24, 0.15), vec3(0.55, 0.47, 0.3), smoothstep(0.0, 0.16, shore));
  vec3 lawn = vMasks.y > 0.5 ? mix(soil, vParkColor, smoothstep(0.14, 0.22, shore)) : vParkColor;
  vec3 col = mix(paving, edging, smoothstep(-0.34 - aa, -0.34 + aa, reach));
  diffuseColor.rgb = mix(col, lawn, smoothstep(-aa, aa, reach));
}
`;

const CURB_VERTEX_HEADER = `
attribute vec2 aBrick;
varying vec2 vBrick;
`;
const CURB_VERTEX_BODY = `#include <begin_vertex>
vBrick = aBrick;
`;
const CURB_FRAGMENT_HEADER = `
varying vec2 vBrick;
`;

/** 2 列を半分ずらして積んだレンガと目地 */
const CURB_COLOR_FRAGMENT = `#include <color_fragment>
{
  float row = floor(vBrick.y * 2.0);
  vec2 brick = vec2(vBrick.x + 0.5 * mod(row, 2.0), vBrick.y * 2.0);
  vec2 at = fract(brick);
  vec2 id = floor(brick);
  float tint = fract(sin(dot(id, vec2(127.1, 311.7))) * 43758.5453);
  vec3 clay = mix(vec3(0.30, 0.10, 0.06), vec3(0.50, 0.20, 0.12), tint);
  vec2 aa = max(fwidth(brick), vec2(1e-3));
  vec2 gap = vec2(0.06, 0.07);
  vec2 inside = smoothstep(gap - aa, gap + aa, at) * (1.0 - smoothstep(1.0 - gap - aa, 1.0 - gap + aa, at));
  vec3 mortar = vec3(0.46, 0.43, 0.39);
  diffuseColor.rgb = mix(mortar, clay, inside.x * inside.y);
}
`;

/** シェーダへ差し込むコード */
interface ShaderParts {
  key: string;
  vertexHeader: string;
  vertexBody: string;
  fragmentHeader: string;
  color: string;
}

/**
 * マテリアルへ塗り分けのシェーダを組み込む
 * @param material マテリアル
 * @param parts 差し込むコード
 * @returns 同じマテリアル
 */
function withShader(material: THREE.MeshLambertMaterial, parts: ShaderParts): THREE.MeshLambertMaterial {
  /**
   * 頂点・フラグメントシェーダへの差し込み
   * @param shader コンパイル前のシェーダ
   */
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${parts.vertexHeader}`)
      .replace('#include <begin_vertex>', parts.vertexBody);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${parts.fragmentHeader}`)
      .replace('#include <color_fragment>', parts.color);
  };
  /**
   * プログラムのキャッシュキー
   * @returns キャッシュキー
   */
  material.customProgramCacheKey = () => parts.key;
  return material;
}

/**
 * 地面 1 枚の三角形（地形があれば密着させる）
 * @param pad 境界の地面
 * @param surface 地形表面
 * @param cover 道路が覆う範囲（その上に出る部分を切り取る）
 * @returns 頂点の [x, 高さ, y] の並び
 */
function padTriangles(
  pad: GroundEdgePadDescriptor,
  surface: TerrainSurface | undefined,
  cover: GroundCover | undefined,
): number[] {
  const [x0, x1, y0, y1] = [pad.x - pad.w / 2, pad.x + pad.w / 2, pad.y - pad.d / 2, pad.y + pad.d / 2];
  const [nw, ne, sw, se]: Vec2[] = [
    [x0, y0],
    [x1, y0],
    [x0, y1],
    [x1, y1],
  ];
  if (surface) {
    const out: number[] = [];
    drapeTriangle(surface, nw, sw, se, GROUND_OFFSET, out);
    drapeTriangle(surface, nw, se, ne, GROUND_OFFSET, out);
    return cover ? cover.cut(out, false) : out;
  }
  const { zNW = pad.z, zNE = pad.z, zSW = pad.z, zSE = pad.z } = pad;
  const [a, b, c, d]: Vec3[] = [
    [x0, zNW, y0],
    [x0, zSW, y1],
    [x1, zSE, y1],
    [x1, zNE, y0],
  ];
  return [a, b, c, a, c, d].flat();
}

/**
 * 頂点属性の並びからジオメトリを作る
 * @param attributes 名前 → 値と要素数
 * @returns ジオメトリ（法線つき）
 */
function geometryOf(attributes: Record<string, [number[], number]>): THREE.BufferGeometry {
  const geometry = new THREE.BufferGeometry();
  for (const [name, [values, size]] of Object.entries(attributes)) {
    geometry.setAttribute(name, new THREE.Float32BufferAttribute(values, size));
  }
  geometry.computeVertexNormals();
  return geometry;
}

/**
 * 種別が混ざるセルの地面のメッシュ
 * @param pads 境界の地面
 * @param plazaTex 広場の舗装の模様
 * @param surface 地形表面（指定時は地形メッシュへ密着させる）
 * @param cover 道路が覆う範囲（その上に出る部分を切り取る）
 * @returns メッシュ（無ければ null）
 */
export function buildGroundEdgeMesh(
  pads: readonly GroundEdgePadDescriptor[],
  plazaTex: THREE.Texture | null,
  surface?: TerrainSurface,
  cover?: GroundCover,
): THREE.Mesh | null {
  return buildEdgeMesh(
    pads.map((pad) => ({ ...pad, cell: pad, vertices: padTriangles(pad, surface, cover), keepsShore: false })),
    plazaTex,
  );
}

/**
 * 道路脇の斜面のうち、公園とほかの種別が混ざるセルの部分のメッシュ（隣の境界の地面と同じ塗り分け）
 * @param patches 塗り分ける三角形
 * @param plazaTex 広場の舗装の模様
 * @returns メッシュ（無ければ null）
 */
export function buildGroundPatchMesh(
  patches: readonly GroundPatch[],
  plazaTex: THREE.Texture | null,
): THREE.Mesh | null {
  // 斜面の下の地形は切り下げてあるので、水の側に掛かっても描く（穴にしない）
  return buildEdgeMesh(
    patches.flatMap((patch) => (patch.cell ? [{ ...patch, cell: patch.cell, keepsShore: true }] : [])),
    plazaTex,
  );
}

/** 境の形で塗り分ける三角形の並び */
interface EdgePart extends Pick<GroundPatch, 'vertices' | 'parkColorHex' | 'plazaColorHex'> {
  cell: GroundCell;
  /** 水の側に掛かる部分も描くか */
  keepsShore: boolean;
}

/**
 * 境の形で塗り分けるメッシュを作る
 * @param parts 三角形の並び
 * @param plazaTex 広場の舗装の模様
 * @returns メッシュ（無ければ null）
 */
function buildEdgeMesh(parts: readonly EdgePart[], plazaTex: THREE.Texture | null): THREE.Mesh | null {
  if (parts.length === 0) return null;
  const [position, uv, cell, masks, park, plaza]: number[][] = [[], [], [], [], [], []];
  for (const { cell: at, vertices, parkColorHex, plazaColorHex, keepsShore } of parts) {
    const [parkColor, plazaColor] = [hexToRgb(parkColorHex), hexToRgb(plazaColorHex)];
    for (let i = 0; i < vertices.length; i += 3) {
      const [x, height, y] = [vertices[i], vertices[i + 1], vertices[i + 2]];
      position.push(x, height, y);
      uv.push(...resolvePadUv(x, y, PLAZA_TEXTURE_METERS));
      cell.push((x - at.cellX) / GROUND_CELL_HALF, (y - at.cellY) / GROUND_CELL_HALF);
      masks.push(at.parkMask, at.waterMask, keepsShore ? 1 : 0, 0);
      park.push(...parkColor);
      plaza.push(...plazaColor);
    }
  }
  const geometry = geometryOf({
    position: [position, 3],
    uv: [uv, 2],
    aParkColor: [park, 3],
    aPlazaColor: [plaza, 3],
  });
  // 枚数が多いので、セル内座標と種別は 4 バイトずつに詰める（スマホのメモリ対策）
  const packedCell = Int16Array.from(cell, (value) => THREE.MathUtils.normalize(value, new Int16Array(0)));
  geometry.setAttribute('aCell', new THREE.BufferAttribute(packedCell, 2, true));
  geometry.setAttribute('aMasks', new THREE.BufferAttribute(Uint8Array.from(masks), 4));
  const material = new THREE.MeshLambertMaterial({ map: plazaTex, side: THREE.DoubleSide, ...TILE_PAD_MAT_PARAMS });
  return new THREE.Mesh(
    geometry,
    withShader(material, {
      key: 'ground-edge',
      vertexHeader: EDGE_VERTEX_HEADER,
      vertexBody: EDGE_VERTEX_BODY,
      fragmentHeader: EDGE_FRAGMENT_HEADER,
      color: EDGE_COLOR_FRAGMENT,
    }),
  );
}

/**
 * 広場に面する岸に立つ、レンガの縁のメッシュ（上面・水の側・陸の側）
 * @param curbs 縁
 * @returns メッシュ（無ければ null）
 */
export function buildBrickCurbMesh(curbs: readonly BrickCurbDescriptor[]): THREE.Mesh | null {
  if (curbs.length === 0) return null;
  const [position, normal, brick]: number[][] = [[], [], []];
  /**
   * 四角形を足す
   * @param corners 始点の内・終点の内・終点の外・始点の外
   * @param normals 始点と終点の法線
   * @param u 始点と終点の、レンガの個数で数えた位置
   * @param rows 内と外の、レンガの列の位置
   */
  const quad = (corners: Vec3[], normals: [Vec3, Vec3], u: Vec2, rows: Vec2): void => {
    for (const i of [0, 1, 2, 0, 2, 3]) {
      const atEnd = i === 1 || i === 2;
      position.push(...corners[i]);
      normal.push(...normals[atEnd ? 1 : 0]);
      brick.push(u[atEnd ? 1 : 0], rows[i < 2 ? 0 : 1]);
    }
  };
  for (const c of curbs) {
    const ends = [
      { x: c.x0, y: c.y0, n: c.n0, z: c.z0, u: c.u0 },
      { x: c.x1, y: c.y1, n: c.n1, z: c.z1, u: c.u1 },
    ];
    // どの面も表が外を向くよう、いつも水が同じ側に来る向きに並べる
    if ((c.x1 - c.x0) * c.n0[1] < (c.y1 - c.y0) * c.n0[0]) ends.reverse();
    /**
     * 両端の点
     * @param land 岸線から陸側への距離 [m]
     * @param height 地形からの高さ [m]
     * @returns 始点と終点
     */
    const line = (land: number, height: number): Vec3[] =>
      ends.map(({ x, y, n, z }): Vec3 => [x - n[0] * land, z + height, y - n[1] * land]);
    const [inner, outer] = [line(0, CURB_TOP), line(CURB_WIDTH, CURB_TOP)];
    const [foot, ground] = [line(0, CURB_FOOT), line(CURB_WIDTH, CURB_FOOT)];
    const u: Vec2 = [ends[0].u, ends[1].u];
    // 側面は細い線にしか写らないので、斜め上を向く法線にして黒く沈まないようにする
    const [w0, w1] = ends.map(({ n }): Vec3 => [n[0] * SIDE_TILT, SIDE_TILT, n[1] * SIDE_TILT]);
    const [l0, l1] = ends.map(({ n }): Vec3 => [-n[0] * SIDE_TILT, SIDE_TILT, -n[1] * SIDE_TILT]);
    quad(
      [inner[0], inner[1], outer[1], outer[0]],
      [
        [0, 1, 0],
        [0, 1, 0],
      ],
      u,
      [0, 0.999],
    );
    quad([foot[0], foot[1], inner[1], inner[0]], [w0, w1], u, [0, 0.499]);
    quad([ground[1], ground[0], outer[0], outer[1]], [l1, l0], [u[1], u[0]], [0.5, 0.999]);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
  geometry.setAttribute('aBrick', new THREE.Float32BufferAttribute(brick, 2));
  const material = new THREE.MeshLambertMaterial();
  return new THREE.Mesh(
    geometry,
    withShader(material, {
      key: 'brick-curb',
      vertexHeader: CURB_VERTEX_HEADER,
      vertexBody: CURB_VERTEX_BODY,
      fragmentHeader: CURB_FRAGMENT_HEADER,
      color: CURB_COLOR_FRAGMENT,
    }),
  );
}
