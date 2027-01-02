/**
 * 巨大ビジョン（ビル壁面の特大 LED 広告）の描画
 *
 * チャンクごとに、黒い筐体と画面を 1 メッシュ、夜の路面の照り返しを 1 メッシュにまとめる。
 * 映像は 4 系統の Canvas を全ビジョンで共有し、画面に映っている系統だけを 1 フレームに 1 枚まで描き直す。
 */

import * as THREE from 'three';
import type { BuildingSignagePlacement } from '../../domain/placement/buildingSignage';
import {
  GIANT_VISION_PROGRAM_COLORS,
  GIANT_VISION_STATIONS,
  type GiantVisionStationState,
  giantVisionFrameAt,
  pickGiantVisionStation,
} from '../../domain/vfx/giantVision';
import { type GlowQuad, poolQuad } from '../../domain/vfx/nightLights';
import { buildNightGlowMesh, getPoolTexture } from '../lighting/NightGlowMesh';
import { chainShaderInjection } from '../shaders/ShaderChain';
import { drawGiantVisionFrame, GIANT_VISION_ART_HEIGHT, GIANT_VISION_ART_WIDTH } from './GiantVisionPrograms';
import { createSignTexture } from './SignCanvas';

/** 絵の座標に対する Canvas の解像度（384×288） */
const CANVAS_SCALE = 0.75;
/** 筐体の奥行き（壁の内側から画面まで）・枠の太さ [m] */
const HOUSING_DEPTH = 0.46;
const BEZEL = 0.24;
/** 看板の基準面（壁から 24cm）から画面までの距離 [m] */
const SCREEN_OFFSET = 0.22;
/** LED の粒の間隔 [m] */
const LED_PITCH = 0.12;
/** 筐体の色（sRGB 16進） */
const HOUSING_HEX = 0x111827;
/** 画面でない面の系統の番号 */
const NO_STATION = -1;
/** 路面の照り返しの、壁からの距離・半径・持ち上げ [m] */
const POOL_REACH = 5;
const POOL_RADIUS = 9;
const POOL_LIFT = 0.12;
/** 「昼固定」で番組の時計が指す時刻 [時] */
const DEFAULT_CLOCK_HOURS = 12;

/** 系統（映像 1 枚と描き直しの状態） */
interface Station extends GiantVisionStationState {
  texture: THREE.CanvasTexture;
  ctx: CanvasRenderingContext2D;
}

/** 共有 uniform（夜の強さ・系統ごとの代表色） */
const visionUniforms = {
  uVisionNight: { value: 0 },
  uVisionColors: { value: Array.from({ length: GIANT_VISION_STATIONS }, () => new THREE.Color()) },
};

let stations: Station[] | null = null;
let screenMaterial: THREE.MeshBasicMaterial | null = null;
let glowMaterial: THREE.MeshBasicMaterial | null = null;
let clockHours = DEFAULT_CLOCK_HOURS;
let lastUpdateSec: number | null = null;

/**
 * 系統の映像を描き直す
 * @param station 系統
 * @param index 系統の番号
 * @param elapsedSec 経過時間 [s]
 */
function redrawStation(station: Station, index: number, elapsedSec: number): void {
  const frame = giantVisionFrameAt(index, elapsedSec);
  drawGiantVisionFrame(station.ctx, frame, clockHours);
  station.texture.needsUpdate = true;
  station.drawnAt = elapsedSec;
  visionUniforms.uVisionColors.value[index].setHex(GIANT_VISION_PROGRAM_COLORS[frame.program]);
}

/**
 * 系統を 1 つ作り、時刻 0 の映像を描く
 * @param index 系統の番号
 * @returns 系統（Canvas に描けない環境では null）
 */
function createStation(index: number): Station | null {
  const state: Partial<Station> = {};
  const texture = createSignTexture(
    GIANT_VISION_ART_WIDTH * CANVAS_SCALE,
    GIANT_VISION_ART_HEIGHT * CANVAS_SCALE,
    (ctx) => {
      ctx.scale(CANVAS_SCALE, CANVAS_SCALE);
      state.ctx = ctx;
    },
  );
  if (!texture || !state.ctx) return null;
  const station: Station = { texture, ctx: state.ctx, drawnAt: 0, visible: false };
  redrawStation(station, index, 0);
  return station;
}

/**
 * 全系統を返す（初回に作る）
 * @returns 系統（Canvas に描けない環境では空）
 */
