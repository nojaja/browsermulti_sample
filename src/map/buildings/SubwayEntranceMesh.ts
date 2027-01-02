/**
 * 地下鉄の出入口の描画（roppongi_plateau_map §6.4）
 *
 * 腰壁・上屋・下り階段は頂点カラーの静的メッシュ、案内板は駅名ごとに 1 つの InstancedMesh にまとめる。
 */
import * as THREE from 'three';
import {
  entrancePoint,
  SUBWAY_ENTRANCE_HEIGHT,
  SUBWAY_ENTRANCE_LENGTH,
  SUBWAY_ENTRANCE_WIDTH,
  SUBWAY_ROOF_LENGTH,
  type SubwayEntrance,
} from '../../domain/placement/subwayEntrances';
import { pushBox, type Sink, sinkToMesh } from '../environment/StreetDressingMesh';
import { buildSignFaceMesh, createSignFaceMaterial, createSignTexture } from './SignCanvas';

const WALL_COLOR = new THREE.Color(0xb9bdc0);
const ROOF_COLOR = new THREE.Color(0xd5dade);
const ROOF_TRIM_COLOR = new THREE.Color(0x1f4f9e);
const POST_COLOR = new THREE.Color(0x7d868e);
const HANDRAIL_COLOR = new THREE.Color(0xe4e8ea);
/** 階段の、口の側と奥の色 */
const STEP_NEAR = new THREE.Color(0x6a6f74);
const STEP_FAR = new THREE.Color(0x07080a);
/** 段鼻（段の先の滑り止め）の色と幅 */
const NOSING_COLOR = new THREE.Color(0xc9a227);
const NOSING_WIDTH = 0.07;
/** 腰壁の厚さと高さ・上屋の厚さと縁の張り出し・柱の太さ・段の数 */
const WALL_THICKNESS = 0.2;
const WALL_HEIGHT = 1.1;
const ROOF_THICKNESS = 0.22;
const ROOF_OVERHANG = 0.15;
const POST_WIDTH = 0.12;
const STEP_COUNT = 12;
/** 床を足元の地面から浮かせる高さ・基礎を地面へ埋める深さ [m] */
const FLOOR_LIFT = 0.06;
const FOOTING_DEPTH = 0.3;
/** 案内板の大きさ・1m あたりの画素数・上屋の縁から浮かせる量 */
const SIGN_WIDTH = 2.4;
const SIGN_HEIGHT = 0.6;
const PIXELS_PER_METER = 128;
const SIGN_GAP = 0.02;

const BACK = -SUBWAY_ENTRANCE_LENGTH / 2;
const FRONT = SUBWAY_ENTRANCE_LENGTH / 2;
const ROOF_FRONT = BACK + SUBWAY_ROOF_LENGTH;

/** 口の向きに沿った箱（範囲と高さ） */
interface LocalBox {
  /** 口の向きの始まりと終わり */
  from: number;
  to: number;
  /** 横の中心と幅 */
  across: number;
  width: number;
  z0: number;
  z1: number;
}

/**
 * 出入口の向きにそろえた箱を書く
 * @param sink 書き込み先
 * @param e 出入口
 * @param box 箱
 * @param color 色
 */
function pushLocalBox(sink: Sink, e: SubwayEntrance, box: LocalBox, color: THREE.Color): void {
  const { from, to, across, width, z0, z1 } = box;
  const [x, y] = entrancePoint(e, (from + to) / 2, across);
  pushBox(sink, { x, y, z0, z1, angle: e.angle, length: to - from, width }, color);
}

/**
 * 出入口 1 か所の、腰壁・階段・上屋を書く
 * @param sink 書き込み先
 * @param e 出入口
 */
