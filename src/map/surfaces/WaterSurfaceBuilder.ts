import * as THREE from 'three';
import type { DualWaterCellDescriptor } from '../../domain/index';
import type { RiverStrip } from '../../domain/water/riverSurface';
import type { WindUniform } from '../geometry/ShellWindShader';

/**
 * Dual-Grid 水域の描画（env_water_grass_and_emergency_vfx.md §3・§4）
 *
 * 表示格子セル 1 個 = 四角形 1 枚とし、セル内座標 aCell とマスク aMask を頂点属性で渡して、
 * フラグメントシェーダで水際からの符号付き距離（domain/placement/dualGridWater.ts の dualGridWaterSdf と同じ式）を評価する。
 * ポリゴン分割ではないため曲線が常に滑らかで、隣接セルと岸線が途切れず繋がる。
 */

/** 岸・水底レイヤーと水面レイヤーの地形からの高さ [m] */
const BED_OFFSET_METERS = 0.04;
const WATER_OFFSET_METERS = 0.07;
/** dualGridWaterSdf の GLSL 版（負 = 水、半セル = 1、[-1, 1] にクランプ） */
export const DUAL_GRID_SDF_GLSL = `
float dualGridBit(float mask, float bit) { return mod(floor(floor(mask + 0.5) / bit), 2.0); }
float dualGridSdf(vec2 p, float mask) {
  float m = floor(mask + 0.5);
  if (m < 0.5) return 1.0;
  if (m > 14.5) return -1.0;
  vec2 c0 = vec2(-1.0, -1.0);
  vec2 c1 = vec2(1.0, -1.0);
  vec2 c2 = vec2(-1.0, 1.0);
  vec2 c3 = vec2(1.0, 1.0);
  float b0 = dualGridBit(m, 1.0);
  float b1 = dualGridBit(m, 2.0);
  float b2 = dualGridBit(m, 4.0);
  float b3 = dualGridBit(m, 8.0);
  float n = b0 + b1 + b2 + b3;
  float d;
  if (n < 1.5) {
    vec2 c = b0 > 0.5 ? c0 : (b1 > 0.5 ? c1 : (b2 > 0.5 ? c2 : c3));
    d = length(p - c) - 1.0;
  } else if (n > 2.5) {
    vec2 c = b0 < 0.5 ? c0 : (b1 < 0.5 ? c1 : (b2 < 0.5 ? c2 : c3));
    d = 1.0 - length(p - c);
  } else if (b0 > 0.5 && b1 > 0.5) {
    d = p.y;
  } else if (b2 > 0.5 && b3 > 0.5) {
    d = -p.y;
  } else if (b0 > 0.5 && b2 > 0.5) {
    d = p.x;
  } else if (b1 > 0.5 && b3 > 0.5) {
    d = -p.x;
  } else if (b0 > 0.5) {
    d = min(length(p - c0), length(p - c3)) - 1.0;
  } else {
    d = min(length(p - c1), length(p - c2)) - 1.0;
  }
  return clamp(d, -1.0, 1.0);
}
`;

/** 頂点シェーダ: セル内座標・マスク・ワールド XZ を渡す */
const VERTEX_HEADER = `
attribute vec2 aCell;
attribute float aMask;
varying vec2 vCell;
varying float vMask;
varying vec2 vWaterXZ;
`;
const VERTEX_BODY = `#include <begin_vertex>
vCell = aCell;
vMask = aMask;
vWaterXZ = (modelMatrix * vec4(transformed, 1.0)).xz;
`;
const FRAGMENT_HEADER = `
uniform float uWaterTime;
varying vec2 vCell;
varying float vMask;
varying vec2 vWaterXZ;
${DUAL_GRID_SDF_GLSL}
`;

/** 水底レイヤー: 深いほど暗い。陸側は種別ごとの地面（GroundEdgeMesh.ts）に任せる */
const BED_COLOR_FRAGMENT = `#include <color_fragment>
{
  float sdf = dualGridSdf(vCell, vMask);
  if (sdf > 0.03) discard;
  float depth = clamp(-sdf, 0.0, 1.0);
  diffuseColor.rgb = mix(vec3(0.42, 0.38, 0.27), vec3(0.04, 0.12, 0.19), smoothstep(0.0, 0.75, depth));
}
`;

