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
import { boxCorners, pushBox, type Sink, sinkToMesh } from './StreetDressingMesh';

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
  if (typeof document === 'undefined') return null;
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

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

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * 中央情報パネル（幅 400mm × 高さ 1,040mm）の CanvasTexture を生成する
 * @returns テクスチャ（Canvas 非対応環境では null）
 */
function createBusStopPanelTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const w = 160;
  const h = 416;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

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

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

let cachedDiscMaterial: THREE.MeshLambertMaterial | null = null;
let cachedPanelMaterial: THREE.MeshLambertMaterial | null = null;
let cachedDiscGeometry: THREE.CircleGeometry | null = null;
let cachedPanelFaceGeometry: THREE.PlaneGeometry | null = null;

/**
 * 共有の円盤マテリアルを取得する
 * @returns マテリアル
 */
function getDiscMaterial(): THREE.MeshLambertMaterial {
  if (!cachedDiscMaterial) {
    const map = createBusStopDiscTexture();
    const params: THREE.MeshLambertMaterialParameters = {
      color: map ? 0xffffff : 0x1f7a3e,
      side: THREE.DoubleSide,
      alphaTest: 0.2,
    };
    if (map) params.map = map;
    cachedDiscMaterial = new THREE.MeshLambertMaterial(params);
  }
  return cachedDiscMaterial;
}

/**
 * 共有の情報パネルマテリアルを取得する
 * @returns マテリアル
 */
function getPanelMaterial(): THREE.MeshLambertMaterial {
  if (!cachedPanelMaterial) {
    const map = createBusStopPanelTexture();
    const params: THREE.MeshLambertMaterialParameters = {
      color: map ? 0xffffff : 0xeef3ee,
      side: THREE.DoubleSide,
    };
    if (map) params.map = map;
    cachedPanelMaterial = new THREE.MeshLambertMaterial(params);
  }
  return cachedPanelMaterial;
}

/**
 * 共有の円盤ジオメトリを取得する
 * @returns ジオメトリ
 */
function getDiscGeometry(): THREE.CircleGeometry {
  if (!cachedDiscGeometry) {
    cachedDiscGeometry = new THREE.CircleGeometry(DISC_RADIUS, 20);
  }
  return cachedDiscGeometry;
}

/**
 * 共有の情報パネル面ジオメトリを取得する
 * @returns ジオメトリ
 */
function getPanelFaceGeometry(): THREE.PlaneGeometry {
  if (!cachedPanelFaceGeometry) {
    cachedPanelFaceGeometry = new THREE.PlaneGeometry(PANEL_WIDTH - 0.02, PANEL_HEIGHT - 0.02);
  }
  return cachedPanelFaceGeometry;
}

/**
 * バス停標識柱 1 本分の基礎・ポール・パネル外枠を静的 Sink に書き込む
 * @param sink 頂点書き込み先
 * @param stop バス停配置
 */
