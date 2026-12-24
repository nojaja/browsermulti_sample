import * as THREE from 'three';
import type { ShadowCaster } from '../domain/placement/projectedShadow';
import {
  BUS_STOP_BASE_HEIGHT,
  BUS_STOP_BASE_SIZE,
  BUS_STOP_POLE_DIAMETER,
  BUS_STOP_POLE_TOTAL_HEIGHT,
  BUS_STOP_SIGN_WIDTH,
  type BusStopPlacement,
} from '../domain/road/busStops';
import { createSignTexture } from './SignCanvas';
import { boxCorners, type OrientedBox, pushBox, type Sink, sinkToMesh } from './StreetDressingMesh';

/**
 * 停留所標識柱（都営バス標準型ポール・パーツ2）のプロシージャルメッシュビルダー
 *
 * 規格寸法（mm → m）:
 * - 全高: 2,300 mm (2.3 m)
 * - コンクリート基礎: 400 × 400 × 300 mm (0.4 × 0.4 × 0.3 m)
 * - ポール径: 100 mm (0.1 m)
 * - 円盤: Φ400 mm (直径 0.4 m) — 白地に緑のイチョウマーク＋「都営バス」表記
 * - 情報パネル: 幅 400 mm (0.4 m) — 緑ヘッダー「バス停留所」＋停留所名＋時刻表グリッド＋緑フッター
 */

/** コンクリート基礎の色 */
const BASE_CONCRETE_COLOR = new THREE.Color(0x9ea3a8);
/** 金属ポール・フレームの色 */
const POLE_METAL_COLOR = new THREE.Color(0xc2c8ce);

/** 円盤の中心高さ（全高 2.3m - 半径 0.2m = 2.1m） [m] */
const DISC_RADIUS = BUS_STOP_SIGN_WIDTH * 0.5;
const DISC_CENTER_Y = BUS_STOP_POLE_TOTAL_HEIGHT - DISC_RADIUS;
/** 円盤の厚み [m] */
const DISC_THICKNESS = 0.04;
/** 情報パネルの高さ・中心高さ・厚み [m] */
const PANEL_WIDTH = BUS_STOP_SIGN_WIDTH;
const PANEL_HEIGHT = 1.04;
const PANEL_BOTTOM_Y = 0.78;
const PANEL_CENTER_Y = PANEL_BOTTOM_Y + PANEL_HEIGHT * 0.5;
const PANEL_THICKNESS = 0.045;
/** 標識表面をフレームからわずかに浮かせる量 [m] */
const FACE_OFFSET = 0.002;

/**
 * 上部円盤（Φ400mm）の CanvasTexture を生成する（白地・緑枠・イチョウマーク・下部テキスト）
 * @returns テクスチャ（Canvas 非対応環境では null）
 */
function createBusStopDiscTexture(): THREE.CanvasTexture | null {
  const size = 256;
  return createSignTexture(size, size, (ctx) => {
    const cx = size * 0.5;
    const cy = size * 0.5;
    const r = size * 0.48;

    // 背景（白）
    ctx.clearRect(0, 0, size, size);
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fillStyle = '#f8faf8';
    ctx.fill();
    ctx.lineWidth = 10;
    ctx.strokeStyle = '#1f7a3e';
    ctx.stroke();

    // イチョウの葉（東京都交通局風グリーンシンボル）
    ctx.save();
    ctx.translate(cx, cy - 18);
    ctx.fillStyle = '#1e8e46';
    ctx.beginPath();
    ctx.moveTo(0, 44);
    ctx.lineTo(-8, 44);
    ctx.lineTo(-10, 18);
    ctx.quadraticCurveTo(-56, 10, -72, -32);
    ctx.quadraticCurveTo(-40, -68, -6, -54);
    ctx.lineTo(0, -28);
    ctx.lineTo(6, -54);
    ctx.quadraticCurveTo(40, -68, 72, -32);
    ctx.quadraticCurveTo(56, 10, 10, 18);
    ctx.lineTo(8, 44);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // 下部帯と「都営バス」テキスト
    ctx.fillStyle = '#1f7a3e';
    ctx.beginPath();
    ctx.arc(cx, cy, r - 6, 0.22 * Math.PI, 0.78 * Math.PI, false);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 28px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('都営バス', cx, cy + 78);
  });
}

/**
 * 中央情報パネル（幅 400mm × 高さ 1,040mm）の CanvasTexture を生成する
 * @returns テクスチャ（Canvas 非対応環境では null）
 */
