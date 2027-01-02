/**
 * 駅のホーム・上屋・駅舎と、駅名の看板のメッシュ（rail_station §3）
 */
import * as THREE from 'three';
import type { ShadowCaster } from '../../domain/placement/projectedShadow';
import type { StationMaterial, StationSign, StationSolid, StationStructure } from '../../domain/rail/stationStructure';
import { type Sink, pushBox, pushQuad, sinkToMesh } from '../environment/StreetDressingMesh';
import { createSignTexture } from './SignCanvas';

/** 素材ごとの色 */
const MATERIAL_COLORS: Readonly<Record<StationMaterial, THREE.Color>> = {
  platform: new THREE.Color(0xa9adb0),
  edge: new THREE.Color(0xf4f4f0),
  tactile: new THREE.Color(0xe8b414),
  wall: new THREE.Color(0xd9dcdb),
  roof: new THREE.Color(0x9fb0ba),
  rib: new THREE.Color(0xd5dde1),
  skylight: new THREE.Color(0x7fa6b8),
  fascia: new THREE.Color(0x1f8f4d),
  steel: new THREE.Color(0x7d8a94),
  deck: new THREE.Color(0xb4aea4),
  house: new THREE.Color(0xe6e0d4),
  glass: new THREE.Color(0x35566b),
  stairs: new THREE.Color(0x5d6469),
};
/** 影を落とす素材（薄い線や手すりは除く） */
const SHADOW_MATERIALS: ReadonlySet<StationMaterial> = new Set(['platform', 'roof', 'deck', 'house']);
/** 看板の厚み [m] */
const SIGN_THICKNESS = 0.16;
/** 看板の絵を板の面から浮かせる距離 [m] */
const SIGN_FACE_OFFSET = 0.02;
/** 看板の絵の、1m あたりの画素数 */
const SIGN_PIXELS_PER_METER = 64;
const SIGN_FRAME = new THREE.Color(0x3b444b);

/** 平面の点と標高 */
type Point3 = [number, number, number];

/**
 * 部材 1 つの側面・上面・下面を書く
 * @param sink 書き込み先
 * @param solid 部材
 */
function pushSolid(sink: Sink, solid: StationSolid): void {
  const color = MATERIAL_COLORS[solid.material];
  // 平面の角は、始端の 2 点・終端の 2 点の順に並ぶ
  const ends = [0, 0, 1, 1];
  const low = solid.base.map(([x, y], i): Point3 => [x, y, solid.bottom[ends[i]]]);
  const high = solid.base.map(([x, y], i): Point3 => [x, y, solid.top[ends[i]]]);
  for (let i = 0; i < 4; i++) {
    const next = (i + 1) % 4;
    pushQuad(sink, low[i], low[next], high[next], high[i], color);
  }
  pushQuad(sink, high[0], high[1], high[2], high[3], color);
  pushQuad(sink, low[3], low[2], low[1], low[0], color);
}

/**
 * ホームの駅名標を描く（白地に駅名と、下の緑の帯）
 * @param ctx 描画先
 * @param name 駅名
 * @param w 幅 [px]
 * @param h 高さ [px]
 */
function drawBoard(ctx: CanvasRenderingContext2D, name: string, w: number, h: number): void {
  ctx.fillStyle = '#fbfbf8';
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#1f8f4d';
  ctx.fillRect(0, h * 0.72, w, h * 0.13);
  ctx.fillStyle = '#14532d';
  ctx.fillRect(w * 0.44, h * 0.72, w * 0.12, h * 0.13);
  ctx.fillStyle = '#16191c';
  ctx.font = `bold ${Math.round(h * 0.44)}px sans-serif`;
  ctx.fillText(name, w / 2, h * 0.38, w * 0.9);
}

/**
 * 入口の看板を描く（緑地に白い駅名）
 * @param ctx 描画先
 * @param name 駅名
 * @param w 幅 [px]
 * @param h 高さ [px]
 */
