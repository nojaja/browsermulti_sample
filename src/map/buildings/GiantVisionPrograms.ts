/**
 * 巨大ビジョンに流す 6 番組の絵（docs/reference/3d.html の映像を Canvas 2D で描く）
 *
 * 512×384 の座標で描く。実在の商標は使わない。毎フレーム描くため、重いぼかしを使う光る文字は 1 度だけ描いて使い回す。
 */

import { mulberry32 } from '../../domain/math/prng';
import type { GiantVisionFrame } from '../../domain/vfx/giantVision';

type Ctx = CanvasRenderingContext2D;

/** 絵の座標の幅・高さ */
export const GIANT_VISION_ART_WIDTH = 512;
export const GIANT_VISION_ART_HEIGHT = 384;

const W = GIANT_VISION_ART_WIDTH;
const H = GIANT_VISION_ART_HEIGHT;
const WHITE = '#ffffff';
const NAVY = '#0f172a';
const INK = '#1e293b';
const SKY = '#38bdf8';
const AMBER = '#f59e0b';
const ORANGE = '#ea580c';
const PINK = '#fda4af';
const YELLOW = '#facc15';
const CREAM = '#fef08a';
const ROSE = '#f43f5e';

/**
 * 太字のフォント指定を作る
 * @param px 大きさ [px]
 * @returns フォント指定
 */
function bold(px: number): string {
  return `900 ${px}px "Orbitron", "Noto Sans JP", sans-serif`;
}

/**
 * 画面全体を直線グラデーションで塗る
 * @param ctx 2D コンテキスト
 * @param x1 終点 X（始点は左上）
 * @param stops 位置と色
 */
function fillBackground(ctx: Ctx, x1: number, stops: ReadonlyArray<readonly [number, string]>): void {
  const grad = ctx.createLinearGradient(0, 0, x1, H);
  for (const [at, color] of stops) grad.addColorStop(at, color);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);
}

/**
 * 多角形を塗る
 * @param ctx 2D コンテキスト
 * @param color 色
 * @param points 頂点
 */
function fillPoly(ctx: Ctx, color: string, points: ReadonlyArray<readonly [number, number]>): void {
  ctx.fillStyle = color;
  ctx.beginPath();
  for (const [i, [x, y]] of points.entries()) {
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
}

/**
 * 楕円を塗る
 * @param ctx 2D コンテキスト
 * @param color 色
 * @param x 中心 X
 * @param y 中心 Y
 * @param rx 横の半径
 * @param ry 縦の半径
 * @param rotation 傾き [rad]
 */
function fillEllipse(ctx: Ctx, color: string, x: number, y: number, rx: number, ry: number, rotation = 0): void {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, rotation, 0, Math.PI * 2);
  ctx.fill();
}

/** 文字の指定 */
interface TextSpec {
  x: number;
  y: number;
  px: number;
  color: string;
  align?: CanvasTextAlign;
  /** 光の色（省略時は光らせない） */
  glow?: string;
}

/** 光る文字の絵の幅・高さ [px] */
const GLOW_TEXT_WIDTH = W;
const GLOW_TEXT_HEIGHT = 160;

/** 描くのが重い絵（光る文字・泡）の使い回し */
const sprites = new Map<string, HTMLCanvasElement>();

/**
 * 使い回す絵を返す（初回に描く）
 * @param key 絵の名前
 * @param width 幅 [px]
 * @param height 高さ [px]
 * @param draw 描く処理
 * @returns 絵
 */
function getSprite(key: string, width: number, height: number, draw: (ctx: Ctx) => void): HTMLCanvasElement {
  const cached = sprites.get(key);
  if (cached) return cached;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (ctx) draw(ctx);
  sprites.set(key, canvas);
  return canvas;
}

/**
 * 文字を塗る
 * @param ctx 2D コンテキスト
 * @param text 文字
 * @param s 位置・大きさ・色
 */
function fillText(ctx: Ctx, text: string, s: TextSpec): void {
  ctx.font = bold(s.px);
  ctx.textAlign = s.align ?? 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = s.color;
  ctx.fillText(text, s.x, s.y);
}

/**
 * 光る文字の絵を返す
 * @param text 文字
 * @param s 大きさ・色
 * @param glow 光の色
 * @returns 文字を中央に描いた絵
 */
