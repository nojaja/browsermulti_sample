/**
 * 高速道路の標識（出口・入口の案内、自動車専用、最高速度）の描画（road_geometry_and_junction §9.7）
 *
 * 支柱と板の骨組みは頂点カラーの静的メッシュ、表示面は同じ内容ごとに 1 つの InstancedMesh にまとめる。
 */
import * as THREE from 'three';
import { EXPRESSWAY_SPEED_LIMIT, type ExpresswaySign, type ExpresswaySignKind } from '../../domain/road/expressway';
import { buildSignFaceMesh, createSignFaceMaterial, createSignTexture } from '../buildings/SignCanvas';
import { pushBox, type Sink, sinkToMesh } from '../environment/StreetDressingMesh';

const FRAME_COLOR = new THREE.Color(0xb4bac0);
/** 支柱の太さ・板の厚み・支柱の中心から板の中心までの距離・面を板から浮かせる量 [m] */
const POLE_WIDTH = 0.18;
const PANEL_THICKNESS = 0.06;
const PANEL_OFFSET = 0.14;
const FACE_GAP = 0.01;
/** 表示面 1m あたりの画素数 */
const PIXELS_PER_METER = 96;

const GUIDE_GREEN = '#0b7a43';
const WHITE = '#ffffff';
const MOTOR_BLUE = '#1553a6';
const LIMIT_RED = '#c8161d';

/** 標識の種類ごとの形 */
interface SignShape {
  /** 表示面の幅と高さ [m]（丸い標識は直径） */
  width: number;
  height: number;
  /** 足元から表示面の中心までの高さ [m] */
  center: number;
  /** 支柱から車線の側へ張り出す距離 [m] */
  reach: number;
  round: boolean;
  /** 絵を描けない環境での色 */
  plainColor: number;
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number, name: string) => void;
}

/**
 * 文字を中央に描く（幅に収まらなければ縮める）
 * @param ctx 描画先
 * @param text 文字
 * @param x 中心 X [px]
 * @param y 中心 Y [px]
 * @param size 文字の大きさ [px]
 * @param maxWidth 最大の幅 [px]
 */