function drawGate(ctx: CanvasRenderingContext2D, name: string, w: number, h: number): void {
  ctx.fillStyle = '#14703c';
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#f7f9f5';
  ctx.fillRect(0, h * 0.86, w, h * 0.06);
  ctx.font = `bold ${Math.round(h * 0.6)}px sans-serif`;
  ctx.fillText(`${name}駅`, w / 2, h * 0.45, w * 0.92);
}

const signMaterials = new Map<string, THREE.MeshLambertMaterial>();

/**
 * 看板の絵のマテリアル（駅名と形が同じ看板で共有する）
 * @param sign 看板
 * @returns マテリアル
 */
function signMaterial(sign: StationSign): THREE.MeshLambertMaterial {
  const [w, h] = [sign.width, sign.height].map((m) => Math.round(m * SIGN_PIXELS_PER_METER));
  const key = [sign.style, sign.name, w, h].join('|');
  const cached = signMaterials.get(key);
  if (cached) return cached;
  const map = createSignTexture(w, h, (ctx) => {
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    (sign.style === 'board' ? drawBoard : drawGate)(ctx, sign.name, w, h);
  });
  // 夜も読めるように、絵を弱く光らせる
  const glow = map ? { emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0.35 } : {};
  const material = new THREE.MeshLambertMaterial({ map, side: THREE.DoubleSide, ...glow });
  signMaterials.set(key, material);
  return material;
}

/**
 * 看板の絵の面
 * @param sign 看板
 * @returns 面
 */
function buildSignFace(sign: StationSign): THREE.Mesh {
  const face = new THREE.Mesh(new THREE.PlaneGeometry(sign.width, sign.height), signMaterial(sign));
  const reach = SIGN_THICKNESS / 2 + SIGN_FACE_OFFSET;
  const [nx, ny] = [Math.cos(sign.facing), Math.sin(sign.facing)];
  face.position.set(sign.x + nx * reach, sign.z, sign.y + ny * reach);
  // 平面の表は +Z を向くので、正面の向きへ回す
  face.rotation.y = Math.atan2(nx, ny);
  return face;
}

/**
 * 駅のメッシュを作る（部材は 1 つに結合し、看板の絵だけ別の面にする）
 * @param structure 部材と看板
 * @returns 駅のグループ（何も無ければ null）
 */
export function buildStationGroup(structure: StationStructure): THREE.Group | null {
  if (structure.solids.length === 0 && structure.signs.length === 0) return null;
  const sink: Sink = { pos: [], col: [] };
  for (const solid of structure.solids) pushSolid(sink, solid);
  for (const s of structure.signs) {
    const [z0, z1] = [s.z - s.height / 2 - 0.08, s.z + s.height / 2 + 0.08];
    const board = {
      x: s.x,
      y: s.y,
      z0,
      z1,
      angle: s.facing + Math.PI / 2,
      length: s.width + 0.16,
      width: SIGN_THICKNESS,
    };
    pushBox(sink, board, SIGN_FRAME);
  }
  const group = new THREE.Group();
  group.name = 'station';
  group.add(sinkToMesh(sink, 'stationStructure'), ...structure.signs.map(buildSignFace));
  return group;
}

/**
 * 駅の影を落とす物体（ホームの床・上屋・人工地盤・駅舎）
 * @param solids 部材
 * @param groundAt 地面の高さ
 * @returns 影を落とす物体
 */
export function stationShadowCasters(
  solids: readonly StationSolid[],
  groundAt: (x: number, y: number) => number,
): ShadowCaster[] {
  return solids
    .filter((s) => SHADOW_MATERIALS.has(s.material))
    .map((s) => {
      const ground = groundAt(...s.base[0]);
      return {
        polygon: s.base.map(([x, y]): [number, number] => [x, y]),
        height: Math.max(...s.top) - ground,
        baseHeight: Math.max(0, Math.min(...s.bottom) - ground),
      };
    });
}