function pushBusStopFrame(sink: Sink, stop: BusStopPlacement): void {
  const z0 = stop.poleZ;
  // 1. コンクリート基礎（400 × 400 × 300 mm）
  pushBox(
    sink,
    {
      x: stop.poleX,
      y: stop.poleY,
      z0,
      z1: z0 + BUS_STOP_BASE_HEIGHT,
      angle: stop.poleAngle,
      length: BUS_STOP_BASE_SIZE,
      width: BUS_STOP_BASE_SIZE,
    },
    BASE_CONCRETE_COLOR,
  );

  // 2. 金属ポール（径 100 mm、基礎上面から情報パネル下端・円盤中心まで）
  pushBox(
    sink,
    {
      x: stop.poleX,
      y: stop.poleY,
      z0: z0 + BUS_STOP_BASE_HEIGHT,
      z1: z0 + DISC_CENTER_Y,
      angle: stop.poleAngle,
      length: BUS_STOP_POLE_DIAMETER,
      width: BUS_STOP_POLE_DIAMETER,
    },
    POLE_METAL_COLOR,
  );

  // 3. 情報パネル外枠（幅 400 mm × 高さ 1,040 mm）
  pushBox(
    sink,
    {
      x: stop.poleX,
      y: stop.poleY,
      z0: z0 + PANEL_BOTTOM_Y,
      z1: z0 + PANEL_BOTTOM_Y + PANEL_HEIGHT,
      angle: stop.poleAngle,
      length: PANEL_THICKNESS,
      width: PANEL_WIDTH,
    },
    POLE_METAL_COLOR,
  );

  // 4. 上部円盤の厚みフレーム（薄い箱で側面シルエットを確保）
  pushBox(
    sink,
    {
      x: stop.poleX,
      y: stop.poleY,
      z0: z0 + DISC_CENTER_Y - DISC_RADIUS * 0.85,
      z1: z0 + DISC_CENTER_Y + DISC_RADIUS * 0.85,
      angle: stop.poleAngle,
      length: DISC_THICKNESS,
      width: BUS_STOP_SIGN_WIDTH * 0.85,
    },
    POLE_METAL_COLOR,
  );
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
  for (const s of stops) pushBusStopFrame(sink, s);
  if (sink.pos.length > 0) {
    group.add(sinkToMesh(sink, 'busStopFrames'));
  }

  const discGeo = getDiscGeometry();
  const discMat = getDiscMaterial();
  const panelGeo = getPanelFaceGeometry();
  const panelMat = getPanelMaterial();

  // 両面分のインスタンスを描画（表面・裏面でドローコール 1 回ずつ）
  const faceCount = stops.length * 2;
  const discMesh = new THREE.InstancedMesh(discGeo, discMat, faceCount);
  discMesh.name = 'busStopDiscs';
  const panelMesh = new THREE.InstancedMesh(panelGeo, panelMat, faceCount);
  panelMesh.name = 'busStopPanels';

  const dummy = new THREE.Object3D();
  let idx = 0;
  for (const s of stops) {
    const nx = Math.cos(s.poleAngle);
    const ny = Math.sin(s.poleAngle);
    // ワールド座標 (x, y) における法線 (nx, ny) は Three.js では (nx, 0, ny)
    const yawBase = Math.atan2(nx, ny);
    for (const side of [1, -1] as const) {
      const yaw = side === 1 ? yawBase : yawBase + Math.PI;

      // 円盤面
      const dOff = DISC_THICKNESS * 0.5 + FACE_OFFSET;
      dummy.position.set(s.poleX + nx * dOff * side, s.poleZ + DISC_CENTER_Y, s.poleY + ny * dOff * side);
      dummy.rotation.set(0, yaw, 0);
      dummy.updateMatrix();
      discMesh.setMatrixAt(idx, dummy.matrix);

      // 情報パネル面
      const pOff = PANEL_THICKNESS * 0.5 + FACE_OFFSET;
      dummy.position.set(s.poleX + nx * pOff * side, s.poleZ + PANEL_CENTER_Y, s.poleY + ny * pOff * side);
      dummy.rotation.set(0, yaw, 0);
      dummy.updateMatrix();
      panelMesh.setMatrixAt(idx, dummy.matrix);

      idx++;
    }
  }
  discMesh.instanceMatrix.needsUpdate = true;
  discMesh.computeBoundingSphere();
  panelMesh.instanceMatrix.needsUpdate = true;
  panelMesh.computeBoundingSphere();

  group.add(discMesh);
  group.add(panelMesh);
  return group;
}

/**
 * バス停標識柱の影を落とす物体（基礎と標識柱本体）を返す
 * @param stop バス停配置
 * @returns 影を落とす物体の配列
 */
export function busStopShadowCasters(stop: BusStopPlacement): ShadowCaster[] {
  return [
    {
      polygon: boxCorners({
        x: stop.poleX,
        y: stop.poleY,
        z0: stop.poleZ,
        z1: stop.poleZ + BUS_STOP_BASE_HEIGHT,
        angle: stop.poleAngle,
        length: BUS_STOP_BASE_SIZE,
        width: BUS_STOP_BASE_SIZE,
      }),
      height: stop.poleZ + BUS_STOP_BASE_HEIGHT,
      baseHeight: stop.poleZ,
    },
    {
      polygon: boxCorners({
        x: stop.poleX,
        y: stop.poleY,
        z0: stop.poleZ + BUS_STOP_BASE_HEIGHT,
        z1: stop.poleZ + BUS_STOP_POLE_TOTAL_HEIGHT,
        angle: stop.poleAngle,
        length: PANEL_THICKNESS + 0.04,
        width: BUS_STOP_SIGN_WIDTH,
      }),
      height: stop.poleZ + BUS_STOP_POLE_TOTAL_HEIGHT,
      baseHeight: stop.poleZ + BUS_STOP_BASE_HEIGHT,
    },
  ];
}