function drawText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  size: number,
  maxWidth: number,
): void {
  ctx.font = `bold ${size}px sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y, maxWidth);
}

/**
 * 緑の案内標識を描く処理を作る
 * @param heading 上段の文字
 * @param sub 上段の英語
 * @returns 描く処理
 */
function guideBoard(heading: string, sub: string): SignShape['draw'] {
  return (ctx, w, h, name) => {
    ctx.fillStyle = GUIDE_GREEN;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = WHITE;
    ctx.lineWidth = h * 0.03;
    ctx.strokeRect(h * 0.05, h * 0.05, w - h * 0.1, h * 0.9);
    ctx.fillStyle = WHITE;
    if (name === '') {
      drawText(ctx, heading, w / 2, h * 0.42, h * 0.42, w * 0.85);
      drawText(ctx, sub, w / 2, h * 0.78, h * 0.18, w * 0.85);
      return;
    }
    drawText(ctx, name, w / 2, h * 0.34, h * 0.36, w * 0.85);
    drawText(ctx, `${heading} ${sub}`, w / 2, h * 0.74, h * 0.22, w * 0.85);
  };
}

/**
 * 丸い標識の地と縁を描く
 * @param ctx 描画先
 * @param w 直径 [px]
 * @param fill 地の色
 * @param border 縁の色
 */
function drawDisc(ctx: CanvasRenderingContext2D, w: number, fill: string, border: string): void {
  ctx.beginPath();
  ctx.arc(w / 2, w / 2, w * 0.43, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = w * 0.12;
  ctx.strokeStyle = border;
  ctx.stroke();
}

/**
 * 最高速度の標識（赤い縁・青い数字）
 * @param ctx 描画先
 * @param w 直径 [px]
 */
function drawSpeedLimit(ctx: CanvasRenderingContext2D, w: number): void {
  drawDisc(ctx, w, WHITE, LIMIT_RED);
  ctx.fillStyle = MOTOR_BLUE;
  drawText(ctx, String(EXPRESSWAY_SPEED_LIMIT), w / 2, w * 0.52, w * 0.5, w * 0.7);
}

/**
 * 自動車専用の標識（青地に、正面から見た白い車）
 * @param ctx 描画先
 * @param w 直径 [px]
 */
function drawMotorOnly(ctx: CanvasRenderingContext2D, w: number): void {
  drawDisc(ctx, w, MOTOR_BLUE, MOTOR_BLUE);
  ctx.fillStyle = WHITE;
  ctx.fillRect(w * 0.33, w * 0.3, w * 0.34, w * 0.2);
  ctx.fillRect(w * 0.24, w * 0.48, w * 0.52, w * 0.17);
  ctx.fillRect(w * 0.27, w * 0.65, w * 0.1, w * 0.09);
  ctx.fillRect(w * 0.63, w * 0.65, w * 0.1, w * 0.09);
  ctx.fillStyle = MOTOR_BLUE;
  ctx.fillRect(w * 0.37, w * 0.34, w * 0.26, w * 0.13);
  ctx.fillRect(w * 0.29, w * 0.53, w * 0.09, w * 0.06);
  ctx.fillRect(w * 0.62, w * 0.53, w * 0.09, w * 0.06);
}

const SIGN_SHAPES: Readonly<Record<ExpresswaySignKind, SignShape>> = {
  exit: {
    width: 3.4,
    height: 1.7,
    center: 5.9,
    reach: 2.4,
    round: false,
    plainColor: 0x0b7a43,
    draw: guideBoard('出口', 'EXIT'),
  },
  entrance: {
    width: 2.2,
    height: 1.3,
    center: 3.2,
    reach: 0,
    round: false,
    plainColor: 0x0b7a43,
    draw: guideBoard('入口', 'ENTRANCE'),
  },
  motor_only: {
    width: 1,
    height: 1,
    center: 2.7,
    reach: 0,
    round: true,
    plainColor: 0x1553a6,
    draw: drawMotorOnly,
  },
  speed_limit: {
    width: 1,
    height: 1,
    center: 2.7,
    reach: 0,
    round: true,
    plainColor: 0xf4f4f4,
    draw: drawSpeedLimit,
  },
};

/** 表示面の形と材質 */
interface SignFace {
  geometry: THREE.BufferGeometry;
  material: THREE.MeshLambertMaterial;
}

/** 種類と名前ごとの表示面（全チャンクで共有する） */
const faceCache = new Map<string, SignFace>();

/**
 * 表示面を取り出す（無ければ作る）
 * @param sign 標識
 * @returns 表示面
 */
function faceOf(sign: Pick<ExpresswaySign, 'kind' | 'name'>): SignFace {
  const key = `${sign.kind}:${sign.name}`;
  const cached = faceCache.get(key);
  if (cached) return cached;
  const { width, height, round, plainColor, draw } = SIGN_SHAPES[sign.kind];
  const [w, h] = [Math.round(width * PIXELS_PER_METER), Math.round(height * PIXELS_PER_METER)];
  const map = createSignTexture(w, h, (ctx) => draw(ctx, w, h, sign.name));
  const face = {
    geometry: round ? new THREE.CircleGeometry(width / 2, 24) : new THREE.PlaneGeometry(width, height),
    material: createSignFaceMaterial(map, plainColor, round ? 0.2 : 0, THREE.FrontSide),
  };
  faceCache.set(key, face);
  return face;
}

/**
 * 支柱から、正面の向きと車線の側へずらした位置
 * @param sign 標識
 * @param front 正面の向きの距離 [m]
 * @param lane 車線の側への距離 [m]
 * @returns 位置
 */
function besidePole(sign: ExpresswaySign, front: number, lane: number): { x: number; y: number } {
  const [nx, ny] = [Math.cos(sign.facing), Math.sin(sign.facing)];
  // 左側通行の支柱は車の左にあり、車線は正面に向かって立つ人から見て左にある
  return { x: sign.x + nx * front + ny * lane, y: sign.y + ny * front - nx * lane };
}

/**
 * 支柱・腕・板を書く
 * @param sink 書き込み先
 * @param sign 標識
 */
function pushSignFrame(sink: Sink, sign: ExpresswaySign): void {
  const { width, height, center, reach, round } = SIGN_SHAPES[sign.kind];
  const base = { angle: sign.facing, z0: sign.z };
  const top = sign.z + center + (reach > 0 ? height / 2 : 0);
  pushBox(sink, { ...base, x: sign.x, y: sign.y, z1: top, length: POLE_WIDTH, width: POLE_WIDTH }, FRAME_COLOR);
  if (reach > 0) {
    for (const z of [center - height / 4, center + height / 4]) {
      const at = besidePole(sign, 0, reach / 2);
      const [z0, z1] = [sign.z + z - POLE_WIDTH / 2, sign.z + z + POLE_WIDTH / 2];
      pushBox(sink, { ...base, ...at, z0, z1, length: POLE_WIDTH * 0.7, width: reach }, FRAME_COLOR);
    }
  }
  // 丸い標識の板は、円からはみ出さない大きさの四角にする
  const k = round ? Math.SQRT1_2 : 1;
  const [z0, z1] = [sign.z + center - (height * k) / 2, sign.z + center + (height * k) / 2];
  const panel = { ...base, ...besidePole(sign, PANEL_OFFSET, reach), z0, z1 };
  pushBox(sink, { ...panel, length: PANEL_THICKNESS, width: width * k }, FRAME_COLOR);
}

/**
 * チャンク内の高速道路の標識を組み立てる
 * @param signs 標識
 * @returns グループ（0 件なら null）
 */
export function buildExpresswaySignsGroup(signs: readonly ExpresswaySign[]): THREE.Group | null {
  if (signs.length === 0) return null;
  const group = new THREE.Group();
  group.name = 'expresswaySigns';
  const sink: Sink = { pos: [], col: [] };
  const byFace = new Map<SignFace, ExpresswaySign[]>();
  for (const sign of signs) {
    pushSignFrame(sink, sign);
    const face = faceOf(sign);
    byFace.set(face, [...(byFace.get(face) ?? []), sign]);
  }
  group.add(sinkToMesh(sink, 'expresswaySignFrames'));
  for (const [face, list] of byFace) {
    const places = list.map((sign) => {
      const { center, reach } = SIGN_SHAPES[sign.kind];
      const at = besidePole(sign, PANEL_OFFSET + PANEL_THICKNESS / 2 + FACE_GAP, reach);
      return { ...at, z: sign.z + center, angle: sign.facing };
    });
    group.add(buildSignFaceMesh('expresswaySignFaces', face.geometry, face.material, places));
  }
  return group;
}