function getGlowText(text: string, s: TextSpec, glow: string): HTMLCanvasElement {
  const key = `${text}|${s.px}|${s.color}|${glow}`;
  return getSprite(key, GLOW_TEXT_WIDTH, GLOW_TEXT_HEIGHT, (ctx) => {
    ctx.shadowColor = glow;
    ctx.shadowBlur = 22;
    const centered: TextSpec = { x: GLOW_TEXT_WIDTH / 2, y: GLOW_TEXT_HEIGHT / 2, px: s.px, color: s.color };
    // 重ねて描いて、光を濃くする
    for (let i = 0; i < 2; i++) fillText(ctx, text, centered);
  });
}

/**
 * 文字を描く（光の色があれば、中央揃えの光る文字の絵を貼る）
 * @param ctx 2D コンテキスト
 * @param text 文字
 * @param s 位置・大きさ・色
 */
function drawText(ctx: Ctx, text: string, s: TextSpec): void {
  if (s.glow) {
    ctx.drawImage(getGlowText(text, s, s.glow), s.x - GLOW_TEXT_WIDTH / 2, s.y - GLOW_TEXT_HEIGHT / 2);
    return;
  }
  fillText(ctx, text, s);
}

/** 流れる文字の帯 */
interface TickerSpec {
  x: number;
  y: number;
  w: number;
  h: number;
  back: string;
  color: string;
  px: number;
  /** 速さ [px/s] */
  speed: number;
}

/**
 * 右から左へ途切れずに流れる文字の帯を描く
 * @param ctx 2D コンテキスト
 * @param text 文字
 * @param t 時刻 [s]
 * @param s 帯の位置と色
 */
function drawTicker(ctx: Ctx, text: string, t: number, s: TickerSpec): void {
  ctx.save();
  ctx.fillStyle = s.back;
  ctx.fillRect(s.x, s.y, s.w, s.h);
  ctx.beginPath();
  ctx.rect(s.x, s.y, s.w, s.h);
  ctx.clip();
  // 全角 1 文字 = px、半角はその 0.62 倍とみなした文字列の長さで折り返す
  const chars = [...text];
  const span = chars.reduce((sum, c) => sum + (c.charCodeAt(0) < 0x100 ? 0.62 : 1) * s.px, 0);
  const x = s.x - ((t * s.speed) % span);
  for (const k of [0, 1]) {
    drawText(ctx, text, { x: x + span * k, y: s.y + s.h / 2, px: s.px, color: s.color, align: 'left' });
  }
  ctx.restore();
}

/**
 * 番組 0: NEON 24（動くグリッド・斜めの光帯・ネオン枠・ずれる文字）
 * @param ctx 2D コンテキスト
 * @param t 時刻 [s]
 */
function drawNeon24(ctx: Ctx, t: number): void {
  fillBackground(ctx, W, [
    [0, '#1e0046'],
    [0.38 + Math.sin(t * 1.1) * 0.075, '#8f0d64'],
    [0.75, '#e84118'],
    [1, '#f79f1f'],
  ]);
  const horizon = H * 0.56;
  ctx.strokeStyle = 'rgba(255, 110, 230, 0.32)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = -8; i <= 8; i++) {
    ctx.moveTo(W / 2 + i * 26, horizon);
    ctx.lineTo(W / 2 + i * 115, H);
  }
  for (let j = 0; j < 7; j++) {
    const y = horizon + (j / 7 + ((t * 0.45) % (1 / 7))) ** 1.8 * (H - horizon);
    ctx.moveTo(0, y);
    ctx.lineTo(W, y);
  }
  ctx.stroke();

  const beam = ((t * 240) % (W + 300)) - 150;
  fillPoly(ctx, 'rgba(255, 255, 255, 0.2)', [
    [beam, 0],
    [beam + 65, 0],
    [beam - 45, H],
    [beam - 110, H],
  ]);
  ctx.strokeStyle = `rgba(255, 255, 255, ${0.85 * (0.75 + 0.25 * Math.sin(t * 7))})`;
  ctx.lineWidth = 6;
  ctx.strokeRect(14, 14, W - 28, H - 28);
  ctx.strokeStyle = '#00f2fe';
  ctx.lineWidth = 2;
  ctx.strokeRect(24, 24, W - 48, H - 48);

  const title = { x: W / 2, y: H * 0.41, px: 94 };
  if (Math.sin(t * 17.3) > 0.93) {
    const shift = Math.sin(t * 91) * 7;
    drawText(ctx, 'NEON 24', { ...title, x: title.x + shift, color: 'rgba(0, 255, 255, 0.8)' });
    drawText(ctx, 'NEON 24', { ...title, x: title.x - shift, color: 'rgba(255, 0, 128, 0.8)' });
  }
  drawText(ctx, 'NEON 24', { ...title, color: WHITE, glow: '#ff00cc' });
  drawText(ctx, 'ネオン横丁', { x: W / 2, y: H * 0.65, px: 50, color: '#fff5b8', glow: '#00f2fe' });
  drawTicker(ctx, '★ 24時間営業 SHIBUYA NIGHT SPOT ★ グルメ・エンタメ・ライブ ★ OPEN NOW ', t, {
    x: 28,
    y: H - 68,
    w: W - 56,
    h: 34,
    back: 'rgba(0, 0, 0, 0.55)',
    color: SKY,
    px: 18,
    speed: 95,
  });
}