function getStations(): Station[] {
  stations ??= Array.from({ length: GIANT_VISION_STATIONS }, (_, i) => createStation(i)).filter((s) => s !== null);
  return stations;
}

/**
 * 映像を進める。直前のフレームで画面に映った系統のうち、最も古い 1 つだけを描き直す
 * @param elapsedSec 経過時間 [s]（止まっている間は描き直さない）
 */
export function updateGiantVisions(elapsedSec: number): void {
  if (!stations || elapsedSec === lastUpdateSec) return;
  lastUpdateSec = elapsedSec;
  const index = pickGiantVisionStation(stations, elapsedSec);
  if (index >= 0) redrawStation(stations[index], index, elapsedSec);
  for (const s of stations) s.visible = false;
}

/**
 * 時間帯を反映する（画面の明るさ・路面の照り返し・番組の時計）
 * @param nightStrength 夜の強さ（0 = 昼、1 = 夜）
 * @param hours 時刻 [時]（null = 昼固定）
 */
export function setGiantVisionDayTime(nightStrength: number, hours: number | null): void {
  visionUniforms.uVisionNight.value = nightStrength;
  clockHours = hours ?? DEFAULT_CLOCK_HOURS;
  const glow = getGiantVisionGlowMaterial();
  glow.opacity = nightStrength;
  glow.visible = nightStrength > 0.001;
}

const VERTEX_HEADER = `attribute vec3 vision;
varying vec3 vVision;
varying float vVisionFresnel;
`;

/** 画面を斜めから見るほど強い、昼の空の映り込み */
const VERTEX_BODY = `#include <project_vertex>
vVision = vision;
vVisionFresnel = pow(1.0 - abs(dot(normalize(normalMatrix * normal), normalize(mvPosition.xyz))), 3.0);
`;

const FRAGMENT_HEADER = `uniform sampler2D uVisionMaps[${GIANT_VISION_STATIONS}];
uniform float uVisionNight;
varying vec3 vVision;
varying float vVisionFresnel;

vec3 visionTexel(vec2 uv, vec2 dx, vec2 dy) {
  vec3 texel = vec3(0.0);
${Array.from(
  { length: GIANT_VISION_STATIONS },
  (_, i) => `  ${i > 0 ? 'else ' : ''}if (vVision.x < ${i}.5) texel = textureGrad(uVisionMaps[${i}], uv, dx, dy).rgb;`,
).join('\n')}
  return texel;
}

// LED の粒（縦の RGB と黒い隙間）。平均を 1 に揃え、粒が 1 画素より細かくなる距離では消して縞模様を防ぐ
vec3 visionLedMask(vec2 uv, vec2 size) {
  vec2 cell = uv * size / ${LED_PITCH.toFixed(2)};
  vec2 w = fwidth(cell);
  vec2 g = fract(cell);
  vec3 lo = vec3(0.02, 0.35, 0.68);
  vec3 sub = smoothstep(lo, lo + 0.12, vec3(g.x)) * (1.0 - smoothstep(lo + 0.22, lo + 0.31, vec3(g.x)));
  float row = smoothstep(0.05, 0.18, g.y) * (1.0 - smoothstep(0.82, 0.95, g.y));
  vec3 led = (sub * 1.45 + 0.38) * (0.65 + 0.35 * row) * 1.55;
  return mix(led, vec3(1.0), smoothstep(0.2, 0.6, max(w.x, w.y)));
}
`;

const FRAGMENT_SCREEN = `{
  vec2 vDx = dFdx(vMapUv);
  vec2 vDy = dFdy(vMapUv);
  vec3 ledMask = visionLedMask(vMapUv, vVision.yz);
  if (vVision.x > -0.5) {
    vec2 edge = smoothstep(vec2(0.0), vec2(0.035), vMapUv) * smoothstep(vec2(0.0), vec2(0.035), 1.0 - vMapUv);
    vec3 screen = visionTexel(vMapUv, vDx, vDy) * ledMask * mix(0.68, 1.0, edge.x * edge.y);
    diffuseColor.rgb = screen * mix(0.9, 1.15, uVisionNight)
      + vec3(0.45, 0.58, 0.75) * vVisionFresnel * 0.18 * (1.0 - uVisionNight);
  }
}
`;

/**
 * 画面のシェーダを差し込む
 * @param shader コンパイル前のシェーダ
 */