function createBusStopPanelTexture(): THREE.CanvasTexture | null {
  const w = 160;
  const h = 416;
  return createSignTexture(w, h, (ctx) => {
    // 背景（白）
    ctx.fillStyle = '#f5f7f5';
    ctx.fillRect(0, 0, w, h);

    // 外枠（緑）
    ctx.strokeStyle = '#1f7a3e';
    ctx.lineWidth = 6;
    ctx.strokeRect(3, 3, w - 6, h - 6);

    // 上部緑ヘッダー「バス停留所」
    ctx.fillStyle = '#1f7a3e';
    ctx.fillRect(6, 6, w - 12, 46);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 22px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('バス停留所', w * 0.5, 30);

    // 停留所名・案内エリア
    ctx.fillStyle = '#e8f1eb';
    ctx.fillRect(10, 60, w - 20, 62);
    ctx.strokeStyle = '#9db8a6';
    ctx.lineWidth = 2;
    ctx.strokeRect(10, 60, w - 20, 62);
    ctx.fillStyle = '#1b2d22';
    ctx.font = 'bold 18px sans-serif';
    ctx.fillText('都営バス', w * 0.5, 82);
    ctx.fillStyle = '#3b4a40';
    ctx.font = '13px sans-serif';
    ctx.fillText('BUS STOP', w * 0.5, 106);

    // 時刻表ヘッダー（平日・土曜・休日風3列）
    const tableTop = 136;
    const tableH = 228;
    ctx.fillStyle = '#d7e3ee';
    ctx.fillRect(10, tableTop, 46, 22);
    ctx.fillStyle = '#e7edf2';
    ctx.fillRect(57, tableTop, 46, 22);
    ctx.fillStyle = '#f2dede';
    ctx.fillRect(104, tableTop, 46, 22);

    // 時刻表グリッド線
    ctx.strokeStyle = '#aeb6be';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(10, tableTop, w - 20, tableH);
    for (let row = 1; row <= 9; row++) {
      const y = tableTop + 22 + row * 21;
      ctx.beginPath();
      ctx.moveTo(10, y);
      ctx.lineTo(w - 10, y);
      ctx.stroke();
    }
    for (const x of [57, 104]) {
      ctx.beginPath();
      ctx.moveTo(x, tableTop);
      ctx.lineTo(x, tableTop + tableH);
      ctx.stroke();
    }

    // 下部緑フッター帯
    ctx.fillStyle = '#1f7a3e';
    ctx.fillRect(6, h - 40, w - 12, 34);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 13px sans-serif';
    ctx.fillText('東京都交通局', w * 0.5, h - 22);
  });
}

/** 標識の表示面（円盤・時刻表パネル）の形と材質 */
interface SignFace {
  name: string;
  geometry: THREE.BufferGeometry;
  material: THREE.MeshLambertMaterial;
  /** 柱の中心から面までの距離 [m] */
  offset: number;
  /** 足元から面の中心までの高さ [m] */
  height: number;
}

/**
 * 表示面の材質を作る（絵を描けない環境では単色）
 * @param map 絵
 * @param plainColor 絵が無いときの色
 * @param alphaTest 透明部分を抜くしきい値
 * @returns 材質
 */
function createFaceMaterial(
  map: THREE.Texture | null,
  plainColor: number,
  alphaTest: number,
): THREE.MeshLambertMaterial {
  return new THREE.MeshLambertMaterial({
    map,
    color: map ? 0xffffff : plainColor,
    side: THREE.DoubleSide,
    alphaTest,
  });
}

let cachedFaces: readonly SignFace[] | null = null;

/**
 * 全チャンクで共有する表示面（円盤・時刻表パネルの順）
 * @returns 表示面
 */
function getSignFaces(): readonly SignFace[] {
  cachedFaces ??= [
    {
      name: 'busStopDiscs',
      geometry: new THREE.CircleGeometry(DISC_RADIUS, 20),
      material: createFaceMaterial(createBusStopDiscTexture(), 0x1f7a3e, 0.2),
      offset: DISC_THICKNESS * 0.5 + FACE_OFFSET,
      height: DISC_CENTER_Y,
    },
    {
      name: 'busStopPanels',
      geometry: new THREE.PlaneGeometry(PANEL_WIDTH - 0.02, PANEL_HEIGHT - 0.02),
      material: createFaceMaterial(createBusStopPanelTexture(), 0xeef3ee, 0),
      offset: PANEL_THICKNESS * 0.5 + FACE_OFFSET,
      height: PANEL_CENTER_Y,
    },
  ];
  return cachedFaces;
}