/** 部屋の手前の枠・奥の壁の、画面の端からの距離 */
const ROOM = { x: 56, y: 44, innerX: 110, innerY: 86 };

/** 奥行きのある部屋と手前の白い枠を描く（ネコが枠より手前に重なって飛び出して見える） */
const ROOM_FACES: ReadonlyArray<readonly [string, ReadonlyArray<readonly [number, number]>]> = [
  [
    '#93c5fd',
    [
      [ROOM.innerX, ROOM.innerY],
      [W - ROOM.innerX, ROOM.innerY],
      [W - ROOM.innerX, H - ROOM.innerY],
      [ROOM.innerX, H - ROOM.innerY],
    ],
  ],
  [
    '#e2e8f0',
    [
      [ROOM.x, ROOM.y],
      [ROOM.innerX, ROOM.innerY],
      [ROOM.innerX, H - ROOM.innerY],
      [ROOM.x, H - ROOM.y],
    ],
  ],
  [
    '#cbd5e1',
    [
      [W - ROOM.x, ROOM.y],
      [W - ROOM.innerX, ROOM.innerY],
      [W - ROOM.innerX, H - ROOM.innerY],
      [W - ROOM.x, H - ROOM.y],
    ],
  ],
  [
    AMBER,
    [
      [ROOM.x, H - ROOM.y],
      [ROOM.innerX, H - ROOM.innerY],
      [W - ROOM.innerX, H - ROOM.innerY],
      [W - ROOM.x, H - ROOM.y],
    ],
  ],
  [
    '#f8fafc',
    [
      [ROOM.x, ROOM.y],
      [W - ROOM.x, ROOM.y],
      [W - ROOM.innerX, ROOM.innerY],
      [ROOM.innerX, ROOM.innerY],
    ],
  ],
];

/**
 * ネコの耳を描く
 * @param ctx 2D コンテキスト
 * @param side 左 -1・右 1
 * @param color 毛の色
 * @param angle 傾き [rad]
 */
function drawCatEar(ctx: Ctx, side: number, color: string, angle: number): void {
  ctx.save();
  ctx.rotate(angle);
  fillPoly(ctx, color, [
    [78 * side, -32],
    [96 * side, -125],
    [18 * side, -76],
  ]);
  fillPoly(ctx, PINK, [
    [72 * side, -45],
    [85 * side, -104],
    [32 * side, -72],
  ]);
  ctx.restore();
}

/**
 * ネコの片側の目とヒゲを描く
 * @param ctx 2D コンテキスト
 * @param side 左 -1・右 1
 * @param t 時刻 [s]
 */