function pushEntrance(sink: Sink, e: SubwayEntrance): void {
  const half = SUBWAY_ENTRANCE_WIDTH / 2;
  const inner = SUBWAY_ENTRANCE_WIDTH - WALL_THICKNESS * 2;
  const bottom = e.footZ - FOOTING_DEPTH;
  const floor = e.z + FLOOR_LIFT;
  const wallTop = e.z + WALL_HEIGHT;
  const roofTop = e.z + SUBWAY_ENTRANCE_HEIGHT;
  const roofBottom = roofTop - ROOF_THICKNESS;
  for (const side of [-1, 1]) {
    const across = side * (half - WALL_THICKNESS / 2);
    const wall = { across, width: WALL_THICKNESS, z0: bottom, z1: wallTop };
    pushLocalBox(sink, e, { ...wall, from: BACK, to: FRONT }, WALL_COLOR);
    const rail = { across, width: 0.08, z0: wallTop, z1: wallTop + 0.06 };
    pushLocalBox(sink, e, { ...rail, from: ROOF_FRONT, to: FRONT }, HANDRAIL_COLOR);
    for (const at of [BACK + 0.1, (BACK + ROOF_FRONT) / 2, ROOF_FRONT - 0.1]) {
      const post = { across, width: POST_WIDTH, z0: wallTop, z1: roofBottom };
      pushLocalBox(sink, e, { ...post, from: at - POST_WIDTH / 2, to: at + POST_WIDTH / 2 }, POST_COLOR);
    }
  }
  const back = { across: 0, width: inner, z0: bottom, z1: roofBottom };
  pushLocalBox(sink, e, { ...back, from: BACK, to: BACK + WALL_THICKNESS }, WALL_COLOR);
  // 地面に穴は開けられないため、下るほど暗い段で階段を表す
  const depth = (FRONT - BACK - WALL_THICKNESS) / STEP_COUNT;
  for (let i = 0; i < STEP_COUNT; i++) {
    const to = FRONT - i * depth;
    const shade = Math.min(1, i / (STEP_COUNT * 0.5)) ** 0.5;
    const step = { across: 0, width: inner, z0: bottom, z1: floor };
    pushLocalBox(sink, e, { ...step, from: to - depth, to }, STEP_NEAR.clone().lerp(STEP_FAR, shade));
    const nosing = { ...step, z0: floor, z1: floor + 0.01, from: to - NOSING_WIDTH, to };
    pushLocalBox(sink, e, nosing, NOSING_COLOR.clone().lerp(STEP_FAR, shade));
  }
  const roof = { across: 0, z0: roofBottom, z1: roofTop, from: BACK - ROOF_OVERHANG };
  const roofWidth = SUBWAY_ENTRANCE_WIDTH + ROOF_OVERHANG * 2;
  pushLocalBox(sink, e, { ...roof, to: ROOF_FRONT - 0.35, width: roofWidth }, ROOF_COLOR);
  pushLocalBox(sink, e, { ...roof, from: ROOF_FRONT - 0.35, to: ROOF_FRONT, width: roofWidth }, ROOF_TRIM_COLOR);
}

/** 案内板の形（全チャンクで共有する） */
const signGeometry = new THREE.PlaneGeometry(SIGN_WIDTH, SIGN_HEIGHT);
/** 駅名ごとの案内板の材質 */
const signMaterials = new Map<string, THREE.MeshLambertMaterial>();

/**
 * 案内板の材質を取り出す（無ければ作る）
 * @param name 駅名（空なら「地下鉄」だけを書く）
 * @returns 材質
 */
function signMaterialOf(name: string): THREE.MeshLambertMaterial {
  const cached = signMaterials.get(name);
  if (cached) return cached;
  const [w, h] = [SIGN_WIDTH * PIXELS_PER_METER, SIGN_HEIGHT * PIXELS_PER_METER].map(Math.round);
  const map = createSignTexture(w, h, (ctx) => {
    ctx.fillStyle = '#1f4f9e';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `bold ${Math.round(h * 0.5)}px sans-serif`;
    ctx.fillText(name === '' ? '地下鉄' : `${name}駅`, w / 2, h * 0.38, w * 0.92);
    ctx.font = `bold ${Math.round(h * 0.22)}px sans-serif`;
    ctx.fillText('地下鉄 SUBWAY', w / 2, h * 0.8, w * 0.92);
  });
  const material = createSignFaceMaterial(map, 0x1f4f9e, 0, THREE.FrontSide);
  signMaterials.set(name, material);
  return material;
}

/**
 * チャンク内の地下鉄の出入口を組み立てる
 * @param entrances 出入口
 * @returns グループ（0 件なら null）
 */
export function buildSubwayEntrancesGroup(entrances: readonly SubwayEntrance[]): THREE.Group | null {
  if (entrances.length === 0) return null;
  const group = new THREE.Group();
  group.name = 'subwayEntrances';
  const sink: Sink = { pos: [], col: [] };
  for (const e of entrances) pushEntrance(sink, e);
  group.add(sinkToMesh(sink, 'subwayEntranceBodies'));
  for (const name of new Set(entrances.map((e) => e.stationName))) {
    const places = entrances
      .filter((e) => e.stationName === name)
      .map((e) => {
        const [x, y] = entrancePoint(e, ROOF_FRONT + SIGN_GAP, 0);
        return { x, y, z: e.z + SUBWAY_ENTRANCE_HEIGHT - ROOF_THICKNESS / 2 + 0.1, angle: e.angle };
      });
    group.add(buildSignFaceMesh('subwayEntranceSigns', signGeometry, signMaterialOf(name), places));
  }
  return group;
}