/**
 * 標識柱の位置と向きに合わせた直方体
 * @param stop バス停配置
 * @param length 車道に向かう方向の長さ [m]
 * @param width 横幅 [m]
 * @param bottom 足元からの下端の高さ [m]
 * @param top 足元からの上端の高さ [m]
 * @returns 直方体
 */
function poleBox(stop: BusStopPlacement, length: number, width: number, bottom: number, top: number): OrientedBox {
  return {
    x: stop.poleX,
    y: stop.poleY,
    z0: stop.poleZ + bottom,
    z1: stop.poleZ + top,
    angle: stop.poleAngle,
    length,
    width,
  };
}

/** 骨組みの部品: [長さ, 横幅, 下端, 上端, 色] */
const FRAME_PARTS: ReadonlyArray<readonly [number, number, number, number, THREE.Color]> = [
  // コンクリート基礎
  [BUS_STOP_BASE_SIZE, BUS_STOP_BASE_SIZE, 0, BUS_STOP_BASE_HEIGHT, BASE_CONCRETE_COLOR],
  // 金属ポール（基礎の上面から円盤の中心まで）
  [BUS_STOP_POLE_DIAMETER, BUS_STOP_POLE_DIAMETER, BUS_STOP_BASE_HEIGHT, DISC_CENTER_Y, POLE_METAL_COLOR],
  // 情報パネルの外枠
  [PANEL_THICKNESS, PANEL_WIDTH, PANEL_BOTTOM_Y, PANEL_BOTTOM_Y + PANEL_HEIGHT, POLE_METAL_COLOR],
  // 円盤の厚み（薄い箱で横から見た形を出す）
  [
    DISC_THICKNESS,
    BUS_STOP_SIGN_WIDTH * 0.85,
    DISC_CENTER_Y - DISC_RADIUS * 0.85,
    DISC_CENTER_Y + DISC_RADIUS * 0.85,
    POLE_METAL_COLOR,
  ],
];

/**
 * 表示面を、すべてのバス停の表と裏に並べる
 * @param stops バス停配置
 * @param face 表示面
 * @returns インスタンスのメッシュ
 */
function buildFaceInstances(stops: readonly BusStopPlacement[], face: SignFace): THREE.InstancedMesh {
  const mesh = new THREE.InstancedMesh(face.geometry, face.material, stops.length * 2);
  mesh.name = face.name;
  const dummy = new THREE.Object3D();
  const sides = stops.flatMap((stop) => [
    { stop, angle: stop.poleAngle },
    { stop, angle: stop.poleAngle + Math.PI },
  ]);
  for (const [i, { stop, angle }] of sides.entries()) {
    const nx = Math.cos(angle);
    const ny = Math.sin(angle);
    dummy.position.set(stop.poleX + nx * face.offset, stop.poleZ + face.height, stop.poleY + ny * face.offset);
    // ワールド座標の法線 (nx, ny) は Three.js では (nx, 0, ny)
    dummy.rotation.set(0, Math.atan2(nx, ny), 0);
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
  }
  mesh.computeBoundingSphere();
  return mesh;
}

/**
 * チャンク内のバス停標識柱（基礎・ポール・円盤・時刻表パネル）を構築する
 * @param stops チャンク内のバス停配置配列
 * @returns グループ（0件なら null）
 */
export function buildBusStopPolesGroup(stops: readonly BusStopPlacement[]): THREE.Group | null {
  if (stops.length === 0) return null;
  const group = new THREE.Group();
  group.name = 'busStopPoles';
  const sink: Sink = { pos: [], col: [] };
  for (const stop of stops) {
    for (const [length, width, bottom, top, color] of FRAME_PARTS) {
      pushBox(sink, poleBox(stop, length, width, bottom, top), color);
    }
  }
  group.add(sinkToMesh(sink, 'busStopFrames'), ...getSignFaces().map((face) => buildFaceInstances(stops, face)));
  return group;
}

/**
 * バス停標識柱の影を落とす物体（基礎と標識柱本体）を返す
 * @param stop バス停配置
 * @returns 影を落とす物体の配列
 */
export function busStopShadowCasters(stop: BusStopPlacement): ShadowCaster[] {
  return [
    poleBox(stop, BUS_STOP_BASE_SIZE, BUS_STOP_BASE_SIZE, 0, BUS_STOP_BASE_HEIGHT),
    poleBox(stop, PANEL_THICKNESS + 0.04, BUS_STOP_SIGN_WIDTH, BUS_STOP_BASE_HEIGHT, BUS_STOP_POLE_TOTAL_HEIGHT),
  ].map((box) => ({ polygon: boxCorners(box), height: box.z1, baseHeight: box.z0 }));
}