/** 水面レイヤー: 深さグラデーション・うねり・コースティクス・打ち寄せる泡・透明度 */
const WATER_COLOR_FRAGMENT = `#include <color_fragment>
vec3 waterGlint = vec3(0.0);
{
  float sdf = dualGridSdf(vCell, vMask);
  float aa = max(fwidth(sdf), 1e-4);
  float edge = 1.0 - smoothstep(-aa, aa, sdf);
  if (edge < 0.01) discard;
  float depth = clamp(-sdf, 0.0, 1.0);
  vec2 wp = vWaterXZ;
  float t = uWaterTime;
  // うねり（3 方向の正弦波の合成）
  float w1 = sin(wp.x * 0.9 + t * 1.3) * cos(wp.y * 0.7 - t * 1.1);
  float w2 = sin((wp.x + wp.y) * 1.7 - t * 2.1);
  float w3 = sin(dot(wp, vec2(-2.3, 1.9)) + t * 2.7);
  float wave = w1 * 0.5 + w2 * 0.3 + w3 * 0.2;
  vec3 shallow = vec3(0.17, 0.66, 0.68);
  vec3 deep = vec3(0.03, 0.2, 0.42);
  vec3 col = mix(shallow, deep, smoothstep(0.0, 0.9, depth));
  col += wave * 0.04;
  // コースティクス（浅瀬だけ、ゆらぐ網目状の明るい筋）
  float cx = sin(wp.x * 2.1 + sin(wp.y * 1.7 + t) * 1.3);
  float cy = sin(wp.y * 2.3 + sin(wp.x * 1.9 - t * 1.2) * 1.3);
  float caustic = pow(1.0 - abs(cx * cy), 6.0);
  col += (1.0 - smoothstep(0.0, 0.6, depth)) * caustic * 0.2;
  // 岸へ打ち寄せる泡の縞
  float foamBand = 1.0 - smoothstep(0.0, 0.22, depth);
  float lap = 0.5 + 0.5 * sin(depth * 28.0 - t * 3.2 + wave * 2.0);
  float foam = clamp(foamBand * smoothstep(0.55, 0.9, lap + foamBand * 0.4), 0.0, 1.0);
  col = mix(col, vec3(0.93, 0.97, 1.0), foam * 0.85);
  // きらめき（うねりの山にだけ出る高周波のハイライト。自己発光へ加算）
  float g = sin(wp.x * 6.1 + t * 3.0) * sin(wp.y * 5.3 - t * 2.4) + wave * 0.6;
  waterGlint = vec3(smoothstep(1.2, 1.5, g)) * 0.35 * smoothstep(0.2, 0.7, depth);
  diffuseColor.rgb = col;
  diffuseColor.a = edge * mix(0.78, 0.92, depth);
}
`;

/**
 * Dual-Grid シェーダをマテリアルへ組み込む
 * @param mat 対象マテリアル
 * @param colorFragment color_fragment を置き換えるコード
 * @param timeUniform 共有時間 uniform（無ければ null）
 * @param cacheKey プログラムキャッシュキー
 */
function attachDualGridShader(
  mat: THREE.MeshLambertMaterial,
  colorFragment: string,
  timeUniform: WindUniform | null,
  cacheKey: string,
): void {
  /**
   * 頂点・フラグメントシェーダへの差し込み
   * @param shader コンパイル前のシェーダ
   */
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uWaterTime = timeUniform ?? { value: 0 };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${VERTEX_HEADER}`)
      .replace('#include <begin_vertex>', VERTEX_BODY);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${FRAGMENT_HEADER}`)
      .replace('#include <color_fragment>', colorFragment)
      .replace(
        '#include <emissivemap_fragment>',
        cacheKey === 'dual-grid-water'
          ? '#include <emissivemap_fragment>\ntotalEmissiveRadiance += waterGlint;'
          : '#include <emissivemap_fragment>',
      );
  };
  /**
   * Dual-Grid 版のプログラムキャッシュキー
   * @returns キャッシュキー
   */
  mat.customProgramCacheKey = () => cacheKey;
}

/** 水域シェーダで描く四角形 1 枚（隅は NW・NE・SW・SE の順） */
interface WaterQuad {
  /** 各隅の [x, 高さ, y] */
  corners: Array<[number, number, number]>;
  /** 各隅のセル内座標 */
  cells: ReadonlyArray<readonly [number, number]>;
  mask: number;
}

/** 表示格子セルの隅のセル内座標 */
const CELL_CORNERS: ReadonlyArray<readonly [number, number]> = [
  [-1, -1],
  [1, -1],
  [-1, 1],
  [1, 1],
];

/**
 * 表示格子セルを四角形 1 枚ずつ並べたジオメトリ
 * @param cells セル記述子
 * @param offset 地形からの高さ [m]
 * @returns ジオメトリ
 */
function buildCellQuadGeometry(cells: DualWaterCellDescriptor[], offset: number): THREE.BufferGeometry {
  return buildWaterQuadGeometry(
    cells.map((c): WaterQuad => {
      const h = c.size * 0.5;
      return {
        corners: CELL_CORNERS.map(([u, v], k) => [c.cx + u * h, c.zCorners[k] + offset, c.cy + v * h]),
        cells: CELL_CORNERS,
        mask: c.mask,
      };
    }),
  );
}

/** 川の半幅 1 枚分のセル内座標（岸 = 水際、中心 = 最も深い所。マスク 3 の水際は v = 0） */
const RIVER_CORNERS: ReadonlyArray<readonly [number, number]> = [
  [-1, -1],
  [1, -1],
  [-1, 0],
  [1, 0],
];
const RIVER_MASK = 3;
/** 川の水底の色を塗る面の、水面からの深さ [m] */
const RIVER_BED_DROP = 0.3;