function injectScreenShader(shader: THREE.WebGLProgramParametersWithUniforms): void {
  shader.uniforms.uVisionNight = visionUniforms.uVisionNight;
  shader.uniforms.uVisionMaps = { value: getStations().map((s) => s.texture) };
  shader.vertexShader = (VERTEX_HEADER + shader.vertexShader).replace('#include <project_vertex>', VERTEX_BODY);
  shader.fragmentShader = (FRAGMENT_HEADER + shader.fragmentShader)
    .replace('#include <map_fragment>', '')
    .replace('#include <color_fragment>', `#include <color_fragment>\n${FRAGMENT_SCREEN}`);
}

/**
 * 筐体と画面の共有マテリアル（Canvas に描けない環境では頂点の色だけで塗る）
 * @returns マテリアル
 */
export function getGiantVisionMaterial(): THREE.MeshBasicMaterial {
  if (screenMaterial) return screenMaterial;
  const map = getStations()[0]?.texture ?? null;
  screenMaterial = new THREE.MeshBasicMaterial({ map, vertexColors: true });
  if (map) chainShaderInjection(screenMaterial, 'giantVision', 'giantVision', injectScreenShader);
  return screenMaterial;
}

/**
 * 路面の照り返しの共有マテリアル（頂点の色の R に系統の番号を持ち、放送中の番組の代表色で光る。昼は描かない）
 * @returns マテリアル
 */
export function getGiantVisionGlowMaterial(): THREE.MeshBasicMaterial {
  if (glowMaterial) return glowMaterial;
  glowMaterial = new THREE.MeshBasicMaterial({
    map: getPoolTexture(),
    vertexColors: true,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
    visible: false,
  });
  chainShaderInjection(glowMaterial, 'giantVisionGlow', 'giantVisionGlow', (shader) => {
    shader.uniforms.uVisionColors = visionUniforms.uVisionColors;
    shader.vertexShader = `uniform vec3 uVisionColors[${GIANT_VISION_STATIONS}];\n${shader.vertexShader}`.replace(
      '#include <color_vertex>',
      '#include <color_vertex>\nvColor.rgb = uVisionColors[int(color.r + 0.5)] * 0.5;',
    );
  });
  // 裏返しの板も光らせる（地面に沿わせた板の向きに依らないため）
  glowMaterial.side = THREE.DoubleSide;
  glowMaterial.forceSinglePass = true;
  return glowMaterial;
}

/** 頂点の書き込み先 */
interface VisionBuffers {
  pos: number[];
  normal: number[];
  uv: number[];
  color: number[];
  vision: number[];
}

/** 壁に沿った右向き・上向き・外向きの局所座標 [m] */
type LocalPoint = readonly [number, number, number];

/** 四角形の 2 三角形の角の順と、角ごとの UV */
const QUAD_ORDER = [0, 1, 2, 0, 2, 3] as const;
const QUAD_UV = [
  [0, 0],
  [1, 0],
  [1, 1],
  [0, 1],
] as const;

/**
 * ビジョン 1 基の筐体（枠・上下・左右）と画面を書き込む
 * @param out 書き込み先
 * @param s 配置
 */