function drawCatEyeAndWhiskers(ctx: Ctx, side: number, t: number): void {
  const ex = 40 * side;
  if (Math.sin(t * 2.1) > 0.94) {
    ctx.strokeStyle = INK;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(ex, -6, 16, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
  } else {
    const look = Math.sin(t * 1.5) * 5;
    fillEllipse(ctx, AMBER, ex, -6, 18, 20);
    fillEllipse(ctx, NAVY, ex + look, -6, 10, 14);
    fillEllipse(ctx, WHITE, ex + look - 5, -13, 5, 5);
  }
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  for (let i = -1; i <= 1; i++) {
    ctx.moveTo(side * 52, 16 + i * 10);
    ctx.lineTo(side * 120, 10 + i * 18);
  }
  ctx.stroke();
}

/**
 * ネコの顔を描く（原点が顔の中心）
 * @param ctx 2D コンテキスト
 * @param t 時刻 [s]
 */
function drawCatFace(ctx: Ctx, t: number): void {
  drawCatEar(ctx, -1, ORANGE, -0.18 - (Math.sin(t * 9) > 0.85 ? 0.14 : 0));
  drawCatEar(ctx, 1, INK, 0.18);
  fillEllipse(ctx, WHITE, 0, 0, 108, 92);
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(0, 0, 108, 92, 0, 0, Math.PI * 2);
  ctx.clip();
  fillEllipse(ctx, ORANGE, -68, -58, 66, 66);
  fillEllipse(ctx, INK, 72, -55, 62, 62);
  ctx.restore();

  ctx.lineCap = 'round';
  for (const side of [-1, 1]) drawCatEyeAndWhiskers(ctx, side, t);
  fillPoly(ctx, '#fb7185', [
    [-9, 14],
    [9, 14],
    [0, 24],
  ]);
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(10, 28, 10, Math.PI * 0.15, Math.PI);
  ctx.arc(-10, 28, 10, 0, Math.PI * 0.85);
  ctx.stroke();
}

/**
 * 枠に乗る前足と肉球を描く
 * @param ctx 2D コンテキスト
 * @param x 中心 X
 * @param y 中心 Y
 * @param scale 大きさ
 */
function drawCatPaw(ctx: Ctx, x: number, y: number, scale: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  fillEllipse(ctx, 'rgba(0, 0, 0, 0.3)', 0, 8, 41, 30);
  fillEllipse(ctx, WHITE, 0, 0, 38, 28);
  fillEllipse(ctx, PINK, 0, 5, 14, 10);
  for (const ox of [-16, 0, 16]) fillEllipse(ctx, PINK, ox, ox === 0 ? -14 : -10, 6, 6);
  ctx.restore();
}

/**
 * 番組 1: 枠から飛び出す巨大三毛ネコ
 * @param ctx 2D コンテキスト
 * @param t 時刻 [s]
 */
function drawCat(ctx: Ctx, t: number): void {
  ctx.fillStyle = INK;
  ctx.fillRect(0, 0, W, H);
  for (const [color, points] of ROOM_FACES) fillPoly(ctx, color, points);
  ctx.strokeStyle = WHITE;
  ctx.lineWidth = 14;
  ctx.strokeRect(ROOM.x, ROOM.y, W - ROOM.x * 2, H - ROOM.y * 2);

  const cx = W * 0.5;
  const cy = H * 0.53 + Math.sin(t * 2.4) * 8;
  const reach = Math.max(0, Math.sin(t * 2.2));
  fillEllipse(ctx, 'rgba(15, 23, 42, 0.35)', cx + 12, H - ROOM.y + 6, 115, 22);
  fillEllipse(ctx, '#fffbeb', cx, cy + 70, 105, 80);
  fillEllipse(ctx, ORANGE, cx - 58, cy + 52, 42, 34, -0.4);
  fillEllipse(ctx, INK, cx + 55, cy + 62, 36, 30, 0.3);
  ctx.save();
  ctx.translate(cx, cy - 18);
  ctx.rotate(Math.sin(t * 1.3) * 0.08);
  drawCatFace(ctx, t);
  ctx.restore();
  drawCatPaw(ctx, cx - 72, H - ROOM.y + 4 + reach * 16, 1 + reach * 0.28);
  drawCatPaw(ctx, cx + 76, H - ROOM.y + 8 - reach * 6, 1);

  ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
  ctx.fillRect(W - 156, 12, 142, 32);
  drawText(ctx, '3D VISION', { x: W - 85, y: 28, px: 16, color: SKY });
}

/**
 * 番組 2: 音楽に合わせて動く棒と図形
 * @param ctx 2D コンテキスト
 * @param t 時刻 [s]
 */
function drawBeat(ctx: Ctx, t: number): void {
  fillBackground(ctx, W, [
    [0, '#070b19'],
    [0.45, '#1e1b4b'],
    [0.85, '#9a3412'],
    [1, '#f97316'],
  ]);
  // 約 126 BPM
  const beat = Math.abs(Math.sin(t * Math.PI * 2.1)) ** 3;
  ctx.save();
  ctx.translate(W / 2, H / 2);
  ctx.rotate(t * 0.5);
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
  ctx.lineWidth = 3;
  const half = (100 + beat * 35) * 0.7;
  for (let k = 0; k < 3; k++) {
    ctx.rotate(Math.PI / 6);
    ctx.strokeRect(-half, -half, half * 2, half * 2);
  }
  ctx.restore();

  const barW = (W - 48) / 24;
  for (let i = 0; i < 24; i++) {
    const level = Math.abs(Math.sin(t * 5.2 + i * 0.55) * Math.cos(t * 2.8 - i * 0.3));
    const barH = 24 + level * 110 + beat * 40;
    ctx.fillStyle = `hsla(${Math.floor((190 + i * 7 + t * 40) % 360)}, 95%, 60%, 0.85)`;
    ctx.fillRect(26 + i * barW, H - 22 - barH, barW - 4, barH);
  }

  ctx.save();
  ctx.translate(W / 2, H * 0.42);
  ctx.scale(1 + beat * 0.08, 1 + beat * 0.08);
  drawText(ctx, 'TOKYO', { x: 0, y: -18, px: 84, color: WHITE, glow: '#f97316' });
  drawText(ctx, 'ビートスクエア', { x: 0, y: 48, px: 42, color: '#e0f2fe', glow: '#0ea5e9' });
  ctx.restore();
  ctx.fillStyle = '#ef4444';
  ctx.fillRect(22, 18, 86, 26);
  drawText(ctx, '● LIVE MV', { x: 65, y: 31, px: 14, color: WHITE });
  drawText(ctx, 'NEW SINGLE OUT NOW', { x: W - 24, y: 31, px: 16, color: '#fed7aa', align: 'right' });
}

/**
 * 時刻を HH:MM にする
 * @param hours 時刻 [時]
 * @returns 文字列
 */
function clockText(hours: number): string {
  const minutes = Math.floor(hours * 60) % 1440;
  return `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
}

/**
 * 番組 3: 時刻・天気・速報
 * @param ctx 2D コンテキスト
 * @param t 時刻 [s]
 * @param hours ゲーム内の時刻 [時]
 */
function drawNews(ctx: Ctx, t: number, hours: number): void {
  fillBackground(ctx, W, [
    [0, NAVY],
    [1, '#1d4ed8'],
  ]);
  ctx.fillStyle = '#0284c7';
  ctx.fillRect(0, 0, W, 58);
  drawText(ctx, 'SHIBUYA CITY INFO', { x: 20, y: 30, px: 26, color: WHITE, align: 'left' });
  drawText(ctx, clockText(hours), { x: W - 20, y: 30, px: 32, color: CREAM, align: 'right' });
  ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
  ctx.fillRect(20, 76, 224, 210);
  ctx.fillRect(262, 76, 230, 210);

  drawText(ctx, '東京・渋谷の天気', { x: 34, y: 100, px: 18, color: '#bae6fd', align: 'left' });
  ctx.save();
  ctx.translate(92, 185);
  ctx.rotate(t * 0.6);
  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 5;
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    ctx.moveTo(Math.cos(a) * 28, Math.sin(a) * 28);
    ctx.lineTo(Math.cos(a) * 40, Math.sin(a) * 40);
  }
  ctx.stroke();
  ctx.restore();
  fillEllipse(ctx, AMBER, 92, 185, 22, 22);
  drawText(ctx, '22℃', { x: 190, y: 185, px: 40, color: WHITE });
  drawText(ctx, '晴れ  降水確率 10%', { x: 34, y: 260, px: 16, color: '#7dd3fc', align: 'left' });

  drawText(ctx, 'TOKYO INDEX', { x: 278, y: 100, px: 18, color: '#fde047', align: 'left' });
  drawText(ctx, '▲ 39,420', { x: 278, y: 136, px: 28, color: '#4ade80', align: 'left' });
  ctx.strokeStyle = '#4ade80';
  ctx.lineWidth = 4;
  ctx.beginPath();
  for (let i = 0; i <= 14; i++) ctx.lineTo(278 + i * 14, 235 - Math.sin(i * 0.6 + t * 2) * 24 - i * 2.5);
  ctx.stroke();

  drawTicker(ctx, '渋谷駅前スクランブル交差点で大型ビジョン稼働中！　交通情報：環状線は平常運転　', t, {
    x: 112,
    y: H - 68,
    w: W - 112,
    h: 68,
    back: '#f8fafc',
    color: NAVY,
    px: 26,
    speed: 120,
  });
  ctx.fillStyle = '#dc2626';
  ctx.fillRect(0, H - 68, 112, 68);
  drawText(ctx, '速報', { x: 56, y: H - 33, px: 28, color: WHITE });
}

const particleRandom = mulberry32(0x5b1a);

/** 炭酸の泡（位置・半径・速さ・揺れの位相） */
const BUBBLES = Array.from({ length: 34 }, (_, i) => ({
  x: particleRandom() * W,
  y: particleRandom(),
  r: 4 + particleRandom() * 18,
  speed: 0.12 + particleRandom() * 0.25,
  phase: i * 0.7,
}));

/** 集中線（向き・始まりの距離・速さ・色） */
const SPEED_LINES = Array.from({ length: 48 }, (_, i) => ({
  angle: particleRandom() * Math.PI * 2,
  dist: particleRandom(),
  speed: 0.5 + particleRandom() * 1.4,
  color: [ROSE, SKY, YELLOW][i % 3],
}));

/** 泡の絵の大きさ・絵の中の泡の半径 [px] */
const BUBBLE_SPRITE_SIZE = 48;
const BUBBLE_SPRITE_RADIUS = 22;

/**
 * 炭酸の泡を描く
 * @param ctx 2D コンテキスト
 * @param t 時刻 [s]
 */
function drawBubbles(ctx: Ctx, t: number): void {
  const sprite = getSprite('bubble', BUBBLE_SPRITE_SIZE, BUBBLE_SPRITE_SIZE, (c) => {
    c.translate(BUBBLE_SPRITE_SIZE / 2, BUBBLE_SPRITE_SIZE / 2);
    fillEllipse(c, 'rgba(255, 255, 255, 0.22)', 0, 0, BUBBLE_SPRITE_RADIUS, BUBBLE_SPRITE_RADIUS);
    c.strokeStyle = 'rgba(255, 255, 255, 0.85)';
    c.lineWidth = 3;
    c.stroke();
    fillEllipse(c, WHITE, -7, -7, 5.5, 5.5);
  });
  for (const b of BUBBLES) {
    const x = b.x + Math.sin(t * 2.5 + b.phase) * 14;
    const y = (1.15 - ((b.y + t * b.speed) % 1.3)) * H;
    const size = (b.r / BUBBLE_SPRITE_RADIUS) * BUBBLE_SPRITE_SIZE;
    ctx.drawImage(sprite, x - size / 2, y - size / 2, size, size);
  }
}

/**
 * 番組 4: 泡の弾ける清涼飲料
 * @param ctx 2D コンテキスト
 * @param t 時刻 [s]
 */
function drawSoda(ctx: Ctx, t: number): void {
  fillBackground(ctx, W, [
    [0, '#0284c7'],
    [0.5, '#06b6d4'],
    [1, '#10b981'],
  ]);
  const wave = Array.from({ length: 23 }, (_, i): [number, number] => [
    i * 24,
    H * 0.65 + Math.sin(i * 0.36 + t * 3) * 26,
  ]);
  fillPoly(ctx, 'rgba(255, 255, 255, 0.14)', [[0, H], ...wave, [W + 16, H]]);
  drawBubbles(ctx, t);

  ctx.save();
  ctx.translate(125, H * 0.54 + Math.sin(t * 3) * 10);
  ctx.rotate(-0.2 + Math.sin(t * 1.8) * 0.08);
  const can = ctx.createLinearGradient(-48, 0, 48, 0);
  can.addColorStop(0, NAVY);
  can.addColorStop(0.35, SKY);
  can.addColorStop(0.6, WHITE);
  can.addColorStop(1, '#0284c7');
  fillEllipse(ctx, '#e2e8f0', 0, 86, 46, 12);
  ctx.fillStyle = can;
  ctx.fillRect(-46, -86, 92, 172);
  fillEllipse(ctx, '#e2e8f0', 0, -86, 46, 12);
  drawText(ctx, 'SPARK', { x: 0, y: 0, px: 22, color: YELLOW, glow: NAVY });
  ctx.restore();

  drawText(ctx, '弾ける爽快!', { x: 345, y: 120, px: 50, color: CREAM, glow: '#003c78' });
  drawText(ctx, 'SODA 24', { x: 345, y: 198, px: 52, color: WHITE, glow: '#003c78' });
  ctx.fillStyle = NAVY;
  ctx.fillRect(245, 250, 200, 42);
  drawText(ctx, '好評発売中!!', { x: 345, y: 272, px: 22, color: CREAM });
}

/** 新作アニメの告知の文字 */
const ANIME_WORDS = ['新時代、覚醒。', 'CYBER BLADE', '近日公開決定'] as const;

/**
 * 番組 5: 集中線と大きな文字の新作アニメ告知
 * @param ctx 2D コンテキスト
 * @param t 時刻 [s]
 */
function drawAnime(ctx: Ctx, t: number): void {
  ctx.fillStyle = '#09090b';
  ctx.fillRect(0, 0, W, H);
  ctx.save();
  ctx.translate(W / 2, H / 2);
  for (const s of SPEED_LINES) {
    const p = (s.dist + t * s.speed) % 1;
    const near = 30 + p * 260;
    const far = near + 35 + p * 75;
    ctx.strokeStyle = s.color;
    ctx.lineWidth = 2 + p * 4;
    ctx.beginPath();
    ctx.moveTo(Math.cos(s.angle) * near, Math.sin(s.angle) * near);
    ctx.lineTo(Math.cos(s.angle) * far, Math.sin(s.angle) * far);
    ctx.stroke();
  }
  ctx.rotate(-0.14);
  ctx.fillStyle = YELLOW;
  ctx.fillRect(-W, -72, W * 2, 144);
  ctx.fillStyle = '#e11d48';
  ctx.fillRect(-W, -62, W * 2, 124);
  const step = t * 0.9;
  const word = ANIME_WORDS[Math.floor(step) % ANIME_WORDS.length];
  const zoom = 1 + Math.max(0, 0.35 - (step % 1) * 1.4);
  ctx.scale(zoom, zoom);
  drawText(ctx, word, { x: 5, y: 5, px: 62, color: '#000000' });
  drawText(ctx, word, { x: 0, y: 0, px: 62, color: WHITE });
  ctx.restore();
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, W, 34);
  ctx.fillRect(0, H - 34, W, 34);
  drawText(ctx, 'OFFICIAL TEASER // SPECIAL SCREENING', { x: W / 2, y: H - 17, px: 15, color: ROSE });
}

/**
 * 番組の切り替え演出（下りる白い帯と、色のずれた横帯）を重ねる
 * @param ctx 2D コンテキスト
 * @param p 進み（0〜1）
 */
function drawTransition(ctx: Ctx, p: number): void {
  const fade = 1 - p;
  const random = mulberry32(Math.floor(p * 1000));
  ctx.fillStyle = `rgba(255, 255, 255, ${fade * 0.65})`;
  ctx.fillRect(0, H * p - 12, W, 24);
  for (let i = 0; i < 8; i++) {
    ctx.fillStyle = i % 2 === 0 ? `rgba(0, 255, 255, ${fade * 0.5})` : `rgba(255, 0, 180, ${fade * 0.5})`;
    ctx.fillRect(0, random() * H, W, 4 + random() * 18);
  }
}

/** 番組の番号順の描画（GIANT_VISION_PROGRAM_COLORS と同じ並び） */
const PROGRAMS: ReadonlyArray<(ctx: Ctx, t: number, hours: number) => void> = [
  drawNeon24,
  drawCat,
  drawBeat,
  drawNews,
  drawSoda,
  drawAnime,
];

/**
 * 1 フレーム分の映像を描く
 * @param ctx 2D コンテキスト（512×384 の座標に拡縮済み）
 * @param frame 映す内容
 * @param hours ゲーム内の時刻 [時]（番組の時計）
 */
export function drawGiantVisionFrame(ctx: Ctx, frame: GiantVisionFrame, hours: number): void {
  ctx.save();
  PROGRAMS[frame.program](ctx, frame.time, hours);
  ctx.restore();
  if (frame.transition < 1) drawTransition(ctx, frame.transition);
}