/**
 * 河川エッジの水面の帯を、左右の半幅ずつの四角形にしたジオメトリ
 * @param strips 水面の帯
 * @param offset 水面からの高さ [m]
 * @returns ジオメトリ
 */
function buildRiverGeometry(strips: readonly RiverStrip[], offset: number): THREE.BufferGeometry {
  return buildWaterQuadGeometry(
    strips.flatMap(({ left, center, right, waterZ }) =>
      // 右岸側は進行方向を逆にして、どちらの半幅も上向きの面にする
      [
        [...center, ...left],
        [center[1], center[0], right[1], right[0]],
      ].map((half): WaterQuad => ({
        corners: half.map(([x, y]) => [x, waterZ + offset, y]),
        cells: RIVER_CORNERS,
        mask: RIVER_MASK,
      })),
    ),
  );
}

/**
 * 水域シェーダの頂点属性を持つ四角形を並べたジオメトリ
 * @param quads 四角形
 * @returns ジオメトリ
 */
function buildWaterQuadGeometry(quads: readonly WaterQuad[]): THREE.BufferGeometry {
  const n = quads.length;
  const pos = new Float32Array(n * 12);
  const normal = new Float32Array(n * 12);
  const cell = new Float32Array(n * 8);
  const mask = new Float32Array(n * 4);
  const index: number[] = [];
  quads.forEach((q, i) => {
    q.corners.forEach((corner, k) => {
      const vi = i * 4 + k;
      pos.set(corner, vi * 3);
      normal.set([0, 1, 0], vi * 3);
      cell.set(q.cells[k], vi * 2);
      mask[vi] = q.mask;
    });
    const b = i * 4;
    // NW → SW → SE、NW → SE → NE（上向き法線）
    index.push(b, b + 2, b + 3, b, b + 3, b + 1);
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(normal, 3));
  geo.setAttribute('aCell', new THREE.BufferAttribute(cell, 2));
  geo.setAttribute('aMask', new THREE.BufferAttribute(mask, 1));
  geo.setIndex(index);
  geo.computeBoundingSphere();
  return geo;
}

/**
 * Dual-Grid 水域の水底メッシュと水面メッシュを生成する（陸側と岸の縁は GroundEdgeMesh.ts）
 * @param cells 表示格子セル（マスク 1〜15）
 * @param timeUniform 水面アニメーション用の共有時間 uniform（草の風と共有）
 * @returns 各メッシュ（セル 0 件時は null）
 */
export function buildDualGridWaterMeshes(
  cells: DualWaterCellDescriptor[],
  timeUniform: WindUniform | null,
): { bedMesh: THREE.Mesh | null; waterMesh: THREE.Mesh | null } {
  if (cells.length === 0) return { bedMesh: null, waterMesh: null };
  return createWaterLayers(
    buildCellQuadGeometry(cells, BED_OFFSET_METERS),
    buildCellQuadGeometry(cells, WATER_OFFSET_METERS),
    timeUniform,
  );
}

/**
 * 河川エッジの水底メッシュと水面メッシュを生成する（river_and_bridge §4）
 * @param strips 水面の帯
 * @param timeUniform 水面アニメーション用の共有時間 uniform
 * @returns 各メッシュ（帯が無ければ null）
 */
export function buildRiverWaterMeshes(
  strips: readonly RiverStrip[],
  timeUniform: WindUniform | null,
): { bedMesh: THREE.Mesh | null; waterMesh: THREE.Mesh | null } {
  if (strips.length === 0) return { bedMesh: null, waterMesh: null };
  return createWaterLayers(buildRiverGeometry(strips, -RIVER_BED_DROP), buildRiverGeometry(strips, 0), timeUniform);
}

/**
 * 岸・水底レイヤーと水面レイヤーのメッシュを作る
 * @param bedGeometry 岸・水底のジオメトリ
 * @param waterGeometry 水面のジオメトリ
 * @param timeUniform 水面アニメーション用の共有時間 uniform
 * @returns メッシュ
 */
function createWaterLayers(
  bedGeometry: THREE.BufferGeometry,
  waterGeometry: THREE.BufferGeometry,
  timeUniform: WindUniform | null,
): { bedMesh: THREE.Mesh; waterMesh: THREE.Mesh } {
  const bedMat = new THREE.MeshLambertMaterial({
    side: THREE.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  attachDualGridShader(bedMat, BED_COLOR_FRAGMENT, timeUniform, 'dual-grid-bed');
  const waterMat = new THREE.MeshLambertMaterial({
    side: THREE.DoubleSide,
    forceSinglePass: true,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  attachDualGridShader(waterMat, WATER_COLOR_FRAGMENT, timeUniform, 'dual-grid-water');
  const bedMesh = new THREE.Mesh(bedGeometry, bedMat);
  const waterMesh = new THREE.Mesh(waterGeometry, waterMat);
  waterMesh.renderOrder = 1;
  return { bedMesh, waterMesh };
}