function pushVision(out: VisionBuffers, s: BuildingSignagePlacement): void {
  const nx = Math.cos(s.angleRad);
  const ny = Math.sin(s.angleRad);
  const housing = new THREE.Color(HOUSING_HEX);
  const screenColor = new THREE.Color(s.colorHex);
  const hw = s.width / 2;
  const h = s.zTop - s.zBottom;
  const sw = hw - BEZEL;
  const st = h - BEZEL;
  const back = -HOUSING_DEPTH;
  const station = s.variant % GIANT_VISION_STATIONS;

  /**
   * 四角形を書き込む
   * @param corners 正面から見て左下・右下・右上・左上の角
   * @param n 局所座標の法線
   * @param shade 筐体の明るさ（null = 画面）
   */
  const quad = (corners: readonly LocalPoint[], n: LocalPoint, shade: number | null): void => {
    const c = shade === null ? screenColor : housing;
    for (const k of QUAD_ORDER) {
      const [u, v, d] = corners[k];
      const out3 = SCREEN_OFFSET + d;
      out.pos.push(s.x + ny * u + nx * out3, s.zBottom + v, s.y - nx * u + ny * out3);
      out.normal.push(ny * n[0] + nx * n[2], n[1], -nx * n[0] + ny * n[2]);
      out.uv.push(...QUAD_UV[k]);
      out.color.push(c.r * (shade ?? 1), c.g * (shade ?? 1), c.b * (shade ?? 1));
      out.vision.push(shade === null ? station : NO_STATION, sw * 2, st - BEZEL);
    }
  };
  /**
   * 正面を向いた長方形を書き込む
   * @param u0 左
   * @param v0 下
   * @param u1 右
   * @param v1 上
   * @param shade 筐体の明るさ（null = 画面）
   */
  const front = (u0: number, v0: number, u1: number, v1: number, shade: number | null): void => {
    quad(
      [
        [u0, v0, 0],
        [u1, v0, 0],
        [u1, v1, 0],
        [u0, v1, 0],
      ],
      [0, 0, 1],
      shade,
    );
  };

  front(-sw, BEZEL, sw, st, null);
  front(-hw, 0, hw, BEZEL, 1);
  front(-hw, st, hw, h, 1);
  front(-hw, BEZEL, -sw, st, 1);
  front(sw, BEZEL, hw, st, 1);
  quad(
    [
      [-hw, h, 0],
      [hw, h, 0],
      [hw, h, back],
      [-hw, h, back],
    ],
    [0, 1, 0],
    2.2,
  );
  quad(
    [
      [-hw, 0, back],
      [hw, 0, back],
      [hw, 0, 0],
      [-hw, 0, 0],
    ],
    [0, -1, 0],
    0.4,
  );
  quad(
    [
      [-hw, 0, back],
      [-hw, 0, 0],
      [-hw, h, 0],
      [-hw, h, back],
    ],
    [-1, 0, 0],
    1.4,
  );
  quad(
    [
      [hw, 0, 0],
      [hw, 0, back],
      [hw, h, back],
      [hw, h, 0],
    ],
    [1, 0, 0],
    1.4,
  );
}

/**
 * 巨大ビジョンの配置だけを取り出す
 * @param signage 壁面サイネージの配置
 * @returns 巨大ビジョンの配置
 */
function visionsOf(signage: ReadonlyArray<BuildingSignagePlacement>): BuildingSignagePlacement[] {
  return signage.filter((s) => s.kind === 'led_vision');
}

/**
 * チャンク内の巨大ビジョンを 1 つのメッシュにする
 * @param signage 壁面サイネージの配置（他の種別は無視する）
 * @returns メッシュ（巨大ビジョンが無ければ null）
 */
export function buildGiantVisionMesh(signage: ReadonlyArray<BuildingSignagePlacement>): THREE.Mesh | null {
  const visions = visionsOf(signage);
  if (visions.length === 0) return null;
  const buffers: VisionBuffers = { pos: [], normal: [], uv: [], color: [], vision: [] };
  for (const s of visions) pushVision(buffers, s);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(buffers.pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(buffers.normal, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(buffers.uv, 2));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(buffers.color, 3));
  geo.setAttribute('vision', new THREE.Float32BufferAttribute(buffers.vision, 3));
  geo.computeBoundingSphere();
  const mesh = new THREE.Mesh(geo, getGiantVisionMaterial());
  mesh.name = 'giantVision';
  mesh.userData.noOcclusion = true;
  const used = new Set(visions.map((s) => s.variant % GIANT_VISION_STATIONS));
  /** 視錐台に入って描かれたビジョンの系統だけを、次のフレームの描き直しの対象にする */
  mesh.onBeforeRender = () => {
    for (const i of used) {
      const station = stations?.[i];
      if (station) station.visible = true;
    }
  };
  return mesh;
}

/**
 * チャンク内の巨大ビジョンが夜の路面を照らす光だまりを 1 つのメッシュにする
 * @param signage 壁面サイネージの配置（他の種別は無視する）
 * @param groundAt 地面の高さ
 * @returns メッシュ（巨大ビジョンが無ければ null）
 */
export function buildGiantVisionGlowMesh(
  signage: ReadonlyArray<BuildingSignagePlacement>,
  groundAt: (x: number, y: number) => number,
): THREE.Mesh | null {
  const quads = visionsOf(signage).map((s): GlowQuad => {
    const x = s.x + Math.cos(s.angleRad) * POOL_REACH;
    const y = s.y + Math.sin(s.angleRad) * POOL_REACH;
    return poolQuad(x, y, groundAt(x, y) + POOL_LIFT, POOL_RADIUS, [s.variant % GIANT_VISION_STATIONS, 0, 0]);
  });
  const mesh = buildNightGlowMesh(quads, groundAt);
  if (!mesh) return null;
  mesh.material = getGiantVisionGlowMaterial();
  mesh.name = 'giantVisionGlow';
  return mesh;
}
